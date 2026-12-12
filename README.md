# Basura Moderna — versión 7.4

Portal del colectivo artístico Basura Moderna, región de Valparaíso. Sitio estático hecho con HTML, CSS y JavaScript, sin cuentas, sin ventas y sin rastreo de visitas. Se publica gratis con GitHub Pages y su contenido se edita desde un panel web (Pages CMS).

## Ver el sitio en tu computador

1. En Visual Studio Code, ve a **Archivo → Abrir carpeta** y elige `Basura-Moderna`.
2. Instala la extensión **Live Server** si no la tienes.
3. Haz clic derecho sobre `index.html` y elige **Open with Live Server**.

Desde la 3.1 el contenido vive en archivos de datos (`data/`). Los navegadores no permiten leerlos si abres `index.html` con doble clic: en ese caso la página muestra un aviso pidiendo usar Live Server.

## Publicar con GitHub Pages

1. Sube los cambios al repositorio (rama `main`).
2. En GitHub, entra al repositorio → **Settings → Pages**.
3. En **Source** elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
4. En uno o dos minutos el sitio queda en `https://basuramoderna.github.io/Basura-Moderna/`.

Cada cambio que se guarda en `main` (desde VS Code o desde el panel) se publica solo, en aproximadamente un minuto.

## Editar el contenido desde el panel (Pages CMS)

El panel muestra formularios en español para tocatas, artistas, salas del mapa, Warén FM, Editorial Laucha y los ajustes del sitio. Su configuración está en `.pages.yml`.

**Activarlo (lo hace una sola vez quien administra el repositorio):**

1. Entra a <https://app.pagescms.org> e inicia sesión con la cuenta de GitHub del colectivo.
2. Instala la aplicación de GitHub de Pages CMS y dale acceso solo al repositorio `Basura-Moderna`.
3. Abre el proyecto: aparecerán las secciones del panel.

**Invitar a quienes editan (no necesitan cuenta de GitHub):**

1. En el proyecto, entra a **Collaborators → Invite collaborator**.
2. Escribe el correo de la persona y envía la invitación.
3. La persona entra con ese mismo correo. Puede editar el contenido, pero no la configuración ni invitar a otras personas.
4. Para quitarle el acceso, elimínala de **Collaborators**. Sus cambios anteriores quedan en el historial.

Antes de invitar al equipo, invítate con un segundo correo y prueba lo que ve una persona colaboradora.

**Agregar una tocata nueva:** Panel → **Tocatas** → agrega un elemento al final de la lista → completa nombre, fecha, ciudad y sala (obligatorios), bandas, enlace de entradas, y sube el afiche → **Save**. Si la fecha es de hoy en adelante, aparece en la cartelera; al día siguiente pasa sola a «Eventos pasados» y el botón de compra desaparece. Para sacar una tocata de la portada sin borrarla, apaga **Mostrar en la cartelera del inicio**.

Cada guardado queda registrado en el historial de GitHub y se puede deshacer. Si dos personas editan el mismo archivo a la vez, el panel muestra ambas versiones para elegir antes de guardar.

## Dónde está cada cosa

| Contenido | Archivo | Se edita desde |
| --- | --- | --- |
| Tocatas (cartelera y archivo) | `data/tocatas.json` | Panel → Tocatas |
| Artistas: ciudad, redes, discografía, descripción | `data/artistas.json` (y la pestaña «Artistas» de la planilla) | Panel → Artistas |
| Salas del mapa del circuito (coordenadas) | `data/salas.json` | Panel → Salas |
| Warén FM: programas, rotación, videos | `data/radio.json` | Panel → Warén FM |
| Editorial Laucha: sobre Laucha, fanzine de ejemplo, Habla Basura | `data/editorial.json` | Panel → Editorial Laucha |
| Páginas para compartir cada tocata | `t/` y `assets/compartir/` | Se generan solas (ver abajo) |
| Frases de la marquesina, cantidad de fechas y canales del banner | `data/sitio.json` | Panel → Ajustes del sitio |
| Textos fijos de cada página | archivos `.html` | VS Code |
| Base: estructura, orden, legibilidad | `css/estilos.css` | VS Code |
| Capa Y2K: fuentes, ventanas, stickers, movimiento, barra de sistema, arranque «Basura OS», televisor | `css/capa-y2k.css` y `js/y2k.js` | VS Code |
| Capa punk: títulos recortados, fotocopia, cintas, imperdibles, glitch | `css/capa-punk.css` | VS Code |
| Capa PS2: HUD, logros, 3D low poly, cromo, tribal, polvo, relieve | `css/capa-ps2.css` y `js/ps2.js` | VS Code |

## Fichas de tocata

Cada ficha muestra Fecha, Hora, Lugar, Organiza y Colabora (esta última solo si tiene datos). Después vienen:

- **Descripción:** explicación objetiva de la tocata. Si está vacía, no aparece.
- **En el cartel:** las bandas.
- **Nota de archivo:** comentarios personales o adicionales del colectivo. Si está vacía, se lee «Aún no hay notas sobre esta fecha».
- **Registro fotográfico.**

En **Organiza** y **Colabora** cada nombre puede llevar un enlace opcional. Si una tocata no tiene nada en Organiza, la ficha muestra «Basura Moderna».

El precio, la ticketera y el aviso de edades ya no existen: el único dato de venta es el **enlace de entradas**, que alimenta el botón de la cartelera mientras la fecha está vigente.

## Artistas

Cada nombre que aparece en un cartel, como afichista o como fotógrafx tiene su ficha (`artista.html?id=…`). Todos aparecen en **Tocatas → Artistas del circuito**, como un cartel de festival (musicales) y créditos (visuales). La ficha arma sola la lista de tocatas, afiches y registros fotográficos a partir del archivo. Lo demás (ciudad, redes, discografía y descripción) se completa en `data/artistas.json`, desde el panel o en la pestaña «Artistas» de la planilla.

- Los nombres deben escribirse igual en todas las tocatas para que la ficha los junte. Si alguien aparece con dos nombres válidos (como Seba Encina y «Seba Encina y los Perros de la Calle»), el segundo va en **Otros nombres**.
- El crédito «Afiche por…» de cada ficha de tocata enlaza la ficha del afichista y sus redes. Un afiche de varias personas se escribe «Nombre y Nombre».
- Hoy quedan sin crédito de afiche: Miaw Brat, You So Fly, Basura Invisible, Húsar de los Monos, Lanzamiento Hammuravi, Ignacio Redard, Fin del mundo QL y Hola, soy Dadalú.

