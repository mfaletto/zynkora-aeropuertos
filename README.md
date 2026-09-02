# Tótem de Asistencia · Aeropuertos Argentina

Demo funcional (front-only, sin backend) de un tótem de autoservicio asistido
para las salidas de estacionamiento de Aeropuertos Argentina. Construido sobre
la misma base conceptual que el tótem de seguridad de Zynkora/Galicia, pero
para un producto distinto: acá el disparador es el usuario tocando la
pantalla, no una cámara detectando algo. El eje es *atención*, no vigilancia.

## Qué resuelve

En las barreras de salida, la validación (ticket o TelePASE) a veces falla y
el usuario queda trabado sin saber qué hacer. Este tótem:

1. Explica la situación al usuario con opciones claras (causas frecuentes).
2. Si el caso se puede resolver solo (ej. TelePASE con pago pendiente de
   validar), lo resuelve un agente virtual sin intervención humana.
3. Si no, un **bot de triage** hace hasta 5 preguntas contestando con el FAQ
   real de Aeropuertos Argentina (`shared/faq.js`, con la fuente anotada en
   cada entrada). Recién si eso no alcanza, escala — y antes de llamar lo
   pregunta: la llamada con una persona se elige, no pasa sola.
4. Si escala, la sesión va a un operador remoto **con el contexto de lo que el
   bot ya preguntó y con los datos del ticket**, para que la persona no tenga
   que repetir todo. El operador atiende por voz, ve la
   cámara del punto, tipifica la causa real y cierra el caso.
5. Tiene un botón de pánico dedicado para el guardia de la garita.
6. La pantalla de reposo también funciona como canal publicitario /
   institucional, con campañas rotando, y da acceso a la pantalla de
   **lugares libres por nivel**.
7. Tiene un bot de voz opcional (botón **VOZ**) que lee cada pantalla en voz
   alta y muestra subtítulos en alto contraste, para quien no puede leer la
   pantalla o está en un nivel con mucho ruido.

### Dónde entra esto si ya existe ADA

Aeropuertos Argentina ya tiene un canal de pago anticipado: el QR del ticket
lleva a **ADA**, su bot de WhatsApp, que lee el ticket y devuelve un link de
Mercado Pago con descuento. El problema de la salida no es que falte ese canal
— es que mucha gente no lo usa, o lo usa tarde y el link le vence antes de
llegar a la barrera.

Este tótem **no reemplaza a ADA: lo complementa donde ADA ya no llega**, que es
el auto parado en la barrera sin haber pagado. Con la detección de patente
prendida, quien ya pagó por WhatsApp ni siquiera lo ve: la barrera se abre sola.

## Cómo está armado

Todo es HTML/CSS/JS estático, sin build ni dependencias — se abre directo con
doble clic, no hace falta servidor.

```
├── index.html              # landing para navegar a las 2 piezas
├── totem/index.html        # pantalla del tótem (reposo, causas, IA, llamada)
├── central/index.html      # cola de atención + métricas (una sola SPA)
├── demo-server.js          # servidor opcional para probarla en dos PCs
└── shared/
    ├── brand.css            # capa de MARCA: institucionales, tipografía embebida
    ├── ui.css               # capa de PRODUCTO: motivos, componentes, movimiento, a11y
    ├── channel.js           # bus de eventos tótem↔central (ver abajo)
    ├── net.js               # espeja ese bus por la red local (dos PCs)
    ├── voice.js             # motor de voz del bot (síntesis nativa + subtítulos)
    ├── rtc.js               # canal de voz real tótem↔central (WebRTC)
    ├── faq.js               # FAQ real de Aeropuertos Argentina + guiones de triage
    ├── ticket.js            # el ticket del auto en la barrera (mock) + estado de pago
    ├── i18n.js              # multi-idioma del tótem (es / en / pt)
    ├── features.js          # panel de demo: prender y apagar funciones en vivo
    └── img/
        ├── logo-aa.jpg       # original del cliente (fuente, no se usa en pantalla)
        ├── logo-aa.png       # lockup con canal alfa — el que usan las páginas
        └── logo-aa-mark.png  # solo el isotipo, con alfa
```

Los dos CSS se cargan siempre juntos y **en ese orden**: `ui.css` da por
sentados los tokens de `brand.css`. El corte es a propósito — `brand.css` lleva
~200 KB de fuentes en base64 que casi nunca hay que abrir, y todo lo que se
toca a diario vive en `ui.css`.

Los PNG tienen canal alfa a propósito: las pantallas oscuras pintan el logo de
blanco con `filter:brightness(0) invert(1)`, y ese filtro necesita
transparencia. Sobre el JPEG original daba un rectángulo blanco sólido.

### La comunicación tótem↔central

