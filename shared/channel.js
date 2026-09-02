// channel.js — simula el bus de eventos tótem↔central (en Galicia, esto es
// MQTT real; acá, para la demo, es BroadcastChannel nativo del navegador,
// que conecta pestañas/ventanas del mismo origen sin ningún backend).
//
// Eventos:
//   assist_request  { sessionId, ubicacion, motivo, timestamp }  tótem → central
//   assist_accept   { sessionId, operador }                       central → tótem
//   assist_close    { sessionId, causa, resolucion }               central → tótem
//   assist_cancel   { sessionId, motivo }                          tótem → central
//   panic           { sessionId, ubicacion, timestamp }            tótem → central
//
// Y tres de señalización del canal de voz (shared/rtc.js). No son eventos de
// negocio: son lo que WebRTC necesita para que las dos puntas se pongan de
// acuerdo antes de hablar. Viajan por acá porque en producción también viajan
// por el bus de mensajería — es el rol que cumple un servidor de señalización.
//
//   rtc_offer       { sessionId, sdp }                  central → tótem
//   rtc_answer      { sessionId, sdp }                  tótem → central
//   rtc_ice         { sessionId, rol, candidate }       en las dos direcciones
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
