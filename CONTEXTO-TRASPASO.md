# Tótem de Asistencia · Aeropuertos Argentina — contexto para retomar

Documento de traspaso. Si estás leyendo esto en una sesión/modelo nuevo: acá
está todo lo necesario para seguir sin releer la conversación completa.

> Última revisión: 14/08/2026, después de recibir el audio de feedback del
> cliente y las 4 imágenes del manual de marca (`audios-branding/`). En esa
> misma pasada se corrigieron los tres errores que estaban en la demo (logo,
> CSS duplicado, colores fuera de paleta) y se aplicó el pedido de tipografía
> e iconografía. Lo único que queda abierto del feedback es el logo de Comahue,
> que el cliente no mandó.

## Qué es esto

Demo (front-only, sin backend) de un tótem de autoservicio asistido para las
barreras de salida de estacionamiento de Aeropuertos Argentina. Cliente final:
Aeropuertos Argentina. Empresa que instala/opera: **Comahue Seguridad Privada
S.A.** (el mismo tipo de rol que Zynkora ya tiene con el tótem de seguridad de
Banco Galicia — este es un producto hermano, para un cliente distinto, con un
eje de producto distinto: acá es *atención al usuario*, no *vigilancia*).

Se presenta el jueves. Sigue en feedback de estilo — la lógica funcional ya
está resuelta y verificada, lo que se está ajustando es la piel visual.

## Arquitectura (esto no cambió, no hace falta tocarlo)

```
index.html           → landing para navegar a las dos piezas
totem/index.html     → pantalla del tótem: reposo, causas, IA, escalado, llamada, ok, pánico
central/index.html   → SPA del operador: cola + atención + métricas (una sola página, sin recargar)
shared/
  brand.css            → capa de MARCA: institucionales + fuentes auto-hosteadas (base64)
  ui.css               → capa de PRODUCTO: motivos de aeropuerto, componentes, movimiento, a11y
  channel.js           → bus de eventos tótem↔central vía BroadcastChannel (mock de MQTT)
  voice.js             → motor de voz del bot: síntesis nativa + subtítulos
  img/
    logo-aa.jpg          → original del cliente (JPEG, fondo blanco). Fuente, ya no se usa en pantalla
    logo-aa.png          → lockup completo con canal alfa ← el que usan todas las pantallas
    logo-aa-mark.png     → solo el isotipo, con alfa (marca de agua y espacios chicos)
audios-branding/     → manual de marca que mandó el cliente (4 imágenes)
```

Los dos PNG se derivaron del JPEG original: se usa la luminancia como canal
alfa y se pinta la tinta con el gris institucional `#6E7178`. No se redibujó
nada — son el mismo trazo del cliente, recortado y con el fondo blanco vuelto
transparente.

Sin build, sin dependencias, se abre con doble clic. Tótem y central se
comunican en tiempo real entre pestañas del mismo navegador — eventos con
nombres calcados de la convención MQTT real de Zynkora (`assist_request`,
`assist_accept`, `assist_close`, `panic`), para que después sea directo
reemplazar el mock por un broker real.

Hay un `.claude/launch.json` que levanta `python -m http.server 8791` sobre la
raíz. No hace falta para usar la demo (doble clic alcanza), pero sirve para
revisarla en el navegador con render fiel — el panel de preview, si abrís el
archivo por ruta, lo muestra como snapshot estático y ahí **las fuentes
embebidas no aplican y todo se ve serif**. Eso es un artefacto del preview, no
el bug de fuente: servido por HTTP o abierto por doble clic, Kanit carga bien.

## Material de marca recibido (carpeta `audios-branding/`)

Cuatro imágenes del manual de marca oficial. La transcripción del audio de
feedback del cliente estaba acá y **se borró del repo el 02/09/2026**: es una
nota de voz de una persona y el repositorio es público. Lo que decía está
volcado ítem por ítem más abajo, que es lo que hace falta para trabajar.

| Archivo | Qué trae |
|---|---|
| `...16.23.44.jpeg` | Isotipo + wordmark AA en gris, sobre blanco |
| `...16.23.44 (1).jpeg` | El logo en **versión reversa blanca** sobre gris, teal y verde |
| `...16.23.44 (2).jpeg` | Espécimen tipográfico de la marca |
| `...16.23.44 (3).jpeg` | Página de paleta del manual, con hex/CMYK/Pantone y tintas |

## Marca real (no inventar nada de esto)

### Color

La paleta institucional son **tres** colores, no dos. Valores muestreados
píxel a píxel de la página de paleta del manual:

- **Teal `#00A3B8`** — el "celeste" del que habla el cliente.
- **Verde `#94CC78`**.
- **Azul `#3D70B8`** — tercer color institucional del manual. Ya está en
  `brand.css` como `--aa-blue` y se usa en `aa-badge-blue`.

