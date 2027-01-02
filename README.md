# BASURAMODERNA.CL VERSIÓN 20.1

Portal del colectivo artístico Basura Moderna, región de Valparaíso: archivo de tocatas y artistas,
Editorial Laucha y la radio Warén FM. Sitio estático hecho con HTML, CSS y JavaScript, publicado
con GitHub Pages en https://basuramoderna.cl.

**Reglas de la casa:** sin rastreo (ni analítica, ni cookies, ni publicidad, ni perfiles). Se guarda
solo lo necesario y se dice: qué datos, para qué, cuándo se usan y cuándo se borran, en
[/privacidad](privacidad.html). Lo del juego queda en el navegador de cada visitante (estilo, logros,
preferencias); lo único que llega al colectivo es lo que alguien manda (feedback, registro) y el nombre y
correo de una compra de entradas, que se borran 30 días después de la tocata. Si se suma algo que pida
datos, primero se actualiza esa página.

El historial de cambios, versión por versión, está en [CAMBIOS.md](CAMBIOS.md).

## Cómo está armado

| Carpeta o archivo | Qué hay |
|---|---|
| `index.html` | Inicio, con interfaz propia (16.0): en celular y tablet, la franja «Próximas fechas» (18.12, la escribe `cartelera_celu.py` en el HTML); cartelera en mazo bajo la barra negra, banner, qué es Basura Moderna (el manifiesto y las fotos se abren en ventanas), contacto (tiras que se arrancan), colegas (carrusel de sellos y productoras amigas, `data/colegas.json`) y la memory card de los logros. |
| `tocatas/index.html` | Tocatas: el muro de afiches por año (el archivo) y el mapa del circuito. Las fichas (de tocata y de artista) se abren en ventanitas (`js/ventana-ficha.js`). Filtros (19.1): tocata, artista y ciudad, con dirección `?q=`, `?banda=`, `?ciudad=` y `?anio=` (el año sale de la línea de tiempo). |
| `artistas/index.html` | Artistas: el directorio como un Messenger. Cada ficha de artista se abre en una ventanita, como las de tocata. |
| `editorial.html` | Editorial Laucha, dentro de un Paint: Publicaciones, Haz tu fanzine, Tipografías y Habla Basura (cerrado por ahora). Se puede dibujar encima (`js/paint.js`: herramientas, sellos, texto con las tipografías de la editorial, capas, y todo también con teclado); cada sección tiene su dibujo, que se borra al cambiar de sección. |
| `radio.html` | Warén FM: 66.6 EN VIVO, Frecuencia modulada, Videoteca (y Warén XM), Rotación semanal y La cabina. |
| `tocata.html`, `artista.html` | Plantillas de ficha. La construcción las copia a `tocatas/BMT001/…` y `artistas/BMA001/…`. Las fichas de tocatas que vienen llevan «Comprar entradas» y datos de evento para Google (18.12). 18.13: cada ficha trae escrito lo esencial (`previa_tocata` y `previa_artista` en `compartir.py`); el JavaScript lo reemplaza por la ficha entera. |
| `ticketera.html` | Ticketera, un tótem de autoatención: arriba una franja con los cuatro pasos de la compra y los botones «Cómo funciona» y «Preguntas» (abren ventanitas); abajo, los afiches enteros con su talón. Cada afiche abre en otra pestaña su página de entradas (`entradas/<id>.html`, la arma la construcción): en dos columnas, el afiche con sus datos y la compra con Flow. 18.12: antes de pagar, «Antes de comprar» (quién vende, precio, retracto, devoluciones; el texto lo revisa el abogado) y, en la venta propia, una casilla que el Worker exige. |
| `cartelera/` | Cartelera para el celular (el enlace de la bio de Instagram): la próxima tocata con su afiche y entradas, lo que se viene, tocatas pasadas y quiénes somos. Liviana y quieta, solo estilo Noctan, sin logros. La arma `herramientas/cartelera_celu.py` (no editar a mano). |
| `feedback.html` | Formulario para reportar errores y mandar sugerencias (se abre desde el botón del pie). Para que llegue solo con pantallazos: `herramientas/worker-feedback/`. |
| `registro.html` | «Manda tu registro»: formulario para mandar fotos de una tocata (.zip o enlace), con condiciones de crédito y curatoría. Se abre desde cada ficha. |
| `privacidad.html` | Desde la 20.1 solo lleva al inicio con la ventanita de privacidad abierta (para los enlaces de afuera). El texto está en `data/privacidad.html` y lo abre `js/privacidad.js` en cualquier página, desde el botón «Sin rastreo» del pie o cualquier enlace a /privacidad. |
| `404.html` | Página de error. También reconoce enlaces viejos y códigos (BMT1, bma3) y manda a la ficha. |
| `noisaac.html`, `basuraware.html` | Los dos juegos: NOISAAC (en `js/noisaac/`, por partes: mapa, salas, mundo, enemigos, jefes, objetos, audio, dibujo, interfaz y juego; los dibujos en `assets/noisaac/atlas.webp`) y BASURAWARE (19.9: menú con partida normal, partida custom, configuración y tutorial; 86 microjuegos y 6 jefes de 6 mentes del colectivo, cada una con su paleta, interludio y música, a un pulso como WarioWare y MINDWAVE; ver el encabezado de `js/basuraware.js`). Desde la 15.3 se abren en su propia ventana, como 66.6 EN VIVO. `The_Bolsing_Of_Noisac.html` solo lleva a `noisaac.html`. |
| `debugeardo.html` | Herramientas de prueba del colectivo, en una sola página (18.11), sin enlaces desde el sitio y sin cambiar nada: los videos de 66.6 EN VIVO uno por uno (lista los que no se pueden poner o tienen otra duración; «Ver» pone una falla en un reproductor normal), cualquier tarjeta de artista en sus cinco rarezas (no toca la memoria) la rotación semanal (qué semana sale en qué fecha; «Abrir en la radio» la muestra con `radio?debug_semana=N`) y las frecuencias (19.7: qué suena en cada una a la hora que elijas, qué revisar en la planilla, y el iPod con cualquier estilo y frecuencia con `senal?debug_estilo=X&debug_frecuencia=Y`, sin cambiar el estilo guardado ni sumar minutos). La prueba de videos se puede hacer por frecuencia. Y BASURAWARE (19.8): cualquier microjuego o jefe solo, en el nivel y la velocidad que elijas, con `basuraware?debug_juego=N&debug_nivel=0-2&debug_velocidad=1-2.2`. `prueba_de_radio.html` y `prueba_de_tarjetas.html` mandan aquí. |
| `senal.html` | 66.6 EN VIVO en una ventanita aparte (botón ⧉ de la radio), para seguir oyendo mientras se recorre el sitio. |
| `colectivo.html`, `editorial-laucha.html`, `waren-fm.html`, `foro.html` | Redirecciones de direcciones antiguas, para que los enlaces viejos sigan funcionando. |
| `data/` | Todo el contenido en JSON: tocatas, artistas, radio, editorial, frases, códigos. Se edita desde el panel. |
| `js/` | Un archivo por página (`inicio`, `archivo`, `artistas`, `editorial`, `fanzine`, `radio`, `mapa`) más los compartidos: `datos` (carga data/), `comun` (utilidades), `y2k` (barra de sistema, buscador, sub-barra, temas), `ps2` (HUD y efectos), `logros`, `juegos`, y `ediciones` (19.10: las ediciones de las tarjetas de artista pintadas con un shader y su vuelo de carta; se baja sola con la primera tarjeta). |
| `css/sitio.css` | Hoja principal: importa todo en orden. `base/` (fuentes, variables, reglas base), `componentes/` (piezas que se repiten), `paginas/` (lo propio de cada página), `movil.css` y `estados.css` (movimiento reducido, impresión). Las páginas cargan `css/todo.css`, que la construcción arma con todas esas partes juntas y sin comentarios: se edita en las partes, nunca en `todo.css`. |
| `assets/` | Imágenes, afiches, fotos, audio, fuentes, cursores, medallas y tipografías para descargar. `assets/drive/` son los recursos visuales de la carpeta del colectivo, recortados y livianos (íconos de las ventanitas, del buscador y de las barras de ventana, imágenes de perfil, la ratita y sus patitas, la 404). `assets/drive/terceros/` guarda lo que trae logos de marcas o personajes con dueño (Spotify, Instagram, YouTube, Windows, iTunes, MSN, Trollface, Tails…), usado por decisión del colectivo; está aparte para poder sacarlo rápido si alguien lo pide. `assets/compartir/` y `assets/espejo/` los genera la construcción. |
| `herramientas/` | Scripts en Python que construyen lo generado (ver abajo) y el servidor de prueba. |
| `vendor/leaflet/` | Copia local de Leaflet, la librería del mapa. |
| `.pages.yml` | Configuración del panel de edición (Pages CMS). |

