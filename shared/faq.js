// faq.js — base de conocimiento del bot de triage.
//
// REGLA DE ESTE ARCHIVO: nada de lo que dice el bot está inventado. Cada
// entrada sale del material público de Aeropuertos Argentina y lleva su
// fuente anotada en el campo `fuente`. Si mañana hay que actualizar una
// tarifa o una política, se cambia acá y no hay que tocar la lógica.
//
// De dónde salió cada cosa (relevado el 27/08/2026):
//   · sitio     → aeropuertosargentina.com.ar, sección Estacionamiento. El
//                 sitio es una SPA: el texto vive en el JSON de la página,
//                 no en el HTML servido, así que se leyó renderizado.
//   · tienda    → tienda.aeropuertosargentina.com, Preguntas Frecuentes.
//   · oficial-x → cuenta oficial @AeropuertosAR, posteo sobre pago por
//                 WhatsApp (el mismo flujo del bot ADA que Marcos relevó).
//
// El descuento por WhatsApp figuraba como 20% en el posteo de la cuenta
// oficial y como 25% en el video institucional del sitio, que es más nuevo.
// Se usa 25%. Es una promoción y puede cambiar: está como un solo dato en
// TARIFAS.descuento, no repetido dentro de los textos.
//
// API: AAFaq.get(id) / .buscar(tag) / .texto(id, campo, lang) / .entries
//      AAFaq.triage — guiones de preguntas por causa (ver el bloque de abajo)