## Mapa del circuito

En **Tocatas**, antes del archivo, un mapa muestra las salas de cada ciudad con un punto por sala y la lista de tocatas que hubo ahí. Usa Leaflet y el mapa estándar de OpenStreetMap (sin clave de acceso), oscurecido con CSS para que combine con el sitio; no usa cookies. Las coordenadas están en `data/salas.json` y **son aproximadas**: revísenlas y corríjanlas desde el panel (clic derecho sobre el lugar en Google Maps → copiar las coordenadas) y marquen «Ubicación revisada». Una sala nueva necesita su fila en ese archivo, con el nombre y la ciudad escritos igual que en la tocata.

Cada local es un cuadrito con su sigla que sale hacia un lado del punto exacto. El lado se calcula solo, lejos del local más cercano; si igual tapa a otro (pasaba con Bar Vienés y Von Bar), elige el lado a mano en **Panel → Salas → Hacia dónde sale el cuadrito** (`ne`, `no`, `se`, `so`).

## Compartir una tocata y agregarla al calendario

- Cada ficha tiene un botón **Compartir**. El enlace apunta a `t/<id>.html`, una página con el afiche como vista previa (WhatsApp e Instagram la leen de ahí) que manda de inmediato a la ficha real.
- Esas páginas y sus imágenes (`assets/compartir/<id>.jpg`) se generan con `python3 herramientas/generar_compartir.py`. En GitHub se regeneran solas cada vez que cambian las tocatas, incluso si el cambio se hizo desde el panel (`.github/workflows/compartir.yml`).
- Las próximas fechas (cartelera y fichas) tienen **Agregar al calendario**: descarga un archivo `.ics` que abren Google Calendar, Apple y Outlook, sin pasar por ningún servicio externo.

## Editorial Laucha

La página tiene cuatro partes, en este orden: **Sobre Laucha** (texto e imágenes que se van alternando), **Fanzine de ejemplo**, **Habla Basura** y **Haz tu fanzine**. Habla Basura reúne escritos de amigxs del circuito: cada texto lleva título, autor, fecha y cuerpo (párrafos separados por una línea en blanco), y el botón «Manda tu texto» abre el formulario de Google. Haz tu fanzine arma, en el navegador y sin subir nada, un PDF carta horizontal con las ocho caras impuestas, los dobleces punteados y el corte marcado en rojo.

## Warén FM

La página reproduce una demo corta en MP3 (sube el archivo desde el panel, en «Audio»). El programa completo se descarga desde un enlace externo, como MediaFire: pégalo en **Enlace de descarga del programa completo** y aparece un botón. Guarden siempre una copia propia de cada programa por si el enlace externo se cae.

## Reemplazar la decoración por gráfica propia

Todo está en `assets/decoracion/`. Para cambiar una pieza, reemplaza el archivo **con el mismo nombre y formato**:

- `sticker-*.webp`: stickers recortados de las marcas, con borde blanco.
- `rata-baila.gif`, `estrella-gira.gif`, `proxima.gif`, `en-obra.gif`: gifs animados. Que ningún gif parpadee más de tres veces por segundo.
- `cursor-flecha.png` y `cursor-mano.png`: cursores de 32×32 px o menos.
- `boton-*.png`: botones de 88×31 px del pie. Se muestran a 1,5 veces su tamaño en una sola fila: primero los que llevan a otra página y después los decorativos.
- `estrella-gira.gif`, `estrella-gira-roja.gif`, `estrella-gira-cian.gif`: estrellas giratorias. El sitio las reparte solo por los banners y los costados de cada página (`js/comun.js`, funciones `sembrarEstrellas…`).
- `fotocopia.webp` y `fotocopia-oscura.webp`: textura de tóner, clara y oscura.
- `imperdible.webp`, `imperdible-2.webp`, `cinta.webp`, `cinta-amarilla.webp`: imperdibles y cinta adhesiva.

La imagen que aparece al compartir enlaces en WhatsApp o Instagram es `assets/compartir.jpg` (1200×630 px).

## Banners: estática y zapping

La estática de los banners se dibuja con código en el navegador. Los videos de **Panel → Ajustes del sitio → Canales del banner** se reproducen en todos los banners, en el orden de la lista: cada uno se ve **completo**, y entre uno y otro hay entre 1,6 y 2,5 segundos de nieve (al azar) con el número de canal. Sobre el video, la estática sube y baja de intensidad y a veces la imagen «salta», como en una tele vieja. Con la lista vacía, se ve solo la estática.

Hoy hay cinco canales: `assets/videos/canal-1.mp4` a `canal-5.mp4`.

Para agregar o reemplazar videos:

- **MP4 con H.264**, sin audio, en **1280 × 426 px** o 1920 × 640 (proporción 3:1). No usen H.265/HEVC (el formato por defecto de muchos celulares y editores): Firefox y muchos computadores con Windows no lo reproducen.
- Que pese **menos de 500 KB** por clip. Los cinco actuales suman 1,3 MB.
- Ya oscurecidos: van de fondo, detrás del logo y el texto.
- Lo importante, al centro: en pantallas más angostas se recortan los costados.
- La duración de la nieve se cambia en `js/comun.js`: `const ZAPPING = { nieveMinima: 1600, nieveMaxima: 2500 };` (en milisegundos).

Para ahorrar batería y datos, el zapping se detiene cuando el banner no está a la vista, cuando la pestaña está en segundo plano, cuando el teléfono tiene activado el ahorro de datos y con «reducir movimiento».

## Marquesina

Las frases se editan en Panel → Ajustes del sitio. Salen en orden al azar en cada visita, sin repetir la misma dos veces seguidas; en el inicio, la próxima fecha abre cada vuelta. Escribe `~~así~~` para que una palabra salga tachada en rojo.

## Títulos de sección

Los títulos de sección se escriben en los `.html` y el sitio los arma solo con letras recortadas y cinta de obra. Quien usa lector de pantalla escucha la palabra completa.

