// rtc.js — canal de voz REAL entre el tótem y la central.
//
// Hasta acá la llamada era puro dibujo: la onda se movía sola con números al
// azar y no había audio de ninguna clase. Esto la convierte en una llamada de
// verdad — micrófono real, audio real viajando entre las dos pestañas, y la
// onda dibujada con el espectro de lo que realmente está sonando.
//
// Cómo funciona, y por qué se puede hacer sin backend:
//
//   · WebRTC conecta dos pares directamente. Lo único que necesita de afuera
//     es un canal por donde ponerse de acuerdo (la "señalización"): quién
//     llama, con qué códecs, por qué ruta. Eso viaja por el mismo
//     BroadcastChannel que ya usa todo el proyecto, con tres eventos nuevos
//     (rtc_offer / rtc_answer / rtc_ice).
//   · Como las dos pestañas están en la misma máquina, los candidatos de red
//     son locales y no hace falta ningún servidor STUN ni TURN. En producción
//     esto es exactamente lo mismo con un servidor de señalización real —
//     MQTT, que es lo que ya corre en el stack de Galicia— y un TURN para
//     salir a internet. El código de acá no cambiaría.
//
// Requisito ineludible: **el micrófono exige contexto seguro**. Servida desde
// http://localhost funciona; abierta con doble clic (file://) el navegador la
// niega, porque el origen es opaco. En ese caso esto avisa 'sin-mic' y la
// llamada sigue siendo la simulada de antes, sin romper nada. Es el mismo
// límite que ya tenía la cámara del lector de patente.
//
// Sobre el eco: las dos pestañas capturan el MISMO micrófono y sacan por el
// MISMO parlante, así que sin ayuda esto sería un acople. Se piden
// echoCancellation, noiseSuppression y autoGainControl, que es lo que usa
// cualquier videollamada para el mismo problema. Aun así, para mostrarlo
// prolijo conviene auriculares de un lado — o silenciar uno de los dos, que
// ahora el botón de silencio hace de verdad.
//
// API: AARTC.iniciar(sessionId, rol) / .colgar() / .setMute(b) / .isMuted()
//      .onEstado(fn) / .espectro(n, remoto) / .disponible()

