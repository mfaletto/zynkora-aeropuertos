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
audios-branding/     → material crudo que mandó el cliente (audio transcripto + manual de marca)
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

Cuatro imágenes del manual de marca oficial + un audio de feedback (está dos
veces, `.ogg.txt` y `.ogg (1).txt`, mismo contenido — es un duplicado).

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

Transcripción en `audios-branding/WhatsApp Audio 2026-08-14 at 15.39.43.ogg.txt`.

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

## Nota de repositorio

`zynkora-aeropuertos/` está commiteado como **gitlink** (modo `160000`), o sea
que Git lo trata como submódulo pero no hay `.gitmodules`. Es un repo anidado
por accidente, con su propio remoto
(`github.com/mfaletto/zynkora-aeropuertos.git`) y con los mismos archivos que
la raíz. Un clon nuevo va a traer ese directorio vacío. Conviene decidir cuál
de los dos es el repo bueno y sacar el otro del índice — no es urgente para la
demo del jueves, pero va a confundir a cualquiera que clone.
