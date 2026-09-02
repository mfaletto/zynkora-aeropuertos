#!/usr/bin/env python3
"""
Empaqueta la demo en un único .html autocontenido, apto para mandar por
WhatsApp / mail y abrir con doble clic, sin servidor y sin conexión.

Por qué iframes y no un merge de los tres documentos: el tótem y la central
comparten nombres de clase (.on, .sub, .waveform), una global (waveInterval) y
tienen reglas de <body> opuestas — el tótem pinta oscuro y bloquea el scroll,
la central pinta claro y usa flex. Fusionarlos exigiría renombrar medio
proyecto y dejaría el repo y el bundle divergiendo. Cada página va en su
propio documento embebido, intacta, y se hablan por postMessage.

Uso:  python3 build-bundle.py
"""
import base64, io, os, re, sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(RAIZ, 'demo-totem-aeropuertos.html')

def leer(rel):
    with io.open(os.path.join(RAIZ, rel), encoding='utf-8') as f:
        return f.read()

def datauri(rel):
    with open(os.path.join(RAIZ, rel), 'rb') as f:
        b64 = base64.b64encode(f.read()).decode('ascii')
    ext = rel.rsplit('.', 1)[-1].lower()
    mime = {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg'}[ext]
    return 'data:%s;base64,%s' % (mime, b64)

# ── El bus de eventos, en su versión para el bundle ──────────────────────
# Mismos nombres y payloads que shared/channel.js: lo único que cambia es el
# transporte. BroadcastChannel exige mismo origen, y un archivo abierto con
# doble clic corre en un origen opaco donde no funciona; postMessage sí cruza.
PUENTE = """
(function () {
  var handlers = {};
  function on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); }
  function dispatch(msg) { (handlers[msg.type] || []).forEach(function (fn) { fn(msg.payload); }); }
  function emit(type, payload) {
    var msg = { __aa: 1, type: type, payload: payload, ts: Date.now() };
    dispatch(msg);                                   // el emisor también se escucha
    try { parent.postMessage(msg, '*'); } catch (e) {}
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (m && m.__aa === 1) dispatch(m);
  });
  function newSessionId() { return 'SES-' + Date.now().toString(36).toUpperCase(); }
  window.AAChannel = { on: on, emit: emit, newSessionId: newSessionId };
})();
"""

IMAGENES = ['logo-aa.png', 'logo-aa-mark.png', 'logo-comahue-mark.png']

def preparar(rel):
    """Deja una página con todo adentro: CSS, JS e imágenes."""
    html = leer(rel)

    for hoja in ('brand.css', 'ui.css'):
        tag = '<link rel="stylesheet" href="../shared/%s" />' % hoja
        if tag in html:
            html = html.replace(tag, '<style>\n%s\n</style>' % leer('shared/' + hoja))

    html = html.replace('<script src="../shared/channel.js"></script>',
                        '<script>%s</script>' % PUENTE)
    if '<script src="../shared/voice.js"></script>' in html:
        html = html.replace('<script src="../shared/voice.js"></script>',
                            '<script>\n%s\n</script>' % leer('shared/voice.js'))

    # Cubre tanto los src="" del marcado como las rutas armadas en JS.
    for img in IMAGENES:
        html = html.replace('../shared/img/' + img, datauri('shared/img/' + img))

    # Se valida la ruta relativa real de las referencias, no la subcadena
    # 'shared/' a secas: esa aparece dentro de comentarios del CSS y daba un
    # falso positivo. Búsqueda literal, sin regex: el documento ya pesa cientos
    # de KB y un patrón con cuantificadores sin anclar se vuelve impracticable.
    if '../shared/' in html:
        i = html.find('../shared/')
        sys.exit('Quedó una referencia sin resolver en %s: ...%s...'
                 % (rel, html[max(0, i - 60):i + 60]))

    # El documento va dentro de un <script type="text/html">, y el parser HTML
    # corta en el primer </script literal, venga de donde venga. Se reemplaza
    # por un centinela y se restituye al leerlo. Deliberadamente sin barras
    # invertidas: escaparlas acá y en JS a la vez es un error silencioso —
    # Python entrega \/ y JavaScript vuelve a leer eso como /.
    return html.replace('</script>', '<!--AA_FIN_SCRIPT-->')

totem = preparar('totem/index.html')
central = preparar('central/index.html')
marca = datauri('shared/img/logo-aa.png')

SHELL = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>Tótem de Asistencia · Aeropuertos Argentina</title>
<style>
  :root{ --barra:#12181F; --linea:rgba(255,255,255,.14); --tinta:#E8EDF2; }
  *{box-sizing:border-box}
  html,body{height:100%;margin:0;background:#0B0F14;overflow:hidden;
    font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}

  .barra{height:52px;display:flex;align-items:center;gap:14px;padding:0 14px;
    background:var(--barra);border-bottom:1px solid var(--linea);position:relative;z-index:2}
  .barra img{height:22px;width:auto;filter:brightness(0) invert(1);opacity:.9;flex:0 0 auto}
  .barra .tit{color:var(--tinta);font-size:13.5px;font-weight:600;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis}
  .tabs{margin-left:auto;display:flex;gap:6px;flex:0 0 auto}
  .tabs button{appearance:none;border:1px solid transparent;background:rgba(255,255,255,.08);
    color:var(--tinta);font:inherit;font-size:12.5px;font-weight:600;padding:7px 13px;
    border-radius:999px;cursor:pointer;white-space:nowrap}
  .tabs button:hover{background:rgba(255,255,255,.15)}
  .tabs button[aria-pressed=true]{background:#fff;color:#12181F}

  .escenario{position:absolute;inset:52px 0 0;display:flex;background:#0B0F14}
  .panel{flex:1 1 0;min-width:0;position:relative;display:none}
  .panel.on{display:block}
  .escenario.dobles .panel{display:block}
  .escenario.dobles .panel + .panel{border-left:1px solid var(--linea)}
  iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0;display:block;
    transform-origin:top left}

  /* En pantallas angostas no hay lugar para las dos a la vez: se cae a una
     sola vista y el botón desaparece en vez de ofrecer algo ilegible. */
  @media (max-width:820px){
    .tabs button[data-vista=dobles]{display:none}
    .escenario.dobles .panel{display:none}
    .escenario.dobles .panel:first-child{display:block}
  }
  @media (max-width:420px){ .barra .tit{display:none} }
</style>
</head>
<body>

<div class="barra">
  <img src="__MARCA__" alt="Aeropuertos Argentina" />
  <span class="tit">Tótem de Asistencia · demo</span>
  <div class="tabs">
    <button data-vista="totem" aria-pressed="true">Tótem</button>
    <button data-vista="central" aria-pressed="false">Central</button>
    <button data-vista="dobles" aria-pressed="false">Las dos</button>
  </div>
</div>

<div class="escenario" id="escenario">
  <div class="panel on" id="p-totem"><iframe id="f-totem" title="Tótem"></iframe></div>
  <div class="panel" id="p-central"><iframe id="f-central" title="Central de atención"></iframe></div>
</div>

<script type="text/html" id="src-totem">__TOTEM__</script>
<script type="text/html" id="src-central">__CENTRAL__</script>

<script>
(function () {
  function fuente(id) {
    // Se restituye el cierre de script que el empaquetado tuvo que neutralizar.
    return document.getElementById(id).textContent
      .split('<!--AA_FIN_SCRIPT-->').join('</' + 'script>');
  }
  var fTotem = document.getElementById('f-totem');
  var fCentral = document.getElementById('f-central');
  fTotem.srcdoc = fuente('src-totem');
  fCentral.srcdoc = fuente('src-central');

  // Puente: lo que emite una pantalla llega a la otra. Se excluye a quien lo
  // mandó, que ya se despachó el evento localmente.
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.__aa !== 1) return;
    [fTotem, fCentral].forEach(function (f) {
      if (f.contentWindow && f.contentWindow !== e.source) {
        f.contentWindow.postMessage(m, '*');
      }
    });
  });

  var escenario = document.getElementById('escenario');
  var paneles = { totem: document.getElementById('p-totem'), central: document.getElementById('p-central') };
  var botones = [].slice.call(document.querySelectorAll('.tabs button'));

  // La central se diseñó para un escritorio entero. En la vista partida el
  // panel queda muy angosto y el encabezado se parte en dos líneas, así que se
  // la renderiza a su ancho de diseño y se la escala, como una maqueta. El
  // tótem no lo necesita: ya trae su propio encaje.
  var ANCHO_CENTRAL = 1180;
  function ajustarCentral() {
    var panel = paneles.central, est = fCentral.style;
    if (escenario.classList.contains('dobles') && panel.clientWidth < ANCHO_CENTRAL) {
      var k = panel.clientWidth / ANCHO_CENTRAL;
      est.width = ANCHO_CENTRAL + 'px';
      est.height = (panel.clientHeight / k) + 'px';
      est.transform = 'scale(' + k + ')';
    } else {
      est.width = est.height = est.transform = '';
    }
  }

  function ver(vista) {
    escenario.classList.toggle('dobles', vista === 'dobles');
    paneles.totem.classList.toggle('on', vista === 'totem');
    paneles.central.classList.toggle('on', vista === 'central');
    botones.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.vista === vista)); });
    ajustarCentral();
  }
  window.addEventListener('resize', ajustarCentral);
  botones.forEach(function (b) {
    b.addEventListener('click', function () { ver(b.dataset.vista); });
  });
  ver(window.innerWidth > 820 ? 'dobles' : 'totem');
})();
</script>
</body>
</html>
"""

bundle = (SHELL.replace('__MARCA__', marca)
                .replace('__TOTEM__', totem)
                .replace('__CENTRAL__', central))

with io.open(SALIDA, 'w', encoding='utf-8') as f:
    f.write(bundle)

print('%s — %.0f KB' % (os.path.basename(SALIDA), os.path.getsize(SALIDA) / 1024))