⚠️ **Corrección respecto de versiones anteriores de este documento**, que
decían que "el azul se descartó". Eso está mal escrito y puede llevar a que
alguien borre un token legítimo. Lo que se descartó fue el **azul corporativo
genérico de la exploración inicial**, que no era de la marca y además estaba
usado como color dominante. El azul del manual (`#3D70B8`) es válido, pero es
**terciario**: el cliente pidió explícitamente que la piel visible sea verde,
celeste y blanco ("los colores de Aeropuerto 2000 son verde, celeste y
blanco"). O sea: azul sí existe, azul no manda.

El manual además define **tintas** de cada color (se leen etiquetas de 60%,
75%, 85%) — o sea que aclarar un institucional es un movimiento permitido por
la marca, no una licencia nuestra. Útil para jerarquía sin meter colores nuevos.

Para las superficies oscuras hicimos el movimiento inverso, que el manual no
cubre: bajar la luminosidad en HSL conservando tono y saturación. Quedaron como
tokens en `brand.css` y los usan los fondos de campaña:

| Token | Valor | Contraste con blanco |
|---|---|---|
| `--aa-teal-deep` | `#005A66` | 7.9:1 |
| `--aa-green-deep` | `#325520` | 8.6:1 |
| `--aa-blue-deep` | `#264673` | 9.5:1 |

El criterio fue el de la autocrítica de más abajo: esto es señalética, se lee
parado y de lejos, así que el piso de contraste tiene que ser alto. Los tres
superan holgadamente el 4.5:1 de WCAG AA. **No son colores nuevos** — son los
institucionales a otra luminosidad, y conviene mostrarlos así si el cliente
pregunta por qué el fondo no es el teal exacto del manual.

Nota sobre de dónde salen los tres hex institucionales: se muestrearon los
píxeles de la imagen del manual, que es fiable. El **texto** de esa imagen está
tan comprimido que no se puede leer a nivel carácter, así que los CMYK y los
Pantone quedan sin transcribir: si hacen falta para imprenta, hay que pedir el
manual en PDF o en mejor resolución. El teal y el verde coinciden exactamente
con lo que ya estaba en `brand.css`, y el azul muestreado (`#3F6FB7`) cae
prácticamente sobre el `--aa-blue` que ya teníamos (`#3D70B8`) — la diferencia
es ruido de JPEG, no un color distinto.

### Tipografía

El espécimen del manual lista más familias de las que estamos usando:

- **Kanit** Bold / Medium / Regular
- **Open Sans** SemiBold / Regular / Light
- **Zilla Slab** Light
- **Myriad Variable Concept** Light / Bold

Hoy usamos **Kanit (display) + Open Sans (body)**, que son las dos primeras de
la lista y las únicas **auto-hosteadas en base64** dentro de `brand.css`. Zilla
Slab y Myriad están disponibles como recurso de marca si en algún momento hace
falta un tercer registro, pero **no las metas sin embeberlas también** — antes
las fuentes se pedían por `@import` a Google Fonts y, sin internet al abrir el
archivo, el navegador caía a un fallback tipo Times New Roman. Bug real, ya
resuelto, no reintroducir un `@import` remoto.

### Logo

El original del cliente es `shared/img/logo-aa.jpg`. En pantalla ya no se usa:
las páginas apuntan a `logo-aa.png` (lockup con alfa) y a `logo-aa-mark.png`
(solo isotipo). El JPEG se conserva como fuente.

El manual trae además la **versión reversa blanca** oficial (sobre gris, teal
y verde), que confirma que pintar el logo de blanco sobre color es un uso
aprobado — que es justo lo que hacen las pantallas oscuras vía CSS.

Tamaños en uso: 58px en el header del reposo, 40px en el header de las
pantallas claras, 14px en la placa del tótem físico (ahí va solo el isotipo,
porque el lockup apilado no se lee en una franja de 30px de alto).

**Nunca inventar/redibujar un isotipo.** Si falta un asset de marca (ej. el
logo de Comahue, que el cliente dijo que iba a pasar y todavía no llegó), usar
texto limpio como placeholder, no un logo aproximado.

## Feedback del cliente en audio (14/08) — estado ítem por ítem

La transcripción ya no está en el repo (ver arriba). Esto es lo que pedía:

| Pedido | Estado |
|---|---|
| Respetar la paleta verde / celeste / blanco | Hecho — los 3 fondos de campaña salen de los institucionales |
| Agrandar el tamaño de la letra | Hecho — títulos 52px, cuerpo 18.5px, crédito 11.5px |
| "Se ve como un Times New Roman" | Resuelto (fuentes embebidas en base64) |
| Poner "Operado por Comahue" en la pantalla principal | Hecho |
| Logo de Comahue | **Pendiente**: el cliente nunca lo mandó |
| Más íconos de Aeropuertos, más claros | Hecho — isotipo de marca de agua + ícono sólido de 52px por campaña |
| "En la primer pantalla los íconos son muy 'ah'" | Hecho en lo puntual, **abierto en lo de fondo** |

Sobre el último punto: se reemplazaron los glifos tipográficos que hacían de
ícono (`✈`, `$`, `⟩` — el `⟩` no quería decir nada) por siluetas sólidas
grandes, y la marca de agua ahora es el isotipo real de Aeropuertos en vez de
un carácter suelto. Eso resuelve el "son muy ah" a nivel elemento. Lo que
**no** resuelve es la duda de composición que está más abajo en la autocrítica:
si el reposo tiene que estar armado así. Ese sigue siendo el tema abierto.

## Errores que estaban y ya se resolvieron

Los tres se detectaron mirando la demo servida por HTTP, no leyendo el código,
y los tres están arreglados y verificados:

1. **El logo se renderizaba como un rectángulo blanco sólido** en las dos
   superficies oscuras (header del reposo y placa del tótem). Ambas aplican
   `filter:brightness(0) invert(1)` para pintarlo de blanco, y ese truco
   necesita **transparencia**: `logo-aa.jpg` es un JPEG RGB sin canal alfa y
   con fondo blanco, así que el filtro llevaba *todos* los píxeles a negro y
   después a blanco. Era un cuadrado blanco en la pantalla principal.
   **Arreglado** generando `logo-aa.png` y `logo-aa-mark.png` con alfa; el
   filtro ahora hace lo que decía hacer. Ojo con esto si mañana entra otro
   asset: **el filtro no sirve sobre JPEG**, el logo tiene que traer alfa.
2. **Había dos reglas `.preventivo` en conflicto.** Ganaba la de vidrio
   esmerilado; la otra —barra ámbar `#FFC23D` de ancho completo— era CSS muerto
   de una iteración anterior, y el SVG arrastraba `fill="#3A2600"` hardcodeado
   (el marrón que combinaba con ese ámbar), casi invisible sobre la barra
   translúcida. **Arreglado**: se borró la regla muerta y el signo de
   admiración ahora va **calado** con `fill-rule="evenodd"`, así se lee sobre
   cualquier fondo sin depender de un color fijo.
3. **Los fondos de campaña no eran colores de marca** (`#00495a`, `#0d5c52`,
   `#2f4a1f`, elegidos a ojo). **Arreglado**: ahora son los tres
   institucionales bajados de luminosidad en HSL, conservando tono y
   saturación — tokens `--aa-teal-deep`, `--aa-green-deep`, `--aa-blue-deep`.
   Es también el primer uso del azul del manual como color de superficie.

Y un cuarto que apareció al arreglar los anteriores: al subir el logo del
header de 34px a 58px, su base quedaba en 81px y la barra de recordatorio
arrancaba en 65px — **se pisaban**. La barra se bajó a `top:96px`. Si alguien
vuelve a cambiar el alto del logo tiene que revisar ese valor; quedó comentado
en el CSS.

Después de los cambios se midió la caja de las tres campañas y de la pantalla
de causas: nada desborda los 800px del tótem y no hay solapamientos entre
header, recordatorio, ícono, título, texto, dots, crédito y botonera.

## Autocrítica — por qué el reposo no termina de cerrar

Ajusté detalles sueltos (un ícono, un color, una proporción) sobre la MISMA
composición de base en cada ronda, sin cuestionar si esa composición de base
era la correcta para el tipo de producto real. Concretamente:

- Usé como referencia mental "landing page tipo Apple" — un género pensado
  para que alguien lo mire sentado, con tiempo, en una pantalla chica cerca
  de la cara. Un tótem de estacionamiento es **señalética digital**: se mira
  de pasada, parado, a veces desde el auto, en un garage con luz artificial.
  Es un género distinto, con convenciones distintas (más contraste, foco
  único e inmediato, menos "respirar", menos sutileza).
- Nunca busqué referencias reales de kioscos/tótems de autoservicio
  existentes — diseñé desde principios abstractos ("moderno", "tipo Apple")
  en vez de calibrar contra ejemplos reales del mismo rubro.
- Las correcciones de las últimas rondas (fuente, color, íconos) eran todas
  necesarias y quedaron bien resueltas — pero son ajustes *dentro* de una
  composición que probablemente no es la ideal, no una revisión de la
  composición en sí.

Conclusión: antes de seguir tocando detalles, conviene mirar ejemplos reales
del género (kioscos de autoservicio, señalética de aeropuerto, cajeros/ATM,
autoatención tipo McDonald's) y decidir con eso como referencia si la
composición actual del reposo se mantiene con ajustes, o si conviene
replantearla.

## Historial de esta iteración de estilo (por qué llegamos hasta acá)

1. Bloques de color sólido apilados → feedback: "se ve viejo, tipo web 2015"
2. Ilustraciones SVG dibujadas a mano (avión, barrera, auto TelePASE) →
   proporciones rotas al principio (se recortaban), se arregló el encaje,
   pero el resultado seguía sin verse profesional ("parece un pájaro")
3. Se sacaron las ilustraciones del todo, diseño 100% tipográfico (títulos
   Kanit grandes, marca de agua gigante casi invisible, sin imágenes) — a
   pedido explícito del usuario, inspirado en "estilo Apple"
4. Sobre esa base tipográfica: se arregló el bug de fuente, se corrigió la
   paleta, se rediseñaron los íconos de emoji/trazo-fino a siluetas de relleno
   sólido, se subió el logo a un header fijo
5. La pantalla de causas (la de las 5 opciones) mejoró bien con el color —
   feedback positivo, y se confirma al verla renderizada. Las 3 pantallas de
   reposo/campaña siguen sin convencer pese a varias rondas de ajuste puntual,
   y el cliente ahora lo dijo con todas las letras.
6. **Estado actual**: con el manual de marca en mano se arreglaron los tres
   errores de arriba y se atacó el pedido de iconografía — isotipo real de
   marca de agua, íconos sólidos de 52px por campaña, tipografía más grande.
   La composición del reposo, sin embargo, **no se replanteó**: sigue siendo la
   misma de la ronda 3. Es deliberado, para no rehacer todo a días de la
   presentación, pero es exactamente lo que la autocrítica dice que habría que
   revisar. Queda como la decisión pendiente.

## El replanteo de composición que quedaba pendiente

> 16/08/2026. Todo lo que sigue describe **la única versión que hay hoy en el
> repo**. Se construyó primero en paralelo, en una carpeta `v2/`, y una vez
> aprobada reemplazó a la anterior: el landing y el tótem se sobrescribieron,
> `brand-v2.css` pasó a ser `shared/ui.css` y `voice.js` a `shared/voice.js`.
> **La versión anterior sigue recuperable en el historial de git**, en el
> commit `69c313e` y anteriores, si alguna vez hace falta comparar.

`totem/index.html` enlaza `../shared/brand.css` y **después** `../shared/ui.css`
— en ese orden, porque `ui.css` da por sentados los tokens de `brand.css`. Así
hereda las ocho `@font-face` en base64 sin duplicar ~200 KB.

La **central no se rediseñó**: quedó tal como estaba, y sigue hablando con el
tótem por el mismo `BroadcastChannel('aa-demo')` y los mismos cuatro eventos,
sin un solo cambio en `shared/channel.js`. Verificado punta a punta — escalar
un caso, aceptarlo, cerrarlo, y el pánico levantando la `panic-strip` roja.
Si en algún momento se toca la piel de la central, ahí está `shared/ui.css`
para reusar el mismo vocabulario visual.

### Qué se replanteó y por qué

Esta es la revisión que pedía la autocrítica de más arriba. El reposo pasó de
**un color plano a sangre con todo flotando encima en posiciones absolutas** a
**cuatro bandas en flujo**: chasis oscuro con logo, reloj y ubicación → aviso
de pago sólido → panel de campaña a color → botonera. Es la gramática de la
señalética de aeropuerto: marco fijo, contenido que rota adentro. De paso
elimina por construcción la clase de bug que ya nos mordió una vez (el aviso
pisándose con el logo agrandado): ya no hay dos elementos absolutos
disputándose la misma franja de píxeles.

| Pedido | Cómo se resolvió |
|---|---|
| Que el aviso de pago no esté camuflado | Verde institucional **sólido** con tinta `#1B3A0F`, forma de talón de boarding pass (muescas recortadas con `mask`, no pintadas), Kanit 17px y un barrido de luz cada 6.5s |
| Que el botón de alerta no esté camuflado | Franja de 50px a **ancho completo** en el borde inferior, en el rojo oscuro de marca, con etiqueta de texto y baliza giratoria |
| Identidad de aeropuerto | Vocabulario geométrico en `shared/ui.css`: split-flap, marcas y umbral de pista, barrido de radar, talón perforado, chevrons de wayfinding, trayectorias de vuelo |
| Que no sea monocromático | Cada campaña es **duotono**: base `-deep` + banda diagonal de un segundo institucional + dos halos que derivan + grano. Los tres colores de marca conviven en cada pantalla en vez de turnarse |
| Movimiento | Barrido con `clip-path` al cambiar de campaña, revelación escalonada palabra por palabra, barras de progreso que se llenan en los 5s, transición direccional entre pantallas, onda al presionar |
| Accesibilidad | Bot de voz con subtítulos y orbe animado, más ARIA de base que la v1 no tenía |

### Números que respaldan las decisiones

- El aviso de la v1 (vidrio esmerilado al 13% de blanco) daba **1.26:1**
  contra el fondo de campaña. Como forma, era invisible. El aviso verde de la
  v2 da entre **4.21:1 y 5.06:1** según la campaña, y su texto interno
  **6.73:1**.
- La franja de alerta va en `--aa-panic-dark` (`#B23434`), no en el rojo claro:
  blanco sobre ese fondo da **6.12:1** contra los 4.38:1 del `#D64545`. El
  ajuste vino por pedido estético (el rojo claro pesaba demasiado), pero de
  paso resolvió de raíz un problema de contraste que antes había que compensar
  agrandando la etiqueta.
- Verificado que las 7 pantallas entran en los 800px sin desbordes, también
  con el modo accesible encendido (que agranda cuerpos y áreas táctiles).

### Decisiones que conviene no deshacer sin pensarlo

- **La alerta se dispara manteniéndola presionada 1.2s**, no con un toque.
  Es el pulsador del guardia de garita, no una opción del usuario
  (`README.md`), y hacerlo grande y rojo invita al roce accidental. El hold lo
  deja inconfundible **y** deliberado. Si el cliente lo quiere a un toque, es
  cambiar `HOLD_MS`.
- **Los tres controles no entran en una fila.** Se probó y en 480px el botón
  de alerta terminaba más ancho que el CTA principal: jerarquía al revés. Por
  eso el usuario tiene su fila y la seguridad la suya, al borde inferior.
- **Las locuciones van partidas en frases cortas** y encadenadas por el
  `onEnd` de cada una. No es prolijidad: cada frase es un subtítulo, y una
  frase larga ocupaba cuatro renglones que tapaban la botonera.
- **El subtítulo se ancla a 188px del piso en el reposo** (el borde inferior
  del panel de campañas) y a 0 en el resto. Así nunca tapa ni el CTA ni la
  franja de alerta.
- **Nada de ilustraciones dibujadas a mano.** Los motivos son geométricos y
  sistemáticos, por el antecedente del "parece un pájaro" de la ronda 2.
- **El reloj del header es hora real.** Se descartó poner un tablero de vuelos
  porque serían datos inventados; la identidad se construye con un dato
  genuino.
- **El chasis se tiñe con la campaña activa** (`--chassis`, un tinte muy oscuro
  del tono de cada campaña, derivado bajando luminosidad en HSL igual que los
  tokens `-deep`). El marco fijo azul nocturno hacía un corte demasiado duro
  contra el panel de color: se leían como dos pantallas distintas. Por eso
  `.rp-head`, `.rp-bar` y `.rp-credit` **no llevan fondo propio** — si alguien
  les vuelve a poner uno, el efecto se rompe.
- **El indicador `Nivel 2 · Salida E2` va al centro superior**, colgado del
  `.frame` y no del reposo, así se ve en todas las pantallas. Reemplazó a la
  leyenda "DEMO · TÓTEM E2", que no conviene mostrarle al cliente.

### Correcciones tras la primera prueba en pantalla

Tres bugs reportados por el usuario resultaron ser **el mismo bug**, y vale
tenerlo presente porque es una trampa fácil de repetir:

> El subtítulo del bot se ocultaba con `transform:translateY(105%)`. Eso lo
> saca del marco **solo si está anclado a `bottom:0`**. En el reposo está
> anclado más arriba (apoyado en el borde del panel de campañas), así que su
> posición "escondida" caía adentro del marco, justo encima de la botonera. Y
> como no tenía `pointer-events:none`, además de taparla **se comía los toques**.

Síntomas que producía: no se veía "Necesito ayuda" al activar la voz; el tótem
parecía volver sin botones después de cerrar una atención; y la quinta causa
("Otra situación") no llegaba nunca a la central, porque mientras el bot leía
las cinco opciones el subtítulo la tapaba e interceptaba el toque.

Cómo quedó resuelto:

- `.caption` lleva **`pointer-events:none` siempre**. Es informativa; no debe
  interceptar un toque en ningún estado.
- Se oculta con **`opacity` + `visibility`**, no empujándola fuera del marco.
  El desplazamiento de 12px quedó como gesto, no como mecanismo.
- El offset en el reposo **se mide** (`offsetPanel()`), no se escribe a mano.
  El valor fijo de 188px se desalineó apenas cambió el alto del header al
  mover el indicador de nivel — exactamente el mismo tipo de acople frágil que
  ya había causado el pisado logo/aviso en la v1.

Otros dos arreglos de la misma ronda:

- **La transición de campaña dejaba ver una columna de color plano** y cortaba
  el título al medio: el barrido `clip-path` corría 0.78s mientras el texto ya
  estaba entrando, y la campaña saliente pasaba a `opacity:0` de inmediato, así
  que detrás del barrido asomaba el fondo del panel. Ahora la saliente conserva
  una clase `prev` durante el barrido (queda visible en `z-index:1`), el barrido
  bajó a 0.55s y el texto arranca recién cuando terminó.
- **`body.a11y .alert-btn` le ganaba por especificidad a `.alert-btn.strip`** y
  le devolvía a la franja el alto que se le quería bajar. La regla se sacó del
  bloque de accesibilidad y el alto lo fija la propia variante `strip`.

### El port del motor de voz

`shared/voice.js` viene de `zynkora-galicia/totem/voice-engine.js`. Diferencias:

- Se descartaron `listen()` y `matchFaq()`: sin micrófono. El mic exige
  contexto seguro (HTTPS o localhost) y rompería el "se abre con doble clic".
- **Se corrigió un bug del original**: `getVoices()` es asíncrono en Chrome y
  el original lo llamaba de forma sincrónica, así que la primera locución se
  quedaba sin voz en español. El port cachea las voces y escucha
  `onvoiceschanged`.
- El motor arranca **apagado**. El toque en el botón "VOZ" es el gesto de
  usuario que los navegadores exigen antes de dejar sonar la síntesis.
- Los subtítulos se emiten **siempre**, incluso sin `speechSynthesis`
  disponible: en un garage con eco son ellos los que garantizan la comprensión.

### Pendiente

El **logo de Comahue** sigue sin llegar. Aparece como texto limpio al pie del
reposo — placeholder tipográfico, nunca un isotipo aproximado.

## Fase 2 — triage, lectores y demo modificable en vivo (27/08/2026)

Lo que sigue es lo que se agregó después del replanteo de composición. La
composición **no se volvió a tocar**: la gramática de bandas del reposo, los
motivos de `ui.css` y el criterio de "señalética, no landing" quedaron como
estaban, y todo lo nuevo se escribió adentro de ese vocabulario.

### El diagnóstico cambió, y eso cambia el argumento de venta

Con el ticket físico real y las capturas del bot de WhatsApp en la mano quedó
claro que **ya existe un canal de pago anticipado y casi no se usa**. El QR del
ticket lleva a **ADA**, el bot de WhatsApp de Aeropuertos Argentina: acepta
términos, pide una foto del ticket, la lee, calcula el monto con descuento,
manda un link de Mercado Pago que **vence en 5 minutos** y factura por mail.

O sea: el embudo de la salida no es por falta de un canal de pago. Es de
adopción y de fricción. La gente no lo ve, no lo usa a tiempo, o lo intenta y
el link le vence antes de llegar a la barrera.

**El tótem no reemplaza a ADA: es la red de contención de lo que ADA no llegó
a resolver.** Ese es el argumento central de la propuesta, no un detalle
técnico, y está construido adentro del producto: el escenario "link de pago
vencido" es uno de los tres que el presentador puede elegir en el panel de
demo, justamente porque es el caso que ADA sola no cubre.

Dato lateral: la infraestructura de tickets/QR es de **EC Parking**
(`ecsolutions.uy`). Hay un vendor incumbente ahí, útil de saber si alguna vez
se habla de integración real.

### Lo que se relevó del sitio oficial (y por qué está anotado)

El bot de triage no inventa nada: cada respuesta sale del material público de
Aeropuertos Argentina y **cada entrada de `shared/faq.js` lleva su fuente**.
Lo relevado el 27/08/2026:

| Dato | Fuente |
|---|---|
| 15 minutos de cortesía; superados, se cobra una hora completa | sitio oficial |
| Después de la primera hora, fracciones de 30 min con tolerancia de 5 | sitio oficial |
| Desde las 6 horas aplica cobro por estadía | sitio oficial |
| Obligatorio abonar antes de subir al vehículo | sitio oficial |
| Pago por WhatsApp (ADA): QR → foto del ticket → link de pago, **25% OFF** | sitio oficial |
| Terminales de autoservicio: escaneás, pagás y tenés **15 min para salir** | sitio oficial |
| TelePASE: carriles exclusivos, débito automático, 25% OFF | sitio oficial |
| 15 minutos de tolerancia entre el pago y la salida | cuenta oficial @AeropuertosAR |
| Larga estadía: Tienda Online, hasta 48 hs antes, desde 7 días | sitio + tienda |
| Exención por discapacidad (SIA) y por veterano de Malvinas | sitio oficial |
| Centro de Atención (+54 11) 3987 4150 | sitio oficial |
| E3 multinivel de Ezeiza: 713 cocheras, 4 pisos + terraza | sitio oficial |

Dos avisos para quien siga:

- El sitio es una **SPA**: el texto no está en el HTML servido, vive en el JSON
  de la página. Un `curl` devuelve un cascarón vacío. Hay que leerlo
  renderizado.
- El descuento por WhatsApp figura como 20% en el posteo de la cuenta oficial
  y como 25% en el video institucional del sitio, que es más nuevo. Se usa
  **25%**, y está en un solo lugar (`AAFaq.tarifas.descuento`), no repetido
  dentro de los textos.
- **El valor de la hora no lo publica el sitio.** El importe que muestra el
  lector de ticket es de demostración y está marcado como tal en el código
  (`TARIFAS.horaDemo`). Si el cliente pasa la tarifa real, se cambia ahí y
  listo.

### Archivos nuevos

```
shared/rtc.js       → canal de voz real tótem↔central (WebRTC, señalizado por
                      el mismo bus de eventos)
shared/faq.js       → base de conocimiento: 14 preguntas frecuentes reales con
                      su fuente, tarifas/plazos oficiales, y los guiones de
                      triage por causa
shared/ticket.js    → el ticket del auto que está en la barrera, mockeado sobre
                      el ticket físico real (nro, patente, ingreso) + consulta
                      de pago con tres escenarios
shared/i18n.js      → multi-idioma del tótem (es / en / pt)
shared/features.js  → panel de control de la demo: toggles, presets y atajos
```

`shared/ui.css` sumó el vocabulario visual de lo nuevo (burbujas del usuario,
opciones tocables, visor de lectura, chapa de patente, filas de ocupación,
selector de idioma). El CSS del **panel de demo no está ahí**: se inyecta desde
`features.js`. Es a propósito — `ui.css` es la capa de producto y el panel no
es producto; el día que se saque, se borra un archivo y no queda CSS huérfano.

### El panel de demo (el pedido de "modificable en vivo")

Se abre **sosteniendo 1,2 s la esquina superior izquierda**, o con
**Ctrl+Alt+D**. No hay nada visible en pantalla: si el cliente ve un botón de
"opciones", deja de mirar el producto.

- Botones **Simple** y **Premium** que hacen el salto entero de una propuesta a
  la otra de un toque.
- Un toggle por feature. Cada uno prende o apaga una clase en `<body>`
  (`feature-qr`, `feature-lpr`, …) — el mismo mecanismo que ya usaba
  `body.a11y`. Todo el CSS y el JS de lo nuevo está escrito detrás de su clase
  y **oculto por default**, así que prender y apagar es instantáneo.
- **Escenario del auto en la barrera**: ya pagó por WhatsApp / su link venció /
  nunca pagó. Es el guión de la demo.
- **Atajos**: simular la llegada de un auto, forzar la lectura del ticket sin
  esperar la animación, volver al reposo, sembrar un caso en la cola de la
  central.

El estado vive **en memoria y nada más** (nada de `localStorage`): la premisa
del proyecto es "se abre con doble clic", y un tótem que arranca con features
prendidas de una demo anterior sin que nadie sepa por qué es peor que
reconfigurarlo. Los toggles **se sincronizan entre el tótem y la central** por
su propio `BroadcastChannel('aa-demo-flags')` — aparte del canal `aa-demo`, que
imita los tópicos MQTT reales del producto y no tiene por qué ensuciarse con el
control remoto de la presentación. Una pestaña que abre tarde saluda y adopta
el estado de la que ya estaba.

### Qué features hay, y de qué lado de la propuesta caen

| Toggle | Propuesta | Qué hace |
|---|---|---|
| Bot de triage | Simple · **prendido** | Hasta 5 preguntas con el FAQ real antes de escalar |
| Detección de QR | Premium | Lee el ticket, muestra el monto con descuento y cobra |
| Detección de patente | Premium | Lee la patente al llegar el auto al carril |
| Enganche con pago ADA | Premium | Cruza la patente con el pago de WhatsApp |
| Señalética de ocupación | Premium | Lugares libres por nivel, en el reposo |
| Analítica predictiva | Premium | Proyección de picos en la central |
| Multi-idioma | Premium | Español, inglés y portugués |

El **enganche con ADA es un toggle aparte del lector de patente** a propósito.
Con el lector solo, la pantalla dice "patente leída, pero sin enganche con el
sistema de cobro no puedo saber si está paga". Con el enganche, el mismo caso
se cierra sin que el tótem intervenga. Ese contraste, prendiendo y apagando un
switch delante del cliente, es la demostración más corta de por qué la
integración vale.

### El bot de triage

El guión vive en `shared/faq.js` y el recorrido en el tótem: cambiar una
pregunta o sumar una causa no debería obligar a tocar la pantalla. Hay un guión
por causa (ticket impago, pagué y no abre, larga estadía, otra situación);
TelePASE sigue resolviéndose solo como antes, sin preguntar nada, porque la
causa ya es lo bastante específica.

- Se contesta **tocando opciones**, no escribiendo: es un tótem.
- Cuando la respuesta sale del FAQ oficial, la burbuja lleva encima
  **"Fuente: Aeropuertos Argentina"**. Es la diferencia entre un bot que
  improvisa y uno que cita.
- **Techo de 5 preguntas.** Si no resolvió en cinco, no lo va a resolver en la
  sexta: escala.
- La salida a un humano está en **todos** los pasos, en tono secundario.
- Al escalar, el `assist_request` viaja con dos campos nuevos y opcionales:
  `triage` (lo que se preguntó y contestó) y `ticket`. La central los muestra
  en **Contexto del bot**, y la cola marca las sesiones que pasaron por el bot.
  Los cuatro campos de la v1 van intactos: si mañana se apaga el triage, la
  central funciona igual.
- El historial se manda **siempre en español**, aunque el pasajero haya usado
  el tótem en inglés: lo lee un operador de acá.

### Qué es mock y qué no (actualizado)

Sigue el mismo criterio de siempre: se mockea el dato, nunca el recorrido.

- **La cámara se pide de verdad.** Con `file://` el navegador la niega —origen
  opaco, el mismo problema que ya tenía el micrófono— y el visor cae a un fondo
  sintético sin romper nada. Servida por HTTP desde `launch.json`, se ve la
  cámara real. En los dos casos el recorrido es idéntico, que es lo que hace
  que la demo no dependa de la luz de la sala.
- **La detección no corre**: el resultado aparece a los ~3 segundos, y hay un
  atajo en el panel para que aparezca al instante.
- **Los sensores de ocupación no existen**: los números derivan solos. Las
  capacidades sí son las publicadas.
- **La proyección de picos está sembrada**, como el resto de las métricas.

### Decisiones que conviene no deshacer sin pensarlo

- **El panel de demo no se guarda en disco.** Ver arriba.
- **Su CSS no está en `ui.css`.** Ver arriba.
- **Las opciones que dependen de una feature apagada no se muestran**, y los
  guiones están escritos para seguir teniendo sentido sin ellas: por eso
  "escanear el ticket acá" convive con "pagar por WhatsApp".
- **Apagar una feature limpia la pantalla que la justificaba.** Apagar el
  lector de QR con el lector abierto devuelve a la lista de causas; apagar el
  multi-idioma vuelve todo a español. Dejar la pantalla en inglés y sacarle al
  mismo tiempo el selector sería peor que no tener la feature.
- **Salir del lector apaga la cámara.** Si queda prendida, el led del kiosco
  sigue encendido en una pantalla que ya no lee nada, y en un tótem eso se lee
  como que te está filmando.
- **La ocupación entra como una campaña más de la rotación**, no como una
  pantalla aparte: el reposo ya es donde la gente mira. Al prenderla o apagarla
  se rehacen el orden, las barras de progreso y el temporizador — con un número
  fijo de barras quedaba una que no se llenaba nunca.
- **El texto de las campañas se reescribe en cada pase**, no una sola vez al
  construir: así el cambio de idioma se ve en la campaña siguiente y no hay que
  recargar.
- **La voz elige la voz del navegador según el idioma activo.** Sin eso el
  tótem leía el inglés con voz española y no se entendía nada
  (`pickVoice(etiqueta)` en `voice.js`).
- **El subtítulo queda detrás del overlay de patente**, igual que en la
  pantalla de pánico. Ahí el texto ya está en cuerpo grande sobre la pantalla
  —que es justo lo que el subtítulo viene a resolver— y encimarlo taparía los
  botones.

### Verificado en esta pasada

Servido por HTTP, sin un solo error de consola, y recorrido punta a punta:
triage completo con cita del FAQ y vuelta al paso anterior, lectura de ticket
con cobro y su continuidad con el lector de patente (quien paga en el tótem
después abre la barrera solo), los tres escenarios del auto, escalado con
contexto llegando a la central, sincronización de toggles entre pestañas
—incluida una pestaña abierta tarde—, los tres idiomas, el modo accesible y el
pánico. Ninguna pantalla desborda los 800 px.

### Correcciones tras la primera prueba del chat

Tres problemas reportados mirando la demo andando, y los tres tenían causas
distintas aunque se vieran como uno solo ("el chat queda tapado abajo"):

1. **El chat no scrolleaba: se desbordaba.** `.chat` estaba en `flex:1`, que
   es `1 1 0%`: la caja medía exactamente el espacio disponible y las burbujas
   de más se salían por abajo. Como ese desborde es *visible*, `.body-pad` —el
   que tiene `overflow-y:auto`— calculaba que no había nada que scrollear y no
   aparecía la barra. La conversación se iba literalmente fuera de la pantalla
   sin forma de llegar a ella. Ahora es **`flex:1 0 auto`**: la caja crece con
   el contenido, el pad scrollea de verdad y `scrollChat()` puede pegar el
   último mensaje al fondo. El `flex-grow:1` se conserva para que con pocas
   burbujas sigan quedando arriba y no centradas.
2. **El subtítulo tapaba lo último del chat.** El espacio reservado al pie era
   un `104px` fijo en modo accesible, y una frase de dos renglones ocupa más
   que eso. Ahora se **mide** el alto real del subtítulo y se publica en
   `--caption-h`, que `.body-pad` (y `#llamada .body-pad`, donde vive el botón
   de cortar) usan en su `padding-bottom`. Mismo criterio que `offsetPanel()`:
   medir, no escribir el número a mano.
   · Detalle que costó encontrar: la medición estaba adentro de un
   `requestAnimationFrame` y **en una pestaña que no está pintando eso no
   dispara nunca**, así que la reserva no se hacía y el bug parecía seguir. Se
   mide de forma sincrónica — `getBoundingClientRect()` ya fuerza el layout.
3. **La voz se cortaba entre mensajes.** El chat encadenaba con un
   temporizador fijo, y como cada `speak()` arranca con un
   `speechSynthesis.cancel()`, el mensaje siguiente cortaba la locución del
   anterior por la mitad. Ahora, con la voz prendida, **el mensaje siguiente
   espera el `onEnd` del anterior**. Con dos salidas de emergencia: si a los
   ~1,2 s la síntesis ni siquiera arrancó (máquina sin voces instaladas) se
   sigue al ritmo de lectura, y si arrancó pero nunca avisa que terminó hay un
   plazo largo calculado un 20-25% por encima de lo que dura realmente una
   locución. Sin la voz prendida, el ritmo lo marca el largo del texto.

Y una cuarta, de guión: **volver a un paso ya preguntado ya no lo vuelve a
preguntar**, sólo reofrece las opciones. Cuando alguien preguntaba algo al
costado ("¿cuánto me van a cobrar?") y volvía, la misma pregunta aparecía dos
veces en el chat y empujaba las opciones fuera de la pantalla.

### El canal de voz dejó de ser un dibujo (`shared/rtc.js`)

Reportado probando la demo: *"cuando hablo con la estación de monitoreo no hay
un canal de voz establecido, no me escucho"*. Era correcto — la llamada venía
siendo puro dibujo desde la v1: la onda se movía sola con números al azar y no
había audio de ninguna clase.

Ahora es **WebRTC real entre las dos pestañas**. Micrófono real, audio real, y
la onda dibujada con el espectro de lo que suena: el tótem muestra su **propio**
micrófono —que es lo que le contesta a la persona la primera duda de cualquier
llamada, si del otro lado la escuchan— y la central muestra **lo que le llega**.
El botón de silencio corta la pista de verdad, de los dos lados.

Se puede hacer sin backend porque WebRTC conecta los pares directo: lo único
que necesita de afuera es un canal para ponerse de acuerdo, y ese rol lo cumple
el `BroadcastChannel` que ya existía, con tres eventos nuevos (`rtc_offer`,
`rtc_answer`, `rtc_ice`, documentados en `channel.js`). Como las dos puntas
están en la misma máquina, los candidatos locales alcanzan: **no hace falta
STUN ni TURN**. En producción eso es el broker real (MQTT, como en Galicia) más
un TURN para salir a internet, y `rtc.js` no cambia.

Dos límites que conviene tener presentes al mostrarlo:

- **Necesita `http://localhost`.** El micrófono exige contexto seguro y con
  `file://` el navegador lo niega, igual que a la cámara. En ese caso el estado
  dice "audio simulado · sin micrófono" y la llamada vuelve a ser la de antes,
  sin romperse. Ese texto en pantalla es parte del arreglo: la diferencia entre
  "no me escucha" y "está simulado" tiene que estar dicha.
- **Las dos pestañas comparten micrófono y parlante**, así que sin ayuda esto
  sería un acople. Se piden `echoCancellation`, `noiseSuppression` y
  `autoGainControl`. Para una demostración prolija, auriculares de un lado o
  silenciar una punta.

Detalle de implementación que es fácil romper: un candidato ICE puede llegar
**antes** que la descripción remota. Si se agrega en ese momento el navegador lo
rechaza y se pierde una ruta, así que los que llegan temprano se guardan y se
aplican cuando la descripción está puesta.

### El panel de demo no se encontraba

Segundo reporte de la misma prueba: *"¿todas estas opciones de propuestas
simple y pro dónde están?"*. El gesto estaba tan escondido que no lo encontraba
ni quien lo escribió. Tres cambios, sin exponerlo al cliente:

- **F2** abre el panel, además del acorde. En el medio de una presentación, con
  una mano en el mouse, un acorde de tres teclas es justo lo que no se acuerda
  nadie. F2 es seguro porque en estas pantallas no se escribe.
- La esquina sensible muestra **un puntito al pasar el mouse por encima**.
  Invisible mientras nadie la busca —o sea, invisible para el cliente y en
  cualquier captura— y encontrable para quien presenta. Lleva `title`, así que
  el navegador también sopla el atajo.
- El **landing tiene ahora un selector Simple / Premium a la vista**. Es la
  única pantalla del proyecto donde el control puede estar visible, porque es
  nuestra y no la del cliente: se elige la propuesta antes de abrir el tótem y
  la central, y el estado viaja solo a las dos (incluso a las ya abiertas).

### Una fuga que apareció probando

Los callbacks del triage estaban sueltos: cancelar en el medio de una
conversación y arrancar otra causa dejaba a los pendientes de la primera
escribiendo sobre la segunda —o reventando contra un `triage` ya nulo. Ahora
cada callback queda **atado a su conversación** (`deTriage`): si cuando le toca
correr la conversación ya no es la misma, no hace nada.

### Pendiente

- El **logo de Comahue** sigue sin llegar (desde el 14/08). Sigue como texto.
  Decisión del 27/08: se deja así por ahora.
- **La tarifa por hora es nuestra** (`TARIFAS.horaDemo`), decidido el 27/08.
  Está en un solo lugar y ningún texto la tiene escrita adentro, así que
  reemplazarla por la real el día que llegue es cambiar una línea.
- Las **traducciones** están escritas a mano: español e inglés completos, y
  portugués también. Si el cliente tiene glosario propio (sobre todo para
  "tótem", "barrera" y "estadía"), conviene pasarlo. Si el portugués molesta
  para la presentación, se saca sacándolo de `AAI18n.langs`.
- Este directorio **no es un repositorio git** (llegó como zip, sin `.git`), así
  que la fase 2 no está en una rama aparte. Cuando se reintegre al repo bueno,
  va como rama propia.

## Fase 3 — la demo repartida en dos máquinas (01/09/2026)

Pedido: *"¿cómo podemos probar el funcionamiento en 2 PCs, que una maneje la
central y la otra el tótem, y se puedan comunicar por voz?"*. Hasta acá no se
podía, y por dos motivos distintos que conviene no confundir.

**Uno: el bus no cruzaba de máquina.** `BroadcastChannel` conecta pestañas del
mismo navegador y nada más. Con el tótem en una PC y la central en otra, el
`assist_request` no llegaba a ningún lado: cada máquina veía una demo completa
pero aislada.

**Dos: fuera de `localhost` no hay micrófono.** `getUserMedia` exige contexto
seguro. `http://192.168.x.x` no lo es, así que en la segunda PC la llamada caía
a "audio simulado" — justo lo que la fase 2 había dejado de ser.

### Lo que se agregó

```
demo-server.js   → servidor de la demo: estáticos + relay del bus + HTTPS con
                   certificado autofirmado. Node pelado, sin `npm install`.
shared/net.js    → envuelve BroadcastChannel y espeja cada mensaje contra el
                   relay. Es lo único que toca el bus.
```

Más tres líneas de `<script src="…/net.js">` (una por página, antes de
`channel.js` y `features.js`), el cartel de estado en el landing, y dos
correcciones chicas que salieron de esto y se listan abajo.

**`channel.js`, `features.js` y `rtc.js` no cambiaron de comportamiento.** Esa
era la restricción de diseño: `net.js` es un envoltorio, no una API nueva. El
día que esto se conecte al broker real se borra el archivo y se saca su
`<script>` — no queda una llamada suelta en el código de producto, ni un
`if (hayRed)` desparramado. Mismo criterio que el CSS del panel de demo, que se
inyecta desde `features.js` y no ensucia `ui.css`.

### Por qué SSE y no WebSocket

El relay es `GET /_bus` (un stream de Server-Sent Events) para bajar y
`POST /_bus` para subir. Un WebSocket habría sido lo "esperable", pero Node no
trae servidor de WS en la biblioteca estándar: o entra una dependencia y con
ella un `npm install`, o hay que escribir a mano el handshake y el enmascarado
de frames. SSE es HTTP común, entra en cincuenta líneas, y `EventSource`
reconecta solo cuando la wifi parpadea. Para un bus que mueve JSON chico en una
dirección predominante, el WebSocket no compraba nada.

El relay no interpreta nada: reparte cada mensaje a todos los clientes menos al
que lo mandó, y no guarda historial —igual que un tópico MQTT sin retención—.
Es a propósito: la lógica ya está escrita en las dos páginas y no tiene por qué
mudarse al servidor.

### La deduplicación, que es la parte que no se ve

Con dos pestañas en la MISMA máquina, un mensaje llega ahora por dos caminos: el
`BroadcastChannel` nativo y el relay. Sin nada que lo impida, la central
mostraba cada caso dos veces.

Cada mensaje viaja adentro de un sobre con id único y se entrega una sola vez
por pestaña. El emisor **marca su propio id como visto antes de mandarlo**, así
el eco no le vuelve. Alcanza con eso y no hace falta elegir un transporte según
el estado de la red, que era la alternativa: apagar el `BroadcastChannel`
mientras hay relay deja una ventana fea justo cuando el servidor se cae, que es
cuando menos conviene perder mensajes.

### El HTTPS y su certificado

`demo-server.js` genera con `openssl` un autofirmado con la IP de LAN adentro
del SAN —sin eso Chrome ni siquiera ofrece el "continuar igual"— y lo regenera
solo cuando la IP cambia, que es lo que pasa cada vez que la máquina se conecta
a otra wifi. Va a `certs/`, ignorado por git.

El navegador avisa que no es de confianza y hay que aceptarlo una vez por
máquina. Es feo delante de un cliente: si la demo se hace en un lugar fijo,
conviene `mkcert` (certificado que el sistema sí acepta) y guardar el par en
`certs/` — el servidor lo usa tal cual, no hay que tocar código.

Las dos puntas, HTTP y HTTPS, comparten el mismo relay. Es a propósito: son
orígenes distintos, así que ni siquiera el `BroadcastChannel` nativo los une, y
sirve para probar el camino de red sin levantarse de la silla.

### Dos correcciones que salieron de esto

1. **La central decía "abrí la demo desde localhost"** cuando no había
   micrófono. Con la demo en dos máquinas eso es directamente un consejo
   equivocado: la otra punta entra por `https://<ip>:8792`, que también es
   contexto seguro. Ahora dice "hace falta localhost o https".
2. **`rtc.js` tenía `iceServers: []` escrito a mano.** Sigue vacío por default
   —dos PCs en la misma red local se conectan con candidatos de host, sin STUN
   ni TURN—, pero ahora lee `window.AA_ICE_SERVERS` si está definido. El día
   que las dos puntas no compartan red, se define el global y `rtc.js` no se
   toca.

### Verificado en esta pasada

Con el tótem en `http://localhost:8791` y la central en
`http://192.168.1.128:8791` —**orígenes distintos, que es lo que hace válida la
prueba**: el `BroadcastChannel` nativo no puede unirlos, así que lo único que
puede haber funcionado es el relay—:

- Triage completo hasta escalar, y el caso apareciendo en la cola de la otra
  punta con su marca de "TRIAGE · 1 PASOS".
- La central tomando la sesión y el tótem pasando solo a la pantalla de llamada
  con el nombre del operador. O sea: ida y vuelta, no sólo ida.
- El preset Premium aplicado en la central prendiendo las siete clases
  `feature-*` en el tótem.
- Sin un solo error de consola en ninguna de las dos.

Lo que **no** se pudo verificar acá es el audio: el navegador de prueba bloquea
el micrófono, así que la llamada quedó en "audio simulado". El camino de
señalización sí quedó probado —es el mismo bus—, pero la voz entre dos máquinas
hay que escucharla en las dos máquinas.

### Lo que pasó en la primera prueba real con dos PCs

La segunda máquina entró por `http://192.168.1.128:8791` en vez de
`https://192.168.1.128:8792`. Resultado: la demo se veía entera, el bus cruzaba
y los casos llegaban a la cola — pero **a esa punta el navegador nunca le
preguntó por el micrófono** y la llamada quedó en audio simulado, mientras que
la punta en `localhost` sí pedía permiso. Desde adentro parecía que el canal de
voz estaba roto; en realidad estaba bien y la URL estaba mal.

Lo que hace que este error sea caro es que **es silencioso**: Chrome no avisa
que el origen es inseguro, simplemente no ofrece el permiso. Dos puertos, uno
anda y el otro se ve idéntico.

Por eso ahora `net.js` lo detecta y lo dice en pantalla, con el link correcto.
La condición es angosta a propósito —HTTP, fuera de localhost, y con el
servidor informando que tiene punta HTTPS—, así que el cartel aparece
exactamente en el error de setup y en ninguna otra situación: ni con
`file://`, ni con el `python -m http.server`, ni entrando bien. Es scaffolding
de la demo, no producto: se va con el archivo.

Decisión que se evaluó y se descartó: **redirigir de HTTP a HTTPS
automáticamente** cuando el Host no es localhost. Es más a prueba de todo, pero
deja a la otra persona parada en la advertencia de certificado sin ningún
contexto de por qué. El cartel explica primero y después ofrece el link, que
para algo que se hace delante de un cliente es mejor.

### La oferta que se perdía (el bug que sólo aparece con dos máquinas)

Segunda prueba real: la punta de HTTPS ya pedía el micrófono y lo tomaba, pero
la llamada no se establecía y del otro lado no llegaba nada. No era la red ni
el certificado: era una carrera en `rtc.js` que en una sola máquina casi nunca
se pierde y con dos máquinas se pierde **casi siempre**.

La secuencia: la central toma el caso, las dos puntas llaman a `iniciar()`, y
cada una pide su micrófono. La central crea la oferta apenas resuelve el suyo.
El tótem, en la otra PC, todavía tiene abierto el cartel de permiso de Chrome
esperando que una persona toque "Permitir" — y hasta que eso no pasa, no
existe su `RTCPeerConnection`. El handler decía:

```js
if (rolActual !== 'totem' || p.sessionId !== sesion || !pc) return;
```

Ese `!pc` **descartaba la oferta**. Y nadie reintenta una oferta perdida: la
llamada quedaba en "conectando" para siempre, sin error, sin timeout y sin nada
en consola.

En una sola máquina el permiso ya está concedido y `getUserMedia` resuelve
instantáneo en las dos pestañas, así que la ventana de la carrera dura
milisegundos y la demo venía andando. Con dos máquinas la ventana es lo que
tarda una persona en leer un cartel y hacer clic: segundos.

Ahora la oferta que llega temprano se guarda (`ofertaPendiente`) y se contesta
en el primer momento en que hay con qué: justo después de `conectarPar()`. Los
candidatos ICE tenían el mismo agujero un escalón más temprano —se guardaban
sólo si ya existía el `pc`, y si no, se tiraban— y se arregló igual.

Es el mismo error que la fase 2 ya había encontrado y arreglado para los
candidatos que llegan antes de la descripción remota. Faltaba el caso de más
atrás: lo que llega antes de que exista la conexión.

**Cómo se verificó**, ya que el micrófono real no se puede usar desde el
navegador de prueba: se reemplazó `getUserMedia` por un `MediaStream` sintético
—un oscilador contra un `MediaStreamDestination`, que no pide permisos— y se le
puso al tótem una demora artificial de 2,5 s y después de 4 s, que es lo que
simula el cartel de permiso. Las dos puntas en orígenes distintos
(`localhost:8791` y `127.0.0.1:8791`: los dos son contexto seguro, pero
`BroadcastChannel` no los une, así que la señalización viaja obligatoriamente
por el relay).

- Con el guard viejo: `['pidiendo-mic', 'conectando']` y ahí se queda. Espectro
  remoto `null`. Reproduce exactamente lo reportado.
- Con el arreglo: `['pidiendo-mic', 'conectando', 'en-linea']` en las dos
  puntas, y la central midiendo energía real en el espectro de lo que le llega.

### Una confusión de lectura, no un bug

Vale dejarlo escrito porque va a volver a pasar: **el tótem dibuja su propio
micrófono y la central dibuja lo que le llega.** Fue una decisión de la fase 2
y es la correcta —a la persona parada en la barrera lo que le contesta la
primera duda es ver que la escuchan—, pero tiene un costo cuando algo falla:
del lado del tótem la onda se mueve aunque no haya conexión con nadie, y del
lado de la central la onda queda plana aunque el micrófono propio esté
perfecto. Con la llamada rota, las dos puntas ven exactamente lo que verían si
el problema fuera del otro lado.

### Pendiente

- **Probar la voz de verdad en las dos PCs.** Si no se establece, el sospechoso
  número uno es el aislamiento de clientes de la wifi (común en redes
  corporativas y de invitados): con eso prendido ninguna conexión directa entre
  las dos máquinas se arma, y no se arregla con configuración — hace falta un
  TURN. La red donde se probó esto (`DESIT S.A`) figura como pública, así que
  vale confirmarlo antes de contar con la voz en una presentación.
- **El firewall de Windows** tiene que dejar entrar a Node. Si la otra PC no
  llega ni a ver el landing, es lo primero que hay que mirar — antes que el
  código.
- El resto de los pendientes de la fase 2 sigue igual: logo de Comahue, tarifa
  real, glosario de traducciones.

## Fase 4 — ocho correcciones sobre la demo andando (01/09/2026)

Todas salieron de mirar la demo funcionando, no de leer el código. Van
ordenadas por lo que tienen en común, que es más útil que el orden en que se
pidieron.

### La llamada dejó de ser algo que pasa

Tres de los ocho apuntaban al mismo lugar: **la llamada con una persona
aparecía sin que nadie la hubiera elegido, y una vez adentro no se salía.**

- Opciones como *"Otra cosa"*, *"No pude"* o *"No lo encuentro"* llamaban a un
  operador. La etiqueta no lo decía en ningún lado: quien la tocaba estaba
  contestando una pregunta, no pidiendo una llamada.
- La pantalla de espera (*"Te estamos conectando"*) no tenía salida. Quien se
  arrepentía sólo podía esperar a un operador que ya no necesitaba.
- Cortar la llamada desde el tótem no le avisaba a la central.

Lo que se hizo:

- **Una pantalla de confirmación** (`#confirmar`) por la que pasa toda
  escalada. Es pantalla y no una burbuja más del chat a propósito: la
  diferencia entre seguir contestando preguntas y ponerse a hablar con una
  persona tiene que verse como un corte, no como el paso siguiente.
- **La única opción que la saltea** es la que pide una persona con todas las
  letras. Lleva `directo: true` en `shared/faq.js` (`HUMANO`); volver a
  preguntarle a alguien que acaba de decir "prefiero hablar con una persona"
  es tratarlo de distraído.
- **Las etiquetas que escalaban sin decirlo ahora lo dicen** ("Otra cosa,
  necesito ayuda"). La confirmación igual está: esto es para que se entienda
  *antes* de tocar.
- **Contestar que no vuelve al paso donde estaba**, con sus opciones. Cada
  llamador sabe cuál es su propio "atrás" y se lo pasa a `pedirEscalado`.
- **`assist_cancel`**, evento nuevo del bus, en las dos salidas: cancelar en la
  espera y cortar la llamada. La central lo saca de la cola o cierra la sesión
  activa sin pedirle al operador que tipifique un caso que no llegó a atender.
  Una cola con sesiones fantasma es peor que no tener cola: el operador toma
  una y del otro lado no hay nadie.
- Efecto lateral que valía la pena: **`bot.escalando` y `ver.nodata` pasaron de
  anunciar a recomendar.** Decían "te paso con un operador" y ahora los sigue
  una pregunta — se contradecían solos.

También se arregló algo que estaba de antes: el **Cancelar del chat** hacía
`goto('reposo')` y dejaba el triage vivo, con sus callbacks pendientes
escribiendo en una conversación que ya nadie miraba. Ahora hay `cancelarChat()`,
que la cierra. Es la misma familia del arreglo `deTriage` de la fase 2.

### Lo que el bot hacía sin mostrar

Dos pedidos distintos con la misma raíz: **el bot afirmaba cosas sin enseñar de
dónde salían**, y en una presentación eso se lee como magia.

- **TelePASE.** Decía "estoy revisando tu dispositivo" y tres segundos después
  "ya lo validé", sin nada en el medio. La primera pregunta de cualquiera que
  lo mire es *"¿contra qué revisó?"*. Ahora enseña la consulta en una ficha
  dentro del chat: con qué dato la hizo (la patente), a qué sistema, y cuál de
  los cuatro controles falló — adhesión y dispositivo en verde, lectura del TAG
  y pago de la salida en rojo. Los datos salen de `AATicket.telepase()`, mock
  como todo lo demás pero con la forma de la respuesta real.
- **Verificación de pago.** Consultaba el pago sin haber leído el ticket. El
  sistema de cobro se consulta *por ticket*, y en la barrera nadie tipea un
  número de trece dígitos: ahora, con el lector de QR prendido, primero lee y
  después consulta. `ticketEscaneado` evita mandar a escanear dos veces lo
  mismo, y el lector abierto en ese modo no ofrece pagar — lee y sigue solo.

### El cobro tenía un botón donde iba un paso

"Pagar ahora" saltaba directo a la pantalla de listo. En una demostración de
cobro, ese es justo el paso que el cliente quiere ver.

Ahora hay una pantalla `#pago` con medio (tarjeta o QR de Mercado Pago), espera
y comprobante. **No hay pasarela ni dinero**, y la pantalla lo dice en su pie
("PAGO SIMULADO · DEMOSTRACIÓN"). El QR es decorativo: los módulos salen de un
generador con semilla fija —así no titila entre repintados— y no codifican
nada. Ponerle uno que escanee a algún lado sería peor que no tenerlo, porque
alguien lo va a escanear.

El importe se congela al entrar: la tarifa se recalcula contra el reloj y no
puede cambiar entre que se elige el medio y se aprueba.

Se conserva la continuidad que ya existía: al aprobar, el escenario pasa a
`ada`, así que si después se simula la llegada del auto, la barrera abre sola.

### La composición del reposo

Dos pedidos que se resolvieron juntos porque eran el mismo problema de
jerarquía: **una banda de señalética ocupaba tanto ancho como una acción.**

- **La ocupación salió de la rotación de campañas** y pasó a pantalla propia
  con su botón. Esto **deshace una decisión de la fase 2** —"entra como una
  campaña más y no como una pantalla aparte"— y el motivo por el que se
  deshace es bueno: quien quiere saber dónde hay lugar lo quiere saber *ahora*,
  y esperar a que la rotación llegue a esa diapositiva es pedirle que mire
  publicidad hasta que le toque. La rotación se queda con lo institucional, que
  sí tolera esperar. La pantalla suma el total de todo el estacionamiento, que
  en la diapositiva no entraba.
- **El aviso del carril se achicó a un chip** de ancho por contenido, a la
  izquierda. Comparte fila con el botón de lugares libres, que va a la derecha.
  Con las dos features apagadas la fila entera desaparece: si no, quedaba su
  margen como un hueco sin explicación.

### Modo kiosco

Botón vertical en el borde derecho —y tecla **K**— que saca la carcasa del
mueble y estira la pantalla a todo el viewport, pidiendo además pantalla
completa al navegador. Va **fuera del marco** a propósito, igual que el panel
de demo: es control de la presentación, no del producto, y no tiene por qué
salir en una captura de la pantalla del tótem.

Dos detalles que costaron:

- Salir con **Escape** es un gesto del navegador y no pasa por el botón. Sin
  escuchar `fullscreenchange`, el marco quedaba estirado dentro de una ventana
  normal.
- `requestFullscreen()` devuelve una **promesa que puede rechazar** (política
  del navegador, o sin gesto de usuario) y el `try/catch` no la ve: quedaba un
  unhandled rejection en consola. Se atrapa con `.catch()`, el mismo patrón que
  el `video.play()` del lector.

### Decisiones que conviene no deshacer sin pensarlo

- **La confirmación es una pantalla, no una burbuja.** Ver arriba.
- **`directo: true` es la excepción, no la regla.** Si mañana se agrega una
  opción que escale, lo correcto es que pase por la confirmación; ponerle
  `directo` sólo si la etiqueta ya dice que va a llamar.
- **El QR del pago no codifica nada, y así tiene que quedar** mientras no haya
  cobro real.
- **El cartel de "pago simulado" no se saca** para que la demo se vea más
  prolija. Es lo que separa mostrar un flujo de aparentar un cobro.
- **El botón de modo kiosco vive fuera del marco.** Adentro sería un control
  del producto que el producto no tiene.

### Verificado en esta pasada

Servido por HTTP, sin errores de consola, con el tótem y la central en dos
pestañas: pantalla de ocupación con total y deriva en vivo; modo kiosco
entrando y saliendo; pago por QR y por tarjeta hasta "Pago aprobado" con el
escenario quedando en `ada`; ficha de consulta de TelePASE con sus cuatro
controles; verificación que manda a escanear primero y vuelve sola con el
resultado; confirmación apareciendo en las escaladas implícitas y salteándose
en la explícita; cancelación en la espera y corte de llamada llegando los dos a
la central y vaciando la cola; los tres idiomas en las pantallas nuevas; y el
marco sin desbordar los 800 px en ninguna.

## Fase 5 — el kiosco a escala y la limpieza del reposo (01/09/2026)

Tres correcciones sobre la fase 4, mirando la demo en pantalla completa.

### El modo kiosco estiraba en vez de escalar

Reportado con captura: en pantalla completa la pantalla se deformaba. Estaba
escrito como `width:100%;height:100%`, que en un monitor apaisado convierte una
pantalla de 480x800 en una de 1920x1080 — todo lo de adentro se ensancha, la
tipografía se deforma y las bandas se separan.

Peor que lo estético: **rompe la premisa con la que está escrito todo el CSS
del tótem**, que es una pantalla de 480x800. La verificación de cada fase
incluye "ninguna pantalla desborda los 800 px", y estirando eso deja de
significar nada.

Ahora la pantalla **mantiene sus 480x800 exactos** y se agranda con
`transform:scale(k)`, con `k = min(vw/480, vh/800)` calculado en JS. La
proporción es siempre 0.6 y lo que sobra queda de fondo a los costados, igual
que el tótem de Galicia que se pasó como referencia. El layout interno no se
entera de nada: sigue midiendo lo mismo que en la ventana chica.

Dos cosas que esto arrastra y que es fácil no ver:

- **Las dos medidas del subtítulo estaban en píxeles de la ventana.**
  `offsetPanel()` y `ajustarEspacioCaption()` usan `getBoundingClientRect()`,
  que devuelve píxeles ya escalados, y los aplican adentro del marco, que está
  escalado. Con `k = 1.125` el anclaje se iba un 12%. Se dividen por
  `escalaKiosco()`.
- **El evento `resize` no alcanza.** Entrar y salir de pantalla completa no lo
  dispara en todos los navegadores, y probándolo con viewport emulado se llegó
  a leer un tamaño nuevo con la escala vieja — la pantalla termina más grande
  que la ventana. Se usa un `ResizeObserver` sobre el documento, que mira la
  caja y se entera venga de donde venga el cambio; el listener queda de
  respaldo.

### Se fueron las líneas del reposo

Pedido directo: las marcas de pista sobraban. Eran dos.

- **El umbral** (`.rp-thr.mf-threshold`, las cuatro teclas bajo el
  encabezado): decoración pura, se borró.
- **El pie del panel** (`.rp-foot`): una línea discontinua sobre las barras de
  progreso. Dos líneas apiladas al borde de la campaña se leían como un borde
  roto más que como un indicador.

El **indicador de rotación no se perdió**: pasó a puntos sobre la barra de
acción, que es la forma que ya usa el tótem de Galicia. Ocupa 10 px en vez de
dos bandas, y el punto que corre se estira durante los 5 segundos, así que
sigue diciendo el ritmo y no sólo la posición. Si se prefiere el reposo sin
ningún indicador, es borrar un `div`.

### Los controles subieron

La fila de estado (chip del carril + Lugares libres) estaba debajo del aviso
verde. Ahora va **pegada al encabezado**, antes del aviso: todo lo chico queda
junto arriba y el aviso apoya directo sobre el panel de campañas, sin nada
intercalado.

Dos intentos que no funcionaron y conviene no repetir:

- **Meter el selector de idioma en esa fila.** Con tres cosas, el chip del
  carril se truncaba ("Lector de pa…") en 480 px. El idioma se queda en el
  encabezado.
- **Poner hora e idioma en una sola línea horizontal.** El bloque derecho crece
  hasta el centro y se pisa con la etiqueta de ubicación, que va posicionada
  ahí sobre todas las pantallas. Van apilados: hora arriba, idioma abajo.

También se acortó el texto del chip a **"Lector de patente"** (`lpr.chip`). La
frase larga —"Carril de salida E2 · lector activo"— se conserva para el overlay
del lector, que es donde hay ancho; en el chip la ubicación ya la dice la
etiqueta de arriba.

### Verificado en esta pasada

En 1000x900, 900x1300, 1400x800 y 1920x1080: proporción exacta 0.6 en todos,
la pantalla siempre entra en la ventana y llena uno de los dos ejes, el
subtítulo anclado a 197 px con escala 1.125 contra 198 px sin escalar, la fila
de controles sin truncarse, la fila entera oculta en propuesta Simple, ninguna
marca de pista viva en el reposo, y el marco sin desbordar los 800 px. Sin
errores de consola.

Nota para quien pruebe: **en una pestaña en segundo plano las campañas se ven
en negro.** No es un bug — el navegador no avanza las transiciones CSS de una
pestaña que no está pintando, y el barrido de la campaña queda congelado en su
`clip-path` inicial. Con la pestaña al frente se ve bien. Costó un rato
descartarlo como regresión.

## Nota de repositorio

`zynkora-aeropuertos/` está commiteado como **gitlink** (modo `160000`), o sea
que Git lo trata como submódulo pero no hay `.gitmodules`. Es un repo anidado
por accidente, con su propio remoto
(`github.com/mfaletto/zynkora-aeropuertos.git`) y con los mismos archivos que
la raíz. Un clon nuevo va a traer ese directorio vacío. Conviene decidir cuál
de los dos es el repo bueno y sacar el otro del índice — no es urgente para la
demo del jueves, pero va a confundir a cualquiera que clone.
