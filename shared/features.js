// features.js — panel de control de la demo (herramienta de venta).
//
// Pedido textual de la reunión: durante la presentación alguien tiene que
// poder prender y apagar funciones en vivo, para mostrar cómo queda la
// pantalla con y sin cada una. No es una feature del producto final: es lo
// que permite contar el salto de la propuesta Simple a la Premium sin tener
// dos demos separadas ni recargar nada.
//
// Cómo funciona, y por qué así:
//
//   · Cada feature prende o apaga una clase en <body> (feature-qr,
//     feature-lpr, …). Es el mismo mecanismo que ya usaba el modo accesible
//     (body.a11y), así que no inventa un patrón nuevo. Todo el CSS y el JS de
//     lo nuevo se escribe SIEMPRE detrás de su clase y oculto por default:
//     prender y apagar es instantáneo y no depende de recargar.
//   · El estado vive en memoria y nada más. La premisa del proyecto es "se
//     abre con doble clic": si guardáramos en localStorage, el tótem podría
//     abrirse con features prendidas de una demo anterior y el presentador
//     no sabría por qué.
//   · Los toggles se sincronizan entre el tótem y la central por su propio
//     BroadcastChannel. Va aparte del canal 'aa-demo' a propósito: ese canal
//     imita los tópicos MQTT reales del producto, y esto no es un evento del
//     producto — es el control remoto de la presentación.
//   · El panel se abre con un gesto discreto (1,2 s sostenido en la esquina
//     superior izquierda) o con Ctrl+Alt+D. Nada visible en pantalla: si el
//     cliente ve un botón de "opciones", deja de mirar el producto.
//
// El CSS del panel se inyecta desde acá, no está en ui.css. También es
// deliberado: ui.css es la capa de PRODUCTO, y esto no es producto. El día
// que la demo se convierta en algo real, se borra este archivo y no queda
// CSS huérfano en la hoja de estilos buena.
//
// API: AAFeatures.on(id) / .set(id,bool) / .toggle(id) / .preset('simple')
//      .onChange(fn) / .addAction({grupo,label,run,activo}) / .abrir() / .cerrar()

