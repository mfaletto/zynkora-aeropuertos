// net.js — puente del bus por la red local, para probar la demo EN DOS PCs.
//
// El problema: `BroadcastChannel` conecta pestañas del MISMO navegador y nada
// más. Con el tótem en una máquina y la central en otra, el `assist_request`
// nunca llega: cada PC ve una demo aislada.
//
// Lo que hace este archivo: envuelve `BroadcastChannel` y espeja cada mensaje
// contra un relay mínimo que corre en `demo-server.js` (SSE para bajar, POST
// para subir). Los dos canales del proyecto —`aa-demo`, que imita los tópicos
// MQTT del producto, y `aa-demo-flags`, que es el control remoto de la
// presentación— cruzan la red sin enterarse: `channel.js`, `features.js` y
// `rtc.js` no cambian una línea.
//
// Es deliberadamente un envoltorio y no una API nueva. El día que esto se
// conecte al broker real (MQTT, como en Galicia), se borra este archivo y se
// saca su `<script>`: no queda nada huérfano, ni una llamada suelta en el
// código de producto. Mismo criterio que el CSS del panel de demo, que se
// inyecta desde `features.js` y no ensucia `ui.css`.
//
// Sin servidor —doble clic, `file://`, o el `python -m http.server` de
// siempre— el relay no está y esto no hace nada: los canales siguen siendo
// los nativos y la demo en una sola máquina funciona igual que antes.
//
// Tiene que cargarse ANTES que `channel.js` y `features.js`: cuando ellos
// hacen `new BroadcastChannel(...)`, el envoltorio ya tiene que estar puesto.
//
// API (sólo para mostrar el estado en el landing): AANet.enLinea() / .onEstado(fn)