Desde la 7.1 la caja amarilla con cinta de obra queda para los títulos principales de cada página. Los secundarios llevan la clase `titular-secundario`: mantienen las letras recortadas, sin caja ni cinta.

## Reglas de las capas (7.1)

Para que la mezcla se lea como intención y no como desorden, cada capa tiene su terreno:

- **Punk fotocopia** (`capa-punk.css`): el contenido. Afiches, cartel de artistas, fanzines, títulos recortados.
- **Y2K** (`capa-y2k.css`, `js/y2k.js`): las herramientas. Ventanas, buscadores, reproductor, televisor, barra de sistema y el arranque «Basura OS». Tiene que verse dosmilero de verdad, no como un guiño.
- **PS2** (`capa-ps2.css`, `js/ps2.js`): el sistema de juego. HUD del banner, mapa, logros y memory card.

Botones: **principal** rojo relleno (`boton rojo`, uno por pantalla) y **secundario** con contorno (`boton`).

## Sonidos

Los sonidos de la interfaz se generan en el navegador (no hay archivos de audio). Al hacer clic suena al azar un blip 8-bit, un scratch de disco o un golpe de bajo digital; al pasar el mouse, estática. Empiezan con el primer clic o toque de la visita y se pueden silenciar con el botón «♪ Sonido», el primero de la fila de botones del pie; la elección queda guardada solo en el navegador de cada persona.

## Accesibilidad y movimiento

El pie tiene un botón **«▶ Movimiento: sí / no»** junto al de sonido: apagado, el sitio se queda quieto en todas las páginas y la elección se guarda solo en ese navegador. Si una persona tiene activada la opción «reducir movimiento» en su sistema, el sitio también se queda quieto: sin marquesina, sin estática, sin stickers ni cintas en movimiento, sin cortes de glitch y sin gifs animados.

Los carruseles de fotos se detienen al pasar el mouse por encima; en el celular, se pausan y reanudan al tocarlos.

## Cuando estrenen dominio propio

1. Compren el dominio (por ejemplo en nic.cl) y en **Settings → Pages → Custom domain** escriban `basuramoderna.cl`. GitHub crea el archivo `CNAME`.
2. Configuren el DNS del dominio según la guía de GitHub Pages y activen **Enforce HTTPS**.
3. Borren la línea `<meta name="robots" content="noindex">` de cada `.html`. Está ahí para que Google no indexe la dirección provisional.
4. Cambien `https://basuramoderna.github.io/Basura-Moderna/` por `https://basuramoderna.cl/` en las etiquetas `og:image` de cada `.html`.

El panel sigue funcionando igual con dominio propio, porque edita el repositorio y no la dirección.

## Fuentes y licencias

Las licencias están en `assets/fuentes/`: Roboto (Apache 2.0), DejaVu Sans Mono (licencia libre de Bitstream Vera y DejaVu), DotGothic16 (SIL Open Font License, `dotgothic16-OFL.txt`; desde la 7.4 es la letra de la interfaz, en una versión engrosada hecha para el sitio: `dotgothic16-gruesa.woff`) y Basura Pixel, una fuente original creada para el colectivo (va en la marquesina y en los íconos de las medallas).

## Warén FM

- **Frecuencia modulada:** el reproductor con la demo (hoy «Señal de prueba» con otro nombre, a la espera del audio original).
- **Transmisiones oficiales:** Panel → Warén FM → Transmisiones oficiales. Título, descripción y enlace de descarga externo.
- **Warén XM** y **Videoteca:** enlaces de YouTube. La página muestra la miniatura y carga el reproductor de YouTube solo cuando alguien pulsa ▶ (así no se cargan cookies de YouTube a quien no lo pide).
- **En rotación:** pega el enlace de la canción en Spotify (aparece el reproductor con la portada) o en YouTube. Si no hay enlace, se ve un recuadro vacío con una nota musical.

## Capa PS2 y logros

La cuarta capa imita la interfaz de un juego de los 2000. Vive en `css/capa-ps2.css` y `js/ps2.js`; para apagarla, quita esas dos líneas de cada `.html`.

- **HUD en los banners:** barra de estado con la hora real de Chile, una alerta que cambia cada pocos segundos, el radar «BM-SCAN» con un globo 3D de alambre donde un punto rojo marca La Calera, una cinta diagonal con una frase y una anotación que señala el dibujo. Los textos están al principio de `js/ps2.js` (`ALERTAS`, `CINTAS`, `ANOTACIONES`) y se editan ahí. Cada anotación tiene además su lugar propio: `caja` dice dónde va el recuadro (en % del dibujo) y `linea` las coordenadas de inicio y fin de la línea. Escribe `[[así]]` para que una palabra salga en letra pixelada.
- **3D low poly:** se dibuja con código en canvas chiquitos que se agrandan sin suavizar, como en la PS2. No usa librerías. Hay un globo (radar), un CD roto (Warén FM) y una estrella dorada (logros).
- **Suciedad y cromo:** polvo y rayas de escáner como fondo de la página (solo se ve entre el banner y el pie), estrellas de cromo repartidas por los márgenes, colores corridos en algunos títulos, ecos con contorno, números de cromo y el ornamento tribal entre secciones (`assets/decoracion/tribal.svg`).
- **Relieve:** los afiches del archivo pasan por un filtro de «relieve» al pasar el mouse.
- **Warén FM:** la «vida de la señal» se va vaciando mientras suena el audio.

### Logros

Hay 23 medallas que se desbloquean usando el sitio (abrir fichas, escuchar la radio, buscar una banda, volver tres días distintos, etc.). Al conseguir una aparece un aviso «LOGRO DESBLOQUEADO» con una fanfarria (que respeta el botón de sonido). En el inicio, la sección **Logros** muestra todas las medallas. Al pasar el mouse o tocar una bloqueada, se ve «???» y su frase; ya desbloqueada, se ven el nombre, la frase, cómo se consiguió y la fecha.

«Lo vi antes de que lo borraran» se consigue mirando un video de **Warén XM**: mientras esa sección no tenga videos cargados, ese logro (y por lo tanto «Dead God») no se puede conseguir.

El progreso se guarda **solo en el navegador de cada persona** (`localStorage`, clave `bm-logros`): no se envía a ningún lado, no hay cuentas ni rastreo. Por lo mismo, si alguien cambia de navegador o borra sus datos, empieza de cero. El botón «Borrar mi progreso» reinicia las medallas.