(function () {

  /* ── Registro de features ─────────────────────────────────────────────
     `tier` separa lo que ya está incluido en la propuesta Simple (prendido
     por default) de lo que se muestra como salto Premium (apagado, se
     prende en vivo). Esa separación es el guión de la presentación. */
  var DEFS = [
    {
      id: 'triage', tier: 'simple', on: true,
      label: 'Bot de triage',
      desc: 'Hasta 5 preguntas con el FAQ real antes de escalar a un operador.',
    },
    {
      id: 'qr', tier: 'premium', on: false,
      label: 'Detección de QR',
      desc: 'Lee el ticket o el comprobante desde el parabrisas.',
    },
    {
      id: 'lpr', tier: 'premium', on: false,
      label: 'Detección de patente',
      desc: 'La cámara lee la patente al llegar a la barrera.',
    },
    {
      id: 'ada', tier: 'premium', on: false,
      label: 'Enganche con pago ADA',
      desc: 'Si la patente ya pagó por WhatsApp, la barrera abre sola.',
    },
    {
      // Arranca PRENDIDA, a diferencia del resto de las premium: desde que
      // las campañas se mudaron al atractor, este es el contenido del panel
      // central del reposo. Apagada, ese panel queda en marca sola — que
      // sigue siendo un estado válido para contar el salto Simple→Premium,
      // pero no puede ser el estado en que se abre la demo.
      id: 'ocupacion', tier: 'premium', on: true,
      label: 'Señalética de ocupación',
      desc: 'Lugares libres por nivel, en tiempo real, en el centro del reposo.',
    },
    {
      id: 'predict', tier: 'premium', on: false,
      label: 'Analítica predictiva',
      desc: 'Cruza horarios de vuelos con congestión para anticipar picos.',
    },
    {
      id: 'i18n', tier: 'premium', on: false,
      label: 'Multi-idioma',
      desc: 'Español, inglés y portugués en el tótem.',
    },
  ];

  var estado = {};
  var subs = [];
  var acciones = [];
  var bc = null;
  var eco = false;   // evita el rebote al aplicar un cambio que vino de la otra pestaña

  DEFS.forEach(function (d) { estado[d.id] = d.on; });

  try { bc = new BroadcastChannel('aa-demo-flags'); } catch (e) { bc = null; }

  function clase(id) { return 'feature-' + id; }

  function aplicar() {
    DEFS.forEach(function (d) {
      document.body.classList.toggle(clase(d.id), !!estado[d.id]);
    });
  }

  function avisar(id) {
    subs.forEach(function (fn) { try { fn(id, estado[id]); } catch (e) {} });
    render();
  }

  function set(id, val, local) {
    if (!(id in estado)) return;
    val = !!val;
    if (estado[id] === val) return;
    estado[id] = val;
    aplicar();
    avisar(id);
    if (bc && !local && !eco) bc.postMessage({ tipo: 'flag', id: id, val: val });
  }

  function toggle(id) { set(id, !estado[id]); }

  // Presets: el salto entero de una propuesta a la otra en un solo toque.
  function preset(nombre) {
    DEFS.forEach(function (d) {
      var val = nombre === 'premium' ? true : d.tier === 'simple';
      if (estado[d.id] !== val) {
        estado[d.id] = val;
        avisar(d.id);
      }
    });
    aplicar();
    if (bc && !eco) bc.postMessage({ tipo: 'preset', nombre: nombre });
  }

  // Adopta un estado completo sin volver a difundirlo: es lo que hace la
  // pestaña que se suma tarde.
  function adoptar(remoto) {
    Object.keys(remoto).forEach(function (id) {
      if (!(id in estado) || estado[id] === remoto[id]) return;
      estado[id] = remoto[id];
      avisar(id);
    });
    aplicar();
  }

  if (bc) {
    bc.onmessage = function (e) {
      var m = e.data || {};
      eco = true;
      if (m.tipo === 'flag') set(m.id, m.val, true);
      else if (m.tipo === 'preset') preset(m.nombre);
      // Saludo de una pestaña que recién abre: la que ya estaba le pasa su
      // estado. Sin esto, abrir la central después de haber prendido las
      // features premium en el tótem la mostraba en modo Simple, y en el
      // medio de una presentación eso parece un error del producto.
      else if (m.tipo === 'hola') bc.postMessage({ tipo: 'estado', estado: estado });
      else if (m.tipo === 'estado') adoptar(m.estado || {});
      eco = false;
    };
    bc.postMessage({ tipo: 'hola' });
  }

  /* ── Acciones de demostración ─────────────────────────────────────────
     Las registra cada página: el tótem sus simulaciones de llegada de auto,
     la central su sembrado de cola. Van en el panel porque un presentador no
     puede depender de que el timing salga bien en vivo. */
  function addAction(a) {
    acciones.push(a);
    render();
    return a;
  }

  /* ── Interfaz del panel ───────────────────────────────────────────────── */

  var CSS = [
    '.demo-hot{position:fixed;top:0;left:0;width:64px;height:64px;z-index:9998;cursor:pointer}',
    // Punto guía: aparece SÓLO con el mouse encima de la esquina. Invisible
    // mientras nadie la busca —o sea, invisible para el cliente y en
    // cualquier captura— pero encontrable para quien presenta. Sin esto el
    // panel era imposible de encontrar si no te acordabas del gesto.
    '.demo-hot::after{content:\'\';position:absolute;top:11px;left:11px;width:9px;height:9px;',
    '  border-radius:50%;background:#00A3B8;box-shadow:0 0 0 3px rgba(0,163,184,.25);',
    '  opacity:0;transition:opacity .2s ease}',
    '.demo-hot:hover::after{opacity:.9}',
    '.demo-panel{position:fixed;top:0;right:0;bottom:0;width:328px;z-index:9999;',
    '  background:#0B1119;color:#fff;font-family:\'Open Sans\',sans-serif;',
    '  border-left:1px solid rgba(255,255,255,.14);box-shadow:-18px 0 44px rgba(0,0,0,.5);',
    '  transform:translateX(100%);transition:transform .28s cubic-bezier(.22,.9,.28,1);',
    '  display:flex;flex-direction:column;overflow:hidden}',
    '.demo-panel.on{transform:none}',
    '.demo-head{padding:16px 18px 14px;border-bottom:1px solid rgba(255,255,255,.12);flex:0 0 auto}',
    '.demo-head strong{display:block;font-family:\'Kanit\',sans-serif;font-weight:600;font-size:15px;letter-spacing:-.01em}',
    '.demo-head span{display:block;font-size:11.5px;color:rgba(255,255,255,.52);margin-top:3px;line-height:1.4}',
    '.demo-x{position:absolute;top:13px;right:14px;background:rgba(255,255,255,.1);border:none;color:#fff;',
    '  width:26px;height:26px;border-radius:8px;cursor:pointer;font-size:15px;line-height:1}',
    '.demo-body{flex:1;overflow-y:auto;padding:14px 18px 22px}',
    '.demo-sec{font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;',
    '  color:#66C8D4;margin:16px 0 9px}',
    '.demo-sec:first-child{margin-top:0}',
    '.demo-presets{display:flex;gap:8px}',
    '.demo-presets button{flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);',
    '  color:#fff;font-family:\'Kanit\',sans-serif;font-weight:600;font-size:13px;padding:9px 0;',
    '  border-radius:10px;cursor:pointer}',
    '.demo-presets button:hover{background:rgba(0,163,184,.3);border-color:#00A3B8}',
    '.demo-row{display:flex;align-items:flex-start;gap:11px;width:100%;background:none;border:none;',
    '  color:#fff;text-align:left;padding:9px 0;cursor:pointer;font-family:inherit}',
    '.demo-row+.demo-row{border-top:1px solid rgba(255,255,255,.07)}',
    '.demo-sw{flex:0 0 auto;width:36px;height:21px;border-radius:99px;background:rgba(255,255,255,.18);',
    '  position:relative;margin-top:2px;transition:background .18s}',
    '.demo-sw::after{content:\'\';position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;',
    '  background:#fff;transition:transform .18s cubic-bezier(.22,.9,.28,1)}',
    '.demo-row[aria-pressed="true"] .demo-sw{background:#00A3B8}',
    '.demo-row[aria-pressed="true"] .demo-sw::after{transform:translateX(15px)}',
    '.demo-txt strong{display:block;font-size:13px;font-weight:700;line-height:1.25}',
    '.demo-txt span{display:block;font-size:11px;color:rgba(255,255,255,.5);line-height:1.4;margin-top:2px}',
    '.demo-act{display:block;width:100%;text-align:left;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);',
    '  color:#fff;font-family:inherit;font-size:12.5px;font-weight:600;padding:10px 12px;border-radius:10px;',
    '  cursor:pointer;margin-bottom:7px}',
    '.demo-act:hover{background:rgba(0,163,184,.26);border-color:#00A3B8}',
    '.demo-act.activo{background:rgba(148,204,120,.2);border-color:#94CC78}',
    '.demo-act.activo::after{content:\'  ·  activo\';color:#94CC78;font-size:11px}',
    '.demo-foot{flex:0 0 auto;padding:11px 18px 14px;border-top:1px solid rgba(255,255,255,.12);',
    '  font-size:10.5px;color:rgba(255,255,255,.4);line-height:1.5}',
    '.demo-off .demo-txt strong{color:rgba(255,255,255,.62)}',
  ].join('\n');

  var panel = null, cuerpo = null;

  function construir() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    // Zona sensible al gesto. Invisible y sin fondo: no se ve, no estorba, y
    // no intercepta nada más que el sostenido.
    var hot = document.createElement('div');
    hot.className = 'demo-hot';
    hot.setAttribute('aria-hidden', 'true');
    hot.title = 'Panel de demo · sostené acá, o F2';
    document.body.appendChild(hot);

    var t = null;
    hot.addEventListener('pointerdown', function () { t = setTimeout(abrir, 1200); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      hot.addEventListener(ev, function () { clearTimeout(t); });
    });

    panel = document.createElement('aside');
    panel.className = 'demo-panel';
    panel.setAttribute('aria-label', 'Panel de control de la demo');
    panel.innerHTML =
      '<div class="demo-head">' +
        '<strong>Panel de demo</strong>' +
        '<span>No es parte del producto. Prendé y apagá funciones en vivo.</span>' +
        '<button class="demo-x" aria-label="Cerrar panel">✕</button>' +
      '</div>' +
      '<div class="demo-body"></div>' +
      '<div class="demo-foot">Se abre con <b>F2</b>, con Ctrl+Alt+D, o sosteniendo 1,2 s la esquina superior izquierda. El estado no se guarda: al recargar vuelve a la propuesta Simple.</div>';
    document.body.appendChild(panel);
    cuerpo = panel.querySelector('.demo-body');
    panel.querySelector('.demo-x').addEventListener('click', cerrar);

    document.addEventListener('keydown', function (e) {
      // F2 además del acorde: en el medio de una presentación, con una mano
      // en el mouse, un acorde de tres teclas es justo lo que no se acuerda
      // nadie. F2 es seguro porque en estas pantallas no se escribe.
      var abre = e.key === 'F2' || (e.ctrlKey && e.altKey && (e.key === 'd' || e.key === 'D'));
      if (abre) { e.preventDefault(); panel.classList.contains('on') ? cerrar() : abrir(); }
      if (e.key === 'Escape' && panel.classList.contains('on')) cerrar();
    });

    render();
  }

  function fila(d) {
    var b = document.createElement('button');
    b.className = 'demo-row' + (estado[d.id] ? '' : ' demo-off');
    b.setAttribute('aria-pressed', estado[d.id] ? 'true' : 'false');
    b.innerHTML = '<span class="demo-sw"></span><span class="demo-txt"><strong>' + d.label +
      '</strong><span>' + d.desc + '</span></span>';
    b.addEventListener('click', function () { toggle(d.id); });
    return b;
  }

  function seccion(titulo) {
    var h = document.createElement('p');
    h.className = 'demo-sec';
    h.textContent = titulo;
    return h;
  }

  function render() {
    if (!cuerpo) return;
    cuerpo.innerHTML = '';

    cuerpo.appendChild(seccion('Propuesta'));
    var pr = document.createElement('div');
    pr.className = 'demo-presets';
    [['simple', 'Simple'], ['premium', 'Premium']].forEach(function (p) {
      var b = document.createElement('button');
      b.textContent = p[1];
      b.addEventListener('click', function () { preset(p[0]); });
      pr.appendChild(b);
    });
    cuerpo.appendChild(pr);

    cuerpo.appendChild(seccion('Base · propuesta Simple'));
    DEFS.filter(function (d) { return d.tier === 'simple'; }).forEach(function (d) { cuerpo.appendChild(fila(d)); });

    cuerpo.appendChild(seccion('Salto · propuesta Premium'));
    DEFS.filter(function (d) { return d.tier === 'premium'; }).forEach(function (d) { cuerpo.appendChild(fila(d)); });

    // Acciones agrupadas, en el orden en que las registró la página.
    var grupos = [];
    acciones.forEach(function (a) { if (grupos.indexOf(a.grupo) === -1) grupos.push(a.grupo); });
    grupos.forEach(function (g) {
      cuerpo.appendChild(seccion(g));
      acciones.filter(function (a) { return a.grupo === g; }).forEach(function (a) {
        var b = document.createElement('button');
        b.className = 'demo-act' + (a.activo && a.activo() ? ' activo' : '');
        b.textContent = a.label;
        b.addEventListener('click', function () { a.run(); render(); });
        cuerpo.appendChild(b);
      });
    });
  }

  function abrir() { if (panel) { panel.classList.add('on'); render(); } }
  function cerrar() { if (panel) panel.classList.remove('on'); }

  function init() {
    aplicar();
    construir();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.AAFeatures = {
    defs: DEFS,
    on: function (id) { return !!estado[id]; },
    set: set,
    toggle: toggle,
    preset: preset,
    onChange: function (fn) { subs.push(fn); },
    addAction: addAction,
    abrir: abrir,
    cerrar: cerrar,
  };
})();
