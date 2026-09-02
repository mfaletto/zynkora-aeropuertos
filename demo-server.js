#!/usr/bin/env node
/* demo-server.js — servidor de la demo para probarla EN DOS MÁQUINAS.
 *
 * Node pelado, sin dependencias ni `npm install`: la premisa del proyecto es
 * que se abre y anda, y eso no se rompe por querer probarlo en red.
 *
 * Hace tres cosas:
 *
 *   1. Sirve los archivos estáticos, igual que el `python -m http.server` de
 *      siempre.
 *   2. Levanta además en HTTPS con un certificado autofirmado que incluye la
 *      IP de LAN. Es lo que destraba el micrófono y la cámara en la otra PC:
 *      `getUserMedia` exige contexto seguro, y `http://192.168.x.x` no lo es
 *      (sólo lo son `https://` y `localhost`). El navegador va a avisar que
 *      el certificado no es de confianza — es esperable, se acepta una vez
 *      por máquina.
 *   3. Hace de relay del bus de eventos: `GET /_bus` es el stream (SSE) y
 *      `POST /_bus` publica. Reparte cada mensaje a todos los clientes menos
 *      al que lo mandó. Es el rol que en producción cumple el broker MQTT
 *      —el mismo que ya corre en el stack de Galicia—, en su versión más
 *      chica posible: no interpreta nada, sólo reparte.
 *
 * Las dos puntas HTTP y HTTPS comparten el mismo relay, así que una pestaña
 * en `http://localhost:8791` y otra en `https://192.168.x.x:8792` se hablan
 * aunque sean orígenes distintos.
 *
 *   node demo-server.js
 */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = __dirname;
const PUERTO_HTTP = Number(process.env.PUERTO_HTTP || 8791);
const PUERTO_HTTPS = Number(process.env.PUERTO_HTTPS || 8792);
const DIR_CERT = path.join(RAIZ, 'certs');

/* ── IP de LAN ──────────────────────────────────────────────────────────
   La que hay que tipear en la otra PC. Se prefiere 192.168.x.x, que es la
   típica del wifi; si no hay, sirve cualquier IPv4 no interna. */
function ipLan() {
  const ifaces = os.networkInterfaces();
  let alternativa = null;
  for (const nombre of Object.keys(ifaces)) {
    for (const i of ifaces[nombre] || []) {
      if (i.family !== 'IPv4' || i.internal) continue;
      if (/^169\.254\./.test(i.address)) continue;      // link-local: no sirve
      if (/^192\.168\./.test(i.address)) return i.address;
      alternativa = alternativa || i.address;
    }
  }
  return alternativa || '127.0.0.1';
}

/* ── Certificado ────────────────────────────────────────────────────────
   Autofirmado, con la IP de LAN adentro del SAN (sin eso Chrome ni siquiera
   ofrece el "continuar igual"). Se regenera solo si la IP cambió, que es lo
   que pasa cada vez que la máquina se conecta a otra wifi. */
function buscarOpenssl() {
  const candidatos = [
    'openssl',
    'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
    'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe',
    '/usr/bin/openssl',
  ];
  for (const c of candidatos) {
    try { execFileSync(c, ['version'], { stdio: 'ignore' }); return c; } catch (e) {}
  }
  return null;
}

function asegurarCert(ip) {
  const fKey = path.join(DIR_CERT, 'key.pem');
  const fCrt = path.join(DIR_CERT, 'cert.pem');
  const fIp = path.join(DIR_CERT, 'ip.txt');

  const sirve = fs.existsSync(fKey) && fs.existsSync(fCrt) && fs.existsSync(fIp) &&
    fs.readFileSync(fIp, 'utf8').trim() === ip;
  if (sirve) return { key: fs.readFileSync(fKey), cert: fs.readFileSync(fCrt) };

  const openssl = buscarOpenssl();
  if (!openssl) return null;

  try {
    fs.mkdirSync(DIR_CERT, { recursive: true });
    execFileSync(openssl, [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
      '-keyout', fKey, '-out', fCrt, '-days', '825',
      '-subj', '/CN=Totem AA demo',
      '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:' + ip,
    ], { stdio: 'ignore' });
    fs.writeFileSync(fIp, ip);
    return { key: fs.readFileSync(fKey), cert: fs.readFileSync(fCrt) };
  } catch (e) {
    return null;
  }
}

/* ── Relay del bus ──────────────────────────────────────────────────────
   Una entrada por pestaña conectada. No guarda historial: lo que se manda
   mientras una punta está desconectada se pierde, igual que en un tópico
   MQTT sin retención. */
