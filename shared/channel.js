// channel.js — simula el bus de eventos tótem↔central (en Galicia, esto es
// MQTT real; acá, para la demo, es BroadcastChannel nativo del navegador,
// que conecta pestañas/ventanas del mismo origen sin ningún backend).
//
// Eventos:
//   assist_request  { sessionId, ubicacion, motivo, timestamp }  tótem → central
//   assist_accept   { sessionId, operador }                       central → tótem
//   assist_close    { sessionId, causa, resolucion }               central → tótem
//   panic           { sessionId, ubicacion, timestamp }            tótem → central
//
(function () {
  var bc = new BroadcastChannel('aa-demo');
  var handlers = {};

  function on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); }
  function emit(type, payload) {
    var msg = { type: type, payload: payload, ts: Date.now() };
    bc.postMessage(msg);
    // el propio emisor también recibe sus eventos localmente (BroadcastChannel
    // no se autoentrega) — útil para logs/depuración en ambos lados.
    dispatch(msg);
  }
  function dispatch(msg) { (handlers[msg.type] || []).forEach(function (fn) { fn(msg.payload); }); }
  bc.onmessage = function (e) { dispatch(e.data); };

  function newSessionId() { return 'SES-' + Date.now().toString(36).toUpperCase(); }

  window.AAChannel = { on: on, emit: emit, newSessionId: newSessionId };
})();
