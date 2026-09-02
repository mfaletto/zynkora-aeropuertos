// ticket.js — el ticket del auto que está en la barrera, mockeado.
//
// Modelado sobre el ticket físico real que se relevó (Aeropuerto de Córdoba,
// sistema de EC Parking): número de ticket, patente, fecha y hora de ingreso,
// y un QR que lleva al bot de WhatsApp de Aeropuertos Argentina.
//
// Por qué existe este archivo y no está adentro del tótem: lo usan tres cosas
// distintas — el bot de triage (para contestar con datos del ticket), el
// lector de QR y el de patente (que lo "leen"), y la central (que muestra el
// contexto del caso cuando le llega escalado). Tenerlo suelto evita tres
// copias del mismo dato inventado.
//
// Nada de esto pega contra un backend: es la misma filosofía que el resto de
// la demo (voz mockeada, cámara mockeada). Lo que sí es real es la FORMA de
// los datos, para que el día que haya integración se reemplace la fuente y no
// el resto del código.
//
// API: AATicket.actual() / .tarifa() / .pago() / .escenario(nombre) / .patente()
//      AATicket.telepase()

(function () {

  // La patente sale del formato argentino nuevo (AA123AA). Es inventada a
  // propósito: no usamos una patente real de nadie.
  var PATENTE = 'AB 472 KL';

  // Ingreso: se calcula hacia atrás desde ahora, así el ticket siempre tiene
  // una antigüedad creíble por más que la demo se abra cualquier día.
  var HORAS_ADENTRO = 3.4;

  // El escenario es lo que el presentador cambia en vivo desde el panel de
  // demo. Es toda la historia de la propuesta premium en un solo switch:
  //   'ada'      → el auto ya pagó por WhatsApp. La barrera abre sola.
  //   'impago'   → nunca pagó. Es el caso que hoy arma la cola.
  //   'vencido'  → generó el link de Mercado Pago pero venció antes de llegar
  //                a la barrera. Es el caso que ADA sola no resuelve, y el
  //                que justifica que el tótem exista.
  var escenario = 'impago';

  function ingreso() {
    return new Date(Date.now() - HORAS_ADENTRO * 3600 * 1000);
  }

  function nroTicket() {
    // Formato del ticket físico relevado: bloque numérico largo, sin guiones.
    var d = ingreso();
    return '0' + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) +
           ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2) + '47';
  }

  function actual() {
    return {
      nro: nroTicket(),
      patente: PATENTE,
      ingreso: ingreso(),
      nivel: 'Nivel 2',
      sector: 'E2',
      escenario: escenario,
    };
  }

  // Tarifa. Los minutos y el descuento salen de datos oficiales
  // (AAFaq.tarifas); el valor de la hora es de demostración y está anotado
  // como tal en faq.js.
  function tarifa() {
    var t = window.AAFaq ? window.AAFaq.tarifas : { horaDemo: 3200, descuento: .25, fraccionMin: 30, cortesiaMin: 15 };
    var min = Math.round((Date.now() - ingreso().getTime()) / 60000);
    if (min <= t.cortesiaMin) return { minutos: min, monto: 0, conDescuento: 0, descuento: t.descuento };
    // Primera hora completa + fracciones de 30 minutos.
    var monto = t.horaDemo;
    if (min > 60) monto += Math.ceil((min - 60) / t.fraccionMin) * (t.horaDemo / 2);
    return {
      minutos: min,
      monto: monto,
      conDescuento: Math.round(monto * (1 - t.descuento)),
      descuento: t.descuento,
    };
  }

  // Consulta de pago asociado a la patente. Es el enganche con ADA: en
  // producción esto sería una consulta al sistema de cobro; acá devuelve lo
  // que diga el escenario activo.
  function pago() {
    var tar = tarifa();
    if (escenario === 'ada') {
      return {
        estado: 'pagado',
        medio: 'WhatsApp · ADA',
        monto: tar.conDescuento,
        ts: new Date(Date.now() - 6 * 60 * 1000),
        detalle: 'Pago confirmado por Mercado Pago',
      };
    }
    if (escenario === 'vencido') {
      return {
        estado: 'vencido',
        medio: 'WhatsApp · ADA',
        monto: tar.conDescuento,
        ts: new Date(Date.now() - 22 * 60 * 1000),
        detalle: 'El link de pago venció antes de la salida',
      };
    }
    return { estado: 'impago', medio: null, monto: tar.monto, ts: null, detalle: 'Sin pago registrado' };
  }

  /* Adhesión de TelePASE asociada a la patente. En producción esto es una
     consulta al sistema de peaje; acá es un mock, igual que el pago.

     Existe porque la resolución automática de TelePASE decía "ya lo validé"
     sin mostrar contra qué había mirado, y eso en una demostración se lee
     como magia. Con estos campos el bot puede enseñar la consulta: qué
     dato usó, qué sistema respondió y cuál de los tres controles falló. */
  function telepase() {
    return {
      dispositivo: 'TAG 6042-1187',
      patente: PATENTE,
      adhesion: 'activa',
      // El TAG no contesta en el carril y el pago quedó sin validar: es
      // exactamente el caso que el tótem resuelve sin operador.
      lectura: 'sin-respuesta',
      pagoSalida: 'pendiente',
      consultadoA: 'Sistema de peaje · TelePASE',
    };
  }

  function setEscenario(nombre) {
    if (['ada', 'impago', 'vencido'].indexOf(nombre) === -1) return escenario;
    escenario = nombre;
    return escenario;
  }

  function hora(d) {
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function pesos(n) {
    return '$ ' + n.toLocaleString('es-AR');
  }

  window.AATicket = {
    actual: actual,
    tarifa: tarifa,
    pago: pago,
    patente: function () { return PATENTE; },
    telepase: telepase,
    escenario: setEscenario,
    escenarioActual: function () { return escenario; },
    hora: hora,
    pesos: pesos,
  };
})();