Para cambiar los logros, edita la lista `LOGROS` en `js/ps2.js`: `nombre`, `texto` (la frase), `como` (cómo se consigue), forma, color e ícono. Las condiciones para desbloquearlos están más abajo, en el mismo archivo.

## Cambios respecto a la 7.3

- **Tipografía:** la interfaz pasa a **DotGothic16** engrosada (cada glifo se duplica un poquito a la derecha, el efecto «+1 px»). La marquesina vuelve a **Basura Pixel**, más chica. Jersey 15 sale del sitio.
- **Barra de arriba:** dice **BM//OS** y muestra la fecha antes de la hora (por ejemplo «sáb 12.12 04:14»).
- El **buscador** mide exactamente lo mismo que los botones del menú (36 px).
- **Arranque:** vuelve la letra anterior y dice **BASURA MODERNA**; la barra de título dice BM//OS.
- **Mapa:** ya no se monta sobre las barras de arriba al bajar.
- **Barra de anclas** en todas las páginas con subtítulos: cuando el menú queda pegado arriba (el banner salió de la pantalla), baja una barra clara con un botón por subtítulo, alineados a la derecha; el de la parte que se está viendo va en rojo. En el celular aparece arriba. Reemplaza a las anclas fijas de Tocatas.
- **Banners** más altos, con el logo de cada sección y su dibujo más grandes. El texto que iba bajo el título ahora es una ventana antes del primer subtítulo: **BASURA_EN_VIVO.TXT**, **EDITORIAL_LAUCHA.TXT** y **66.6WAREN_FM.TXT**, con minimizar. En el inicio se quitó «Colectivo artístico de la región de Valparaíso».
- **Editorial Laucha:** EDITORIAL_LAUCHA.TXT reemplaza a «Sobre Laucha». El orden queda: **Lo más nuevo** (el fanzine de ejemplo), **Habla Basura**, **Muestrario virtual** (por ahora el mismo fanzine de ejemplo; cuando `data/editorial.json` tenga `"mostrar": true` y publicaciones, se ven esas) y **Haz tu fanzine**.
- Todos los títulos de sección vuelven a tener **cinta de obra** (Contáctanos, Logros, Habla Basura, Warén XM, En rotación y Lo más nuevo la habían perdido).
- Número de versión de CSS y JS: `?v=7.4`.

## Cambios respecto a la 7.2

- **Tipografía de la interfaz:** Jersey 15, pixelada y gruesa, con aire de sistema de 2000 pero legible. Reemplaza a Basura Pixel en menú, buscador, barras, ventanas, botones, rótulos y marquesina (Basura Pixel sigue en los íconos de las medallas). Va alojada en el sitio (`assets/fuentes/jersey15.woff`), sin pedir nada a Google.
- **Barras de arriba** con el brillo de las toolbars de antes (luz arriba, sombra abajo y agarradera punteada). El menú son botones blancos en relieve, del mismo alto que el buscador; el buscador es una caja de texto tipo Windows XP.
- **Ventanas** tipo Windows XP / Frutiger Aero en el rojo de la casa, con brillo de vidrio en la barra de título. Solo tienen el botón de **minimizar**, y funciona: deja la ventana en su barra de título y el mismo botón la restaura.
- **Logros** dentro de su propia ventana (MEMORY_CARD_BM1.SAV).
- **Basura OS:** cuadro de diálogo de Windows 98/2000, barra de carga en bloques que se encienden a saltos, sin los íconos de abajo, y corte seco a la página (sin fundido).
- **Archivo:** el botón «Contraer» / «Expandir» es más chico y va a la derecha de la barra de cada año.
- La sección **«Nuestros amigos artistas» pasa a llamarse «Artistas»**; en el cartel ningún nombre lleva el detalle rojo detrás.
- Se quitó **Explorar** del inicio.
- Las **cintas de obra** vuelven a moverse, lento y a saltos.
- Número de versión de CSS y JS: `?v=7.3`.

## Cambios respecto a la 7.1

- **Buscador del sitio** a la izquierda del menú (en el celular, en la barra de arriba). Mientras se escribe propone resultados por sección, con el subtítulo destacado: «Flores en **Archivo de tocatas**», «Flores en **Nuestros amigos artistas**», «El Vagón Multiespacio en **Mapa del circuito**», además de En rotación, Videoteca, Habla Basura y los subtítulos de cada página. Busca solo en los datos del sitio, sin servicios externos. Se usa con mouse, toque o teclado (flechas y Enter).
- El menú (Inicio · Tocatas · Editorial · Radio) queda alineado a la derecha, bajo el «EN VIVO / reloj».
- La barra de sistema de arriba pasa a negro.
- **Basura OS** aparece cada vez que se recarga la página o se entra al sitio desde fuera; al pasar de una página a otra del sitio no aparece.
- **Logros**: la memory card vuelve a estar siempre abierta, sin botón para cerrarla.
- **Ciudad de campeones**: el vagón ya no está en el manifiesto; el logro se gana abriendo El Vagón Multiespacio en el mapa de La Calera.
- **Archivo**: todos los años parten abiertos y cada uno tiene a la izquierda su botón «Contraer» / «Expandir».
- Enlaces nuevos para Tocatas: `colectivo.html?artista=…#artistas` llega con el cartel filtrado y `colectivo.html?local=SIGLA#circuito` abre ese local en el mapa.
- **Warén FM**: la tele de la Videoteca trae el botón «▶ YouTube» en el mueble (reemplaza el botón suelto de abajo). Warén XM es una sola tele centrada, con la pantalla trizada y solo los botones de canal.
- Número de versión de CSS y JS: `?v=7.2`.

## Cambios respecto a la 6.7

