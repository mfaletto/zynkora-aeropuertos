// voice.js — motor de voz del tótem (Web Speech API nativa, sin dependencias).
//
// Port de zynkora-galicia/totem/voice-engine.js, adaptado al estilo var/function
// del resto de este repo. Diferencias respecto del original:
//
//   · Se descartaron listen() y matchFaq(): esta demo no usa micrófono. El mic
//     exige contexto seguro (HTTPS o localhost) y rompería el "se abre con
//     doble clic" que es la premisa de la demo.
//   · Se corrigió el manejo de voces. En Chrome getVoices() es asíncrono: la
//     primera llamada devuelve una lista vacía y se pierde la voz en español
//     (el tótem termina hablando con la voz por defecto, normalmente en inglés).
//     Acá se cachea el resultado y se escucha onvoiceschanged.
//
// API: AAVoice.speak(texto, opts) / .stop() / .onCaption(fn) / .chime()
//      .setEnabled(bool) / .isEnabled()

(function () {
  var captionSubs = [];
  var captionTimer = null;
  var voices = [];
  var enabled = false;

  // ── Voces ─────────────────────────────────────────────────────────────
  // getVoices() se puebla de forma asíncrona. Refrescamos en cuanto el
  // navegador avisa, y también una vez al arrancar por si ya estaban listas.
  function refreshVoices() {
    if (!window.speechSynthesis) return;
    voices = window.speechSynthesis.getVoices() || [];
  }
  if (window.speechSynthesis) {
    refreshVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  // `etiqueta` es un código completo tipo 'es-AR', 'en-US', 'pt-BR'. Se busca
  // primero la variante exacta y después cualquier voz del mismo idioma. El
  // parámetro existe por el multi-idioma del tótem: sin esto, el tótem leía
  // el inglés y el portugués con una voz española y no se entendía nada.
  function pickVoice(etiqueta) {
    if (!voices.length) refreshVoices();
    var full = (etiqueta || 'es-AR').toLowerCase();
    var corto = full.split('-')[0];
    var i, v;
    for (i = 0; i < voices.length; i++) {
      v = voices[i];
      if (v.lang && v.lang.toLowerCase().indexOf(full) === 0) return v;
    }
    for (i = 0; i < voices.length; i++) {
      v = voices[i];
      if (v.lang && v.lang.toLowerCase().indexOf(corto) === 0 &&
          v.name.toLowerCase().indexOf('female') !== -1) return v;
    }
    for (i = 0; i < voices.length; i++) {
      v = voices[i];
      if (v.lang && v.lang.toLowerCase().indexOf(corto) === 0) return v;
    }
    return null;
  }

  // ── Subtítulos ────────────────────────────────────────────────────────
  // Pub/sub. Se emiten SIEMPRE, aunque el navegador no tenga síntesis o la
  // voz falle: en un estacionamiento con eco y motores el subtítulo es lo
  // que realmente garantiza la comprensión.
  function onCaption(fn) {
    captionSubs.push(fn);
    return function () {
      captionSubs = captionSubs.filter(function (f) { return f !== fn; });
    };
  }
  function emitCaption(text) {
    captionSubs.forEach(function (fn) { try { fn(text); } catch (e) {} });
  }

  // ── Habla ─────────────────────────────────────────────────────────────
  function speak(text, opts) {
    if (!enabled || !text) return;
    opts = opts || {};

    emitCaption(text);
    clearTimeout(captionTimer);

    function clearCaption() { emitCaption(''); }

    if (!window.speechSynthesis) {
      // Sin síntesis dejamos el subtítulo en pantalla un tiempo proporcional
      // al largo del texto, para que se alcance a leer.
      captionTimer = setTimeout(clearCaption, 1800 + text.length * 55);
      if (opts.onEnd) setTimeout(opts.onEnd, 1800 + text.length * 55);
      return;
    }

    window.speechSynthesis.cancel();
    var utt = new SpeechSynthesisUtterance(text);
    // Si la página no pasa idioma, se usa el que tenga activo el tótem.
    utt.lang = opts.lang || (window.AAI18n ? window.AAI18n.voz() : 'es-AR');
    utt.rate = opts.rate || 0.95;
    utt.pitch = opts.pitch || 1.02;
    utt.volume = opts.volume === undefined ? 1 : opts.volume;

    var v = pickVoice(utt.lang);
    if (v) utt.voice = v;

    utt.onstart = function () {
      emitCaption(text);
      if (opts.onStart) opts.onStart();
    };
    utt.onend = function () {
      clearCaption();
      if (opts.onEnd) opts.onEnd();
    };
    // Red de seguridad: onend no siempre dispara (pestaña en segundo plano,
    // cancel() en el medio). Limpiamos el subtítulo igual.
    captionTimer = setTimeout(clearCaption, 2500 + text.length * 70);

    window.speechSynthesis.speak(utt);
  }

  function stop() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    clearTimeout(captionTimer);
    emitCaption('');
  }

  // ── Encendido / apagado ───────────────────────────────────────────────
  // El toque del usuario sobre el botón de accesibilidad es el gesto que los
  // navegadores exigen antes de dejar sonar la síntesis. Por eso el motor
  // arranca apagado y se habilita desde ese click, nunca solo.
  function setEnabled(on) {
    enabled = !!on;
    if (!enabled) stop();
  }
  function isEnabled() { return enabled; }

  // ── Chime ─────────────────────────────────────────────────────────────
  // Dos tonos ascendentes sintetizados con Web Audio, sin archivos externos
  // para que funcione sin red.
  function chime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var now = ctx.currentTime;
      [[880, 0], [1320, 0.13]].forEach(function (pair) {
        var freq = pair[0], t = pair[1];
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + t);
        gain.gain.exponentialRampToValueAtTime(0.28, now + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.12);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + 0.13);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 600);
    } catch (e) {}
  }

  window.AAVoice = {
    speak: speak,
    stop: stop,
    onCaption: onCaption,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    chime: chime,
    supported: !!window.speechSynthesis,
  };
})();