No hay backend. Las dos páginas se hablan en tiempo real vía
[`BroadcastChannel`](https://developer.mozilla.org/es/docs/Web/API/Broadcast_Channel_API),
una API nativa del navegador para mensajería entre pestañas del mismo origen.
`shared/channel.js` expone una interfaz mínima (`emit`/`on`) que simula lo que
en producción sería MQTT — incluso los nombres de los eventos calcan la
convención de tópicos del proyecto de seguridad (`assist_request`,
`assist_accept`, `assist_close`, `panic`).

Para que esto funcione, el tótem y la central tienen que estar abiertos en
pestañas del **mismo navegador** — es una limitación de la demo, no del
producto real (en producción esto sería un broker real accesible desde
cualquier lado, como ya existe en el stack de Galicia).

Esa limitación se levanta con `demo-server.js`, que agrega un relay mínimo y
deja correr el tótem y la central en **dos máquinas distintas** de la misma
red. Ver *Probarla en dos PCs*, más abajo.

### El panel de demo (para la presentación)

La demo se modifica **en vivo**: se puede prender y apagar cada función delante
del cliente para mostrar cómo queda con y sin ella, y para hacer el salto de la
propuesta Simple a la Premium sin cambiar de demo ni recargar.

Se abre con **F2** (también con Ctrl+Alt+D, o sosteniendo 1,2 s la esquina
superior izquierda). No hay nada visible en pantalla a propósito: si el cliente
ve un botón de opciones, deja de mirar el producto. Lo único que aparece es un
puntito en la esquina **cuando pasás el mouse por encima**, para que quien
presenta lo encuentre sin tener que acordarse del gesto.

El atajo más simple está en el **landing** (`index.html`), que es nuestra
pantalla y no la del cliente: ahí hay un selector **Simple / Premium** a la
vista, y lo que elijas se aplica al tótem y a la central, incluso si ya están
abiertos.

Adentro hay tres cosas: los presets **Simple / Premium**, un toggle por función,
y el **escenario del auto que está en la barrera** (ya pagó por WhatsApp / su
link de pago venció / nunca pagó), que es el guión de la demostración. Más
atajos para no depender del timing en vivo: simular la llegada de un auto,
forzar la lectura del ticket, sembrar un caso en la cola de la central.

Los toggles se sincronizan entre el tótem y la central, así que alcanza con
tocarlos en una de las dos pantallas. El estado vive sólo en memoria: al
recargar vuelve todo a la propuesta Simple.

### Cómo se ve la pantalla sola

El botón vertical del borde derecho —o la tecla **K**— saca la carcasa del
mueble y agranda la pantalla hasta donde entre, pidiendo además pantalla
completa al navegador. Sirve para mostrarla proyectada o en un monitor sin que
se vea el escritorio alrededor. El botón vive fuera del marco a propósito, como
el panel de demo: es control de la presentación, no del producto.

La pantalla **se escala, no se estira**: mantiene sus 480x800 exactos y lo que
sobra queda de fondo a los costados. Un tótem es un mueble vertical de
proporción fija, y además todo el CSS del tótem está escrito sobre esa medida —
deformarla invalidaría cualquier verificación de que el contenido entra.

| Función | Propuesta |
|---|---|
| Bot de triage | Simple (prendida por default) |
| Detección de QR del ticket | Premium |
| Detección de patente (LPR) | Premium |
| Enganche con el pago de ADA | Premium |
| Pantalla de lugares libres | Premium |
| Analítica predictiva de picos | Premium |
| Multi-idioma (es / en / pt) | Premium |

### Qué es mock y qué no

- **Mock:** el agente de IA (respuestas guionadas), la cámara del punto
  (placeholder), las métricas y la proyección de picos (datos de ejemplo
  sembrados), la detección de QR y de patente (resultado simulado a los ~3 s),
  los sensores de ocupación, el ticket del auto, la consulta al sistema de
  peaje que resuelve el caso de TelePASE, y **el cobro**: el paso de pago
  tiene medio, espera y comprobante, pero no hay pasarela ni dinero, y la
  pantalla lo dice en su pie. El QR de esa pantalla es decorativo y no
  codifica nada.
- **Real:** toda la lógica de estado — cola, toma de sesión, cierre,
  tipificación, pánico — corre de verdad, con eventos reales viajando entre
  las dos pantallas. También son reales el contenido del FAQ (sale del sitio
  oficial, con la fuente anotada), los plazos y descuentos que cita el bot, y
  **el canal de voz entre el tótem y la central**.

### El canal de voz

La llamada **no es un dibujo**: es WebRTC de verdad entre las dos pestañas.
Micrófono real, audio real viajando de una a la otra, y la onda de la pantalla
dibujada con el espectro de lo que está sonando — el tótem muestra su propio
micrófono (para que quien está en la barrera vea que lo están escuchando) y la
central muestra lo que le llega. El botón de silencio corta la pista de verdad.

La señalización (`rtc_offer` / `rtc_answer` / `rtc_ice`) viaja por el mismo
`BroadcastChannel` que el resto. En producción eso es un servidor de
señalización real —MQTT, que ya corre en el stack de Galicia— y el código no
cambia; como las dos puntas están en la misma máquina, no hace falta STUN ni
TURN.

Dos cosas a tener en cuenta:

- **Necesita `http://localhost`**, no `file://`. El micrófono exige contexto
  seguro y con doble clic el navegador lo niega, igual que a la cámara. En ese
  caso la pantalla lo dice ("audio simulado · sin micrófono") y la llamada
  vuelve a ser la simulada de antes, sin romperse.
- **Las dos pestañas comparten micrófono y parlante.** Se piden cancelación de
  eco, supresión de ruido y control de ganancia, que es lo que hace cualquier
  videollamada, pero para mostrarlo prolijo conviene auriculares de un lado —
  o silenciar una de las dos puntas.

Sobre la cámara: mismo límite. Abierta con doble clic el lector muestra un
fondo sintético; servida por HTTP se ve la cámara real. El recorrido es
idéntico en los dos casos.

## Cómo probarla

Abrí `index.html` y desde ahí entrás a Tótem y Central — ideal abrir las dos
en pestañas separadas, una al lado de la otra, para ver el recorrido completo
en simultáneo: escalás un caso desde el tótem y aparece solo en la cola de la
central.

Para probarla repartida en dos máquinas, ver *Probarla en dos PCs* más abajo.

## Probarla en dos PCs

Para ver la demo como es en realidad —el tótem en la barrera y el operador en
otro lado— hay un servidor opcional. Necesita Node, no necesita `npm install`:

```
node demo-server.js
```

Levanta tres cosas: los archivos estáticos, un relay del bus, y una punta HTTPS
con certificado autofirmado. Al arrancar imprime las dos direcciones.

- **En esta PC:** `http://localhost:8791`
- **En la otra PC:** `https://<ip-de-lan>:8792` ← **HTTPS y 8792**, no 8791

El HTTPS no es capricho: `getUserMedia` exige contexto seguro, y
`http://192.168.x.x` no lo es (sólo lo son `https://` y `localhost`). Sin eso,
en la segunda máquina no hay micrófono ni cámara y la llamada vuelve a ser la
simulada. La primera vez el navegador avisa que el certificado no es de
confianza — **Avanzado → Continuar**, una vez por máquina.

El relay es lo que reemplaza al `BroadcastChannel`, que sólo conecta pestañas
del mismo navegador. `shared/net.js` envuelve la API nativa y espeja cada
mensaje contra el servidor (`GET /_bus` para bajar, `POST /_bus` para publicar);
`channel.js`, `features.js` y `rtc.js` no se enteran. Es el rol que en
producción cumple MQTT, en su versión más chica posible: no interpreta nada,
sólo reparte a todos menos al que mandó. Cruzan los dos canales, así que los
toggles del panel de demo también se sincronizan entre las dos máquinas.

Sin el servidor —doble clic, o el `python -m http.server` de siempre— `net.js`
no hace nada y todo sigue funcionando exactamente como antes.

Tres cosas para tener en cuenta:

- **El landing avisa si el bus está cruzando la red**, y muestra la dirección
  que hay que tipear en la otra PC. Es la única pantalla donde ese cartel puede
  estar a la vista, porque es nuestra y no la del cliente.
- **Entrar por el puerto equivocado se ve igual pero no tiene voz.** Por
  `http://<ip>:8791` la demo carga entera y el bus cruza, pero el navegador
  niega el micrófono sin preguntar nada y la llamada queda en audio simulado.
  Para que eso no pase inadvertido, cualquier pantalla abierta así muestra una
  barra roja con el link correcto.
- **La voz va peer-to-peer.** Con las dos máquinas en la misma red local
  alcanza con los candidatos de host, sin STUN ni TURN. Si la wifi tiene
  aislamiento de clientes —común en redes corporativas y de invitados—, ninguna
  conexión directa entre las dos PCs va a establecerse: eso no se arregla con
  configuración, hace falta un TURN. Cuando ese día llegue, se define
  `window.AA_ICE_SERVERS` antes de cargar `rtc.js` y no se toca nada más.
- **El firewall de Windows tiene que dejar entrar a Node** la primera vez. Si
  la otra PC no llega, es lo primero que hay que mirar.

## Pendiente para producción

- La voz ya es WebRTC real entre las dos pestañas. Para producción falta lo de
  afuera: señalización sobre el broker real (MQTT, como en Galicia) y un TURN
  para salir a internet. El código de `shared/rtc.js` no cambia.
- Contexto seguro (`https://` o `localhost`) obligatorio para el micrófono y
  para la cámara.
- Integración real con cámara, TelePASE y terminal de gestión (hoy mockeadas
  a propósito, para la demo).
- Lectura real de QR y de patente (LPR). Hoy el visor y el recorrido son
  reales; lo que está simulado es el reconocimiento.
- Consulta real del pago contra el sistema de cobro, que es lo que permite el
  enganche con ADA. La forma de los datos ya está: hay que reemplazar la
  fuente en `shared/ticket.js`, no el resto del código.
- Tarifa real por hora, para reemplazar el importe de demostración
  (`TARIFAS.horaDemo` en `shared/faq.js`).