- **Arreglo:** se recuperaron unas 80 reglas de `css/capa-punk.css` que se habían borrado por error en la 6.5. Vuelven a verse bien Editorial Laucha (gatos que se alternan, Habla Basura y Haz tu fanzine), el botón «Agregar al calendario» del inicio y el aviso sin JavaScript; se acabó el scroll horizontal en Laucha en el celular.
- **Logros:** la fila nueva queda con los nombres y frases de Noctan: Zona de batalla, Basura World Tour, Fiscalizador, Cazador de talentos, Este puerto escurre cultura, Manager, Boca a boca, Hazlo tú mismx, Dímelo, Basura, Sacrilegio, Ciudad de campeones y Uy, quietos. La Mariseñal pasa a llamarse **La Rataseñal**, con su nueva secuencia en la pestaña («Te fuiste?» … «AHORA!» … «en que estabamos?»). Siguen siendo 48, con DEAD GOD al final.
- **Inicio:** un vagón de La Calera junto al manifiesto (logro Ciudad de campeones); la memory card de logros se abre y se cierra con un botón; títulos secundarios sin caja ni cinta.
- **Tocatas:** anclas Mapa · Archivo · Artistas pegadas arriba; los años anteriores del archivo quedan plegados (con búsqueda o filtros se ve todo); sin textos introductorios; la sección se llama «Nuestros amigos artistas» y el cartel ya no tiene cabecera ni talón. El cuadrito de Bar Vienés ya no tapa al de Von Bar.
- **Warén FM:** Warén XM y la Videoteca son un televisor con guía de canales, botones CH ▲/▼ y número de canal en pantalla. Los títulos salen de `data/radio.json` (Panel → Warén FM); los videos sin título aparecen como «Señal sin identificar».
- **Capa Y2K:** barra de sistema arriba (junta la franja del colectivo con el «EN VIVO / reloj»), pantalla de arranque «Basura OS» la primera vez (desde la 7.2, en cada recarga; se salta con un clic o una tecla) y botoncitos de título en las ventanas. Las ventanas no se arrastran ni se minimizan: queda como posibilidad para más adelante.
- **Accesibilidad:** botón «Movimiento: no» en el pie; rojo más profundo bajo el texto blanco (manifiesto y Radio); foco visible en los reproductores; texto de lectura de al menos 13 px; ids de medallas únicos; el lector de pantalla anuncia solo el nombre del local del mapa.
- Número de versión de CSS y JS: `?v=7.1`.

## Cambios respecto a la 6.6

- Arreglo: una llave sin cerrar en `css/capa-punk.css` (desde la 6.5) dejaba sin estilo todo lo que venía después en pantallas de más de 960 px, entre eso el cartel de artistas.
- Artistas rediseñado: buscador en ventana como el de Tocatas (con «Limpiar»), cabecera de cartel («Colectivo Basura Moderna presenta · El circuito»), cintas e imperdible, rótulo por región con su número de artistas, créditos de afiches y fotos como timbre, y talón de entrada al pie.
- 12 logros nuevos, una fila completa (48 en total; DEAD GOD sigue siendo el último): ¿Y dónde queda eso?, Gira anticentralista, Conocedor de baños, Alcanzó a pasar, Groupie, Manager sin sueldo, Cabeza de cartel, No al centralismo, Boca a boca, Los sigo desde el principio, Hazlo tú mismx y Habla, Basura.
- El mapa avisa a los logros con los eventos `bm:local` y `bm:zona`.
- Número de versión de CSS y JS: `?v=6.7`.

## Cambios respecto a la 6.5

- Panel del mapa: los afiches del local pasan como carrusel automático sin pausa (igual que el del inicio). Si hay un solo afiche, el carrusel repite ese afiche. Los afiches se ven completos, todos del mismo tamaño.
- El panel tiene altura fija; solo la caja de tocatas tiene scroll vertical propio.
- El encabezado ahora dice "X tocatas realizadas:" (o "1 tocata realizada:").
- Cartel de artistas: los nombres ya no se cortan entre líneas.
- Afichistas y fotógrafxs aparecen dentro de su región ("Afiches y fotos: …").
- Festival La Colorina: solo quedan registradas las músicas (Javiera Electra, Dadalú, Mora Lucay, Juana Ácido, Ningún Paisaje, Taller de Sueños, Gemeleste); el resto se quitó del archivo y de la planilla.
- Número de versión de CSS y JS: `?v=6.6`.

## Cambios respecto a la 6.4

- **Mapa del circuito rediseñado** según la maqueta de Noctan:
  - Tono gris tóner (gris medio con los nombres de calles en negro) en vez del blanco quemado.
  - Cada local es un cuadrito rojo con su **sigla de tres letras** (CPM, CUL, ELC, JRN…), unido a su ubicación exacta por una punta, como un globo de cómic. Cada globo sale hacia el lado contrario a su vecino más cercano, para que no se tapen.
  - Al hacer clic en un local, su ficha aparece en el **panel rojo de la derecha** (debajo en el celular, y la página baja sola): nombre, dirección, carrusel con los afiches de sus tocatas (o fotos propias del local, si se suben), descripción, tocatas realizadas ahí y coordenadas. Antes del primer clic dice «Elige un local en el mapa».
  - Ciudades en orden y con código: M1 Valparaíso, M2 Viña del Mar, M3 Quilpué, M4 Quillota, M5 La Calera, M6 Santiago, M7 Concepción. El visor dice «TOCATAS_BM: M1» según la ciudad elegida.
- Café Journal y Teatro Journal son un solo local («Journal», sigla JRN) cuyo panel muestra las tocatas de ambas salas. Las tres tocatas que decían solo «Journal» (Flores Muckers, Gonzalo Yáñez e Ignacio Redard) pasan a Café Journal, también en las planillas.
- `data/salas.json` suma sigla, local, descripción (borradores por revisar) y fotos de cada sala; se editan desde el panel.
- **Cartel de artistas por región:** «Artistas del circuito» ahora se separa por región de procedencia (primero la de Valparaíso, luego la Metropolitana, el resto de norte a sur y al final «Fuera de Chile»); quienes aún no tienen región van en «Procedencia por confirmar». Dentro de cada bloque el nombre sigue creciendo con las tocatas. La región es un campo nuevo de `data/artistas.json` (y columna «Región» de la pestaña «Artistas» de la planilla); 29 artistas quedaron con región, deducida de lo que dicen las descripciones del archivo.
- Regiones de los 210 artistas cargadas desde la pestaña «Artistas» de la planilla (ya no hay «Procedencia por confirmar»). En el cartel los nombres tienen tamaños parecidos: quienes más han tocado van apenas más grandes y en cursiva.
- Nombres corregidos: Kurtia → Kutra y La BB Banda → La Bebé (eran el mismo artista) y Rutx → Ruth y Quazarax → Quasarax, en el sitio y en las planillas.
- Número de versión de CSS y JS: `?v=6.5`.