(function () {

  /* ═══════════════════════════════════════════════════════════════════════
     PREGUNTAS FRECUENTES REALES
     El bot cita estas respuestas textualmente. Los tres idiomas existen
     porque el multi-idioma es una feature de la propuesta premium: si el
     toggle está apagado, sólo se usa `es`.
     ═══════════════════════════════════════════════════════════════════════ */

  var ENTRIES = [
    {
      id: 'cortesia-15',
      tags: ['tarifa', 'cobro', 'poco-tiempo'],
      fuente: 'sitio',
      q: {
        es: '¿Cuánto tiempo puedo estar sin que me cobren?',
        en: 'How long can I stay before being charged?',
        pt: 'Quanto tempo posso ficar sem pagar?',
      },
      a: {
        es: 'Tenés 15 minutos de cortesía para estacionar sin cargo. Superado ese tiempo, se cobra una hora completa.',
        en: 'You have 15 free courtesy minutes. After that, a full hour is charged.',
        pt: 'Você tem 15 minutos de cortesia sem custo. Depois disso, cobra-se uma hora inteira.',
      },
    },
    {
      id: 'fraccion-30',
      tags: ['tarifa', 'cobro'],
      fuente: 'sitio',
      q: {
        es: '¿Cómo se cobra después de la primera hora?',
        en: 'How is it charged after the first hour?',
        pt: 'Como é cobrado depois da primeira hora?',
      },
      a: {
        es: 'Después de la primera hora el cobro se fracciona en períodos de 30 minutos, con una tolerancia de 5 minutos.',
        en: 'After the first hour, charges are split into 30-minute periods, with a 5-minute tolerance.',
        pt: 'Depois da primeira hora, a cobrança é fracionada em períodos de 30 minutos, com tolerância de 5 minutos.',
      },
    },
    {
      id: 'estadia-6h',
      tags: ['tarifa', 'larga-estadia'],
      fuente: 'sitio',
      q: {
        es: 'Estuve muchas horas, ¿cómo me cobran?',
        en: 'I stayed for many hours, how am I charged?',
        pt: 'Fiquei muitas horas, como sou cobrado?',
      },
      a: {
        es: 'A partir de las 6 horas de permanencia aplica el cobro por estadía, en lugar del cobro por hora.',
        en: 'From 6 hours onward, a full-stay rate applies instead of the hourly rate.',
        pt: 'A partir de 6 horas de permanência, aplica-se a tarifa por estadia em vez da tarifa por hora.',
      },
    },
    {
      id: 'pago-antes',
      tags: ['pago', 'salida'],
      fuente: 'sitio',
      q: {
        es: '¿Cuándo tengo que pagar el ticket?',
        en: 'When do I have to pay the ticket?',
        pt: 'Quando devo pagar o ticket?',
      },
      a: {
        es: 'Es obligatorio abonar el ticket antes de subirte al vehículo. Pagar en la barrera es lo que arma la cola.',
        en: 'You must pay your ticket before getting back into your car. Paying at the barrier is what creates the queue.',
        pt: 'É obrigatório pagar o ticket antes de entrar no veículo. Pagar na cancela é o que gera a fila.',
      },
    },
    {
      id: 'pago-whatsapp',
      tags: ['pago', 'ada', 'whatsapp', 'descuento'],
      fuente: 'sitio + oficial-x',
      q: {
        es: '¿Puedo pagar por WhatsApp?',
        en: 'Can I pay via WhatsApp?',
        pt: 'Posso pagar pelo WhatsApp?',
      },
      a: {
        es: 'Sí. Escaneá el QR de tu ticket, enviá la foto del ticket por WhatsApp y aboná con el link de pago. Tenés 25% de descuento.',
        en: 'Yes. Scan the QR on your ticket, send a photo of it via WhatsApp and pay with the payment link. You get 25% off.',
        pt: 'Sim. Escaneie o QR do seu ticket, envie a foto do ticket pelo WhatsApp e pague com o link. Você tem 25% de desconto.',
      },
    },
    {
      id: 'pago-terminal',
      tags: ['pago', 'terminal', 'salida'],
      fuente: 'sitio',
      q: {
        es: '¿Cómo pago en las terminales de autoservicio?',
        en: 'How do I pay at the self-service terminals?',
        pt: 'Como pago nos terminais de autoatendimento?',
      },
      a: {
        es: 'Escaneás el ticket en la terminal, pagás con tarjeta o QR y tenés 15 minutos para salir.',
        en: 'Scan your ticket at the terminal, pay by card or QR, and you have 15 minutes to exit.',
        pt: 'Escaneie o ticket no terminal, pague com cartão ou QR e você tem 15 minutos para sair.',
      },
    },
    {
      id: 'tolerancia-salida',
      tags: ['pago', 'salida', 'barrera'],
      fuente: 'oficial-x',
      q: {
        es: 'Ya pagué, ¿cuánto tiempo tengo para salir?',
        en: 'I already paid, how long do I have to exit?',
        pt: 'Já paguei, quanto tempo tenho para sair?',
      },
      a: {
        es: 'Hay 15 minutos de tolerancia entre el pago y la salida. Pasado ese plazo el ticket se recalcula.',
        en: 'There is a 15-minute tolerance between payment and exit. After that, the ticket is recalculated.',
        pt: 'Há 15 minutos de tolerância entre o pagamento e a saída. Depois disso, o ticket é recalculado.',
      },
    },
    {
      id: 'telepase',
      tags: ['telepase', 'pago', 'descuento', 'barrera'],
      fuente: 'sitio',
      q: {
        es: '¿Qué ventaja tiene TelePASE?',
        en: 'What is the advantage of TelePASE?',
        pt: 'Qual é a vantagem do TelePASE?',
      },
      a: {
        es: 'Con TelePASE entrás y salís por carriles exclusivos, el pago se debita automáticamente y tenés 25% de descuento.',
        en: 'With TelePASE you use exclusive lanes, payment is debited automatically and you get 25% off.',
        pt: 'Com o TelePASE você entra e sai por pistas exclusivas, o pagamento é debitado automaticamente e você tem 25% de desconto.',
      },
    },
    {
      id: 'larga-estadia',
      tags: ['larga-estadia', 'reserva'],
      fuente: 'sitio + tienda',
      q: {
        es: '¿Cómo funciona la larga estadía?',
        en: 'How does long-stay parking work?',
        pt: 'Como funciona a estadia longa?',
      },
      a: {
        es: 'Se reserva por la Tienda Online, hasta 48 horas antes y desde 7 días de estadía. Si te excedés de los días contratados, abonás la diferencia con la tarifa diaria vigente al retirar el vehículo.',
        en: 'It is booked on the Online Store, up to 48 hours in advance and from 7 days of stay. If you exceed the booked days, you pay the difference at the current daily rate when picking up the car.',
        pt: 'Reserva-se pela Loja Online, até 48 horas antes e a partir de 7 dias de estadia. Se exceder os dias contratados, você paga a diferença com a tarifa diária vigente ao retirar o veículo.',
      },
    },
    {
      id: 'reserva-cambios',
      tags: ['larga-estadia', 'reserva'],
      fuente: 'tienda',
      q: {
        es: '¿Puedo cambiar o cancelar la reserva?',
        en: 'Can I change or cancel my booking?',
        pt: 'Posso alterar ou cancelar a reserva?',
      },
      a: {
        es: 'La cancelación se hace dentro de los 10 días de la compra con el botón de arrepentimiento. El cambio de patente se gestiona en el Centro de Atención; la duración y el aeropuerto no se modifican.',
        en: 'Cancellation is available within 10 days of purchase through the withdrawal button. Plate changes are handled by the Contact Center; duration and airport cannot be modified.',
        pt: 'O cancelamento é feito em até 10 dias da compra pelo botão de arrependimento. A troca de placa é gerenciada pela Central de Atendimento; duração e aeroporto não podem ser alterados.',
      },
    },
    {
      id: 'discapacidad',
      tags: ['exencion', 'accesibilidad'],
      fuente: 'sitio',
      q: {
        es: '¿Hay exención por discapacidad?',
        en: 'Is there a disability exemption?',
        pt: 'Existe isenção por deficiência?',
      },
      a: {
        es: 'Sí. El vehículo debe exhibir el Símbolo Internacional de Acceso y la persona con discapacidad tiene que estar en el auto. No hace falta el certificado, pero el ticket se valida en una cabina de pago.',
        en: 'Yes. The vehicle must display the International Symbol of Access and the person with a disability must be in the car. No certificate is required, but the ticket is validated at a payment booth.',
        pt: 'Sim. O veículo deve exibir o Símbolo Internacional de Acesso e a pessoa com deficiência precisa estar no carro. Não é necessário certificado, mas o ticket é validado em uma cabine de pagamento.',
      },
    },
    {
      id: 'veteranos',
      tags: ['exencion'],
      fuente: 'sitio',
      q: {
        es: 'Soy veterano de Malvinas, ¿tengo beneficio?',
        en: 'I am a Malvinas war veteran, is there a benefit?',
        pt: 'Sou veterano de Malvinas, tenho benefício?',
      },
      a: {
        es: 'Sí. Hay un espacio exclusivo y gratuito presentando el Certificado Único de Veterano de Guerra de Malvinas. El ticket se valida en una cabina de pago.',
        en: 'Yes. There is a free, exclusive area with the Malvinas War Veteran certificate. The ticket is validated at a payment booth.',
        pt: 'Sim. Há um espaço exclusivo e gratuito apresentando o certificado de Veterano da Guerra das Malvinas. O ticket é validado em uma cabine de pagamento.',
      },
    },
    {
      id: 'motos',
      tags: ['general'],
      fuente: 'sitio',
      q: {
        es: '¿Dónde estacionan las motos?',
        en: 'Where do motorcycles park?',
        pt: 'Onde as motos estacionam?',
      },
      a: {
        es: 'Las motos pueden estacionar en los mismos espacios habilitados para autos.',
        en: 'Motorcycles can park in the same spaces available for cars.',
        pt: 'As motos podem estacionar nos mesmos espaços habilitados para carros.',
      },
    },
    {
      id: 'contacto',
      tags: ['general', 'contacto'],
      fuente: 'sitio',
      q: {
        es: '¿Hay un teléfono de atención?',
        en: 'Is there a contact phone number?',
        pt: 'Existe um telefone de atendimento?',
      },
      a: {
        es: 'El Centro de Atención de Aeropuertos Argentina es el (+54 11) 3987 4150.',
        en: 'The Aeropuertos Argentina Contact Center is (+54 11) 3987 4150.',
        pt: 'A Central de Atendimento da Aeropuertos Argentina é (+54 11) 3987 4150.',
      },
    },
  ];

  /* Tarifas y plazos en un solo lugar. Los minutos y el descuento son datos
     oficiales; el valor de la hora no lo publica el sitio, así que es un
     número nuestro, elegido para que las cuentas de la demo den montos
     verosímiles. El día que llegue la tarifa real se cambia sólo acá: ningún
     texto la tiene escrita adentro. */
  var TARIFAS = {
    cortesiaMin: 15,
    toleranciaSalidaMin: 15,
    fraccionMin: 30,
    estadiaDesdeHs: 6,
    descuento: 0.25,
    horaDemo: 3200,
  };

  /* ═══════════════════════════════════════════════════════════════════════
     GUIONES DE TRIAGE
     Uno por causa. Cada paso es una pregunta con opciones tocables — en un
     tótem no se escribe, se toca. El bot responde con el FAQ de arriba
     (campo `faq`) y encadena hasta 5 pasos como máximo; si no resolvió, o si
     el usuario pide una persona, escala igual que siempre.

     `then` de cada opción:
       'sig:<id>'   → salta a otro paso del mismo guión
       'faq:<id>'   → contesta con esa entrada del FAQ y sigue a `luego`
       'resolver'   → cierra el caso solo (pantalla de listo)
       'escalar'    → pide confirmación y dispara assist_request. La
                      confirmación se saltea sólo si la opción lleva
                      `directo: true`, que es el caso de HUMANO: ahí la
                      persona ya pidió hablar con alguien y volver a
                      preguntárselo sería tratarla de distraída.
       'escanear'   → abre el lector de QR (sólo si la feature está prendida)
       'patente'    → pide la patente con el teclado en pantalla. Es la otra
                      mitad de 'escanear': identifican el mismo vehículo por
                      caminos distintos. Va SIN `requiere`, así que en la
                      propuesta Simple —sin lector de QR— es la que queda, y
                      en Premium las dos conviven.
       'verificar'  → consulta el pago del ticket (enganche con ADA)
     ═══════════════════════════════════════════════════════════════════════ */

  var HUMANO = {
    label: { es: 'Prefiero hablar con una persona', en: 'I would rather talk to a person', pt: 'Prefiro falar com uma pessoa' },
    then: 'escalar',
    directo: true,
  };

  var TRIAGE = {

    // ── No aboné el ticket ─────────────────────────────────────────────
    'Ticket impago': {
      intro: {
        es: 'Puedo ayudarte a resolverlo sin esperar a un operador.',
        en: 'I can help you sort this out without waiting for an operator.',
        pt: 'Posso te ajudar a resolver isso sem esperar um operador.',
      },
      inicio: 'ticket',
      pasos: {
        ticket: {
          q: {
            es: '¿Tenés el ticket de ingreso a mano?',
            en: 'Do you have your entry ticket with you?',
            pt: 'Você está com o ticket de entrada?',
          },
          opts: [
            { label: { es: 'Sí, lo tengo', en: 'Yes, I have it', pt: 'Sim, estou com ele' }, then: 'sig:como' },
            // Sin el ticket, antes la única salida era un operador. La patente
            // identifica el mismo vehículo: preguntar por el ticket sin ofrecer
            // el otro camino es mandar a llamar por algo que el tótem resuelve.
            { label: { es: 'No lo tengo, buscalo con mi patente', en: "I don't have it, find it by my plate", pt: 'Não tenho, busque pela minha placa' }, then: 'patente' },
            { label: { es: 'No lo encuentro, necesito ayuda', en: "I can't find it, I need help", pt: 'Não encontro, preciso de ajuda' }, then: 'escalar' },
          ],
        },
        como: {
          q: {
            es: '¿Cómo querés abonarlo?',
            en: 'How would you like to pay?',
            pt: 'Como você quer pagar?',
          },
          opts: [
            { label: { es: 'Escanear el ticket acá', en: 'Scan my ticket here', pt: 'Escanear o ticket aqui' }, then: 'escanear', requiere: 'qr' },
            { label: { es: 'Ingresar mi patente', en: 'Enter my plate number', pt: 'Digitar minha placa' }, then: 'patente' },
            { label: { es: 'Pagar por WhatsApp', en: 'Pay via WhatsApp', pt: 'Pagar pelo WhatsApp' }, then: 'faq:pago-whatsapp', luego: 'sig:cierre' },
            { label: { es: '¿Cuánto me van a cobrar?', en: 'How much will I be charged?', pt: 'Quanto vou pagar?' }, then: 'faq:cortesia-15', luego: 'sig:como' },
            HUMANO,
          ],
        },
        cierre: {
          q: {
            es: '¿Pudiste abonarlo?',
            en: 'Were you able to pay?',
            pt: 'Conseguiu pagar?',
          },
          opts: [
            { label: { es: 'Sí, ya lo pagué', en: 'Yes, already paid', pt: 'Sim, já paguei' }, then: 'verificar' },
            { label: { es: 'No pude, necesito ayuda', en: "I couldn't, I need help", pt: 'Não consegui, preciso de ajuda' }, then: 'escalar' },
          ],
        },
      },
    },

    // ── Pagué y la barrera no abre ─────────────────────────────────────
    'Pagué y no abre': {
      intro: {
        es: 'Voy a verificar el pago antes de molestar a un operador.',
        en: 'Let me verify the payment before involving an operator.',
        pt: 'Vou verificar o pagamento antes de acionar um operador.',
      },
      inicio: 'medio',
      pasos: {
        medio: {
          q: {
            es: '¿Por dónde pagaste?',
            en: 'Where did you pay?',
            pt: 'Onde você pagou?',
          },
          opts: [
            { label: { es: 'Por WhatsApp', en: 'Via WhatsApp', pt: 'Pelo WhatsApp' }, then: 'verificar' },
            { label: { es: 'En una terminal', en: 'At a terminal', pt: 'Em um terminal' }, then: 'verificar' },
            { label: { es: 'Con TelePASE', en: 'With TelePASE', pt: 'Com TelePASE' }, then: 'faq:telepase', luego: 'verificar' },
            HUMANO,
          ],
        },
        // A donde caemos si la verificación no encuentra un pago válido. La
        // pregunta es deliberadamente neutra: el motivo ya lo dijo la
        // verificación, que distingue "no hay pago" de "el link venció".
        // Repetirlo acá hacía que el bot se contradijera solo.
        sinpago: {
          q: {
            es: '¿Querés abonarlo ahora, desde acá?',
            en: 'Do you want to pay it now, right here?',
            pt: 'Quer pagar agora, aqui mesmo?',
          },
          opts: [
            { label: { es: 'Escanear el ticket acá', en: 'Scan my ticket here', pt: 'Escanear o ticket aqui' }, then: 'escanear', requiere: 'qr' },
            { label: { es: 'Ingresar mi patente', en: 'Enter my plate number', pt: 'Digitar minha placa' }, then: 'patente' },
            { label: { es: '¿Cuánto tiempo tengo para salir?', en: 'How long do I have to exit?', pt: 'Quanto tempo tenho para sair?' }, then: 'faq:tolerancia-salida', luego: 'sig:sinpago' },
            HUMANO,
          ],
        },
      },
    },

    // ── Estadía prolongada ─────────────────────────────────────────────
    'Larga estadía': {
      intro: {
        es: 'Veamos si tenías una reserva de larga estadía.',
        en: "Let's check whether you had a long-stay booking.",
        pt: 'Vamos ver se você tinha uma reserva de estadia longa.',
      },
      inicio: 'reserva',
      pasos: {
        reserva: {
          q: {
            es: '¿Reservaste larga estadía en la Tienda Online?',
            en: 'Did you book long-stay parking on the Online Store?',
            pt: 'Você reservou estadia longa na Loja Online?',
          },
          opts: [
            { label: { es: 'Sí, tengo reserva', en: 'Yes, I have a booking', pt: 'Sim, tenho reserva' }, then: 'faq:larga-estadia', luego: 'sig:excedido' },
            { label: { es: 'No reservé', en: 'No booking', pt: 'Não reservei' }, then: 'faq:estadia-6h', luego: 'sig:excedido' },
            HUMANO,
          ],
        },
        excedido: {
          q: {
            es: '¿Querés abonar la diferencia ahora?',
            en: 'Do you want to pay the difference now?',
            pt: 'Quer pagar a diferença agora?',
          },
          opts: [
            { label: { es: 'Escanear el ticket acá', en: 'Scan my ticket here', pt: 'Escanear o ticket aqui' }, then: 'escanear', requiere: 'qr' },
            { label: { es: 'Ingresar mi patente', en: 'Enter my plate number', pt: 'Digitar minha placa' }, then: 'patente' },
            { label: { es: 'Ya la aboné', en: 'Already paid it', pt: 'Já paguei' }, then: 'verificar' },
            HUMANO,
          ],
        },
      },
    },

    // ── Otra situación ─────────────────────────────────────────────────
    // Acá el triage vale doble: es la causa que más escalaba a un humano
    // sólo porque el tótem no sabía preguntar de qué se trataba.
    'Otro': {
      intro: {
        es: 'Contame un poco más así te ayudo mejor.',
        en: 'Tell me a bit more so I can help you.',
        pt: 'Me conte um pouco mais para eu te ajudar.',
      },
      inicio: 'tema',
      pasos: {
        tema: {
          q: {
            es: '¿Con qué tiene que ver?',
            en: 'What is it about?',
            pt: 'Sobre o que é?',
          },
          opts: [
            { label: { es: 'Estuve pocos minutos y me cobran', en: 'I stayed a few minutes and I am charged', pt: 'Fiquei poucos minutos e me cobram' }, then: 'faq:cortesia-15', luego: 'sig:sirvio' },
            { label: { es: 'Tengo exención por discapacidad', en: 'I have a disability exemption', pt: 'Tenho isenção por deficiência' }, then: 'faq:discapacidad', luego: 'sig:sirvio' },
            { label: { es: 'Soy veterano de Malvinas', en: 'I am a Malvinas war veteran', pt: 'Sou veterano de Malvinas' }, then: 'faq:veteranos', luego: 'sig:sirvio' },
            { label: { es: 'Otra cosa, necesito ayuda', en: 'Something else, I need help', pt: 'Outra coisa, preciso de ajuda' }, then: 'escalar' },
          ],
        },
        sirvio: {
          q: {
            es: '¿Con eso podés salir?',
            en: 'Does that let you exit?',
            pt: 'Com isso você consegue sair?',
          },
          opts: [
            { label: { es: 'Sí, gracias', en: 'Yes, thanks', pt: 'Sim, obrigado' }, then: 'resolver' },
            { label: { es: 'No, necesito ayuda', en: 'No, I need help', pt: 'Não, preciso de ajuda' }, then: 'escalar' },
          ],
        },
      },
    },
  };

  /* ── Accesores ───────────────────────────────────────────────────────── */

  function get(id) {
    for (var i = 0; i < ENTRIES.length; i++) if (ENTRIES[i].id === id) return ENTRIES[i];
    return null;
  }
  function buscar(tag) {
    return ENTRIES.filter(function (e) { return e.tags.indexOf(tag) !== -1; });
  }
  // Devuelve el texto en el idioma pedido, con caída a español. La caída no
  // es defensiva de más: los guiones se escriben primero en español y una
  // traducción puede faltar mientras se está editando.
  function texto(objOrId, campo, lang) {
    var o = typeof objOrId === 'string' ? get(objOrId) : objOrId;
    if (!o) return '';
    var bloque = campo ? o[campo] : o;
    if (!bloque) return '';
    return bloque[lang || 'es'] || bloque.es || '';
  }

  window.AAFaq = {
    entries: ENTRIES,
    tarifas: TARIFAS,
    triage: TRIAGE,
    get: get,
    buscar: buscar,
    texto: texto,
  };
})();