const clientes = new Map();   // id de pestaña -> respuesta SSE abierta

function log(msg) { console.log('  ' + msg); }

function abrirStream(req, res, url) {
  const de = url.searchParams.get('de') || ('anon-' + Math.random().toString(36).slice(2));
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(': bus abierto\n\n');
  clientes.set(de, res);
  log('bus + ' + de + '  (' + clientes.size + ' pantallas conectadas)');

  // Sin tráfico, un proxy o el propio SO pueden cortar la conexión ociosa.
  const latido = setInterval(function () {
    try { res.write(': ping\n\n'); } catch (e) {}
  }, 25000);

  req.on('close', function () {
    clearInterval(latido);
    clientes.delete(de);
    log('bus - ' + de + '  (' + clientes.size + ' pantallas conectadas)');
  });
}

function repartir(cuerpo) {
  let m;
  try { m = JSON.parse(cuerpo); } catch (e) { return; }
  if (!m || !m.canal || !m.sobre) return;
  const linea = 'data: ' + JSON.stringify({ canal: m.canal, sobre: m.sobre }) + '\n\n';
  for (const [id, res] of clientes) {
    if (id === m.de) continue;              // a nadie su propio mensaje
    try { res.write(linea); } catch (e) { clientes.delete(id); }
  }
}

/* ── Estáticos ──────────────────────────────────────────────────────── */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

function servirArchivo(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (e) { rel = url.pathname; }
  if (rel.endsWith('/')) rel += 'index.html';

  const abs = path.resolve(RAIZ, '.' + rel.replace(/\\/g, '/'));
  if (abs !== RAIZ && !abs.startsWith(RAIZ + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403');
  }

  fs.stat(abs, function (err, st) {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 — no existe ' + rel);
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      // La demo se toca y se recarga todo el tiempo: nada de caché.
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(abs).pipe(res);
  });
}

function manejar(req, res) {
  let url;
  try { url = new URL(req.url, 'http://interno'); } catch (e) {
    res.writeHead(400); return res.end();
  }

  // Para que el landing pueda mostrar la dirección que hay que tipear en la
  // otra PC: servido desde localhost, la página no tiene forma de saberla.
  if (url.pathname === '/_info') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({
      ip: ip,
      https: cert ? PUERTO_HTTPS : null,
      http: PUERTO_HTTP,
      pantallas: clientes.size,
    }));
  }

  if (url.pathname === '/_bus') {
    if (req.method === 'GET') return abrirStream(req, res, url);
    if (req.method === 'POST') {
      let cuerpo = '';
      req.on('data', function (c) {
        cuerpo += c;
        if (cuerpo.length > 1e6) req.destroy();   // el bus mueve JSON chico, no archivos
      });
      req.on('end', function () { repartir(cuerpo); res.writeHead(204); res.end(); });
      return;
    }
    res.writeHead(405); return res.end();
  }

  servirArchivo(req, res, url);
}

/* ── Arranque ───────────────────────────────────────────────────────── */
const ip = ipLan();
const cert = asegurarCert(ip);

http.createServer(manejar).listen(PUERTO_HTTP, '0.0.0.0', function () {
  console.log('');
  console.log('  Tótem de Asistencia · servidor de demo');
  console.log('  ─────────────────────────────────────────────────────────');
  console.log('  En esta PC        http://localhost:' + PUERTO_HTTP);
});

if (cert) {
  https.createServer(cert, manejar).listen(PUERTO_HTTPS, '0.0.0.0', function () {
    console.log('  Desde la otra PC  https://' + ip + ':' + PUERTO_HTTPS);
    console.log('');
    console.log('  El certificado es autofirmado: la primera vez el navegador');
    console.log('  avisa que no es de confianza. Avanzado → Continuar. Se acepta');
    console.log('  una vez por máquina, y es lo que habilita el micrófono y la');
    console.log('  cámara fuera de localhost.');
    console.log('');
    console.log('  Las dos puntas comparten el bus, así que el tótem y la central');
    console.log('  se ven aunque estén en máquinas distintas.');
    console.log('');
  });
} else {
  console.log('  Desde la otra PC  http://' + ip + ':' + PUERTO_HTTP + '  (sin micrófono)');
  console.log('');
  console.log('  No se pudo generar el certificado (falta openssl en el PATH), así');
  console.log('  que no hay HTTPS. El bus cruza igual y la demo se ve, pero fuera');
  console.log('  de localhost el navegador niega micrófono y cámara: la llamada');
  console.log('  cae a "audio simulado".');
  console.log('');
}