## Cambios respecto a la 6.3

- **Artistas vuelve a Tocatas:** sale del menú (queda Inicio · Tocatas · Editorial · Radio) y pasa a ser la sección «Artistas del circuito», debajo del archivo, en formato de cartel de festival: todos los nombres seguidos y más grandes mientras más tocatas tienen, con un buscador que apaga los que no coinciden. Los visuales van aparte como créditos («Afiches por», «Fotografía por»). Cada nombre sigue llevando a su ficha (`artista.html`). `artistas.html` redirige a la sección y la tarjeta de Explorar del inicio también apunta ahí.
- Logros: «Turista de la V» y «TAS ANY%» ahora piden las cuatro páginas del menú; la ratita y el huevo de cromo que estaban en Artistas pasan a las fichas de artista.
- **Mapa con estética de fotocopia y HUD de PS2:** calles en blanco y negro quemado con textura de tóner, esquinas de visor, rótulo de zona, coordenadas en vivo bajo el mouse, «REC» parpadeando, puntos como stickers rojos con aberración cromática y globos tipo ventana.
- Se quitaron de los artistas las tres bandas de la tocata simulada (Flores queda; Geordie Greep, Niños del Cerro y Sapos sin Lengua no), también en la pestaña «Artistas» de la planilla.
- Coordenadas reales de las 27 salas, tomadas de Google Maps (marcadas como revisadas).
- «You So Fly» (2024) fue en el Von Concert de Valparaíso, no de Viña del Mar: corregido en el sitio y en las planillas.
- Se quitó «Ver como lista» del mapa.
- El filtro de ciudad del archivo junta Santiago, La Florida, Quinta Normal y San Miguel bajo «Santiago» (las fichas siguen diciendo la comuna).
- Número de versión de CSS y JS: `?v=6.4`.

## Cambios respecto a la 6.2

- Conexiones lentas: con «ahorro de datos» activado o en 2G/3G, los banners no descargan los videos de los canales (unos 660 KB por página) y muestran solo la estática dibujada.
- El logo del pie usa una versión chica (`bm-letras-blanco-pie.webp`, 15 KB en vez de 152 KB) que se carga recién al llegar al pie.
- Ningún adorno (estrellas, cintas, marquesina) genera scroll horizontal, ni siquiera en pantallas de 320 px.
- Si el navegador tiene JavaScript desactivado, cada página avisa que lo necesita en vez de quedar vacía.
- Mapa del circuito: el mapa de CARTO empezó a pedir clave de acceso («API key required»), así que ahora usa el mapa estándar de OpenStreetMap, que no la pide, oscurecido con CSS.
- Miniaturas de afiches (`-mini.webp`) a 360 px de ancho en vez de 480: el archivo completo pasa de 4,4 MB a 2,4 MB. En celular se ven igual de nítidas; si en algún momento se ven blandas en pantallas grandes, se pueden volver a generar a 480.
- Número de versión de CSS y JS: `?v=6.3`.

## Cambios respecto a la 6.1

- Los archivos CSS y JS se cargan con el número de versión (`estilos.css?v=6.2`). Así, cuando se publica una versión nueva, los navegadores descargan el código nuevo en vez de usar el que tenían guardado, que podía pedir archivos que ya no existen (como pasó con `afichistas.json` al publicar la 6.1). **En cada versión hay que cambiar ese número en todos los `.html`.**
- Si un archivo de datos secundario (artistas, radio, editorial, ajustes) no carga, el sitio sigue funcionando con el resto. Solo las tocatas son imprescindibles.

## Cambios respecto a la 5.4

- Nueva sección **Artistas** (en el menú, entre Tocatas y Editorial) con fichas de todos los artistas del archivo: 201 musicales y 14 visuales. Cada ficha muestra sus tocatas, afiches o registros fotográficos, y se completa con ciudad, redes, discografía y descripción. Los nombres del cartel y el crédito de afiche de cada tocata enlazan a estas fichas. `data/afichistas.json` pasa a `data/artistas.json`.
- Se quita **Foro** del menú: Habla Basura se muda a Editorial Laucha. `foro.html` redirige allá y su lugar en los logros (páginas visitadas, ratitas, TAS y huevo de cromo) lo toma Artistas.
- **Editorial Laucha** rehecha: Sobre Laucha con imágenes que se alternan (por ahora el gato de muestra en seis colores), Fanzine de ejemplo de portada, seis páginas y contraportada, Habla Basura con su formulario y Haz tu fanzine.
- **Mapa del circuito** en Tocatas, con selector de ciudades y la lista de tocatas de cada sala.
- **Compartir** en cada ficha (vista previa con el afiche en WhatsApp e Instagram) y **Agregar al calendario** en las próximas fechas.
- La ficha de «Hasta nunca Flores» muestra solo su fecha; el afiche de la gira sigue como segunda imagen y la gira se menciona en la descripción.
- Nombres unificados: A Veces Millä, Seba & el Monstruo (también donde decía solo «Seba»), F.A.M.E.H, Aureola Incoherente, Bar La Morada y Casa de la Cultura (ex Piedra Feliz). Tito Castro en Journal queda en Café Journal.
- Los títulos con efecto de eco ya no se leen tres veces en lectores de pantalla.

## Cambios respecto a la 5.3

- Las 33 tocatas que no tenían descripción en el sitio ahora muestran la de la planilla, así que todas las fichas tienen texto.
- Cartelera: cada próxima fecha muestra siempre el botón «Ir a la ticketera» a la derecha (atenuado si aún no hay enlace) y toda la fila lleva a la ticketera. La cartelera ya no enlaza al archivo: el afiche no abre la ficha, los eventos pasados no tienen enlaces y se quitó «Ver archivo de tocatas».
- Tocata simulada: mientras no haya una fecha real, la cartelera muestra «Tocata Simulada» (31 de febrero de 2027, 29:00, Bar Pablo Rebolledo). Se marca con `"simulada": true` en `tocatas.json`, así que no aparece en el archivo ni tiene ficha. Para quitarla, se borra esa entrada o se desmarca «Mostrar en la cartelera».
- Las fechas de la gira de Flores en Santiago (19-12) y Viña (20-12) ya no aparecen en la cartelera (`visibleCartelera: false` en cada parada), aunque siguen listadas en la ficha de La Calera.

