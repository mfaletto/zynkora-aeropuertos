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
3. Si no, escala la sesión a un operador remoto, que atiende por voz, ve la
   cámara del punto, tipifica la causa real y cierra el caso.
4. Tiene un botón de pánico dedicado para el guardia de la garita.
5. La pantalla de reposo también funciona como canal publicitario /
   institucional, con campañas rotando.
6. Tiene un bot de voz opcional (botón **VOZ**) que lee cada pantalla en voz
   alta y muestra subtítulos en alto contraste, para quien no puede leer la
   pantalla o está en un nivel con mucho ruido.

## Cómo está armado

Todo es HTML/CSS/JS estático, sin build ni dependencias — se abre directo con
doble clic, no hace falta servidor.

```
├── index.html              # landing para navegar a las 2 piezas
├── totem/index.html        # pantalla del tótem (reposo, causas, IA, llamada)
├── central/index.html      # cola de atención + métricas (una sola SPA)
└── shared/
    ├── brand.css            # capa de MARCA: institucionales, tipografía embebida
    ├── ui.css               # capa de PRODUCTO: motivos, componentes, movimiento, a11y
    ├── channel.js           # bus de eventos tótem↔central (ver abajo)
    ├── voice.js             # motor de voz del bot (síntesis nativa + subtítulos)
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

### Qué es mock y qué no

- **Mock:** el agente de IA (respuestas guionadas), la llamada de voz (UI
  simulada, sin audio real), la cámara del punto (placeholder), las métricas
  (datos de ejemplo sembrados).
- **Real:** toda la lógica de estado — cola, toma de sesión, cierre,
  tipificación, pánico — corre de verdad, con eventos reales viajando entre
  las dos pantallas.

## Cómo probarla

Abrí `index.html` y desde ahí entrás a Tótem y Central — ideal abrir las dos
en pestañas separadas, una al lado de la otra, para ver el recorrido completo
en simultáneo: escalás un caso desde el tótem y aparece solo en la cola de la
central.

## Pendiente para producción

- Voz real: WebRTC sobre el mismo MediaMTX/go2rtc que ya corre en el stack de
  Galicia (no reconocimiento de voz — es una llamada real entre dos personas).
- Contexto seguro (`https://` o `localhost`) obligatorio para el micrófono.
- Integración real con cámara, TelePASE y terminal de gestión (hoy mockeadas
  a propósito, para la demo).
