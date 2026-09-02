// i18n.js — multi-idioma del tótem (feature premium).
//
// Nadie lo pidió explícitamente, pero es una adición barata y con lógica
// evidente para el rubro: Ezeiza y Aeroparque son aeropuertos
// internacionales, y el tótem está justo en el punto donde alguien que no
// habla español se traba. Se muestra como parte del salto Premium.
//
// Sólo el tótem lo usa. La central queda en español: la operan personas de
// acá, y traducirla sería trabajo sin nadie del otro lado.
//
// Cómo se aplica:
//   · Los textos fijos del HTML llevan data-i18n="clave" (o data-i18n-aria
//     para etiquetas de accesibilidad) y se reescriben al cambiar de idioma.
//   · Los textos que arma el JS piden AAI18n.t('clave').
//   · El contenido que ya vive en otro archivo con forma {es,en,pt} — el FAQ,
//     los guiones de triage, las campañas — se lee con AAI18n.pick(obj), que
//     es la misma caída a español que usa AAFaq.texto.
//
// API: AAI18n.set(lang) / .get() / .t(clave) / .pick(obj) / .apply() /
//      .onChange(fn) / .voz()

(function () {

  var DICT = {
    es: {
      'loc': 'Nivel 2 · Salida E2',
      'notice.t': 'Recordá abonar tu ticket antes de salir',
      'notice.s': 'Terminales de autogestión en cada nivel',
      'cta': 'Necesito ayuda',
      'atractor.hint': 'Tocá la pantalla para comenzar',
      'voz': 'VOZ',
      'voz.on': 'Activar modo accesible con voz y subtítulos',
      'voz.off': 'Desactivar modo accesible con voz y subtítulos',
      'credito': 'Operado por Comahue Seguridad Privada S.A.',
      'alerta': 'Alerta de seguridad',
      'alerta.hint': 'Mantené presionado',
      'cancelar': 'Cancelar',

      'pat.h1': 'Ingresá tu patente',
      'pat.sub': 'La necesitamos para consultar tu adhesión a TelePASE.',
      'pat.hint': 'Formato AB123CD o ABC123',
      'pat.ok': 'Consultar',
      'pat.borrar': 'Borrar',
      'pat.hallado': 'Encontramos tu ticket',
      'ident.qr': 'Escanear el ticket',
      'ident.patente': 'Ingresar mi patente',
      'ident.qr.corto': 'Escanear ticket',
      'ident.patente.corto': 'Ingresar patente',
      'occ.de': 'de {total} cocheras',
      'ver.identificar': 'Para consultar el pago necesito identificar tu auto. ¿Cómo preferís?',
      'ver.patente': 'Para consultar el pago necesito tu patente. Ingresala en la pantalla siguiente.',

      'chat.fin': 'La conversación terminó. No se pueden enviar más mensajes.',
      'chat.continuar': 'Continuar',
      'chat.volver': 'Volver al inicio',

      'causas.h1': '¿Qué te pasó?',
      'causas.sub': 'Elegí la opción que mejor describa tu situación en la barrera.',
      'causa.telepase': 'Problema con TelePASE',
      'causa.telepase.d': 'El lector no reconoce mi dispositivo',
      'causa.impago': 'No aboné el ticket',
      'causa.impago.d': 'Todavía no pagué la estadía',
      'causa.noabre': 'Pagué y no abre',
      'causa.noabre.d': 'Ya aboné pero la barrera no responde',
      'causa.larga': 'Estadía prolongada',
      'causa.larga.d': 'Estuve más tiempo del habitual',
      'causa.otro': 'Otra situación',
      'causa.otro.d': 'Ninguna de las anteriores',

      'scan.entrada': 'Escaneá tu ticket',
      'scan.entrada.d': 'Leemos el QR desde el parabrisas, sin bajar la ventanilla',
      'scan.titulo': 'Acercá el ticket a la cámara',
      'scan.buscando': 'Buscando el código…',
      'scan.leyendo': 'Leyendo el ticket…',
      'scan.ok': 'Ticket leído',
      'scan.sin-camara': 'Cámara no disponible · lectura simulada',
      'scan.ingreso': 'Ingreso',
      'scan.permanencia': 'Permanencia',
      'scan.total': 'Total a abonar',
      'scan.desc': 'con descuento por pago digital',
      'scan.pagar': 'Pagar ahora',
      'scan.pagando': 'Generando link de pago…',
      'scan.pagado': 'Pago acreditado',

      'bot.nombre': 'Aero · asistente de estacionamiento',
      'bot.marca': 'Aeropuertos Argentina',
      'bot.fuente': 'Fuente: Aeropuertos Argentina',
      'bot.escalando': 'Para esto te conviene hablar con un operador.',
      'bot.humano': 'Prefiero hablar con una persona',

      'escala.h1': 'Te estamos conectando',
      'escala.p': 'Un operador va a tomar tu caso en instantes. Quedate frente al tótem.',
      'escala.tag': 'Buscando operador disponible',
      'llamada.estado': 'En llamada · Aeropuertos Argentina',
      'llamada.mic': 'Activando el micrófono…',
      'llamada.conectando': 'Estableciendo el canal de voz…',
      'llamada.enlinea': 'Audio en vivo · te estamos escuchando',
      'llamada.simulada': 'Audio simulado · sin micrófono disponible',
      'llamada.cortado': 'Se cortó el audio · seguí frente al tótem',
      'ok.volver': 'Volver al inicio',
      'ok.default': 'Listo',
      'ok.default.s': 'La barrera se va a abrir en instantes.',
      'ok.pago': 'Pago acreditado',
      'ok.pago.s': 'Ya podés avanzar. Tenés 15 minutos para salir.',
      'ok.resuelto': 'Resuelto',
      'ok.resuelto.s': 'Gracias por usar el tótem. Buen viaje.',
      'ok.telepase': '¡Listo, ya podés salir!',
      'ok.telepase.s': 'Resolvimos tu caso automáticamente. Buen viaje.',

      // Verificación del pago. {monto}, {medio} y {hora} los completa el tótem.
      'ver.ok': 'Encontré tu pago de {monto} por {medio}, registrado a las {hora}. Validé el ticket.',
      'ver.vencido': 'Tu link de pago venció antes de la salida, así que el ticket sigue impago. Podés resolverlo acá mismo.',
      'ver.sin': 'No encuentro un pago asociado a este ticket.',
      'ver.nodata': 'Desde el tótem no puedo consultar el estado del pago. Esto lo tiene que verificar un operador.',

      'lpr.titulo': 'Leyendo patente',
      'lpr.carril': 'Carril de salida E2 · lector activo',
      'lpr.chip': 'Lector de patente',
      'lpr.ok': 'Pago verificado',
      'lpr.ok.s': 'Abonaste por WhatsApp. Podés avanzar, la barrera ya está abierta.',
      'lpr.vencido': 'Tu link de pago venció',
      'lpr.vencido.s': 'Generaste el pago pero venció antes de llegar. Podés resolverlo acá mismo.',
      'lpr.impago': 'Ticket sin abonar',
      'lpr.impago.s': 'No encontramos un pago asociado a esta patente.',
      'lpr.badge.ok': '✓ Barrera abierta',
      'lpr.badge.warn': '! Salida bloqueada',
      'lpr.nodata': 'Patente leída',
      'lpr.nodata.s': 'Sin enganche con el sistema de cobro, el tótem no puede saber si este ticket está pago.',
      'lpr.resolver': 'Resolver acá',
      'lpr.cerrar': 'Cerrar',

      'occ.eyebrow': 'Ocupación en vivo',
      'occ.h': 'Lugares libres ahora',
      'occ.libre': 'libres',
      'occ.completo': 'COMPLETO',
      'occ.pocos': 'ÚLTIMOS',
      'occ.abrir': 'Lugares libres',
      'occ.h1': 'Lugares libres ahora',
      'occ.sub': 'Actualizado por los sensores de cada nivel.',
      'occ.total': 'lugares libres en todo el estacionamiento',
      'occ.volver': 'Volver',

      // Confirmación antes de llamar. Existe porque tocar una opción como
      // "Otra cosa" y encontrarse hablando con una persona sorprende: la
      // llamada tiene que ser algo que se elige, no algo que pasa.
      'conf.h1': '¿Te paso con un operador?',
      'conf.p': 'Vas a hablar por voz con una persona de la central de atención. Te va a atender en unos segundos.',
      'conf.si': 'Sí, hablar con un operador',
      'conf.no': 'No, seguir acá',
      'escala.cancelar': 'Cancelar la llamada',

      'pago.h1': '¿Cómo querés pagar?',
      'pago.sub': 'Total a abonar',
      'pago.tarjeta': 'Tarjeta',
      'pago.tarjeta.d': 'Crédito, débito o contactless',
      'pago.qr': 'QR de Mercado Pago',
      'pago.qr.d': 'Escaneá con tu celular',
      'pago.acerca': 'Acercá la tarjeta al lector',
      'pago.escanea': 'Escaneá el código con tu celular',
      'pago.procesando': 'Procesando el pago…',
      'pago.aprobado': 'Pago aprobado',
      'pago.simulado': 'Pago simulado · demostración',
      'pago.cancelar': 'Cancelar el pago',

      'ver.escaneo': 'Para consultar el pago necesito leer tu ticket. Acercalo a la cámara.',

      // Resolución de TelePASE: qué se consultó, con qué dato y contra qué
      // sistema. Sin esto el bot decía "ya lo validé" sin mostrar nada.
      'tp.consulta': 'Estoy consultando el padrón de TelePASE con la patente {patente}.',
      'tp.card': 'Consulta al sistema de peaje',
      'tp.adhesion': 'Adhesión',
      'tp.adhesion.v': 'Activa',
      'tp.disp': 'Dispositivo',
      'tp.lectura': 'Lectura en el carril',
      'tp.lectura.v': 'Sin respuesta del TAG',
      'tp.pago': 'Pago de esta salida',
      'tp.pago.v': 'Pendiente de validar',
      'tp.hallazgo': 'Ahí está el problema: tu adhesión está activa, pero el pago de esta salida quedó pendiente de validar y por eso la barrera no abrió.',
      'tp.resuelto': 'Ya lo validé por vos. Probá avanzar hacia la barrera nuevamente.',
    },

    en: {
      'loc': 'Level 2 · Exit E2',
      'notice.t': 'Please pay your ticket before you leave',
      'notice.s': 'Self-service terminals on every level',
      'cta': 'I need help',
      'atractor.hint': 'Touch the screen to start',
      'voz': 'VOICE',
      'voz.on': 'Turn on accessible mode with voice and captions',
      'voz.off': 'Turn off accessible mode with voice and captions',
      'credito': 'Operated by Comahue Seguridad Privada S.A.',
      'alerta': 'Security alert',
      'alerta.hint': 'Press and hold',
      'cancelar': 'Cancel',

      'pat.h1': 'Enter your plate number',
      'pat.sub': 'We need it to check your TelePASE registration.',
      'pat.hint': 'Format AB123CD or ABC123',
      'pat.ok': 'Check',
      'pat.borrar': 'Delete',
      'pat.hallado': 'We found your ticket',
      'ident.qr': 'Scan the ticket',
      'ident.patente': 'Enter my plate number',
      'ident.qr.corto': 'Scan ticket',
      'ident.patente.corto': 'Enter plate',
      'occ.de': 'of {total} spaces',
      'ver.identificar': 'To check the payment I need to identify your vehicle. How would you prefer?',
      'ver.patente': 'To check the payment I need your plate number. Enter it on the next screen.',

      'chat.fin': 'The conversation has ended. No further messages can be sent.',
      'chat.continuar': 'Continue',
      'chat.volver': 'Back to start',

      'causas.h1': 'What happened?',
      'causas.sub': 'Choose the option that best describes your situation at the barrier.',
      'causa.telepase': 'TelePASE problem',
      'causa.telepase.d': 'The reader does not recognise my device',
      'causa.impago': 'I have not paid the ticket',
      'causa.impago.d': 'I still need to pay for my stay',
      'causa.noabre': 'I paid and it will not open',
      'causa.noabre.d': 'I already paid but the barrier does not respond',
      'causa.larga': 'Extended stay',
      'causa.larga.d': 'I stayed longer than usual',
      'causa.otro': 'Something else',
      'causa.otro.d': 'None of the above',

      'scan.entrada': 'Scan your ticket',
      'scan.entrada.d': 'We read the QR through the windscreen, no need to open your window',
      'scan.titulo': 'Hold your ticket up to the camera',
      'scan.buscando': 'Looking for the code…',
      'scan.leyendo': 'Reading the ticket…',
      'scan.ok': 'Ticket read',
      'scan.sin-camara': 'Camera unavailable · simulated reading',
      'scan.ingreso': 'Entry',
      'scan.permanencia': 'Time parked',
      'scan.total': 'Total to pay',
      'scan.desc': 'discount for digital payment',
      'scan.pagar': 'Pay now',
      'scan.pagando': 'Creating payment link…',
      'scan.pagado': 'Payment received',

      'bot.nombre': 'Aero · parking assistant',
      'bot.marca': 'Aeropuertos Argentina',
      'bot.fuente': 'Source: Aeropuertos Argentina',
      'bot.escalando': 'For this, you are better off talking to an operator.',
      'bot.humano': 'I would rather talk to a person',

      'escala.h1': 'Connecting you now',
      'escala.p': 'An operator will take your case shortly. Please stay by the kiosk.',
      'escala.tag': 'Looking for an available operator',
      'llamada.estado': 'On call · Aeropuertos Argentina',
      'llamada.mic': 'Turning on the microphone…',
      'llamada.conectando': 'Setting up the voice channel…',
      'llamada.enlinea': 'Live audio · we can hear you',
      'llamada.simulada': 'Simulated audio · no microphone available',
      'llamada.cortado': 'Audio dropped · please stay by the kiosk',
      'ok.volver': 'Back to start',
      'ok.default': 'All set',
      'ok.default.s': 'The barrier will open in a moment.',
      'ok.pago': 'Payment received',
      'ok.pago.s': 'You can go ahead. You have 15 minutes to exit.',
      'ok.resuelto': 'Sorted',
      'ok.resuelto.s': 'Thanks for using the kiosk. Have a good trip.',
      'ok.telepase': 'All set, you can leave!',
      'ok.telepase.s': 'We solved your case automatically. Have a good trip.',

      'ver.ok': 'I found your {monto} payment via {medio}, registered at {hora}. I validated the ticket.',
      'ver.vencido': 'Your payment link expired before you exited, so the ticket is still unpaid. You can fix it right here.',
      'ver.sin': 'I cannot find a payment linked to this ticket.',
      'ver.nodata': 'I cannot check the payment status from this kiosk. An operator has to verify this one.',

      'lpr.titulo': 'Reading licence plate',
      'lpr.carril': 'Exit lane E2 · reader active',
      'lpr.chip': 'Plate reader',
      'lpr.ok': 'Payment verified',
      'lpr.ok.s': 'You paid via WhatsApp. You can go ahead, the barrier is open.',
      'lpr.vencido': 'Your payment link expired',
      'lpr.vencido.s': 'You started the payment but it expired before you got here. You can fix it right now.',
      'lpr.impago': 'Ticket not paid',
      'lpr.impago.s': 'We found no payment linked to this licence plate.',
      'lpr.badge.ok': '✓ Barrier open',
      'lpr.badge.warn': '! Exit blocked',
      'lpr.nodata': 'Plate captured',
      'lpr.nodata.s': 'Without a link to the payment system, the kiosk cannot tell whether this ticket is paid.',
      'lpr.resolver': 'Solve it here',
      'lpr.cerrar': 'Close',

      'occ.eyebrow': 'Live occupancy',
      'occ.h': 'Spaces free right now',
      'occ.libre': 'free',
      'occ.completo': 'FULL',
      'occ.pocos': 'ALMOST FULL',
      'occ.abrir': 'Free spaces',
      'occ.h1': 'Spaces free right now',
      'occ.sub': 'Updated by the sensors on each level.',
      'occ.total': 'free spaces across the car park',
      'occ.volver': 'Back',

      'conf.h1': 'Connect you to an operator?',
      'conf.p': 'You will speak by voice with a person at the assistance centre. They will answer in a few seconds.',
      'conf.si': 'Yes, talk to an operator',
      'conf.no': 'No, stay here',
      'escala.cancelar': 'Cancel the call',

      'pago.h1': 'How would you like to pay?',
      'pago.sub': 'Amount due',
      'pago.tarjeta': 'Card',
      'pago.tarjeta.d': 'Credit, debit or contactless',
      'pago.qr': 'Mercado Pago QR',
      'pago.qr.d': 'Scan with your phone',
      'pago.acerca': 'Hold your card to the reader',
      'pago.escanea': 'Scan the code with your phone',
      'pago.procesando': 'Processing payment…',
      'pago.aprobado': 'Payment approved',
      'pago.simulado': 'Simulated payment · demo',
      'pago.cancelar': 'Cancel payment',

      'ver.escaneo': 'To check the payment I need to read your ticket. Hold it up to the camera.',

      'tp.consulta': 'I am checking the TelePASE registry with plate {patente}.',
      'tp.card': 'Query to the tolling system',
      'tp.adhesion': 'Account',
      'tp.adhesion.v': 'Active',
      'tp.disp': 'Device',
      'tp.lectura': 'Reading at the lane',
      'tp.lectura.v': 'No response from the TAG',
      'tp.pago': 'Payment for this exit',
      'tp.pago.v': 'Pending validation',
      'tp.hallazgo': 'There is the problem: your account is active, but the payment for this exit was left pending validation, and that is why the barrier did not open.',
      'tp.resuelto': 'I validated it for you. Please move forward to the barrier again.',
    },

    pt: {
      'loc': 'Nível 2 · Saída E2',
      'notice.t': 'Lembre de pagar o ticket antes de sair',
      'notice.s': 'Terminais de autoatendimento em todos os níveis',
      'cta': 'Preciso de ajuda',
      'atractor.hint': 'Toque na tela para começar',
      'voz': 'VOZ',
      'voz.on': 'Ativar modo acessível com voz e legendas',
      'voz.off': 'Desativar modo acessível com voz e legendas',
      'credito': 'Operado por Comahue Seguridad Privada S.A.',
      'alerta': 'Alerta de segurança',
      'alerta.hint': 'Mantenha pressionado',
      'cancelar': 'Cancelar',

      'pat.h1': 'Digite sua placa',
      'pat.sub': 'Precisamos dela para consultar sua adesão ao TelePASE.',
      'pat.hint': 'Formato AB123CD ou ABC123',
      'pat.ok': 'Consultar',
      'pat.borrar': 'Apagar',
      'pat.hallado': 'Encontramos seu ticket',
      'ident.qr': 'Escanear o ticket',
      'ident.patente': 'Digitar minha placa',
      'ident.qr.corto': 'Escanear ticket',
      'ident.patente.corto': 'Digitar placa',
      'occ.de': 'de {total} vagas',
      'ver.identificar': 'Para consultar o pagamento preciso identificar seu veículo. Como você prefere?',
      'ver.patente': 'Para consultar o pagamento preciso da sua placa. Digite na próxima tela.',

      'chat.fin': 'A conversa terminou. Não é possível enviar mais mensagens.',
      'chat.continuar': 'Continuar',
      'chat.volver': 'Voltar ao início',

      'causas.h1': 'O que aconteceu?',
      'causas.sub': 'Escolha a opção que melhor descreve sua situação na cancela.',
      'causa.telepase': 'Problema com o TelePASE',
      'causa.telepase.d': 'O leitor não reconhece meu dispositivo',
      'causa.impago': 'Não paguei o ticket',
      'causa.impago.d': 'Ainda não paguei a estadia',
      'causa.noabre': 'Paguei e não abre',
      'causa.noabre.d': 'Já paguei mas a cancela não responde',
      'causa.larga': 'Estadia prolongada',
      'causa.larga.d': 'Fiquei mais tempo que o habitual',
      'causa.otro': 'Outra situação',
      'causa.otro.d': 'Nenhuma das anteriores',

      'scan.entrada': 'Escaneie seu ticket',
      'scan.entrada.d': 'Lemos o QR pelo para-brisa, sem abrir a janela',
      'scan.titulo': 'Aproxime o ticket da câmera',
      'scan.buscando': 'Procurando o código…',
      'scan.leyendo': 'Lendo o ticket…',
      'scan.ok': 'Ticket lido',
      'scan.sin-camara': 'Câmera indisponível · leitura simulada',
      'scan.ingreso': 'Entrada',
      'scan.permanencia': 'Permanência',
      'scan.total': 'Total a pagar',
      'scan.desc': 'desconto por pagamento digital',
      'scan.pagar': 'Pagar agora',
      'scan.pagando': 'Gerando link de pagamento…',
      'scan.pagado': 'Pagamento confirmado',

      'bot.nombre': 'Aero · assistente de estacionamento',
      'bot.marca': 'Aeropuertos Argentina',
      'bot.fuente': 'Fonte: Aeropuertos Argentina',
      'bot.escalando': 'Para isso, é melhor você falar com um operador.',
      'bot.humano': 'Prefiro falar com uma pessoa',

      'escala.h1': 'Estamos conectando você',
      'escala.p': 'Um operador vai atender seu caso em instantes. Fique perto do totem.',
      'escala.tag': 'Procurando operador disponível',
      'llamada.estado': 'Em chamada · Aeropuertos Argentina',
      'llamada.mic': 'Ativando o microfone…',
      'llamada.conectando': 'Estabelecendo o canal de voz…',
      'llamada.enlinea': 'Áudio ao vivo · estamos te ouvindo',
      'llamada.simulada': 'Áudio simulado · sem microfone disponível',
      'llamada.cortado': 'O áudio caiu · fique perto do totem',
      'ok.volver': 'Voltar ao início',
      'ok.default': 'Pronto',
      'ok.default.s': 'A cancela vai abrir em instantes.',
      'ok.pago': 'Pagamento confirmado',
      'ok.pago.s': 'Você já pode seguir. Tem 15 minutos para sair.',
      'ok.resuelto': 'Resolvido',
      'ok.resuelto.s': 'Obrigado por usar o totem. Boa viagem.',
      'ok.telepase': 'Pronto, você já pode sair!',
      'ok.telepase.s': 'Resolvemos seu caso automaticamente. Boa viagem.',

      'ver.ok': 'Encontrei seu pagamento de {monto} por {medio}, registrado às {hora}. Validei o ticket.',
      'ver.vencido': 'Seu link de pagamento venceu antes da saída, então o ticket segue não pago. Dá para resolver aqui mesmo.',
      'ver.sin': 'Não encontro pagamento vinculado a este ticket.',
      'ver.nodata': 'Não consigo consultar o pagamento pelo totem. Isso tem que ser verificado por um operador.',

      'lpr.titulo': 'Lendo a placa',
      'lpr.carril': 'Pista de saída E2 · leitor ativo',
      'lpr.chip': 'Leitor de placa',
      'lpr.ok': 'Pagamento verificado',
      'lpr.ok.s': 'Você pagou pelo WhatsApp. Pode seguir, a cancela já está aberta.',
      'lpr.vencido': 'Seu link de pagamento venceu',
      'lpr.vencido.s': 'Você gerou o pagamento mas ele venceu antes da saída. Dá para resolver aqui mesmo.',
      'lpr.impago': 'Ticket não pago',
      'lpr.impago.s': 'Não encontramos pagamento vinculado a esta placa.',
      'lpr.badge.ok': '✓ Cancela aberta',
      'lpr.badge.warn': '! Saída bloqueada',
      'lpr.nodata': 'Placa lida',
      'lpr.nodata.s': 'Sem ligação com o sistema de cobrança, o totem não consegue saber se este ticket está pago.',
      'lpr.resolver': 'Resolver aqui',
      'lpr.cerrar': 'Fechar',

      'occ.eyebrow': 'Ocupação ao vivo',
      'occ.h': 'Vagas livres agora',
      'occ.libre': 'livres',
      'occ.completo': 'LOTADO',
      'occ.pocos': 'ÚLTIMAS',
      'occ.abrir': 'Vagas livres',
      'occ.h1': 'Vagas livres agora',
      'occ.sub': 'Atualizado pelos sensores de cada nível.',
      'occ.total': 'vagas livres em todo o estacionamento',
      'occ.volver': 'Voltar',

      'conf.h1': 'Conectar você a um operador?',
      'conf.p': 'Você vai falar por voz com uma pessoa da central de atendimento. O atendimento começa em alguns segundos.',
      'conf.si': 'Sim, falar com um operador',
      'conf.no': 'Não, continuar aqui',
      'escala.cancelar': 'Cancelar a chamada',

      'pago.h1': 'Como você quer pagar?',
      'pago.sub': 'Total a pagar',
      'pago.tarjeta': 'Cartão',
      'pago.tarjeta.d': 'Crédito, débito ou por aproximação',
      'pago.qr': 'QR do Mercado Pago',
      'pago.qr.d': 'Escaneie com seu celular',
      'pago.acerca': 'Aproxime o cartão do leitor',
      'pago.escanea': 'Escaneie o código com seu celular',
      'pago.procesando': 'Processando o pagamento…',
      'pago.aprobado': 'Pagamento aprovado',
      'pago.simulado': 'Pagamento simulado · demonstração',
      'pago.cancelar': 'Cancelar o pagamento',

      'ver.escaneo': 'Para consultar o pagamento preciso ler seu ticket. Aproxime-o da câmera.',

      'tp.consulta': 'Estou consultando o cadastro do TelePASE com a placa {patente}.',
      'tp.card': 'Consulta ao sistema de pedágio',
      'tp.adhesion': 'Adesão',
      'tp.adhesion.v': 'Ativa',
      'tp.disp': 'Dispositivo',
      'tp.lectura': 'Leitura na pista',
      'tp.lectura.v': 'Sem resposta do TAG',
      'tp.pago': 'Pagamento desta saída',
      'tp.pago.v': 'Pendente de validação',
      'tp.hallazgo': 'É esse o problema: sua adesão está ativa, mas o pagamento desta saída ficou pendente de validação, e por isso a cancela não abriu.',
      'tp.resuelto': 'Já validei para você. Avance novamente até a cancela.',
    },
  };

  // La voz de síntesis necesita una etiqueta de idioma completa, no el
  // código corto: con 'en' a secas Chrome elige cualquier variante.
  var VOZ = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };

  var lang = 'es';
  var subs = [];

  function t(clave) {
    var d = DICT[lang] || DICT.es;
    return (clave in d) ? d[clave] : (DICT.es[clave] || clave);
  }

  // Para el contenido que ya viene con forma {es,en,pt} desde otro archivo.
  function pick(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.es || '';
  }

  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(function (n) {
      n.textContent = t(n.getAttribute('data-i18n'));
    });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (n) {
      n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria')));
    });
  }

  function set(l) {
    if (!DICT[l] || l === lang) return;
    lang = l;
    document.documentElement.setAttribute('lang', l);
    apply();
    subs.forEach(function (fn) { try { fn(l); } catch (e) {} });
  }

  window.AAI18n = {
    langs: ['es', 'en', 'pt'],
    get: function () { return lang; },
    set: set,
    t: t,
    pick: pick,
    apply: apply,
    voz: function () { return VOZ[lang] || 'es-AR'; },
    onChange: function (fn) { subs.push(fn); },
  };
})();