## Cambios respecto a la 5.2

- Primera ficha con registro fotográfico propio: «¡Hasta nunca Flores!» en La Calera (5 de diciembre de 2026) trae 18 fotos de Paula "Malito" Peña, seleccionadas de 65. Cada foto tiene dos versiones en `assets/fotos/AAAA-MM-DD-slug/`: la completa (máx. 1600 px, ~85 KB) y una miniatura (`-mini`, ~12 KB) que es la que carga el carrusel; la completa solo se descarga al abrirla.
- Fichas con más de una imagen: el campo `adicionales` de `tocatas.json` agrega imágenes extra que se muestran como un mazo de cartas detrás del afiche, con un botón «Siguiente imagen» para barajar. La gira de despedida de Flores queda separada por fecha: cada una lleva su propio afiche y, como imagen adicional, el afiche de la gira completa.
- «¡Hasta nunca Flores!» (La Calera): afiche propio, hora, descripción, organiza Flores y colaboran Basura Moderna, Centro Cultural La Calera y Municipalidad de La Calera.
- Seis fichas nuevas recuperadas del Instagram del colectivo: «De madres, hijas y otras desobediencias» (27-06, proyección documental en Verde Absenta), «Gonzalo Yáñez en Viña del Mar» (15-08), «Ignacio Redard en Viña del Mar» (21-08), «Tito Castro en Journal» (09-09), «Fin del mundo QL en Cureptano» (27-11) y «Hola, soy Dadalú» (05-12), cada una con su afiche en tres tamaños. El archivo queda en 68 tocatas.
- Cuatro afichistas nuevos con su Instagram: Martín "Alicate" Ossandón, Luca Fabiano, Francisca "Reinadelcachureo" Lombardo y Qaylla Citlali. Un afiche hecho a cuatro manos se anota como «Nombre y Nombre» y el crédito enlaza las redes de cada persona.
- «itamaldita» se escribe así en todo el archivo, y Festival No Somos Indies suma su nota de archivo.

## Cambios respecto a la 5.1

- Archivo de tocatas actualizado desde la planilla de Google del colectivo: 20 descripciones nuevas o reescritas y las primeras notas de archivo (Indie Resurrección y Festival Rizoma), con la ortografía revisada.
- Warén FM: los 2 videos de Warén XM (provisorios, del canal del colectivo) y 6 videos más en la videoteca (12 en total). Se corrigió que los logros LO VI ANTES DE QUE LO BORRARAN y ESCENERO no se desbloqueaban al reproducir.
- La ficha de tocata muestra una versión mediana del afiche (`AAAA-MM-DD-slug-medio.webp`, 1040 px de ancho). Pesa en promedio 270 KB en vez de 700 KB; el original se sigue abriendo al hacer clic.
- Logros: de 23 a 36, en tres filas de 12 (seis por fila en pantallas angostas); el contador dice «MEMORY CARD (BM1) / RANURA 6». Nuevos: FOMO, ROGUELIKE, ÉSTER EX y VERDADERO HUEVÓN (doce huevos de cromo: uno en cada página del menú y siete en fichas especiales: Festival No Somos Indies 1 y 2, Festival Rizoma, Festival Basura y las tres fechas de Phuyu y la Fantasma), OBEDIENCIA (la alerta «HAZ CLIC AQUÍ» del HUD), TAS ANY% (las cinco páginas del menú en menos de 5 segundos), CONTROL DE PLAGAS (seis ratitas que cruzan la pantalla), ORIGINAL WEB USER (los enlaces a Newgrounds de Noctan, Vroppet y Tijerassssss en los créditos de los afiches), QUÉ QUIERES DE MÍ (4 recargas), EL DIABLO EN LOS DETALLES (la estrella que gira al revés en el banner de Editorial Laucha), LA MARISEÑAL (volver a la pestaña cuando el título dice «¡¡AHORA!!»), LA RATA ES UN REPTIL (cambiar de color la rata del inicio 20 veces) y PILLÍN PILLUELO (copiar un texto del sitio). DEAD GOD sigue siendo el último. Las medallas ahora tienen formas que aluden a cada logro (boleto, afiche, rata, huevo, luna, corazón, rayo, televisor, parlante, lupa, corona, etc.). El progreso anterior se conserva.
- Revisión de ortografía y puntuación de los textos del sitio (manifiesto, Warén FM, panel de logros, alertas y fanzine de muestra) y del título "Antropofagia en Valparaíso".

## Cambios respecto a la 4.6

- "En rotación" (Warén FM) rediseñado: cada tema muestra su portada como imagen principal; si tiene enlace de YouTube, al tocar la portada se reproduce ahí mismo (YouTube no se carga hasta que alguien aprieta). Debajo van botones a todas las plataformas donde está el tema (Spotify, Bandcamp, SoundCloud, etc.). En computador se ven 4 por fila; en celular, 2.
- Los cuatro temas ya tienen su enlace de Spotify, y "Walve Cobra Su Parte" también el de Bandcamp. Las portadas se cargan por ahora desde Spotify; se pueden reemplazar por archivos propios en `assets/rotacion/`.
- Archivo de tocatas actualizado desde la planilla: 36 fichas con descripciones nuevas, organizadores y colaboradores separados (cada nombre por separado; Basura Moderna enlaza a su Instagram) y dos lugares corregidos (Ex-Fábrica El Sol, Balmaceda Arte Joven Concepción).
- Las descripciones y notas de archivo aceptan `[[texto]]`, que sale en la letra pixelada verde igual que en los banners.
- En rotación se puede cambiar semana a semana con lo mínimo: canción, banda y link de YouTube. Sin portada propia, se usa la imagen del video.
- Limpieza: se borraron 133 archivos que quedaron de versiones anteriores y el sitio ya no usaba (afiches con el nombre antiguo, la página vieja `editar-cartelera.html` con sus scripts, videos de estática y `boton-diy-antifascismo.png`). El sitio pesa unos 46 MB menos.
- Formato nuevo en `data/radio.json` → `rotacion`: `portada`, `youtube` y `enlaces` (lista de `plataforma` + `url`). El panel ya tiene esos campos.