(function () {

  var pc = null;
  var streamLocal = null;
  var audioEl = null;
  var ctxAudio = null;
  var anaLocal = null, anaRemoto = null;
  var bufLocal = null, bufRemoto = null;
  var sesion = null, rolActual = null;
  var muteado = false;
  var subs = [];
  var pendientes = [];   // candidatos ICE que llegan antes de la descripción remota
  var ofertaPendiente = null;   // oferta que llega antes de que exista el pc (ver abajo)

  function estado(e) {
    subs.forEach(function (fn) { try { fn(e); } catch (err) {} });
  }

  function disponible() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection);
  }

  function elementoAudio() {
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', '');
      audioEl.style.display = 'none';
      document.body.appendChild(audioEl);
    }
    return audioEl;
  }

  // Analizador de espectro. Es lo que hace que la onda de la pantalla sea el
  // dibujo de una voz real y no una animación decorativa.
  function analizador(stream) {
    try {
      if (!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
      if (ctxAudio.state === 'suspended') ctxAudio.resume();
      var src = ctxAudio.createMediaStreamSource(stream);
      var an = ctxAudio.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.72;
      src.connect(an);
      return an;
    } catch (e) { return null; }
  }

  // Devuelve `n` valores de 0 a 1 con la forma del espectro. `remoto` elige
  // de qué punta: la central dibuja lo que le llega, el tótem también.
  function espectro(n, remoto) {
    var an = remoto ? anaRemoto : anaLocal;
    var buf = remoto ? bufRemoto : bufLocal;
    if (!an) return null;
    if (!buf || buf.length !== an.frequencyBinCount) {
      buf = new Uint8Array(an.frequencyBinCount);
      if (remoto) bufRemoto = buf; else bufLocal = buf;
    }
    an.getByteFrequencyData(buf);
    var out = [];
    // Se usa sólo la mitad baja del espectro: arriba de ~5 kHz la voz no tiene
    // energía y las barras quedarían siempre planas.
    var util = Math.floor(buf.length * 0.55);
    for (var i = 0; i < n; i++) {
      var desde = Math.floor(i * util / n);
      var hasta = Math.max(desde + 1, Math.floor((i + 1) * util / n));
      var suma = 0;
      for (var k = desde; k < hasta; k++) suma += buf[k];
      out.push(Math.min(1, (suma / (hasta - desde)) / 190));
    }
    return out;
  }

  function conectarPar() {
    // Sin iceServers: las dos pestañas están en la misma máquina —o en dos
    // máquinas de la misma red local, que es el caso de `demo-server.js`—, así
    // que los candidatos de host alcanzan y sobran. `AA_ICE_SERVERS` es la
    // puerta para el día que las dos puntas no compartan red: se define el
    // global antes de cargar este archivo y acá no se toca nada.
    pc = new RTCPeerConnection({ iceServers: window.AA_ICE_SERVERS || [] });

    pc.onicecandidate = function (e) {
      if (e.candidate) {
        AAChannel.emit('rtc_ice', { sessionId: sesion, rol: rolActual, candidate: e.candidate.toJSON() });
      }
    };
    pc.ontrack = function (e) {
      var stream = e.streams[0];
      elementoAudio().srcObject = stream;
      // El analizador remoto necesita que el audio esté efectivamente
      // fluyendo, o sea reproduciéndose en el elemento de arriba.
      anaRemoto = analizador(stream);
      estado('en-linea');
    };
    pc.onconnectionstatechange = function () {
      if (!pc) return;
      if (pc.connectionState === 'connected') estado('en-linea');
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') estado('cortado');
    };
    return pc;
  }

  function pedirMicrofono() {
    estado('pidiendo-mic');
    return navigator.mediaDevices.getUserMedia({
      // Las tres son las que evitan que la demo se convierta en un acople:
      // las dos pestañas comparten micrófono y parlante.
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    }).then(function (s) {
      streamLocal = s;
      anaLocal = analizador(s);
      aplicarMute();
      return s;
    });
  }

  /* `rol` decide quién ofrece: la central llama y el tótem atiende, que es el
     orden real de la interacción (el operador toma el caso). */
  function iniciar(sessionId, rol) {
    colgar(true);
    sesion = sessionId;
    rolActual = rol;

    if (!disponible()) { estado('sin-mic'); return; }

    pedirMicrofono().then(function (s) {
      conectarPar();
      s.getTracks().forEach(function (t) { pc.addTrack(t, s); });
      if (rol !== 'central') {
        estado('conectando');
        // Con las dos puntas en máquinas distintas, la oferta de la central
        // llega mientras acá todavía está abierto el cartel de permiso del
        // micrófono: para cuando la persona toca "Permitir", la oferta ya
        // pasó. Por eso se guarda y se contesta acá, que es el primer momento
        // en que hay con qué contestarla.
        if (ofertaPendiente) { var o = ofertaPendiente; ofertaPendiente = null; responderOferta(o); }
        return;
      }
      estado('conectando');
      return pc.createOffer().then(function (offer) {
        return pc.setLocalDescription(offer);
      }).then(function () {
        AAChannel.emit('rtc_offer', { sessionId: sesion, sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      });
    }).catch(function () {
      // Permiso denegado, sin micrófono, o file:// sin contexto seguro.
      estado('sin-mic');
    });
  }

  function vaciarPendientes() {
    pendientes.forEach(function (c) {
      try { pc.addIceCandidate(new RTCIceCandidate(c)); } catch (e) {}
    });
    pendientes = [];
  }

  function colgar(silencioso) {
    pendientes = [];
    ofertaPendiente = null;
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    if (streamLocal) {
      streamLocal.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      streamLocal = null;
    }
    if (audioEl) audioEl.srcObject = null;
    anaLocal = anaRemoto = null;
    bufLocal = bufRemoto = null;
    sesion = null; rolActual = null; muteado = false;
    if (!silencioso) estado('cerrado');
  }

  function aplicarMute() {
    if (!streamLocal) return;
    streamLocal.getAudioTracks().forEach(function (t) { t.enabled = !muteado; });
  }
  function setMute(v) { muteado = !!v; aplicarMute(); return muteado; }

  /* ── Señalización ─────────────────────────────────────────────────────
     Va por el mismo bus que el resto del proyecto. En producción esto es
     MQTT y el código no cambia; sólo cambia por dónde viajan estos tres
     mensajes. */
  AAChannel.on('rtc_offer', function (p) {
    // Sólo contesta el tótem, y sólo si es su sesión.
    if (rolActual !== 'totem' || p.sessionId !== sesion) return;
    // Todavía no hay `pc`: el micrófono de este lado no se resolvió. Guardar y
    // no descartar — descartarla dejaba la llamada muerta sin ningún síntoma,
    // porque nadie reintenta una oferta perdida.
    if (!pc) { ofertaPendiente = p; return; }
    responderOferta(p);
  });

  function responderOferta(p) {
    pc.setRemoteDescription(new RTCSessionDescription(p.sdp))
      .then(function () {
        vaciarPendientes();
        return pc.createAnswer();
      })
      .then(function (ans) { return pc.setLocalDescription(ans); })
      .then(function () {
        AAChannel.emit('rtc_answer', { sessionId: sesion, sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      })
      .catch(function () { estado('cortado'); });
  }

  AAChannel.on('rtc_answer', function (p) {
    if (rolActual !== 'central' || p.sessionId !== sesion || !pc) return;
    pc.setRemoteDescription(new RTCSessionDescription(p.sdp))
      .then(vaciarPendientes)
      .catch(function () { estado('cortado'); });
  });

  AAChannel.on('rtc_ice', function (p) {
    if (p.sessionId !== sesion || p.rol === rolActual) return;
    // Un candidato puede llegar antes que la descripción remota —o antes que
    // el `pc`, que es el mismo problema un escalón más temprano—. Si se agrega
    // en ese momento el navegador lo rechaza y se pierde una ruta, así que se
    // guarda y se aplica cuando hay dónde.
    if (!pc || !pc.remoteDescription || !pc.remoteDescription.type) { pendientes.push(p.candidate); return; }
    try { pc.addIceCandidate(new RTCIceCandidate(p.candidate)); } catch (e) {}
  });

  window.AARTC = {
    iniciar: iniciar,
    colgar: colgar,
    setMute: setMute,
    isMuted: function () { return muteado; },
    onEstado: function (fn) { subs.push(fn); },
    espectro: espectro,
    disponible: disponible,
    activo: function () { return !!pc; },
  };
})();