(function () {

  var Nativo = window.BroadcastChannel;
  if (!Nativo) return;                       // navegador sin BroadcastChannel: nada que espejar

  /* Identidad de ESTA pestaña. El relay la usa para no devolverle a nadie su
     propio mensaje, y el deduplicador de abajo para ignorar el eco. */
  var YO = 'c' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var contador = 0;

  var instancias = {};        // nombre de canal -> canales abiertos en esta página
  var subsEstado = [];
  var es = null;
  var enLinea = false;

  /* ── Deduplicación ────────────────────────────────────────────────────
     Con dos pestañas en la misma máquina un mensaje llega por los DOS
     caminos: el BroadcastChannel nativo y el relay. Cada mensaje viaja
     dentro de un sobre con id único y se entrega una sola vez. El emisor
     marca su propio id como visto antes de mandarlo, así el eco no le
     vuelve. */
  var vistos = Object.create(null);
  var orden = [];

  function yaVisto(id) {
    if (vistos[id]) return true;
    vistos[id] = 1;
    orden.push(id);
    if (orden.length > 600) delete vistos[orden.shift()];
    return false;
  }

  function entregar(nombre, data) {
    var lista = instancias[nombre] || [];
    for (var i = 0; i < lista.length; i++) {
      var ch = lista[i];
      var ev = { data: data, origin: location.origin };
      if (typeof ch.onmessage === 'function') { try { ch.onmessage(ev); } catch (e) {} }
      for (var k = 0; k < ch._oyentes.length; k++) { try { ch._oyentes[k](ev); } catch (e) {} }
    }
  }

  /* ── El envoltorio ────────────────────────────────────────────────────
     Misma superficie que el `BroadcastChannel` nativo: `postMessage`,
     `onmessage`, `addEventListener('message')`, `close()`, `name`. */
  function CanalPuente(nombre) {
    this.name = nombre;
    this.onmessage = null;
    this._oyentes = [];
    this._cerrado = false;
    this._nativo = new Nativo(nombre);

    this._nativo.onmessage = function (e) {
      var sobre = e.data;
      if (!sobre || !sobre.__aa) return;      // no pasó por acá: no es nuestro
      if (yaVisto(sobre.__aa)) return;
      entregar(nombre, sobre.data);
    };

    (instancias[nombre] = instancias[nombre] || []).push(this);
  }

  CanalPuente.prototype.postMessage = function (data) {
    if (this._cerrado) return;
    var sobre = { __aa: YO + '-' + (contador++), data: data };
    yaVisto(sobre.__aa);                       // que no me vuelva por el relay
    try { this._nativo.postMessage(sobre); } catch (e) {}
    publicar(this.name, sobre);
  };

  CanalPuente.prototype.addEventListener = function (tipo, fn) {
    if (tipo === 'message' && typeof fn === 'function') this._oyentes.push(fn);
  };
  CanalPuente.prototype.removeEventListener = function (tipo, fn) {
    if (tipo !== 'message') return;
    var i = this._oyentes.indexOf(fn);
    if (i >= 0) this._oyentes.splice(i, 1);
  };
  CanalPuente.prototype.close = function () {
    this._cerrado = true;
    try { this._nativo.close(); } catch (e) {}
    var lista = instancias[this.name] || [];
    var i = lista.indexOf(this);
    if (i >= 0) lista.splice(i, 1);
  };

  window.BroadcastChannel = CanalPuente;

  /* ── El relay ─────────────────────────────────────────────────────────
     Subir es un POST; bajar es un `EventSource`, que además reintenta solo
     si el servidor se cae o la wifi parpadea. */
  function publicar(nombre, sobre) {
    if (!enLinea || !window.fetch) return;
    try {
      fetch('/_bus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ de: YO, canal: nombre, sobre: sobre }),
      }).catch(function () {});
    } catch (e) {}
  }

  function avisar() {
    for (var i = 0; i < subsEstado.length; i++) {
      try { subsEstado[i](enLinea); } catch (e) {}
    }
  }

  function conectar() {
    if (!window.EventSource || location.protocol === 'file:') return;
    try { es = new EventSource('/_bus?de=' + encodeURIComponent(YO)); } catch (e) { return; }

    es.onopen = function () { if (!enLinea) { enLinea = true; avisar(); } };
    es.onerror = function () { if (enLinea) { enLinea = false; avisar(); } };
    es.onmessage = function (e) {
      var m;
      try { m = JSON.parse(e.data); } catch (err) { return; }
      if (!m || !m.sobre || !m.sobre.__aa) return;
      if (yaVisto(m.sobre.__aa)) return;
      entregar(m.canal, m.sobre.data);
    };
  }

  conectar();

  /* ── El aviso de la URL equivocada ────────────────────────────────────
     Esto existe porque el error ya pasó en una prueba real: la segunda PC
     entró por `http://<ip>:8791` en vez de `https://<ip>:8792`, y el
     resultado fue una demo que se veía perfecta y no tenía voz. Chrome no
     avisa nada en ese caso —directamente no ofrece el permiso de
     micrófono—, así que desde adentro parece que la llamada está rota.

     La condición es angosta a propósito: HTTP, fuera de localhost, y con el
     servidor diciendo que tiene una punta HTTPS. O sea, exactamente el error
     de setup y ninguna otra situación. En `file://`, con el server de
     siempre, o entrando bien, no aparece nunca.

     El cartel es de la demo, no del producto: se va con este archivo. */
  function avisarUrlInsegura() {
    if (location.protocol !== 'http:') return;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    if (!window.fetch) return;

    fetch('/_info').then(function (r) { return r.json(); }).then(function (i) {
      if (!i || !i.https) return;
      var bien = 'https://' + i.ip + ':' + i.https + location.pathname + location.search;

      var caja = document.createElement('div');
      caja.setAttribute('role', 'alert');
      caja.style.cssText = [
        'position:fixed', 'left:0', 'right:0', 'top:0', 'z-index:2147483000',
        'background:#8a1c1c', 'color:#fff', 'padding:12px 16px',
        'font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif',
        'display:flex', 'gap:14px', 'align-items:center', 'justify-content:center',
        'flex-wrap:wrap', 'box-shadow:0 2px 14px rgba(0,0,0,.35)',
      ].join(';');
      caja.innerHTML =
        '<span>Esta pantalla está abierta sin HTTPS: el navegador no va a dar micrófono ni cámara, ' +
        'y la llamada va a quedar en <b>audio simulado</b>.</span>';

      var a = document.createElement('a');
      a.href = bien;
      a.textContent = 'Abrir por HTTPS';
      a.style.cssText = 'background:#fff;color:#8a1c1c;padding:7px 14px;border-radius:7px;font-weight:600;text-decoration:none;white-space:nowrap';
      caja.appendChild(a);

      var x = document.createElement('button');
      x.type = 'button';
      x.textContent = 'Seguir así';
      x.style.cssText = 'background:transparent;color:rgba(255,255,255,.75);border:1px solid rgba(255,255,255,.4);padding:6px 12px;border-radius:7px;font:inherit;cursor:pointer;white-space:nowrap';
      x.onclick = function () { caja.remove(); };
      caja.appendChild(x);

      function poner() { document.body.appendChild(caja); }
      if (document.body) poner();
      else document.addEventListener('DOMContentLoaded', poner);
    }).catch(function () {});
  }

  avisarUrlInsegura();

  window.AANet = {
    id: YO,
    enLinea: function () { return enLinea; },
    onEstado: function (fn) { subsEstado.push(fn); try { fn(enLinea); } catch (e) {} },
  };
})();