## Cambios respecto a la 4.5

Versión solo para celular: en computador (más de 760 px de ancho) el sitio queda idéntico. Todo vive en `css/movil.css`, que el navegador solo carga en pantallas chicas o táctiles.

- Menú fijo abajo, tipo app: cinco pestañas grandes (Inicio, Tocatas, Editorial, Radio, Foro) al alcance del pulgar, con la página actual marcada.
- Banners más bajos para que el contenido (la próxima tocata) aparezca en la primera pantalla. El HUD y la cinta diagonal se achican.
- "Explora" en tarjetas horizontales (imagen + texto) en vez de bloques altos.
- Filtros del archivo en una columna, con letra de 16 px (evita que el iPhone haga zoom al tocarlos) y botones más altos.
- Ficha de tocata: primero el título y los datos, después el afiche.
- Botón ▲ para volver arriba, aparece después de bajar dos pantallas.
- Pista de logros fija abajo al tocar una medalla, sin tapar el menú.
- En pantallas táctiles se desactivan los efectos de "pasar el mouse" que quedaban pegados al tocar.
- Márgenes, ecos de los títulos y espaciados ajustados para 360–430 px; soporte para la muesca del iPhone (`viewport-fit=cover`).

## Cambios respecto a la 4.4

- Polvo más oscuro, como fondo y solo entre el banner y el pie.
- «BM-SCAN» con globo completo, Sudamérica y La Calera (32°47'S 71°12'O).
- Textos nuevos en alertas, cintas y anotaciones; cada anotación con su propia posición.
- Inicio: «Colectivo artístico de la región de Valparaíso».
- 23 logros nuevos con frase; los bloqueados muestran «???».
- Franja del pie de borde a borde, con «COLECTIVO BASURA MODERNA».
- Estrellas de cromo repartidas por los márgenes de la página.

## Cambios respecto a la 4.3

- Nueva capa PS2 con HUD, 3D low poly, cromo, ecos, tribal, polvo, relieve, franja de boletos en el pie y logros.
- Sección **Logros** en el inicio, después de Contáctanos.
- El barrido de señal de los banners cruza ahora todo el ancho.

## Cambios respecto a la 4.2

- Nuevo orden de páginas: Inicio, Tocatas, Editorial, Radio, Foro.
- Banners nuevos «Basura en vivo» (Tocatas) y «66.6 Warén FM» (Radio), textos nuevos en Tocatas, Editorial y Radio, y dibujos de los banners más grandes.
- Sin las flechas laterales «Ir a…», sin el número de canal en el zapping y sin stickers en la portada.
- Manifiesto en texto blanco. En Explorar: «Basura en vivo» y «66.6 Warén FM».
- Página de Warén FM reorganizada: Frecuencia modulada, Transmisiones oficiales, Warén XM, En rotación y Videoteca con videos insertados.

## Cambios respecto a la 4.1

- Cinco videos en el zapping de todos los banners (comprimidos de 9 MB a 1,3 MB, pasados a H.264 y oscurecidos): video completo, nieve al azar de 1,6 a 2,5 s, en orden.
- Estática que varía sobre el video.
- Muchas menos estrellas.
- Marquesina en orden al azar.
- Pie más bajo, con el botón de sonido primero en la fila de botones.
- Banners de sección con el nombre más grande, centrado y la descripción en negrita blanca, como la portada.

## Cambios respecto a la 3.3

- Todos los banners tienen el alto de la portada.
- Más estrellas giratorias, en tres combinaciones de color y tamaños variados, cargadas hacia los bordes de los banners y por los costados de la página (solo en pantallas anchas).
- Portada: logo derecho y texto en negrita, del mismo ancho que el logo.
- Marquesina con frases nuevas y sin pausa al pasar el mouse.
- Carrusel del inicio sin barra de desplazamiento.
- Pie: botones en una fila (en el celular, en dos), con `boton-diy.png` y `boton-valparaiso-antifascista.png` en lugar del botón combinado.

## Cambios respecto a la 3.2

- La barra roja de navegación va arriba, bajo «Colectivo artístico Basura Moderna», en todas las páginas. Bajo cada banner queda solo la marquesina amarilla.
- Portada nueva: logo en letras a la izquierda con un texto introductorio, la rata a la derecha y un banner más alto.
- La estática se hace con código y los banners están listos para el zapping de videos (`canales` en `data/sitio.json`). Se eliminaron `assets/videos/estatica-fina.webm` y `estatica-fina.mp4`.
- Archivo de tocatas con cuatro afiches por fila en pantallas anchas.
- En la ficha, el afiche abre en una pestaña nueva en tamaño completo.
- Botón de sonido en el pie; botones del pie más grandes, en dos filas, con uno nuevo de D.I.Y. y antifascismo (`boton-diy-antifascismo.png`).

## Cambios respecto a la 3.1

**Nuevo:** `css/capa-punk.css`, piezas en `assets/decoracion/` (fotocopia, imperdibles, cintas). En `data/tocatas.json`, los campos `descripcion`, `organiza` y `colabora`. Las notas anteriores pasaron a `descripcion`; `nota` queda para comentarios del colectivo.

**Eliminado de los datos y del panel:** `precio`, `ticketera`, `aviso` y `cronica` (unida a la nota de archivo).

**Cambios visibles:** títulos de sección en mayúscula con letras recortadas y cinta de obra; bajada y manifiesto en negrita; ventanas sin botones falsos; buscador `BUSCAR_TOCATA`; banners de año en el archivo; carruseles en loop infinito sin barra ni botón; nueva ficha de tocata; sonidos de scratch y bajo.

## Cambios respecto a la 2.1

**Archivos eliminados:** `editar-cartelera.html`, `js/editar-cartelera.js`, `js/cartelera.js`, `js/contenido.js`, `js/portal.js`, `assets/videos/estatica.mp4` (no se usaba). Los afiches se renombraron con el formato `AAAA-MM-DD-nombre.webp`.

**Archivos nuevos:** `data/` (contenido), `.pages.yml` (panel), `css/capa-y2k.css`, `js/datos.js`, `js/comun.js`, `js/inicio.js`, `assets/decoracion/`, `assets/compartir.jpg`, `assets/videos/estatica-fina.mp4`, fuentes nuevas, `404.html` y `.nojekyll`.