Cortes de pantalla del CSS: 1000 px (tablet), 760 px (celular), 520 px y 365 px (celulares chicos).

## Cómo se edita

- **Contenido:** desde el panel de Pages CMS (https://app.pagescms.org), que escribe en `data/` y sube
  archivos a `assets/`. Cada cambio guardado dispara la construcción automática.
- **Planilla «Archivo de página Basura Moderna»:** las pestañas de artistas, Rotación y Videoteca se pasan
  al sitio con `herramientas/importar_artistas.py`, `importar_rotacion.py` e `importar_videoteca.py`.
  18.11: «Artistas musicales» y «Artistas visuales» se pasan juntas (`importar_artistas.py "Artistas musicales.csv"
  "Artistas visuales.csv"`); con una sola, el importador avisa y no escribe nada.
  18.12: de la pestaña «Tocatas» pasan dos columnas con `importar_tocatas.py Tocatas.csv`: «Aforo» (obligatorio con
  venta propia: sin él la construcción se detiene) y «Texto del afiche» (lo que lee un lector de pantalla). Lo demás
  de cada tocata se sigue editando en el panel.
  18.3: las pestañas «Ventanitas» y «Estilos y mouses» van con una fila por ventanita (o estilo, o mouse), con su vista
  (imágenes de `assets/planilla/`, que arma `herramientas/planilla_vistas.js` con Playwright; las de NOISAAC son los
  sprites del atlas) y las celdas para editar en amarillo. Antes de cambiar la planilla hay un respaldo en el Drive.
  Inicio va con `importar_inicio.py` (columnas Orden, Ventana, Ícono y Texto: una fila por ventana del manifiesto); Colegas con `importar_colegas.py` (los logos van en `assets/colegas/`); la pestaña DJ (todos los diálogos de La cabina, en bloques «## …»)
  con `importar_dj.py`; y las pestañas Textos (tragamonedas, lista del archivo), Ventanitas (chistes,
  útiles y reacciones), Estilos y mouses, Logros y NOISAAC (textos del juego: solo pasa lo que se escribe
  en «Texto nuevo») con `importar_textos.py`: se baja cada una como CSV y se le pasan todas juntas, en
  cualquier orden (`python3 herramientas/importar_textos.py Textos.csv Ventanitas.csv "Estilos y mouses.csv"
  Logros.csv NOISAAC.csv`), y escribe `js/textos.js`. La planilla manda:
  si se cambia en el código un texto que también está ahí, hay que cambiarlo en la planilla.
  18.6: la pestaña «Radio» es la lista de 66.6 EN VIVO (título, link de YouTube y duración de cada canción; la
  miniatura sale sola). Pasa al sitio con `importar_radio.py Radio.csv` (a `data/radio.json`, «enVivo.temas»);
  18.11: una fila con «BORRAR» en COMENTARIOS no pasa. La
  construcción diaria (`en_vivo.py`, con internet) marca las que YouTube bloquea fuera de su página (oEmbed), y el
  sitio se las salta. La lista de YouTube ya no se lee.
  18.7: en la planilla, el menú «Radio 66.6» (`herramientas/planilla_radio.gs`, en Extensiones → Apps Script con el
  servicio YouTube Data API v3) trae los videos nuevos de la lista de YouTube, completa las duraciones y pasa los
  títulos a mayúsculas. Si la pestaña está publicada en la web, su link CSV va en `data/radio.json`
  («enVivo.planilla») y la construcción diaria la lee sola; si no, se importa a mano.
- **Tipografías:** todas van bajo la SIL Open Font License 1.1. Subir una al panel es aceptarla.

## Construcción

`herramientas/construir.py` genera todo lo que sale de `data/`. En GitHub corre sola en cada cambio de
`main` y una vez al día (`.github/workflows/construir.yml`), y guarda el resultado con un commit
«Construcción automática».

```
python3 herramientas/construir.py            # todo (necesita internet)
python3 herramientas/construir.py --sin-red  # solo lo que se hace sin internet
```

Pasos: `paginas` (partes compartidas de los HTML desde `herramientas/plantillas/` y la versión `?v=`),
`imagenes` (afiches livianos, copias locales, tonos de cada afiche), `codigos` (BMT#… y BMA#…),
`compartir` (fichas con dirección propia e imágenes para redes), `cartelera_celu` (`cartelera/` y sus
afiches chicos en `assets/afiches/celu/`), `calendario` (`cartelera.ics`),
`tipografias` (versión web, licencia y .zip), `en_vivo` (canciones bloqueadas fuera de YouTube, con internet)
y `sitemap` (`sitemap.xml` y `robots.txt`: secciones, fichas y entradas reales; nunca las pruebas ni lo escondido).
Antes de todo revisa que cada tocata con venta propia tenga aforo.

Imágenes para compartir de las secciones (18.12): `assets/compartir/seccion-<sección>.jpg`, 1200×630. Facebook las guarda
por su dirección: si se cambian, va con nombre nuevo (y se pasa la página por el Sharing Debugger de Meta).

Herramientas que se corren a mano: `cursores.py` (dibuja los cursores), `sprites_noisaac.py` (dibuja
el atlas de NOISAAC y escribe `js/noisaac/atlas.js`; usa los cuadros dibujados a mano de `assets/noisaac/dibujos/`), `plantillas_noisaac.py` (arma las plantillas de Photoshop para dibujar a Noise y los jefes, y pasa lo dibujado a `assets/noisaac/dibujos/`; necesita `pip install psd-tools`), `tarjetas.py` (pasa los dibujos `TARJETA_<NOMBRE>` a `assets/tarjetas/` y escribe `data/tarjetas.json`; el artista que no tiene dibujo usa `placeholder`), `rata_recorta.py` (genera la
tipografía Rata Recorta) y `frecuencias.mjs` (cifra las transmisiones de las frecuencias impresas a
partir de un archivo privado que nunca se sube; ver `.gitignore`).

## Probar en el computador

```
python3 herramientas/servidor.py 8792
```

Abre http://localhost:8792. El servidor se porta como GitHub Pages: direcciones sin `.html`, la 404 y
las carpetas de fichas.

## Versiones

Cada versión es una rama `version-X.Y` con un PR titulado «X.Y»; se aprueba haciendo merge. X es el día
de trabajo e Y la entrega de ese día. Al subir de versión se cambian `data/sitio.json` («version»), la
línea 2 de `js/ps2.js`, el título de este README y se agrega la entrada en `CAMBIOS.md`; luego
`construir.py --sin-red` actualiza los `?v=`.
