# Historial de versiones de basuramoderna.cl

Cada versión es un PR con su número («X.Y»): X es el día de trabajo, Y la entrega de ese día. La más nueva va arriba.

### Versión 20.1

- **Warén FM, un aparato por sección** (lo conversado en la guía 18, 3.4, con tu cambio: no todas teles, cada una con su aparato). Mismo contenido, otra presentación, en un mueble de madera con repisas y sin los parlantes a los lados:
  - 66.6 EN VIVO es el **sintonizador** de metal (los 24 modos del visualizador ahora en tres filas de 8, con sus nombres enteros).
  - FRECUENCIA MODULADA es una **radio antigua** de madera, con tela de parlante y dos perillas.
  - VIDEOTECA es una **tele de tubo** de plástico gris, con su columna de perillas y la luz roja de encendido.
  - ROTACIÓN SEMANAL sigue en el **cambiador de discos**, igual por dentro.
  - LA CABINA es un **monitor chico** de fósforo verde, con su pie.
  - En computador van de a dos por repisa; en pantallas medianas y en celular, uno bajo otro.
- **Privacidad es una ventanita**: se abre en cualquier página desde «Sin rastreo» o desde cualquier enlace a la política; se arrastra, se minimiza, se agranda y se cierra con ✕ o Esc, como las otras. /privacidad (para los correos y Flow) lleva al inicio con la ventanita abierta. CLASES DE ÉTICA y su huevo siguen funcionando.
- **Laucha:** la columna de la izquierda más ancha, con tus botones dibujados. Se hunden al apretarlos, y el de la sección abierta queda hundido y parpadea: 1 s prendido, 1 s apagado (con movimiento apagado queda prendido). Habla Basura, que estaba clausurado, ya no sale en la columna.
- **Artistas:** el cartel sin la barra horizontal y la columna izquierda sin barra de desplazamiento (más compacta). El chat dice «M.BASURA_666 COMENTÓ:» y solo trae dos comentarios: cuántas tocatas con el colectivo y la última. Las fotos de perfil que eran afiches ya no se salen del marco.
- **iPod de la radio:**
  - La rueda: ←FREQ y FREQ→ a los lados, VOL + arriba y VOL − abajo, de 10 en 10 hasta 0 (silencio de verdad) y 100. Se fue MUTE.
  - El botón del centro: rojo apagado, amarillo con ocho puntos que giran mientras carga o se queda pegado, y verde sonando, con la frecuencia al medio (66.6X, 66.6A…).
  - La cinta dice «[[NOMBRE DE LA FRECUENCIA]]: AUTOR - TEMA», con el nombre en su color (X blanco, A rojo, B amarillo, C azul, D verde, E morado), y cada vez que vuelve al principio se queda 4 s quieta.

### Versión 20.0

- **Banner del inicio:** el bloque «DESDE 2022» quedaba debajo del chorreo del título y se veía azul apagado: el filtro que tiñe la rata (LA RATA ES UN REPTIL) también lo teñía. Ahora va en una capa aparte, encima del chorreo, como bloque ácido.
- **Perfil basura rehecho, por jerarquía** (según tu maqueta): sin la ventana de antes.
  - Arriba, la tarjeta «HOLA, MI NOMBRE ES» y la foto, chuecas, a los lados de la memory card, que es lo único derecho.
  - Abajo, las tarjetas equipadas, tiradas en la mesa (cada una chueca y a su altura).
  - Después, los logros en slides. **El platino tiene su propia ventana**, entre los rojos y los secretos: plateada, con borde tornasol que gira, la medalla sola al centro y el contorno multicolor. El platino ya no es amarillo en ninguna parte.
  - Al final, el último logro y, al lado, **la frecuencia más escuchada** (66.6X, A, B…), con una barrita por frecuencia. Cuenta los minutos de 66.6 EN VIVO y de la ventanita del iPod (explicado en /privacidad).
- **Fichas de artista:** la tarjeta de la cabecera mide lo mismo en todas (antes el ancho dependía del texto) y ya no se asoma el fondo tornasol en las esquinas. Si el artista toca pronto, bajo la tarjeta dice «PRÓXIMAMENTE:» con el afiche de la tocata.
- **Página de Artistas, solo el cartel:** arriba «Amigos, vecinos, parientes» como nombre del festival, con el chorreo y el temblor de los otros títulos. A la izquierda, tu memory card (nombre y foto), los filtros y la conversación con el artista que señalas; abajo, abrir su ficha o pasar al anterior o al siguiente. Sin zumbido, sin contactos y sin el banner de publicidad. Quien toca pronto tiene el nombre en verde (antes, un punto).

### Versión 19.10

- **Tarjetas de artista con las ediciones y el vuelo de las cartas de Balatro** (miré tu video carta por carta; cómo se arma cada una está en el encabezado de `js/ediciones.js`). Ahora las pinta un shader de WebGL, hecho aquí, en el mismo orden:
  - **Base:** el dibujo tal cual, con un reflejo suave donde está el mouse.
  - **Laminada:** el color se apaga hacia lavanda (el rojo pasa a magenta), con anillos finos y rayos que salen de arriba a la derecha y una franja de luz que cruza en diagonal.
  - **Holográfica:** tinte rosado pálido y una trama de triángulos; cada celda corre un poco el color del dibujo y las líneas brillan en tornasol.
  - **Policroma:** el tono de cada punto gira según dónde está y con el tiempo, más saturado; lo blanco queda casi blanco.
  - **Negativa:** la luz se invierte pero el color se conserva corrido (rojo → dorado, azul → violeta), con un brillo tornasol que pasa.
  - Todo se mueve despacio y sigue al mouse (el ángulo cambia los anillos, el tornasol y el arcoíris).
- **El vuelo:** en el perfil, elegir_tarjeta y el visor, la tarjeta se mece quieta; al pasar el mouse salta con un golpecito, crece, sube y se inclina hacia el mouse, con la sombra corrida. En la cabecera de la ficha no se mueve (tiene texto encima): solo la luz sigue al mouse.
- Un solo WebGL para toda la página; solo se pintan las tarjetas que se ven. Sin WebGL queda el brillo de CSS de antes. Con «Movimiento: no» o reducir movimiento, no se mecen ni saltan ni se inclinan, y la edición queda quieta.
- **debugeardo:** la prueba de tarjetas usa el shader y tiene «Sin WebGL» para ver el respaldo.

### Versión 19.9

- **BASURAWARE, rehecho otra vez, más fiel a MINDWAVE** (estudié de nuevo tu video cuadro a cuadro; ver el encabezado de `js/basuraware.js`):
  - **Menú principal** con PARTIDA NORMAL, PARTIDA CUSTOM, CONFIGURACIÓN y TUTORIAL. Se maneja con el mouse, el dedo o las flechas.
  - **Partida normal:** todos los microjuegos seguidos y sin fin. Cada uno sale con la mente que lo hizo, al azar, como el modo sin fin de MINDWAVE: es una sola línea de microjuegos, y cambia de mente con un corte en tiras.
  - **Partida custom:** se elige una de las 6 mentes y se juega solo con sus microjuegos y su jefe. Se completa con 30 victorias: sale «¡MENTE COMPLETA!» y queda marcada en el menú.
  - **6 mentes,** cada una con su paleta (todo lo que sale en pantalla se trama a esos pocos colores), su interludio, su anfitrión que reacciona, sus vidas, su letrero, su transición y su música:
    - BM//OS: el escritorio de los 2000, en 16 colores, con un monitor con cara;
    - WARÉN FM: neón y grilla, con el logo que late;
    - TOCATAS: afiches fotocopiados sobre cartón, números recortados y el público que salta;
    - NOCTANASIA: rojo y negro con grano de crayón, ratas y basura;
    - LAUCHA: fotocopia en tinta negra y roja;
    - ABISAL, nueva: lo más hondo del mar, con sonar y burbujas.
  - **El flujo de MINDWAVE:** interludio (puntaje, vidas y anfitrión al pulso) → letrero si toca → primero la estrella con el control → después la orden encima → transición con la forma de la mente → microjuego → conclusión → transición de vuelta.
  - **Conclusiones:** cada microjuego muestra cómo termina, al ganar y al perder: el auto que se va o que explota, la rata aplastada o que se escapa riéndose, el PC que se apaga o la pantalla azul, el afiche pegado o en el charco…
  - **Los 86 microjuegos y los 6 jefes, redibujados** en el estilo de su mente, con contornos gruesos, caras que reaccionan y una pista corta cuando hace falta. ABISAL se armó con los microjuegos de agua que solo salían en el revoltijo, más algunos de otras zonas.
  - **Música** por mente, hecha en el navegador: bombo, caja, platillo, bajo y melodía, cada una con su estilo (chiptune, synthwave, punk, d-beat, lo-fi y ambiente). Durante el microjuego suena más liviana, y en los últimos 4 pulsos suena la cuenta. Hay un remate al ganar y otro al perder, y todo sube de tono con «¡MÁS RÁPIDO!».
  - **Pausa y Menú** siempre en la barra de la ventana. También se pausa con Escape o P, y solo cuando cambias de pestaña.
  - **Configuración** (se guarda en este navegador; está anotado en /privacidad): volumen de la música, efectos, filtros de mente, guía de controles y temblor.
  - **Tutorial:** cuatro tarjetas (el control, la orden, la bomba, y las vidas, la velocidad y los jefes) y 3 microjuegos de práctica, más lentos y sin perder vidas.
  - **Curva:** más rápido antes del 6.º y del 11.º, jefe en el 15.º, después sube el nivel (3 niveles) y luego solo más rápido. Ganarle al jefe devuelve una vida.
- **debugeardo:** la prueba de BASURAWARE agrupa por mente.

### Versión 19.8

- **BASURAWARE, versión nueva** (inspirada en WarioWare y en MINDWAVE; ver el encabezado de `js/basuraware.js`):
  - **Cinco zonas del colectivo y el revoltijo**, que se eligen en el menú (mouse, flechas o dedo): BM//OS (el escritorio de los 2000), WARÉN FM (la radio), TOCATAS (la escena en vivo), NOCTANASIA (ratas, basura y punk) y LAUCHA (fotocopias y fanzines), cada una con 14 a 16 microjuegos y su jefe. El REVOLTIJO mezcla todo, con un jefe cada 15, como antes.
  - **Todo va a un pulso** (110 por minuto, con música sintetizada que sube de tono con cada «¡MÁS RÁPIDO!»). Cada microjuego dura 8 pulsos (12 los que piden pensar). La bomba cuenta los últimos 4 pulsos. Si se gana o se pierde antes, sale un sello «¡BIEN!» o «¡NOOO!» y se pasa al pulso siguiente.
  - **Interludio de cada zona**, como en MINDWAVE: su color y su motivo de fondo, el puntaje en grande, las 4 vidas con el ícono de la zona y el anfitrión, que celebra o se apaga y explota. En los dos últimos pulsos sale la orden en una estrella, con una placa que muestra cómo se controla (mouse, flechas y espacio, o dedo).
  - **Curva de dificultad de WarioWare:** una vuelta tiene 12 microjuegos, se acelera antes del 5.º y del 9.º, y termina con el jefe de la zona. La primera vez que se le gana, la zona queda LIMPIA (sale en el menú) y sube el nivel, hasta el 3; después de eso, solo más rápido. Mientras la zona no esté limpia, perder con el jefe hace repetirlo; ganarle siempre devuelve una vida.
  - **10 microjuegos nuevos:** ¡MARCA! (llama al local), ¡RASGUEA!, ¡PEINA! (la cresta), ¡SEPARA! (fanzines y discos), ¡DUELO!, ¡ENCIERRA! (dibuja un círculo alrededor de la rata), ¡FOTOCOPIA!, ¡CORCHETEA!, ¡MEZCLA! (el fader) y ¡PEGA! (el afiche). Ahora son 86, casi todos de mouse o dedo.
  - **3 jefes nuevos:** ¡AL AIRE! (pegarle a los CD al ritmo), ¡SACA AL FACHO! (en la puerta de la tocata, sin tocar al público) y ¡CIERRE DE EDICIÓN! (corregir erratas antes de que se manchen).
  - **Teclas:** Escape vuelve al menú y la M apaga la música (el «Sonido: no» del sitio también la apaga).
  - **Memory card:** además del mejor puntaje del revoltijo, guarda el mejor de cada zona y cuáles están limpias. Está anotado en /privacidad.
- **debugeardo:** herramienta nueva, «prueba_de_basuraware». Abre cualquier microjuego o jefe solo, una y otra vez, en el nivel y la velocidad que elijas (`basuraware?debug_juego=N`), sin vidas, puntajes ni logros.

### Versión 19.7

- **El iPod, rehecho:** cuerpo de plástico negro con grano de fotocopia y bisel de cromo; la pantallita es un monitor de la señal (miras ácidas en las esquinas, líneas de barrido, brillo del vidrio, «● EN VIVO» y un ecualizador que se mueve mientras suena); la franja roja tiene rayitas y debajo un dial X A B C D E con la frecuencia prendida; la rueda con textura de surcos y el botón del centro con anillo de cromo; encima, «warén fm · 66.6» en plumón y cinco stickers recortados a los lados de la rueda (nunca sobre la pantalla ni las teclas). Cada estilo de BM//OS le cambia la piel (negro, celeste Frutiger, verde consola, beige Ventanas, rosado Calico, verde reactor, dorado, morado Ola Sinte, azul abisal, cartón, fotocopia) y trae sus propios stickers: la rata y «SANTIAGO NO ES CHILE» en Noctan, íconos de Windows en Ventanas, timbres de «FRÁGIL» en Cartón, biopeligro en Reactor, etc. La cinta usa la letra del sistema (legible y con tildes) y avanza a saltos, como un LCD barato. El video sigue sin poder tocarse: un vidrio invisible encima, sin mouse ni teclado, y si se pausa se retoma solo. El video se ve entero, 356 × 200 (16:9, sin recortar ni tapar nada, como pide YouTube), y el logo de Warén pasó a la fila de arriba. El triángulo de play quedó al centro del anillo. Va sobre papel negro arrugado. Con otro estilo de BM//OS toma su color. Ventana de 450 × 710; en celular el iPod se achica entero.
- **Barra negra:** «BM//OS» dice la versión del sitio al lado (hoy «BM//OS 19.7»; cambia sola con cada versión). Sonido y movimiento van juntos en una consola de metal oscuro, cada uno con su luz (ácida prendido, roja apagado). El 66.6 es de cromo, con su pantallita LCD adentro.
- **«HAZ CLIC AQUÍ»:** además del logro, cada clic mientras la alerta lo pide hace estallar la explosión de Deltarune en un lugar al azar de la pantalla; se puede repetir todas las veces. Con «Movimiento: no» suena pero no se ve, como las otras explosiones.
- **debugeardo:** la prueba de videos muestra la frecuencia de cada falla (también al copiar la lista) y se puede hacer con una sola frecuencia. Herramienta nueva, «prueba_de_frecuencias»: qué suena en cada frecuencia a cualquier hora (con la misma cuenta que la radio y el iPod) y los tres temas que siguen; qué revisar en la planilla (temas sin link o duración, sin frecuencia, links repetidos, artistas en más de una frecuencia); y un botón que abre el iPod con cualquier estilo y frecuencia (`senal?debug_estilo=…&debug_frecuencia=…`), sin cambiar el estilo guardado ni sumar minutos escuchados.
- **Laucha:** el banner va sobre papel negro arrugado con grano de fotocopia, con un dejo del color del estilo elegido, en vez de la pantalla con estática.

### Versión 19.6

- **Cambiar de frecuencia** ya no hace partir el tema de cero: YouTube recibe el segundo que toca (antes lo ignoraba), y si al empezar a sonar quedó corrido más de 4 s, se corre al segundo de la señal.
- **El iPod prende al primer toque:** si el navegador no dejaba partir solo, el reproductor quedaba armado en silencio y el primer toque lo *apagaba*. Ahora el botón del centro dice lo que de verdad pasa (rojo solo si suena; verde latiendo mientras no) y el primer toque la prende.
- **El 66.6 de la barra negra** tintinea solo cuando la radio suena de verdad, no cuando el reproductor está armado pero el navegador no lo dejó partir.

### Versión 19.5

- **Seis frecuencias de la 66.6:** 66.6A TOLOZA SOUNDSYSTEMS, 66.6B JAHSURA CLASSICS, 66.6C RADIO MEMZ, 66.6D JUAN COLTREIN FM y 66.6E BASURISTÁN SUNSET, según la nueva columna «Frecuencia» de la pestaña Radio (vale la letra de la celda; vacía = solo en la X), y la 66.6X WARÉN TERMOMIX, que mezcla todas intercalando frecuencias: no sale la misma en 3 temas seguidos. Cada una tiene su propio orden al azar, que cambia en cada vuelta, y sigue siendo la misma para todxs a la misma hora. Los nombres se cambian en la pestaña Textos (radio.frecuencia.X…E).
- **El reproductor aparte es un iPod** (senal.html): la pantallita con el video sin controles, «EN VIVO» y el logo de Warén girando; la franja roja es el avance del tema; la cinta en letras LCD pasa «66.6X · WARÉN TERMOMIX · ARTISTA - TEMA»; la rueda tiene FREQ (X → A → … → E), VOL − y VOL +, MUTE (rojo cuando está silenciado) y al centro sintonizar/apagar (verde con triángulo o rojo con dos barras). Parte solo al abrirse; si el navegador pide un toque primero, el botón del centro late. Negro por defecto, del color de cada estilo de BM//OS. La ventana es más grande (340 × 620) y sin barra. En iPhone y iPad, VOL queda apagado (Safari no deja cambiar el volumen).
- **Página Radio:** el «66.6 EN VIVO» tiene el selector de las seis frecuencias (provisorio, hasta el remake de la página).
- **Barra negra:** sin la línea vertical gris a la izquierda de sonido y movimiento.

### Versión 19.4

- **Sonido y movimiento** en la barra negra son pantallitas LCD como la del 66.6: el ícono y ON en ácido; apagados, OFF en rojo apagado (en celular, solo el ícono). Se fue la cápsula de cromo de los banners.
- **66.6:** mientras la 66.6 en vivo suena (en su ventana aparte o dentro de Radio) el botón entero tintinea en rojo, una vez por segundo; sin movimiento queda rojo fijo. Ahora lo avisa el mismo reproductor, en los dos lugares.
- **Campanita:** la próxima tocata va con su afiche, la fecha en sticker rojo, el título grande y «FALTAN N DÍAS» en LCD. Los últimos logros salen en el color de su dificultad (verde, azul, rojo, platino y morado).
- **Tocatas:** «MAPA DEL CIRCUITO» un 50 % más grande. Los ejemplos de «Buscar tocata» y «Buscar artista» rotan cada 4 s entre seis títulos y seis artistas al azar del archivo, en el mismo gris suave.
- **Perfil basura:**
  - Vuelve la ventana siempre abierta de antes de la 16.0 (memory_card_bm1.sav): contador con su barra, Guardar/Cargar/Formatear y los logros de cada color en slides que se pasan con las flechas, con el platino abajo. Se fueron la tarjeta SD, sus nodos y las ventanas por color. Se quedan la foto de perfil, el nivel y el último logro.
  - **Tarjeta «HOLA, MI NOMBRE ES»:** un toque escribe el nombre, que queda en Shoguns Clan, en mayúsculas y un poco más alto que la franja blanca. Arrastrando se dibuja encima; con dibujo, el nombre queda en Comic Sans muy suave. Ese nombre es el que usan la cabina y el .sav.
  - **Tarjetas de artista:** 4 ranuras en vez de 5 (la quinta se desequipa sin perder lo juntado). Sin «Ver inventario»: una ranura vacía abre la ventana para elegir una tarjeta; una ocupada pregunta «Ver» (la tarjeta en grande, como una foto, con [[el artista]] arriba) o «Reemplazar» (que también deja vaciar la ranura).
- **Tipografía nueva:** Shoguns Clan (Chris Hansen, 2004, freeware no comercial), reducida al español, en `assets/fuentes/shoguns-clan.woff2`.

### Versión 19.3

La barra negra de arriba se hace cargo de más cosas, y el buscador encuentra casi todo.

- **Barra negra:** a la izquierda BM//OS y el nombre del colectivo (sin el ratoncito de 18 px); al centro el buscador; a la derecha, en todas las páginas y también en celular:
  - **sonido y movimiento**, que salen de todos los otros lugares (banners, la consola cromada de Tocatas y los botones 88×31 del pie). Las páginas de los juegos, que no tienen barra, los siguen teniendo en el pie;
  - **66.6:** abre la radio en su ventana aparte, la que sigue sonando al cambiar de página. Su luz se prende en rojo mientras esa ventana suena (y el tema sale al pasar el mouse);
  - **campanita:** un desplegable con la próxima tocata (abre su ficha) y tus últimos logros, con enlace a la memory card.
  - Se fueron EN VIVO, CH 66.6, la señal, la batería y la hora, que eran de adorno (y el reloj trabajaba cada 15 s).
- **Buscador:** además de tocatas, artistas, locales, rotación, videos y secciones, ahora encuentra:
  - propiedades de pantalla, apariencia y mouse (abre BM//OS en esa pestaña) y cada estilo y mouse por su nombre (lo aplica ahí mismo);
  - cada tocata por su nombre cuando son pocas, con su ficha en ventanita donde la página la tiene; las entradas a la venta;
  - los discos de cada artista, las publicaciones y tipografías de Laucha y los logros por su nombre (los secretos, solo si ya los tienes);
  - la 66.6 en su ventana, RANDOM, BASURAWARE, NOISAAC y sin_señal.exe; «dj» lleva a La cabina y «memory card» al perfil.
- **Pista de CÁLLATE:** «la nota musical de la barra negra de arriba» (antes «del pie de página»), también en la planilla.

### Versión 19.2

Ajustes de Tocatas sobre la 19.1.

- **Mapa:** Valparaíso abre un paso de zoom más cerca (los locales ya no se ven apiñados) y Santiago uno más lejos. Las etiquetas se acomodan en tres pasadas y cuentan también su punta negra, así se tapan mucho menos. El punto del local elegido se pone ácido.
- **Panel del local:** la dirección ya no es negro sobre negro (Noctanasia) y el código dice «BMV#POL» (Basura Moderna Venue).
- **«Limpiar filtros»** es un botón, sin el subrayado rojo.
- **La cinta «SANTIAGO NO ES CHILE» y el aviso «REVISA NUESTRA TRAYECTORIA»** solo en XSIEMPRE; el aviso va bajo el buscador, a la derecha.
- **Recortes de año y XSIEMPRE:** ahora son los PNG de Ignacio con la tinta en blanco y lo demás transparente, igual que el título (antes se rellenaba el papel de blanco). Cada estilo los tiñe como al título. `herramientas/recortes_anio.py` hace eso ahora.
- **Muro** con un poco más de margen a los lados.
- **Consola de sonido y movimiento:** todo el rectángulo es del cromo de los botones (con su huincha); en computador los botones van a la derecha, que el «● REC» del visor quede libre.
- **Hover de los afiches, igual para todos y en todos los estilos:** cada afiche crece un poquito (3,5 %) y gira 1,2° desde su lugar, con el marco en cian a la izquierda y rojo a la derecha, y la imagen vuelve al relieve con colores a tope de antes de la 13.6 (reemplaza a la fotocopia de 4 tintas). Antes unos se movían y otros no. Sin movimiento, solo cambia el color.
- **Línea de tiempo en Noctanasia (computador):** misma regla, con rayitas, riel y perilla más finos y los años más chicos y separados.

### Versión 19.1

Rediseño de Tocatas según el boceto de Noctan. Los cambios de orden y tamaño son para computador; el celular mantiene su orden y columnas.

- **Mapa del circuito:** la columna izquierda ocupa 1/4 de la pantalla y el mapa es más alto. Cuando dos locales quedan encima, sus etiquetas apuntan a lados distintos (y se alejan un poco si hace falta); se reacomodan al hacer zoom o mover el mapa.
- **Sonido y movimiento** (solo en Tocatas): debajo de la barra roja, pegados arriba de la columna del mapa.
- **Muro más chico y con más margen** a los lados. Filas de 5 afiches en vez de 6, un poco más grandes, levemente desfasados en altura, tamaño y giro.
- **Recortes de año** (XSIEMPRE, 2027, 2026…) junto a BASURA EN VIVO en todos los estilos, no solo en Noctanasia.
- **Buscador:** «Buscar tocata», «Buscar artista» y «Ciudad» (el año se elige en la línea de tiempo). Tocata y artista sugieren mientras escribes (Tab o → completa) y tienen una flechita ▾ con la lista. La dirección guarda el artista como `?banda=`.
- **Cinta diagonal** otra vez en la esquina de arriba a la derecha.
- **Afiches:** la cinta adhesiva siempre arriba a la derecha; la fecha en una letra más sobria (DejaVu Mono negrita); la cantidad de tocatas del año va más arriba, sin que la tape la primera fila. Al pasar el mouse el afiche ya no se mueve: vuelve la sobresaturación de color de antes (los estilos mate, w2k, oro y abisal mantienen sus filas rectas).
- **Al cambiar de año** el muro vuelve siempre arriba, al título.
- **Cuadernillo:** sin la esquina doblada que indicaba pasar página (tocar el borde sigue funcionando, sin aviso). Entre las flechas dice «Portada», «Páginas 1–2»… o «Contraportada», y abajo un contador 0/X…X/X (la portada es la 0). Nueva contraportada al final. Los nombres en las páginas van en rojo oscuro, que se lee.
- **Minimizar una ficha** la pliega en su lugar, como las demás ventanitas (queda la barra; se vuelve a abrir con el mismo botón). Ya no hay bandeja abajo del muro.

### Versión 18.16

Revisión de rendimiento de todas las páginas (celular lento simulado y computador). Nada cambia a la vista.

- **Radio en reposo:** la barra de avance del tema cambiaba de ancho con una transición de 1 s que se repetía cada segundo, así que la página rehacía su diseño unas 57 veces por segundo sin parar. Ahora avanza recortándose (`clip-path`): el diseño se rehace menos de una vez por segundo y el procesador en reposo baja de 59 % a 45 % (celular simulado 4× más lento). Las rayas de la barra se ven igual.
- **Ticketera en computador:** las tarjetas, que miden 278 px, bajaban el afiche de 1040 px (unos 745 KB entre las cuatro). Ahora el navegador elige entre la miniatura, la de celular y la mediana según la pantalla: unos 130 KB en una pantalla común. La página de entradas también elige la que le calza.
- **Logos de Basura Tickets y de Amigos, vecinos, parientes:** versión de 760 px para computador (40 y 48 KB en vez de 80 y 88 KB). El celular sigue con la grande.
- **Avatar de Messenger** (el que sale sin contacto elegido): WebP de 112 px, 7 KB en vez del PNG de 180 px de 31 KB.

### Versión 18.15

- **Filtros de Artistas:** si la página se abría en una ventana angosta y después se agrandaba, género y año quedaban plegados y sin botón para abrirlos. Ahora se abren solos al pasar a computador.
- **cookies.txt** esperaba el primer gesto revisando cada 1,5 s para siempre, también en reposo; ahora espera el gesto sin trabajar.
- **Ficha escrita en el HTML:** si el JavaScript falla y no arma la ficha en 10 s, lo escrito se muestra (antes quedaba invisible).

### Versión 18.14

- **El afiche de la ficha vuelve a ser rápido en computador:** desde la 18.13 el computador bajaba dos versiones del afiche (la liviana para el fondo de la cabecera y la mediana para la imagen) y la imagen aparecía casi un segundo después. Ahora cada pantalla baja una sola: el celular la liviana y el computador la mediana, también para el fondo y para lo que viene escrito en el HTML, y cada una se pide antes que todo. Con buen wifi, en computador el afiche aparece a 1,06 s (antes de la 18.13, 1,10 s; con la 18.13, 2,0 s); en celular, a 0,59 s (antes 1,07 s).


### Versión 18.13

- **Artistas en celular:** género, año y «Limpiar filtros» van plegados tras «Filtros ▾», al lado de «Artista al azar»: el cartel empieza 160 px más arriba (a 696 px, dentro de la primera pantalla). En computador siguen abiertos. Si se llega con un género elegido, se abren solos.
- **Punto verde en el cartel** junto a quien toca pronto (antes solo se veía en Contactos); el lector de pantalla dice cuándo toca.
- **Fichas escritas en el HTML:** cada ficha de tocata (título, fecha, hora, lugar, afiche con su tamaño, cartel con enlaces a los artistas y descripción) y de artista (nombre, procedencia, descripción y sus tocatas, afiches y fotos con enlace) llega escrita desde la construcción, no solo «Ficha de tocata». Google y quien no tiene JavaScript la leen entera. Con JavaScript queda invisible guardando su lugar y se reemplaza por la ficha de siempre: las capturas de antes y después son iguales.
- **Fichas más rápidas en celular:** cada afiche tiene una versión «celu» de 720 px (la mitad de peso que la mediana). En celular la ficha y la página de entradas usan esa, la cabecera la usa de fondo y el navegador la pide antes que todo. En un celular lento simulado, lo más grande de la ficha se ve a los 3,9 s en vez de 6,9 s (Periodo Estival), a los 3,5 s en vez de 6,7 s (No Somos Indies) y la página de entradas a los 4,2 s en vez de 6,6 s; el resto de la ficha aparece igual que antes. Se ve igual.
- **El rojo es para apretar:** EN VIVO (barra de arriba) y AL AIRE (66.6 EN VIVO y la rotación) pasan a pantallita LCD, con letra verde y un punto rojo. «Entrada liberada» es un sello de borde punteado, no un botón, en el inicio y en la cartelera de la bio.

### Versión 18.12

- **La ficha vende:** cada tocata que viene con venta tiene «Comprar entradas» en su ficha, que lleva a su página de entradas; la página de entradas tiene «Ver la ficha de la tocata».
- **Próximas fechas:** en celular y tablet, arriba de la cartelera del inicio, una franja con fecha, título (lleva a la ficha), lugar y hora, y el botón «Entradas» o el sello «Liberada». Va escrita en el HTML, sin esperar al JavaScript: en celular, el primer botón de compra pasa de 1.312 px a 372 px desde arriba. En computador no sale (el mazo ya lo muestra).
- **Antes de comprar:** la página de entradas dice quién vende, el precio, qué pasa si se cancela o cambia y los derechos de quien compra. En la venta propia: vende Basura Moderna, sin retracto (art. 3 bis, Ley 19.496), 100 % de vuelta si se cancela y devolución a quien la pida si cambia fecha o lugar; hay que marcar la casilla para pagar (el Worker lo revisa) y el correo de las entradas repite las condiciones. El texto lo revisa el abogado.
- **Avisos que no tapan:** en celular, el aviso de logro sale corto, justo sobre el menú de abajo; en ninguna pantalla atrapa toques ni clics. El primero espera el primer gesto o 5 segundos. cookies.txt ya no sale en Radio, Ticketera ni Entradas, y en el resto espera el primer gesto.
- **Aforo por tocata:** columna «Aforo» en la planilla (`importar_tocatas.py`); con venta propia es obligatorio y la construcción se detiene si falta.
- **Texto de los afiches:** columna «Texto del afiche» en la planilla, con borradores para los 52 afiches que no tenían (ya publicados; corrígelos ahí cuando quieras).
- **Privacidad, versión 2:** plazos para feedback y correos, Gmail en la lista de servicios, quiénes guardan datos fuera de Chile, qué pueden guardar YouTube y Spotify al reproducir, los derechos con respuesta en 30 días y dónde reclamar, y la responsable con su correo.
- **Imágenes para compartir:** Tocatas, Artistas, Editorial, Radio y Ticketera tienen la suya (1200×630), y Valentina «wawaxica» Díaz también.
- **Datos de evento para Google** en las fichas de las tocatas que vienen (fecha con hora de Chile, lugar, precio, bandas y organiza).
- **Dentro de Instagram o Facebook:** una franja invita a abrir la página en el navegador («Abrir en Chrome» en Android); «Agregar al calendario» abre Google Calendar, porque ahí la descarga falla.
- Una prueba de la puerta fallaba de vez en cuando (cambiaba las dos últimas letras de la firma, que a veces no cambian nada); ahora cambia una del medio.

### Versión 18.11

- **Cartelera:** las fechas con venta de entradas van antes que las de entrada liberada (Periodo Estival sobre Rock pesado, cerveza fría), en el inicio y en la cartelera de celular. La marquesina sigue anunciando la que viene primero en el calendario.
- **La cartelera de la bio se publica sola:** la construcción diaria ahora guarda `cartelera/` (antes se quedaba pegada).
- **debugeardo** (sin enlaces desde el sitio): junta la prueba de la radio, la de tarjetas y una nueva de la rotación semanal (qué semana sale en qué fecha; «Abrir en la radio» la muestra con `radio?debug_semana=N`). `prueba_de_radio` y `prueba_de_tarjetas` mandan ahí.
- **Tocata Simulada:** con `ticketera?prueba=<clave>` la clave pasa a su página de entradas y se compra de verdad con Flow (correo, QR y puerta). Sin la clave arma la entrada de muestra, y la página lo explica. Queda fuera de Google (`noindex`) y del sitemap. No se borró, ni los fanzines de ejemplo.
- **Privacidad:** fecha al día; «datos técnicos» de Feedback parte sin marcar; el registro dice que hoy llega por correo (no hay R2). Sección nueva «Fotos en las tocatas y cosas de otras personas»: cómo pedir que saquen una foto o algo de terceros. Las fichas de tocatas que vienen y las páginas de entradas avisan que se sacan fotos.
- **Datos:** Artistas se comparte con su propio título; las fichas de artista marcan Artistas en el menú; «Comprar entradas» del buscador lleva a la Ticketera; la memory card dice «00 / 104» antes de cargar; Terraza Miaw entra al mapa (Almirante Montt 109B, Valparaíso).
- **Textos** (planilla y sitio): erratas corregidas (hábito, médicos, al menos, aquí, así, vehículo, DE NUEVO, Talasofobia, haya, AQUÍ/CONSÍGUETE, disfraces, terrorífico, dándole, micrófono, Latinoamérica). «Haz clic» → «Toca» en logros, Paint, perfil, archivo y Artistas. TURISTA DE LA V pide ahora las seis páginas del menú. En la página de entradas, los [[ ]] salen en la letra verde.
- **Puerta:** si el servidor rechaza la clave (401) dice «La clave del servidor no calza» y no marca la entrada (antes la tomaba como «sin internet»).
- **Accesibilidad:** texto casi negro sobre el rojo en los botones de ciudad del mapa y en «AL AIRE»; el nombre accesible de cada botón empieza con lo que se ve (0 casos en las 14 páginas revisadas con axe); Artistas tiene título principal visible y títulos en orden; con teclado, «siguiente» en el mazo lleva el foco a la tocata nueva; el menú de abajo del celular a 13 px.
- **Sonidos e íconos que no se usaban:** rasgar y pegar al abrir y cerrar una ficha en Tocatas; estuche al abrir y cerrar el cuadernillo; conectado al pasar a Contactos en Artistas; ding cuando sale el fanzine y al borrar todo en Privacidad. Los 10 íconos de escritorio sin uso van en el buscador.
- **Radio:** 66.6 EN VIVO al día con la planilla (259 canciones); las filas con «BORRAR» no pasan. La ventanita de la señal suma minutos para OYENTE DE FONDO y las 66 horas.
- **DJ TOLOZA:** los diálogos nuevos de la pestaña DJ (saludos, llamadas, pistas, anécdotas, cierres, correo, horóscopo y boletín), con tildes corregidas en la planilla.
- **Importador de artistas:** lee las dos pestañas juntas; con una sola avisa y no escribe nada.
- **Google:** `sitemap.xml` y `robots.txt` (los arma la construcción), y canonical y `og:url` en las seis secciones.
- **Menos saltos al cargar:** lugar reservado para la barra de BM//OS, la cajita de frases, la cartelera, el estante de Laucha, el muro de Tocatas, el cartel de Artistas, la carta del artista, 66.6 EN VIVO y los afiches de la Ticketera. El barrido de señal se mueve con `transform`.
- **Más liviano en celular:** el fondo de Noctanasia pesa 40 KB (antes 308, se ve igual) y los videos del banner quedan para computador.
- **Panel de Pages CMS:** conoce todos los campos que hoy tienen los datos (antes podía borrarlos al guardar). README al día.

### Versión 18.10

- **Tarjetas de artista, 18 nuevas:** Abducción, A Veces Millä, Chico Eléctrico, Distancia Crítica, El Significado de las Flores, Fabe, Fco. Chandía, Frucola Frappé, Gomitas Ácidas, itamaldita, Jota Ampuero, Mai Maj7, Monito Guitarra, Mora Lucay, Playa Gótica, Seba Encina, Siniestra Pandora y Trazo Elina. Son 24 con dibujo.
- **La tarjeta es la ficha:** en la ficha de cada artista el dibujo va de fondo de la cabecera (7:5, como la tarjeta) y el nombre, la procedencia, los géneros, las redes y los números van encima. En la esquina queda solo «Reclamar». El marco holográfico de antes no se muestra cuando hay tarjeta. En celular la cabecera crece con el texto y el dibujo se recorta.
  - La procedencia lleva fondo de papel, para leerse sobre cualquier dibujo. El brillo de la rareza sigue al mouse en toda la cabecera.
- **Experiencia continua:** la barra de cada equipada sube de a poco con el tiempo (se pone al día cada minuto), no un tirón por día. Bajo la tarjeta solo dice la rareza («Base»). En equipar_tarjetas.exe, el nombre y la rareza.
  - La memoria guarda desde cuándo está equipada (la hora, no el día). Las tarjetas guardadas en la 18.9 se leen igual.
- **Prueba de tarjetas** (`prueba_de_tarjetas`, sin enlaces desde el sitio): elige cualquier tarjeta y la muestra en sus cinco rarezas, con los mismos brillos. Tamaño inventario, menos movimiento y fondo claro. No toca la memoria: mirarla no la reclama.
- **Prueba de la radio:** cada falla tiene «Ver», que la pone en un reproductor normal para leer lo que dice YouTube.
- **Radio 66.6 EN VIVO** al día con la planilla: 260 canciones (antes 167), 985 min.
- Privacidad: la fila de la memory card dice «desde cuándo» en vez de «desde qué día».

### Versión 18.9

- **Prueba de la radio** (`prueba_de_radio`, sin enlaces desde el sitio): pasa los 167 videos de 66.6 EN VIVO por tres reproductores de YouTube sin sonido, como los pone la radio.
  - Cada video espera hasta que suena o da error (máximo 2 s). Los que no contestan se repiten al final con 6 s.
  - Puntaje: revisados, bien, con error, no cargan y duración distinta a la de la planilla (más de 5 s de diferencia).
  - La lista de los que fallan va con su motivo y su link, y se copia con un botón para pegarla en la planilla.
  - No guarda ni cambia nada. Probada contra YouTube: las 167 en 66 s.
- **Tarjetas de artista:**
  - Cada ficha de artista trae su tarjeta, con un botón «Reclamar» arriba a la derecha que la manda al inventario. La ficha muestra la tarjeta en la rareza que tú tienes.
  - En el perfil basura, «Ver inventario» abre `inventario_de_tarjetas.exe` con todas las reclamadas (solo el dibujo). Al tocar una se abre `equipar_tarjetas.exe` para ponerla en una de las 5 ranuras o sacarla.
  - Las 5 equipadas van abajo del perfil, con su barra de días. Cada tarjeta suma un día por cada día que pasa equipada (hora de Chile) y nunca lo pierde, aunque la saques.
  - Rarezas por días en total: Base, Laminada (6), Holográfica (12), Policroma (30) y Negativa (66). Cada una con su brillo, que sigue al puntero y se queda quieto con «menos movimiento».
  - El .sav guarda y carga también las tarjetas y las ranuras. Si cargas uno, cada tarjeta se queda con los días más altos.
  - Por ahora hay dibujo para Flores, Calcopiritas, Cuando el Problema No Existe, Phuyu y la Fantasma, La Bebé y Seba & el Monstruo; los demás llevan la tarjeta de reserva. Los dibujos se pasan con `herramientas/tarjetas.py`.
  - Privacidad explica que la memoria guarda tus tarjetas y desde qué día están equipadas (solo en tu navegador).
- Perfil basura: los cuatro botones de la memoria bajan de línea en vez de pasar bajo «último logro».

### Versión 18.8

- **Estilos Terminal y Nuevo Milenio, con sus fondos en capas** (los PNG nuevos, como en los demás estilos):
  - Terminal: tres capas sobre negro. Para que se lea encima, las capas van al 60 % y los títulos recortados llevan un halo negro.
  - Nuevo Milenio: de fondo, la foto del campo de Windows XP con sus capas encima. La cartelera del inicio y el fondo de la Ticketera son del verde azulado de Windows 98.
  - Se borraron dos archivos que ya no usa nadie: `xp-colina.webp` y `mate-matrix.svg`.
- **Barras de arriba:**
  - Ninguna lleva ya la columna de puntitos de la izquierda.
  - La barra blanca del inicio («Ir a:») va centrada.
  - Tocatas: sonido y movimiento van en una consola del ancho del plano, a la izquierda del menú rojo, como en el mockup. Sus pantallitas ya no se esconden entre 1000 y 1599 px.
- **La franja de boletos del pie se lee mejor:** letra de 13 px y tonos que dan 4,5:1 o más en los 11 estilos.
- **Sonidos parejos:**
  - Los 12 clics suenan igual de fuerte (unos -35 LUFS, medidos con la norma BS.1770). Antes iban de -46 a -25: unos casi no se oían y otros sonaban diez veces más.
  - Los botones con sonido propio también suenan así: copiadora de Publicaciones, cartelera del inicio, colegas, logros, ventanas de ficha, rueda de años de Tocatas, Messenger y su zumbido, el equipo de la radio, fichas, buzón, el Paint, la Ticketera. Antes iban de -34 a -14.
  - Donde sonaban dos a la vez (el clic y el propio), ahora suena uno: cuadernillo, fichas, ventanas de ficha, colegas, hoja de contacto de Publicaciones, diálogo del 404 y botones de la Ticketera.
  - La hoja del cuadernillo suena más bajo y más corto.
  - Los sonidos de eventos (logros, errores, juegos, radio, ventanitas que aparecen solas, la impresora de la Ticketera) siguen igual.
- **Avisos de logro y de cookies:** salen justo bajo las barras de arriba que se vean, sin taparlas. El de cookies espera a que terminen los de logro.
- **Las fichas de artista se abren en ventanitas**, como las de tocata: desde Artistas y desde el lineup de Tocatas. Adentro funcionan anterior, siguiente, aleatorio, contacto y Atrás, y cuentan los logros y huevos de siempre.
- **Las ventanitas de ficha** son un poco más bajas: quedan bajo el menú rojo, sin taparlo.
- **Editorial, revisada entera:**
  - El dibujo ya no pasa de una sección a otra. Hay uno por sección y, al cambiar de sección, se borra con un barrido rápido de arriba abajo (sin barrido con movimiento reducido).
  - Ninguna herramienta tapa los botones: se parte con «Usar la página» y Esc vuelve a ella.
  - El Paint, rehecho:
    - Doce herramientas con su tecla: lápiz, pincel, aerógrafo, borrador, relleno, gotero, texto, sellos, línea, rectángulo, elipse y rectángulo redondeado.
    - Cinco grosores. Las formas van solo borde o rellenas.
    - Espejo: lo que se dibuja a un lado se repite al otro.
    - Diez sellos dibujados para el sitio (ratita, sello BM, destello, explosión, rayo, ojo, calavera, corazón, casete y chorreo), en tres tamaños.
    - Texto con las tipografías de la editorial (Basura Pixel, Rata Recorta, Bebida Mágica, Arwen Escripta) y Roboto, en cinco tamaños.
    - Paleta de 28 colores y uno a elección.
    - Deshacer y rehacer (10 pasos), limpiar, fotocopiar, capas (capas.exe), guardar PNG, pasar el dibujo al fanzine y atajos.txt con las teclas.
    - capas.exe y atajos.txt abren dentro de la hoja: no se tapan entre ellas ni tapan las herramientas.
  - Accesible:
    - Se dibuja también con teclado: flechas para la mira, Espacio para el lápiz o las puntas de una forma, Enter para sellos, texto, relleno y gotero.
    - Las barras de herramientas son grupos: 8 paradas de Tab en vez de 43.
    - El lector de pantalla oye cada herramienta y cada acción.
    - Las teclas de una letra solo funcionan con el foco en el Paint, y el foco siempre se ve.
  - Arreglos: el título de la portada cabe, la ventana de propiedades cabe, las opciones del fanzine son más cortas y el BM-SCAN ya no tapa nada.
  - La barra de sistema (la negra de arriba) es una región con nombre para el lector de pantalla, en todo el sitio.
- **Ticketera, repensada para leerse bien:**
  - Arriba, una franja con el logo, los cuatro pasos de la compra (se leen y el lector de pantalla dice en cuál vas), la impresora que saca la entrada y dos botones, «Cómo funciona» y «Preguntas». Abren ventanitas que se mueven y se cierran con ✕ o Esc. También están en las páginas de entradas.
  - Los afiches se ven enteros (antes se cortaban), cuatro por fila, cada uno con su talón: título, día y hora, lugar, precio y el botón, del color del afiche. Letra de leer a 16 px.
  - «¿Organizas una tocata?» va al pie.
  - Página de entradas en dos columnas: a la izquierda el afiche, los datos, el lineup y el mapa; a la derecha la compra, con el total y el botón de pagar en una fila, a la vista. No hay scroll adentro: baja la página entera.
  - Al volver de Flow, las entradas (o el aviso) van primero.
  - La alerta del HUD («HAZ CLIC AQUÍ») va en la barra de abajo.
  - En la entrada impresa no queda letra de menos de 13 px.
  - Los colores dan 4,5:1 o más en los 11 estilos.
  - En celular, todo en una columna y los pasos en dos filas.

### Versión 18.7

- **66.6 EN VIVO, automática otra vez:**
  - En la planilla hay un menú «Radio 66.6» con el botón «Traer canciones nuevas y completar» (`herramientas/planilla_radio.gs`). Agrega a la pestaña «Radio» los videos nuevos de la lista de YouTube, escribe las duraciones que falten y pasa los títulos a mayúsculas. Usa la cuenta de Google de quien lo aprieta, sin claves.
  - Si la pestaña «Radio» se publica en la web, la construcción diaria la lee sola (`data/radio.json` → «enVivo.planilla»). Ya no hace falta importarla a mano.
- **Títulos de la radio en mayúsculas**, en la planilla y en la página (el importador los pasa a mayúsculas siempre).
- **Todo lo nuevo de la planilla, pasado al sitio:**
  - Radio: 167 canciones (657 min), 14 nuevas; 6 sacadas de la planilla. Todas con título «ARTISTA - TEMA». Videoteca: 31 videos.
  - Textos, estilos, mouses, logros y NOISAAC: nombres y frases nuevas (317 textos, 125 logros).
  - Tragamonedas «CASINO BASURA»: dos subtítulos, una probabilidad al azar entre 8, y ahora también se puede perder (1 de cada 3 tiradas; el jackpot sigue en 1 de 25).
  - Logros: el código Konami termina en «B M»; el speedrun TAS pide las seis páginas del menú.
  - Tocatas: descripciones nuevas de 3 fichas. Artistas: géneros al día (209, ninguno perdido).
  - Colegas: logos de integrales ediciones y TENGO UNA ESPINA.
  - DJ TOLOZA: 10 frases nuevas en cada bloque (23 por bloque), para revisar en la planilla.

### Versión 18.6

- **66.6 EN VIVO tenía solo 100 de las 160 canciones:** se leían de la página de la lista de YouTube, que entrega solo los primeros 100 videos. Ahora suenan las 159 que se pueden poner. La número 160 es un video que YouTube ya no muestra (borrado o privado) y esconde de la lista. Son 614 minutos de radio.
- **La radio ahora vive en la planilla:** pestaña nueva «Radio». Una fila por canción: miniatura (sale sola), título (como sale en la radio; con «Artista - Tema» evita el mismo artista seguido), link de YouTube y duración (m:ss, como sale en YouTube). La planilla manda: la lista de YouTube ya no se lee.
  - Se pasa al sitio con `herramientas/importar_radio.py`. Una canción sin duración no suena hasta que se le ponga.
  - La construcción diaria pregunta a YouTube, por su vía oficial (oEmbed), qué videos no dejan verse fuera de su página. El sitio se los salta.
  - Pruebas: `herramientas/test_importar_radio.py` y `test_en_vivo.py`.

### Versión 18.5

Correcciones después de la 18.3 y la 18.4.

- **Sonido y movimiento ya no van en el menú rojo:** cada página los tiene en su lugar.
  - Inicio: en el banner.
  - Tocatas: en una consola negra con huincha de obra, a la altura del menú rojo y a su izquierda, sobre el plano. Con poco ancho muestra solo la luz y el dibujo.
  - Ticketera, Radio, Artistas, Feedback, Privacidad, Registro y las fichas: en computador, abajo a la izquierda, en la barra de cada programa. En celular, en el banner o en el pie.
  - Editorial: abajo a la izquierda del Paint.
- **Inicio:** la franja roja vuelve al final de la cartelera y se pega bajo la barra negra al bajar, como antes de la 18.3.
- **Barras de arriba:**
  - La negra (BM//OS) es igual con todos los estilos: Ventanas ya no la cambia.
  - La roja sí cambia con el estilo, pero ahora mide siempre lo mismo (47 px, un pelo menos que antes).
  - En computadores angostos (1000 a 1199 px) el menú se aprieta un poco, sin los ✷ de entremedio.
- **Tocatas:**
  - Vuelven el BM-SCAN de la línea de tiempo, la alerta sobre el plano (con su logro) y la cinta, el aviso y las estrellas del muro. Se habían perdido en la 18.3.
  - Se van las flechas de los lados de la línea de tiempo.
  - Se va la línea «SEC.02 ARCHIVO_DE_TOCATAS.DAT · 70 TOCATAS · Ver artistas»; la cuenta sigue para lectores de pantalla.
  - El chorreo de «BASURA EN VIVO» ya no se corta antes: baja y se esconde detrás del buscador.
- **Barras de desplazamiento:** todas usan la del inicio, que cambia con el estilo (en Tocatas, Ticketera, Radio, fichas, Paint, etc.).
- **Logros:**
  - Las ventanas de cada color van con las demás ventanitas del sitio, con su misma prioridad: la memory card, el nivel y Colegas ya no les pasan por encima, y se pueden arrastrar sobre cualquier parte (la roja se quedaba pegada sobre Colegas).
  - Tocar un nodo con su ventana abierta la contrae; tocarlo otra vez la abre.
  - En los secretos, el + tiene aire antes del número.
- **Inicio, manifiesto:** «DESCUBRIR» (y después «REINICIAR») es un botón dentro de su ventana, y la ventana ya no muestra la ✕, porque no se cierra.
- **Ventanas (estilo):** la cartelera del inicio tiene de fondo la foto de la colina de Windows XP.
- **Propiedades de pantalla (BM//OS):**
  - En «Mouse» sale la frase de cada mouse, igual que la de cada estilo.
  - «Apariencia» y «Mouse» miden lo mismo, un poco menos que la ventana de mouse antes. La lista de mouses tiene su barra de desplazamiento.
  - Abajo de «Apariencia» va una ventanita de muestra, vestida con el estilo elegido.

### Versión 18.4

Lo que llegó justo después de unir la 18.3.

- **Afiche de «Rock pesado, cerveza fría»**, con su texto alternativo. Sale en el inicio, el muro, la ficha, la Ticketera y la cartelera de celular.
- **Piknik se escribe Piknic:** misma ficha (BMA#211), ahora en `artistas/BMA211/piknic`. También corregido en la planilla.
- **Muro de Tocatas:** los afiches ya no se recortan. El marco tenía forma 3:4 y los afiches son 4:5 (62 de 71); ahora el marco es 4:5 y los pocos de otra forma se ven enteros.

### Versión 18.3

Ronda de ajustes en todo el sitio, una tocata nueva y la planilla reordenada.

- **Menú rojo siempre arriba:** en computador, en todas las páginas (también Tocatas, Feedback, Privacidad, Ticketera, Radio y el Paint de Laucha) la franja roja va bajo la barra negra, con los botones centrados como en el inicio y siempre en el mismo lugar. Sonido y movimiento van a su izquierda, con forma de botón del menú y su lucecita (el texto «SONIDO / MOVIMIENTO» sale desde 1440 px de ancho). En celular nada cambia: el menú es el dock de abajo y los controles quedan en el banner, o en el pie si la página no tiene.
- **Tocata nueva, «Rock pesado, cerveza fría» (BMT#070):** jueves 7 de enero de 2027, 22:00, en Cervezocracia (Blanco 398, Valparaíso, sala nueva en el mapa). Con Sapos sin Lengua (PROG-METAL, ficha nueva), Playme y Piknic (ficha nueva). Organiza Cervezocracia, colabora Basura Moderna, afiche de Noctan. Sale en el mapa, el muro, el archivo, las fichas de las bandas, la cartelera del inicio, la Ticketera, la cartelera de celular y el calendario.
  - **Entrada liberada** (campo nuevo `"entradaLiberada": true` en `data/tocatas.json`): el botón dice «Entrada liberada» y no lleva a la Ticketera; no se arma página de entradas; en la Ticketera y la cartelera de celular el afiche lleva a la ficha.
  - El afiche todavía no está en el repo: mientras, sale el cartel de letras.
- **Inicio:**
  - Contacto: cuando una tira se arranca, el papel vuelve a crecer de a poco desde el hueco, junto con el texto.
  - Colegas: el puntito del avance es redondo y no salta cuando cambia el artista; el retroceso es suave, con efecto de cinta VHS («◄◄ REW»).
  - perder_el_miedo_a_odiar.txt (y el otro texto del pie) es una ventanita más: se arrastra, se minimiza y se cierra con ✕ o Esc.
  - El número de cada tocata en la cartelera es el de su código BMT, igual que en su ficha.
- **Logros:** las torres se alejan de «último logro» y el «+5» de secretos tiene aire.
- **Tocatas:** en cada afiche del muro la fecha va arriba; abajo, «BMT#000 / Ciudad» y el título más grueso, sin cortes. La cinta rosada cruza todo el muro y solo dice «SANTIAGO NO ES CHILE».
- **Artistas:** parte en la vista Cartel.
- **Radio 66.6:** el orden ya era el mismo para todxs (sale del número de ciclo) y ningún tema se repite antes de 10. Ahora, además, dos temas del mismo artista quedan a 3 o más de distancia cuando se puede. Prueba: `herramientas/test_radio_orden.mjs`.
- **Privacidad (Panel de control):** sin la barra Archivo/Edición/Ver. En Noctan es modo nocturno: Windows XP en rojo, fondo negro y letras blancas.
- **Feedback:** título centrado; más jerarquía (títulos, campos y botón más grandes); en pantallas anchas el formulario va en dos columnas.
- **Ventanas (estilo):** la Ticketera vuelve a tener la foto de Windows XP arriba, con el turquesa abajo.
- **Laucha:** fuera el mapa de caracteres de Tipografías y la barra «Buscar en» de Publicaciones. Habla Basura queda cerrado, «Próximamente», sin pantalla.
- **Planilla:** «Ventanitas» y «Estilos y mouses» van con una fila por ventanita (o estilo o mouse), su imagen y las celdas para editar en amarillo; «Textos», «DJ», «Inicio» y «NOISAAC» con encabezados claros, imágenes y columnas más anchas. Hay un respaldo de la planilla antigua en el Drive. `herramientas/importar_textos.py` lee el formato nuevo (columna «Clave base»). Las imágenes viven en `assets/planilla/` y salen en la planilla cuando esta versión esté publicada; las arma `herramientas/planilla_vistas.js`.
- Se borran textos que ya no se usaban: los del chat (se fue en la 18.1) y el aviso de movimiento «quieto».

### Versión 18.2

- **Cartelera para el celular** (`basuramoderna.cl/cartelera/`), pensada para el enlace de la bio de Instagram y para vender entradas:
  - Arriba, el logo de Basura Moderna, quieto. Después, la próxima tocata: cuántos días faltan, «Toca el afiche para ir a su ticketera», el afiche (lleva a su página de entradas, o a la venta de afuera) y su boleto con número, descripción, cartel, fecha, hora, lugar con «Cómo llegar», precios (las agotadas, tachadas), el botón «Comprar entradas» y «Compartir esta tocata» (en los teléfonos que saben compartir).
  - Si hay más fechas, «También se viene». Si no hay ninguna, un aviso para seguirnos en Instagram.
  - Un carrusel con las últimas 10 tocatas pasadas (llevan a su ficha) y el archivo completo.
  - Quiénes somos (sale del manifiesto del inicio) y «Ver la página oficial».
  - Solo estilo Noctan, sin animaciones, sin logros ni perfil, sin JavaScript del sitio y sin guardar nada en el teléfono. Pesa ~390 KB en total contra ~1,9 MB del inicio, y en reposo no gasta CPU.
  - Se arma sola en cada construcción, también en la diaria, así que la próxima tocata y la cuenta de días se mantienen al día. La arma `herramientas/cartelera_celu.py` con su plantilla `herramientas/cartelera_celu.html`. Los afiches chicos quedan en `assets/afiches/celu/` (se borran solos cuando una tocata sale de la página). Prueba: `herramientas/test_cartelera_celu.py`.

### Versión 18.1

Correcciones de Tocatas y de sus fichas, pedidas después de la 18.0. Las otras páginas no cambian (salvo el zoom del mapa de la Ticketera, ver abajo).

- **Tocatas, nuevo orden (como el boceto):**
  - Arriba a la izquierda, sonido y movimiento; a su lado, el menú del sitio (la franja roja), solo a lo ancho del muro.
  - A la izquierda, el plano del circuito. Mientras no eliges un local, vuelve el radar que gira abajo del mapa. La barra de scroll del plano toma los colores del estilo.
  - El mapa ya no hace zoom con la rueda del mouse, solo con + y −. Esto cambia también el mapa de la Ticketera, que usa el mismo código.
  - El muro muestra solo «BASURA EN VIVO» y el año (o «XSIEMPRE» con todos los años), con los efectos del banner (rotoscopía y chorreo). Los años 2022 a 2027 son los recortes dibujados por Noctan; un año sin dibujo se arma solo con letras recortadas.
  - Bajo el título va el buscador, y asoman las primeras tocatas.
  - En Noctan el muro es de ladrillos (la textura de Noctan), que se repite hacia el lado y hacia arriba.
  - La línea de tiempo completa va bajo el muro, con más aire para los números.
  - Fuera «Seleccionar vista»: se va la vista Lista (`js/chat.js`). No tenía logros.
  - La página parte en TODOS (o en el año del enlace, si trae `?anio=`).
  - Los detalles del banner siguen en la página, en otros lugares: la alerta «HAZ CLIC AQUÍ» (con su logro) sobre el plano; BM-SCAN junto a la línea de tiempo; la cinta que gira, las estrellas y el aviso, en el muro.
  - Afiches un poco más grandes, de a 6 por fila (3 y luego 2 en celular).
- **Cambiar de año desliza el muro:** todo el muro (título, buscador y afiches) se corre hacia el lado a la misma velocidad, junto con la perilla de la línea de tiempo, pasando por los años de en medio. Se queda a la misma altura; si el año siguiente es más corto, queda a la altura equivalente (final con final). En celular también se desliza con el dedo. Con el movimiento apagado, el cambio es inmediato.
- **Ficha del local:** «tocatas realizadas» ya no sale como un cuadro negro; la lista se lee.
- **Fichas de tocata en ventanas:**
  - En Tocatas, una tocata (desde el muro, la ficha del local o el buscador de arriba) se abre en una ventana de BM//OS del estilo elegido, más grande que las otras: se arrastra, se minimiza (queda en una bandeja abajo), se agranda a pantalla completa y se cierra. Puede haber varias abiertas a la vez.
  - Mientras está abierta, la dirección es la de la ficha (para copiarla o compartirla) y «Atrás» la cierra. Cada ficha sigue teniendo su página propia para los enlaces directos.
  - En celular, la ventana ocupa la pantalla.
  - Los huevos y logros de las fichas también funcionan dentro de las ventanas.
- **Ficha de tocata, nuevo orden:**
  - Arriba, el afiche y los datos, como antes de la 18.0, con los botones de compartir y de calendario ahí mismo. Fuera el disco que tapaba el timbre «SE HIZO / PRÓXIMAMENTE».
  - Después, un cuadernillo de papel hueso que se hojea, con animación de página y sonido de hoja (sintetizado desde cero): la tapa; los nombres del cartel en grande, entre [[ ]] y con los colores del afiche (nunca blanco); la descripción, con una o dos fotos si caben; las notas de archivo en las páginas que hagan falta (como transcripción si hablan varias personas); y el registro fotográfico en las páginas que hagan falta. Lo que no existe no aparece.
  - Parte cerrado y se abre solo al llegar a él (con el movimiento apagado, ya abierto). Se hojea con las esquinas, los botones, las flechas del teclado o deslizando el dedo. En pantallas angostas muestra una página a la vez. Al imprimir salen todas las páginas.
  - Debajo, «Mandar registro» y anterior / al azar / siguiente, que cambian la ficha dentro de la misma ventana (o la página entera, en la ficha suelta). En la ventana no está «Volver al archivo»; en la ficha suelta sigue y vuelve al afiche exacto, en su año.
- **Cada estilo, su muro:** los 11 estilos tienen su propio muro, título (cada uno con su letra), línea de tiempo, ventanas y tapa del cuadernillo:
  - Noctan: ladrillo; huincha de construcción amarilla; ventanas negras con barra roja.
  - Frutiger: vidrio esmerilado, cielo y burbujas; deslizador de vidrio aqua.
  - Consola: terminal verde; barra de progreso de texto.
  - Ventanas: escritorio de Windows 2000; control deslizante gris.
  - Calico: retazos con stickers de hadas; huincha de costura.
  - Reactor: planchas negras con franjas de peligro; medidor Geiger.
  - Blin-blin: terciopelo negro y marcos dorados; cadena de oro.
  - Ola Sinte: atardecer de 1986 con grilla de neón; ecualizador.
  - Abisal: fondo del mar; sonar.
  - Cartón: cartón corrugado, cinta y plumón; huincha de carpintero.
  - Fotocopia: fotocopia en blanco y negro; regla de oficina.
- **Materiales nuevos:** ladrillos y recortes de años de Noctan en `assets/muro/` (para sumar un año: `python3 herramientas/recortes_anio.py <png> <año>`); sonido de hoja (`assets/sonidos/hoja.mp3`).
- **Rendimiento:** CPU en reposo en Tocatas, contra la 17.4: de ~15 % a ~12 % en computador y de ~32 % a ~17 % en celular.

### Versión 18.0

Cada página es un programa (o un aparato) de BM//OS, con su propia interfaz. Contenido, funciones y logros, los mismos; cambia cómo se presentan. Inicio no cambia (es la portada). Los 11 estilos cambian todas las páginas.

- **Fijo en todas las páginas:** la barra de sistema de arriba; el menú del sitio, en computador siempre en la barra de abajo de cada programa (a la derecha, con sonido y movimiento a la izquierda) y en celular en el dock de siempre; y el pie con los botones 88×31. En computador cada programa ocupa la pantalla y lo largo se scrollea por dentro; en pantallas bajas (laptops) tiene un alto mínimo y la página baja un poco hasta el pie. En celular, cada uno tiene su versión de bolsillo.
- **Tocatas = poste de afiches:**
  - Muro de cemento con restos de afiches viejos; cada afiche pegado con scotch y engrudo, un poco chueco, con su rótulo a máquina y la fecha a plumón.
  - El banner es el afiche más grande, arriba del muro. El buscador es un aviso fotocopiado pegado con scotch.
  - El plano del circuito (mapa, ciudades y ficha del local) es un mapa doblado pegado al costado.
  - **Barra de años abajo (una huincha de medir):** el muro muestra un año a la vez (parte en el año en curso), con cuántas tocatas hay en cada uno; se arrastra, se hace clic en un año o se usan las flechas. Al escribir una búsqueda, el muro muestra todos los años y al borrarla vuelve al año que estaba. «TODO» muestra el archivo entero. La vista Lista sigue igual.
  - «← Volver al archivo» de cada ficha vuelve al afiche exacto, en su año.
  - En celular, la barra de años queda pegada arriba del muro.
- **Artistas = BM Messenger:**
  - Los mismos nombres del cartel como contactos, agrupados por región, con un estado sacado del archivo: verde si toca pronto, amarillo si tocó (o hizo afiches o fotos) en el último año, gris si fue antes. Al lado, su «mensaje personal»: cuándo toca, o su género y ciudad.
  - Al pasar el mouse por un contacto, la ventana de conversación muestra lo que dice el archivo (lo cuenta LA RATA): cuántas tocatas, la próxima, la última, de dónde es, a qué suena, sus discos y sus redes. Clic abre su ficha. Botón «¡Zumbido!».
  - El banner es la publicidad del messenger. «Ver: Cartel» muestra el cartel de festival de siempre. El buscador filtra las dos vistas.
  - En celular, como app de chat.
- **Radio = minicomponente:**
  - Parlantes con rejilla a los lados.
  - Frente de metal con pantalla: 66.6 en segmentos, letrero que corre, la última fuente que se puso a sonar y la hora de Chile.
  - Botones de función con luz (Tuner, FM, Video, CD, Cabina) que llevan a cada unidad del rack. El banner es la carátula.
  - Cada sección es una unidad con su placa, sus tornillos y sus pantallas con bisel. Todas siguen montadas: lo que suena no se corta al cambiar.
  - La rotación semanal va enmarcada en el cambiador de discos, igual por dentro, con el reproductor oculto y los discos girando con sus portadas.
  - En celular, el frente queda pegado arriba.
- **Ticketera y entradas = tótem de autoatención:**
  - Cartel luminoso (el banner) y pantalla con bisel y barra de pasos: 1 Elige, 2 Entradas, 3 Paga en Flow, 4 Tu QR (se prende cuando aparecen las entradas).
  - Abajo, el lector de pago, el teclado y la ranura por donde sale la entrada.
  - «Cómo funciona» y «¿Organizas una tocata?» son tarjetas plastificadas a un costado; las preguntas frecuentes, la tarjeta AYUDA al otro.
  - La compra con Flow es la misma.
- **Ficha de tocata = estuche de CD abierto:** la tapa con el afiche bajo el plástico, la bisagra, la contratapa de papel con el título y los datos, el disco asomado (gira al pasar el mouse) y la lista de temas (el cartel, numerado). La descripción y la nota de archivo son el librito; los botones de abajo, los de un reproductor.
- **Ficha de artista = carta coleccionable:** marco con brillo holográfico que sigue al mouse, nombre recortado, región, géneros y redes. Lo que hay en el archivo son sus números. Discos, tocatas, afiches y fotos, en fundas de carpeta.
- **Laucha, accesorios de BM//OS:**
  - **Mapa de caracteres** en Tipografías: eliges una letra del colectivo, juntas caracteres y los copias.
  - **Cuadro «Abrir»** en Publicaciones, con el nombre del fanzine elegido y el botón Abrir.
  - **Bloc de notas** para leer Habla Basura.
  - **«Al fanzine»** en capas.exe: lo que dibujas en el Paint pasa a la primera página libre de «Haz tu fanzine».
- **Privacidad = Panel de control:** la política completa, con un panel al costado para ir a cada parte y las tablas como listas de Windows. El texto es el mismo.
- **Feedback y Registro:** el formulario es una hoja con calco en una tabla con pinza (asoma la copia azul), y al lado el buzón de BM//OS, que sube la bandera al mandar.
- **404:** pantalla de error de BM//OS, con la ventana y los accesos de siempre.
- **Materiales nuevos, todos teñidos por cada estilo:**
  - Texturas hechas desde cero: muro con restos de afiches y arrugas de engrudo (`herramientas/texturas_18.py`).
  - 16 sonidos sintetizados desde cero, uno por aparato: afiche que se pega, rasgado, corchetera, muesca, zumbido, conexión, mensaje, tecla, bandeja de CD, casetera, pitido, impresora, estuche, carta, aviso y buzón (`herramientas/sintetizar_sonidos.py`). Solo se bajan en la página que los usa y respetan el botón de sonido.
  - Letras nuevas (licencias en `assets/fuentes/AVISO.txt`): VT323, Special Elite, Permanent Marker, Rubik Glitch, Black Ops One, Pixelify Sans, Rubik Wet Paint y los segmentos DSEG7 y DSEG14, reducidas a los caracteres del español.
  - Las variables del marco de Paint (`--marco-…`) pasan a ser de todo BM//OS, y se suman las de aparatos (`--aparato-…`, `--pantalla-…`) y papel (`--hoja-…`, `--scotch`): así los 11 estilos tiñen todos los programas.
- **Rendimiento:** Tocatas carga un año de afiches a la vez y gasta menos CPU en reposo (en computador, de ~19 % a ~10 %). En los banners chicos (la publicidad del messenger y el cartel del tótem) el fondo de tele no corre: ahí no se alcanzaba a ver y duplicaba la CPU en reposo. En celular y en las demás páginas, la tele sigue. Los íconos de los contactos son una máscara de CSS y los grupos que no se ven no se dibujan.
- Inicio: sin cambios.

### Versión 17.4

- **Ruido de la tele como antes:** la forma «más rápida» de la 17.3 de generar el grano de la tele resultó más lenta al medirla (20 ms contra 12 ms las doce texturas en Chromium). Vuelve el código de la 17.2. Se queda lo que sí ayuda: la nieve se genera en un rato libre y no durante la carga.

### Versión 17.3

Revisión a fondo del código para que corra liviano en cualquier aparato. La página se ve igual que en la 17.2 (comparada píxel por píxel en 36 capturas); lo único nuevo a la vista es una fila en /privacidad.

- **Pagos y correos (Worker):**
  - Si Flow avisa un pago pero no contesta cuando se le pregunta por él, el Worker ya no responde «ok»: responde error y Flow vuelve a avisar.
  - El aviso de Flow y la vuelta de la persona llegaban casi juntos y salían dos correos con las entradas. Ahora el envío se reserva en la base antes de mandarlo y sale uno solo.
- **Nada trabaja si no se ve:** la tele del inicio y sus videos, los lienzos animados y los colegas ya no corren cuando su borde apenas toca el borde de la pantalla (antes, en computador, la tele corría siempre aunque estuviera debajo). En el inicio en computador la CPU en reposo baja de ~20 % a ~13 %.
- **Fondos en celular:** Noctan y Frutiger bajan recortes del centro del mismo dibujo, sin pérdida (los mismos píxeles). Unos 530 KB menos por página en celular y mucha menos memoria.
- **Carga más ordenada:**
  - Los datos del sitio se piden apenas empieza la página, mientras bajan el CSS y los scripts, con la caché normal del navegador.
  - Los `?v=` de los scripts y del CSS son la huella de cada archivo: cambian solo si el archivo cambia, y nunca se olvida subirlos.
  - El CSS armado va sin sangría (13 % menos que leer).
  - Al pasar el mouse por un enlace del sitio, Chrome ya trae esa página (solo el HTML: no suma logros ni suena nada).
- **Guardián de caché** (`sw.js`): copias de los archivos públicos del sitio para que las visitas repetidas no vuelvan a pedir todo y para que las páginas ya visitadas se vean sin conexión. No guarda nada de la persona (las páginas se guardan sin lo que va después del «?», donde va la clave de las entradas). Explicado en /privacidad; el botón «borrar» de ahí también lo borra.
- **Menos trabajo al cargar:** los formatos de fecha y hora se arman una sola vez; la nieve de la tele se genera en un rato libre; el sonido no prepara nada hasta el primer toque; los textos de los logros viven solo en `js/textos.js` (24 KB menos en `js/logros.js`).
- Pruebas nuevas: el aviso doble de Flow, el guardián de caché y que cada logro tenga sus textos.

### Versión 17.2

- **Editorial Laucha en Paint, en todos los estilos:** el marco toma los colores de cada uno (gris de Windows en Noctan y Ventanas, vidrio celeste en Frutiger, negro mate en Consola, rosado en Calico, neón en Reactor y Ola Sinte, dorado en Blin-blin, abisal, cartón y fotocopia). En los marcos oscuros la rata y los botones de herramienta van claros para que se vean.
- **Más lienzo, interfaz más chica:**
  - Fuera la barra «laucha.bmp - Paint».
  - El menú del sitio entra al Paint, abajo a la derecha junto a la paleta; arriba queda solo la barra negra.
  - Columna de secciones más angosta, con botones más chicos que se achican si la pantalla es baja; sonido y movimiento uno sobre otro debajo; herramientas y colores más compactos.
  - El lienzo ya no tiene fondo propio: muestra el fondo de cada estilo (capas de Noctan y Frutiger, verde azulado de Ventanas…).
  - Sin espacio entre el Paint y el pie: llega justo hasta la franja de abajo.

### Versión 17.1

- **Editorial Laucha como Paint de Windows 98** (por ahora solo en Noctan y en pantallas de 1000 px o más; en celular y en los otros estilos sigue con scroll):
  - Una sola pantalla, sin scroll: a la izquierda la rata y un botón por sección (Editorial, Publicaciones, Habla Basura, Haz tu fanzine, Tipografías); al apretar uno, el lienzo muestra esa sección con la pasada de luz y el corte de la fotocopiadora del muestrario. Los enlaces `editorial#tipografias` (buscador) siguen llevando directo.
  - Cada sección se acomoda al lienzo: el estante de Publicaciones queda parado a la izquierda con los títulos verticales, Haz tu fanzine en tres columnas con la mesa de corte del alto del lienzo, Tipografías en dos columnas. Si la pantalla es muy baja, el lienzo scrollea por dentro, como Paint con una imagen grande.
  - Abajo, herramientas para dibujar encima: usar la página (la de partida), lápiz, pincel, aerógrafo, borrador, relleno, gotero, texto, línea, rectángulo, elipse y rectángulo redondeado (Shift: cuadrado, círculo o 45°), tres grosores y la paleta de 28 colores de Paint. Esc vuelve a «usar la página»; Ctrl+Z deshace.
  - «Mostrar capas» abre capas.exe: hasta ocho capas libres para elegir dónde pintar, mostrar u ocultar y borrar; también deshacer, limpiar la capa y «Guardar PNG» con las capas visibles.
  - Los dibujos se borran al salir: no se guardan en ninguna parte.
  - Sonido y movimiento bajan a la columna de la izquierda, para que siempre estén a mano.
- **Imagen de perfil:** la ventana para elegirla ya no se cierra al elegir una: queda abierta para probar otras y se cierra solo con su ✕.

### Versión 17.0

- **Propiedades de pantalla (BM//OS):** ahora es una ventana más, que se arrastra desde su barra y se cierra con Esc o ✕. Abrirla ya no tira la página hacia arriba.
- **Rata:** cada estilo tiene diez colores propios; ningún color se repite entre estilos. Sigue cambiando apenas se elige el estilo.
- **Ventanitas emergentes:** pasan por debajo de las barras de arriba, nunca encima.
- **Ventanas (estilo):** tal cual Windows 98, menos el banner. Escritorio verde azulado liso hecho con CSS (sin imagen ni lienzo: −168 KB), barra de tareas gris con BM//OS como botón «Inicio», títulos como diálogos con su ✕, el perfil como ventana de MS-DOS, instalador gris con barra de bloques azules, boletos blancos con talón azul marino y botón «Entradas» con relieve, reproductor y avisos de logro grises.
- **Inicio:**
  - El instalador del manifiesto termina diciendo solo «Reiniciar» (antes se desarmaba).
  - Las ventanas del manifiesto quedan sobre el papel de contacto.
  - «Logros» pasa a llamarse «Perfil basura» (título, barra de anclas, buscador y rótulo .DAT); buscar «logros» lo sigue encontrando. Un poco más de aire entre sus partes.
  - «SE HIZO» de un solo tamaño (igual adelante y atrás) y siempre blanco, el de alto contraste.
  - Boletos con más sazón: número de la tocata en el archivo («Nº 069»), día de la semana en el talón, el cartel en fichas (la primera invertida; desde ocho bandas, seis y «+N») y abajo los datos con su rótulo, como una entrada impresa: hora, lugar, quién organiza y, si hay venta, el tramo vigente con su precio.
  - El reproductor de colegas toma la piel de cada estilo (cromo negro, vidrio de Frutiger, plano de Cenicero, Windows 98, neón de Ola Sinte, cartón, fotocopia…), con una pantallita LCD que muestra el contador y el nombre del colega que pasa. La barra ahora va de lado a lado.
- **Sonidos ordenados:** todos los sonidos del sitio (también los hechos con código, pasados a .mp3) quedan en carpetas por uso en la carpeta «efectos de sonido» del Drive, con un LEEME que dice dónde suena cada uno.
- **Limpieza:** fuera archivos que nada usaba (fondo viejo de Ventanas, dos vistas previas de artistas que ya no están, cuatro imágenes de la carpeta del colectivo y el logo chico del pie: ~0,45 MB), reglas CSS muertas, los cerros dibujados de Ventanas y un chequeo repetido en el Worker. La pista flotante de los logros usa la capa de la escala en vez de z-index 9000.

### Versión 16.9

- **Fondo de Frutiger:** capas corregidas por Noctan.
- **Sensor de clics:** sale después de 30 clics muy seguidos (en 4 s), no con 10.
- **Rata del banner:** toma el color del estilo apenas se elige, y cada estilo tiene diez colores saturados para cambiarla con clics (antes solo seis estilos tenían los suyos, algunos apagados).
- **Inicio:**
  - La barra negra ya no se va: negra, roja y blanca quedan apiladas arriba, como barras de herramientas viejas, y el buscador sigue en la negra.
  - Fuera los separadores entre secciones: los rótulos .DAT marcan el cambio.
  - Las tiras del contacto se trizan arriba, cae la tira entera con el borde roto y queda el hueco (lo de atrás del afiche) hasta que vuelve a crecer.
  - El manifiesto abre sus ventanas a intervalos al azar; la barra de carga va a tirones por su cuenta («Copiando ruido.sys… 37 %»), se atasca en 97 % y llega a 100 % con la última ventana. El botón dice solo «DESCUBRIRLO» (las manos ya señalan), con relieve del color del estilo, botones de ventana falsos, un CD que gira y desfase de color.
  - Nuestros colegas corre sola como un video, en loop: al final se rebobina («◄◄ REBOBINANDO») y parte de nuevo. Debajo, controles de reproductor del ancho de la fila: play/pausa, barra (arrastrarla pausa y deja navegar libre) y contador. Con el mouse encima espera; sin movimiento parte en pausa.

### Versión 16.8

- **Fondo de Frutiger en capas (parallax):** cielo quieto y tres capas de Noctan (burbujas verdes, ondas con paloma y globo, burbujas celestes) al 10, 30 y 60 %. Reemplazan al mosaico de burbujas y al horizonte dibujado.
- **Inicio, más maximalista con jerarquía:**
  - Nuestros colegas va al final, después de Logros, con el globo de la weird wide web y un letrero de webring.
  - El contacto ya no tiene título a la vista (queda para lectores de pantalla y la barra de anclas); un sobre de correo y una arroba a los lados del afiche.
  - Vuelven los rótulos «.DAT» en cada sección, sutiles y en su lugar de siempre.
  - «Oye pero… ¿qué es Basura Moderna?» en letras de collage sueltas, sin caja y más grandes, en todos los estilos.
  - El saludo en Comic Sans sin caja, entre dos destellos.
  - Logros como pantalla de consola: CRT con fósforo del acento, líneas de barrido, prompt «▶» y cursor que parpadean lento.
  - Dos manos señalan el botón del manifiesto hasta que se aprieta.
  - El separador lleva tres estrellas.
  - Las pegatinas animadas se esconden sin movimiento; ninguna tapa algo que se aprieta.

### Versión 16.7

Pulido del inicio (solo el inicio; las demás páginas no cambian):

- **Títulos:** el recortado queda solo en «Oye pero… ¿qué es Basura Moderna?». Cartelera, Contáctanos, Nuestros colegas y Logros van en cinta Dymo (letras en relieve, puntas cortadas, mal registro de color que se corre a saltos al pasar el mouse). La cinta de peligro queda solo en la cartelera; en el resto, un riel punteado. El rótulo «SEC» queda solo en Logros (`data-sin-hud`).
- **Cartelera:** boletos con talón, muescas, código de barras, trama y sombra dura. Solo el botón «Entradas» lleva a la venta, más grande; «+ calendario» es un detalle chico. Cada tocata pasada tiene su tono fijo del color del estilo (de más claro a más oscuro), con el afiche teñido y el timbre «SE HIZO» más grande, que se ve entero en lo que asoma cada carta.
- **Estrellas:** todas con la silueta pintada del color del estilo y girando igual, a saltos.
- **Acento:** el verde limón del inicio cambia con cada estilo y se usa en rieles, separador y la cinta de Logros.
- **Separador y espacios:** un solo separador (punteado con estrella) y aire fijo entre secciones.
- **Silencio:** el saludo va sobre una franja lisa, en Comic Neue donde no hay Comic Sans (Android, Linux).
- **Banner:** los mismos elementos; el BM-SCAN y el aviso un poco más chicos.
- **Accesibilidad:** en el inicio, «Saltar al contenido» lleva a la cartelera.

### Versión 16.6

- **Fondo de Noctan:** capas 1, 2 y 3 revisadas por Noctan (la 1 ahora es una sombra negra a media opacidad).

### Versión 16.5

- **Fondo de Noctan en capas (parallax):** cuatro capas dibujadas por Noctan. La 0 queda quieta pegada abajo; la 1, la 2 y la 3 se repiten hacia abajo y suben al bajar la página al 10, 30 y 60 % (`js/webcore.js`, `--fondo-capa1..3` en `temas.css`). Reemplazan a los ojos, al ruido y a los cuadritos de los lados en ese estilo. Con movimiento apagado se quedan quietas. Los otros estilos pueden sumar las suyas con las mismas variables.
- **Cartelera:** el barajeo es suave, y la carta de adelante sube, pasa por encima del mazo y baja a su lugar (y al revés con ▲).
- **Barra negra del inicio:** se va de una pasada rápida (transición de `--desliz`) en vez de cortarse con la rueda del mouse.
- **«Inicio» en el menú** lleva a `./#inicio`: el banner con la barra roja encima, con la cartelera arriba. ROGUELIKE lo sigue contando como camino del menú.
- **Ventanas de logros** más anchas (900 px), con medallas más grandes; la pista de cada medalla sale flotando sobre todo y ya no la corta su ventana.
- **Fotos de perfil:** 8 nuevas (28 en total), en filas de 7. La pista de SKINWALKER dice veintiocho (también en la planilla).

### Versión 16.4

- **Cartelera:** las tocatas que vienen se ven a todo color también detrás en el mazo; solo las que ya pasaron quedan en blanco y negro con el tono del estilo. Las flechas toman la forma y el estilo de cada estilo de BM//OS (pastillas de vidrio en Frutiger, relieve gris en Ventanas, neón en Ola Sinte…).
- **Cabecera:** la barra negra de BM//OS queda pegada arriba hasta que la barra de anclas (blanca, bajo el banner) toca a la roja. Desde ahí se va con la página, y cuando desaparece el buscador pasa a la barra blanca.
- **¿Qué es?:** menos espacio entre el botón y Contáctanos.
- **Nuestros colegas:** ya no es un carrusel que avanza solo, sino una fila quieta que se mueve con un deslizador (topes en el primer y el último colega), con la rueda o con el dedo.
- **Memory card:** las proporciones y alineaciones del boceto. La tarjeta va a la izquierda; arriba, el sticker y la foto del mismo alto; abajo, el contador con los botones y el último logro. El nombre se escribe en la tarjeta, en lugar de MEMORYCARD y entre [[ ]] (la letra se achica si es largo). El sticker «Hola, mi nombre es» es solo para rayar.
- **Pie:** los botones tienen el mismo aire arriba y abajo.

### Versión 16.3

- **Memory card:** el nombre va en un sticker «HOLA, MI NOMBRE ES» (en el color del estilo). Se puede rayar encima de todo el sticker, sin salirse de sus bordes, manteniendo el clic y arrastrando. Un clic sin arrastrar sigue abriendo el nombre, y «✕ borrar rayas» limpia el dibujo. El dibujo se guarda en la memory card y viaja en el .sav (se anotó en /privacidad).
- **Foto de perfil:** al pasar el mouse se oscurece y dice «Haz clic para cambiar tu foto» (en pantallas táctiles el texto va siempre abajo).
- **Último logro:** bajo la foto, la ventanita ultimo_logro.sav muestra la medalla, el nombre, la frase, cómo se consigue y la fecha del último logro desbloqueado.
- **Progreso general:** la barra bajo el contador ahora se ve: más alta, en bloques y con el porcentaje al lado.

### Versión 16.2

- **Cartelera:** cada estilo de BM//OS tiene su propio fondo de collage (Frutiger, Consola, Ventanas, Calico, Reactor, Blin-blin, Ola Sinte, Abisal, Cartón y Fotocopia). Las cartas de atrás ya no son de colores distintos: son el color del estilo, más oscuro mientras más atrás.
- **¿Qué es?:** «Bienvenidx…» queda justo al medio entre la barra de anclas y el titular. El titular se corta siempre en dos líneas («OYE PERO…» / «QUÉ #$%!&$ ES BASURA MODERNA?», con el atributo nuevo `data-corte`). Las ventanas salen más juntas y encimadas, y hay menos espacio vacío antes de Contáctanos.
- **NUESTROS COLEGAS** en vez de COLEGAS.
- **Pie de página:** se fue la franja del logo, «Autogestión desde 2022 · Región de Valparaíso, Chile», el globo y la rata que baila, en todas las páginas.
- **Memory card:** los nodos son chips de memoria sobre una placa, con patitas, luces que se prenden con brillo y un rótulo con la cuenta (DF 27/34…). El selector de foto ahora es una ventana que se arrastra, se minimiza y se cierra (cambiar_imagen.exe).

### Versión 16.1

Correcciones al inicio nuevo y estilos más parejos.

- **¿Qué es Basura Moderna?:** ahora son las 7 ventanas del boceto, cada una con su nombre de archivo y su ícono (quienes_somos.txt, region_v.sys, abandono_regional.log, autogestion.exe, identidad_cultural.bmp, manos_a_la_obra.bat, tocatas_y_mas.exe), con las fotos entremedio. Se editan en la pestaña «Inicio» de la planilla, que ahora tiene las columnas Orden, Ventana, Ícono y Texto. Los textos van en Tahoma (negrita donde va entre **asteriscos**). «Bienvenidx a la página oficial…» va en Comic Sans.
- **Botón del manifiesto:** ahora es un instalador (manifiesto_setup.exe) con marco amarillo y sombra roja, como los titulares. Mientras carga muestra «Cargando… 3/11» y una barra de bloques.
- **Noctan:** las ventanitas de Windows (y el aviso de logro, el selector de foto y la barra del botón) son rojas en vez de azul marino. La barra de las ventanitas toma los colores de cada estilo.
- **Estilos de antes:** Frutiger, Consola, Ventanas, Calico y Reactor visten también las ventanitas y los titulares (caja, letras y cintas), como ya lo hacían Blin-blin y los que siguen.
- **Cartelera:** las flechas tienen el relieve de la barra del menú, en los colores del estilo. El difuminado rojo de abajo es más corto y aparece recién tras 5 segundos mirando la cartelera, para mostrar que la página sigue.
- **Memory card:** más del sitio: etiqueta fotocopiada, título con corrimiento de color, cinta adhesiva, el sticker de la rata y sombra roja. Bajo tu foto dice «Haz clic en tu foto para cambiarla», y el selector de imágenes se abre encima del hueco de al lado, sin empujar el pie de página.

### Versión 16.0

Primera página con interfaz propia: cada página del sitio va a tener la suya, unidas por la estética y los elementos de siempre en vez de repetir la misma plantilla. Empieza por el inicio. Para volver a la anterior basta con revertir este PR (la 15.4 queda marcada como `v15.4`).

- **Orden nuevo:** arriba, bajo la barra negra, la **cartelera** llena la pantalla. Después vienen el menú rojo y el banner. La barra negra queda pegada arriba hasta llegar al banner. Desde ahí manda la roja, y la barra de anclas, que ahora va bajo el banner, se pega bajo ella.
- **Cartelera en mazo:** la próxima tocata en grande y las otras cuatro asomadas detrás, cada una de un color. Las flechas rojas (o un clic en una carta de atrás) pasan la siguiente adelante. Siempre son 5: las que vienen y, si faltan, las últimas que pasaron, en blanco y negro y con un timbre «SE HIZO». Fondo nuevo de collage (solo en la cartelera). Ya no hay «Eventos pasados»: FOMO sale al pasar a una tocata hecha.
- **¿Qué es Basura Moderna?:** el botón «Presiona aquí para descubrirlo» abre el manifiesto en ventanas, una cada 1,3 s, con las fotos entremedio. Cada ventana se arrastra, se minimiza y se cierra, y al final el botón reinicia. Sin movimiento, o en pantallas angostas, salen igual de a una, pero en fila y sin taparse.
- **Contáctanos:** las tiras se arrancan de verdad: caen, se abre la red (o se copia el correo) y vuelve a crecer otra.
- **Logros:** la memory card ahora es una tarjeta SD con un nodo por color, con un cuadrito por logro que se prende al conseguirlo. Cada nodo abre su ventana LOGROS_DF/DM/DD/DS.SAV en cascada, que se mueve, se minimiza y se cierra. El nodo morado sale con el primer secreto y no adelanta cuántos hay. El platino va en la franja roja de la tarjeta. Al lado, tu nombre, el contador, los botones y tu foto en grande.
- **Celular:** queda casi como antes (la cartelera en lista, después del banner), con las ventanas en fila.

### Versión 15.4

- **Logros nuevos, según la pestaña «Logros» de la planilla:** el catálogo sigue el orden y los colores de la planilla (36 verdes, 36 azules, 36 rojos, el platino y los secretos). Hay 21 logros nuevos (RECORDÁ, GAMER, LA RATA ES UN REPTIL y CEFALÓPODO, DIRECTO DEL SEMANERO, CLASES DE ÉTICA, EL CHACAL DE RODELILLO, PREGUNTÓN, SHADOW WIZARD MONEY GANG, RELACIONES LABORALES, SEÑORA YO SOY DEL ROJO DESDE LA CUNA, THE INVENTOR OF COITAL RELATIONS, TODO A MEDIAS, YURI TIME, HARSH NOISE, ABSOLUTE WARÉN, CRÍTICA DESTRUCTIVA, DISTINGUIDO CONSUMIDOR, BASURA MÁXIMA SUPREMA y los secretos DAÑO NEUROLÓGICO IRREVERSIBLE y HORARIO DE CAMPEONES), y se fueron los que ya no están en la planilla. Las metas cambiaron donde la planilla lo dice (66 llamadas, 66 ventanitas, 20 viajes de RANDOM, 10 y 66 microjuegos seguidos, todos los videos, 6/66/666 colores de la rata…). Las pistas que faltaban las escribió Claude.
- **PRÓXIMAMENTE:** los logros que todavía no se pueden conseguir se ven con esa cinta y no cuentan para el total ni para el platino.
- **VERDADERO BASURA y BASURA MÁXIMA SUPREMA:** cuentan solo al tocar «Ir a pagar» en la Ticketera de la casa (no en otras boleterías ni con la tocata de prueba). Por ahora quedan en PRÓXIMAMENTE.
- **Memory card:** la primera fila ya no corta su pista (ahora sale abajo). Al ampliar una medalla, arriba salen su nombre y su frase.
- **Página escondida nueva** para el logro THE INVENTOR OF COITAL RELATIONS: toda negra, una imagen y un audio en bucle.
- **Huevos de cromo:** ahora son 16, repartidos de nuevo por el sitio (el de Editorial no aparecía). El huevo secreto morado es como los demás, no pixelado.
- **propiedades_de_pantalla.exe** ya no tiene barras de desplazamiento.
- **Planilla al día:** artistas (redes nuevas, sin rastreadores en los enlaces y sin «n/a»), semana 6 de la rotación, el manifiesto del inicio y 2 colegas nuevos (integrales ediciones y TENGO UNA ESPINA, con un logo de espera hasta que lleguen los suyos).

### Versión 15.3

- **Banners parejos:** todos los títulos llenan la misma caja que LAUCHA (se estiran si hace falta, también el chorreo) y todos los dibujos de la derecha llenan el mismo cuadrado que la rata del inicio, incluidos Artistas y Ticketera. En la Ticketera se fue «Entradas para las tocatas… EN CONSTRUCCIÓN».
- **Ticketera:** «A la venta» muestra siempre 4 tocatas. Si hay menos a la venta, se completa con las últimas que ya pasaron, en blanco y negro, con una cinta «REALIZADA» y un enlace a su ficha.
- **Colegas:** nueva sección del inicio, entre Contáctanos y Logros: un carrusel infinito con los logos de Wareba Records, 130DB, A Pulso Records, Genérico Producciones, Sello Lardiza, Sello Leviatán, Sello Invisible y Unísono Records. Al tocar uno se abre su mini-ficha (logo en grande, nombre, región y redes). Se edita en la nueva pestaña «Colegas» de la planilla (`herramientas/importar_colegas.py`, que además les quita los rastreadores a los enlaces).
- **Salas de chat:** ahora tienen el marco de las ventanas del sitio (cambia con el estilo de BM//OS) y adentro el gris de Windows 98, como propiedades_de_pantalla.exe.
- **Juegos en su ventana:** NOISAAC y BASURAWARE se abren en una ventana aparte, como 66.6 EN VIVO.
- **Ventanitas:** «Indecisión detectada» sale solo después de 5 minutos con el mouse quieto encima de algo. «¿Sigues ahí?» se fue.
- **Ratitas:** explotan al apretarlas, en el mismo instante y en el mismo lugar (la explosión ya está cargada).
- **Radar del mapa:** la línea ahora va adelante y la estela atrás.
- **Plantillas para dibujar NOISAAC:** `herramientas/plantillas_noisaac.py` arma una plantilla de Photoshop por personaje (Noise y los 15 jefes), con capas de referencia, cuadrícula, guías e instrucciones, y después pasa lo dibujado al juego. Están en la carpeta «The Bolsing of Noisac» del Drive.

### Versión 15.2

NOISAAC hecho de nuevo, entero. Se estudió cómo está armado The Binding of Isaac (cómo se generan sus pisos, sus salas especiales, sus fórmulas de disparo y daño, la API de mods y lo que ha dicho Edmund McMillen sobre su diseño) para usarlo de punto de partida, sin copiar nada: el código, los dibujos, la música y los textos son propios. El repositorio «tboi-recomp» resultó ser solo un adaptador para Android que lee el juego comprado: no trae nada que estudiar ni usar.

- **Ocho pisos, 45 minutos o más:** Basural, Cañería, Cerro, Sala de ensayo, La Fábrica (las ruinas grafiteadas de la ex fábrica El Sol), El Vagón, La Cabina y DAEMON (la red profunda), cada uno con su suelo, paredes, rocas, decorados, enemigos y música. Desde La Fábrica los golpes quitan un corazón entero.
- **Pisos con mapa de verdad:** se arman como en Isaac (desde la sala de inicio, con callejones sin salida para las salas especiales y el jefe en el más lejano), con salas grandes de 2 × 1, 1 × 2 y 2 × 2. Minimapa y mapa grande (Tab). Salas especiales: tesoro y kiosco (con llave desde el piso 2), arcade (oleadas, solo con la vida llena), sala pirata (cuesta medio corazón entrar y salir), sala secreta y ultrasecreta (se abren con bomba) y el backstage después del jefe (objetos que se pagan con corazones; aparece más si no te dañaron).
- **15 jefes con 2 o 3 fases:** Bolsa Madre, Rey Rata, La Mancha de Humedad, El Chupacable, Gaviota de Plata, La 517, Búho Parlante, Lardih, Super Toner, Itamóvil, Hada Fantasma, El Portero, DJ Toloza (ataca al ritmo de la música), Pop-up Gigante y DAEMON (escritorio, terminal y núcleo, con tu doble en negativo). Presentación con «VS» y barra de vida con las fases marcadas.
- **36 enemigos** con conductas propias (cargan en línea recta, se entierran, se esconden, rebotan, apuntan con mira láser, avanzan como Snake…) y campeones de 8 colores. Todo ataque se anuncia antes: «!» y un anillo que se achica, una línea donde va a embestir, una marca donde va a caer.
- **Diseño de juego:** 1 segundo de invulnerabilidad al recibir daño (parpadea 3 veces por segundo, o queda transparente con movimiento reducido), retroceso y una pausa mínima al golpear, disparos que se pueden esquivar, cadencia y daño con las fórmulas de Isaac, premios al limpiar cada sala que dependen de la suerte, y la vida en corazones rojos y azules.
- **102 objetos** (62 pasivos, 16 activos que se cargan limpiando salas, 12 stickers de un uso y 12 chapitas), cada uno con nombre, frase y qué hace: se muestra al tomarlo, en la pausa y en el álbum. Los números de Noise (velocidad, disparos por segundo, daño, alcance…) se ven siempre en pantalla.
- **Dibujos nuevos:** todo en pixel art más detallado, con casillas de 32 px (pantalla de 544 × 352): Noise con pelo de estática, enemigos, jefes, objetos, puertas por tipo de sala y tema, letra «Basura Pixel» del colectivo. Lo dibuja `herramientas/sprites_noisaac.py` (con `sprites_noisaac_objetos.py` y `sprites_noisaac_seres.py`) en un solo atlas de 72 KB.
- **Música hecha en el navegador:** punk y hardcore en chiptune, vaporwave y mallsoft, breakcore y glitch internetcore; una canción por piso, versión de jefe, kiosco, salas secretas y pantalla de título, y efectos para cada cosa.
- **Pantallas:** título, pausa (objetos con lo que hace cada uno, volumen de música y de efectos), álbum (objetos y jefes vistos, récords), controles, muerte («Se cayó la conexión») y victoria. Se juega con teclado, control (gamepad) o pantalla táctil.
- **Guardar:** la partida se guarda al entrar a cada sala y se puede seguir otro día; el álbum guarda lo que viste. Todo queda en este navegador y está explicado en /privacidad.
- **Logros:** NOOB y PRO piden 30 y 60 salas limpias en una partida; HACKER, vencer a DAEMON.
- **Planilla:** pestaña nueva «NOISAAC» con los nombres, frases y descripciones de pisos, interferencias, objetos, jefes y enemigos. Muestra cómo sale cada texto ahora; si se escribe uno nuevo en la última columna, cambia en el juego al pasar la planilla con `importar_textos.py`.
- **Revisión:** un bot jugó la partida completa (8 pisos, 111 salas, victoria) sin errores; pruebas nuevas del mapa (2.400 pisos) y de los 15 jefes y 36 enemigos; probado en celular con las palancas.

### Versión 15.1

- **RANDOM:** cada tocata y cada artista ya no cuentan por separado. «Una tocata», «un artista» y «unas entradas» son una casilla cada uno, igual que cada página; antes 9 de cada 10 tiradas caían en la ficha de un artista.
- **Ventanitas:** fuera las tres reacciones más molestas: la de subir el mouse hasta arriba («¿Te vas?»), la de llegar al final de la página y la de «te fuiste X minutos». También salen de la planilla.
- **Banners:** logos nuevos de Noctan: «Amigos, vecinos, parientes» en Artistas y «Basura Tickets» en la Ticketera (también en las páginas de entradas). La bajada de la Ticketera queda encima de los chorros del logo, para que se lea.
- **Festival No Somos Indies 2:** afiche actualizado. Donde Rompe la Ola y Tinta China no tocaron: en su lugar van Yakuza3000 y La Chica de Las Camelias, de Concepción, con sus fichas nuevas.
- **Artistas:** Pablo «Ojo Disperso» Bañados, fotógrafo, de Valparaíso. Se pasaron también las redes y discografías nuevas que estaban en la planilla.

### Versión 14.2

Revisión completa del código y del peso de cada página (sin quitar funciones), y la lista de cambios del 25-12.

- **Rata:** ya no se aplasta: al hacerle clic queda solo la explosión, sin el marco de puntas (venía de un choque de nombres con la estrella del banner). Corre recta y solo mueve las patitas (tres cuadros).
- **Warén FM, una cosa a la vez:** 66.6 EN VIVO (también en su ventana aparte), la frecuencia modulada, la rotación semanal (y su archivo) y la videoteca: la que empieza a sonar calla a las otras, también entre pestañas. La rotación se ve igual que antes; solo cambió que se calla.
- **66.6 EN VIVO:** doce visualizadores nuevos (túnel, matriz, fuego, plasma, cohetes, gotas, espiral, ciudad, disco, latido, ojo y radar), todos reactivos; los 24 modos en dos filas de 12 botones (en pantallas más angostas, de 6 o de 4 por fila, para que cada nombre se lea entero). Sintonizar/Apagar es una tecla de encendido con su luz, con volumen propio al lado (en iPhone lo mandan los botones del teléfono). El video se ve en 200 × 113, sin las franjas negras. «Lo que sonó» queda siempre abajo a la derecha, cerrado o abierto. El botón ⧉ de la ventanita saca la señal a una ventana aparte que sigue sonando mientras recorres el sitio.
- **La cabina:** la recomendación del DJ es siempre un artista con algo de su discografía.
- **RANDOM** (antes «AL AZAR»), con letras de colores: abre la tragamonedas, que ahora lleva a cualquier página pública (secciones, fichas, entradas a la venta, juegos, privacidad, la 404), con casillas según el tipo de página (las tocatas, con su afiche). Con tres ratas (JACKPOT) no se va a ninguna parte: explota y da el logro 777. «Tocata aleatoria» y «Artista al azar» van directo, con la estática.
- **Fuera:** el escritorio secreto (quedan 14 secretos) y el contador de combo del archivo. COMBO ×9 se cambia por TURISTA ACCIDENTAL (rojo): deja que RANDOM te lleve a 13 páginas.
- **Logros:** sin la fila de puntos bajo DF, DM, DD y DS; las flechas sonaban dos veces (arreglado).
- **Movimiento: no** también apaga el chorreo de los banners.
- **Inicio:** cada evento pasado lleva a su ficha. En contacto, Instagram y YouTube se abren en otra pestaña y el correo se copia al portapapeles (también el de la Ticketera). **Compartir**, en las fichas, copia el enlace.
- **Ventanitas:** cinco chistes nuevos que saben que son ventanitas, y 14 reacciones a lo que haces (muchos clics, clics donde no hay nada, seleccionar texto, subir y bajar sin parar, irte, volver, cambiar el tamaño de la ventana, dudar encima de un botón, clic derecho, teclear a la nada, quedarte quietx, arrastrar una imagen, llegar al final, sacar una captura). Cada una sale a lo más una vez por visita, con 25 s entre una y otra y un máximo de cuatro; nunca mientras escribes o juegas.
- **Juegos:** The Bolsing of Noisac pasa a llamarse **NOISAAC** (noisaac.html; la dirección vieja lleva ahí) y el nanojuego, **BASURAWARE** (basuraware.html, se abre en otra pestaña), con botones del pie con letras de videojuego. BASURAWARE: 76 microjuegos y 3 jefes, una palabra antes de cada uno, 4 vidas, más rápido cada 5 juegos y un jefe cada 15 (que devuelve una vida). NOISAAC: 16 formas de sala que se dan vuelta al azar, con rocas y pozos sin fondo que hacen de paredes (Noise no se cae), siempre recorribles de puerta a puerta; a veces una roca marcada con una X suelta algo si la revientas con una bomba. Los enemigos aguantan menos y siempre avisan («!») antes de atacar. La explosión de Deltarune sale en las bombas y al morir los jefes.
- **BM//OS:** Blin-blin, Ola Sinte, Abisal, Cartón y Fotocopia ya no son solo colores: cada uno tiene su fondo, sus ventanas, títulos, cintas y ventanitas. Los mouses Bling, Neón, Marea, Kraft y Xerox, dibujados de nuevo con su propia forma (anillo y medallón, palmera y casete, pez, ancla y medusa, tijeras y cinta, clip, hoja y marcas de registro), todos de 32 px o menos.
- **Ticketera:** primero lo que está a la venta, cada afiche con su talón (fecha, lugar, precio o estado y botón de compra; «De prueba» en la tocata simulada); después cómo funciona, las preguntas frecuentes y la nota para quien organiza una tocata.
- **Artistas:** sin el texto de introducción; «Artista al azar» pasa junto a los filtros.
- **Peso:** las páginas bajan una sola hoja de estilos (css/todo.css, la arma la construcción sin comentarios: 1 archivo de 395 KB en vez de 36) y Publicaciones usa las miniaturas de los afiches (de 5,8 MB a 2,4 MB). El inicio pasó de 136 a unos 100 recursos.
- **Planilla:** pestañas nuevas «Ventanitas» (chistes, útiles y reacciones) y «Estilos y mouses»; «Textos» queda para la tragamonedas y la lista del archivo. Artistas con los tres colores alternados de Tocatas, DJ con un color por bloque y Logros con el color de cada nivel. herramientas/importar_textos.py lee todas las pestañas juntas.
- **Privacidad:** dice que la memory card también guarda los viajes de RANDOM y los mejores puntajes de los juegos, y que el mazo al azar guarda direcciones de páginas.
- **Revisión** (graphify y ponytail-review): la captura de pantalla del Mac no se detectaba (arreglado) y privacidad no nombraba lo nuevo que guarda la memory card (arreglado). Barrido de 27 direcciones en escritorio y celular sin errores ni recursos rotos, las 69 fichas sin problemas, los 79 juegos de BASURAWARE jugados al azar sin errores, y las pruebas de siempre.

### Versión 14.1

- **Archivo de tocatas:** el selector dice «Seleccionar vista:» con «Afiches» y «Lista». La lista ya no muestra aforo: cada sala tiene entre 20 y 100 personas al azar (cambia al recargar) con su barrita, el ping queda igual, y una fila delgada con el año separa cada año.
- **Artistas:** además de buscar escribiendo, se filtra por género y por año en que llegó al archivo (el de su primera tocata, afiche o foto).
- **Logros:** las ventanas se llaman logros_DF, DM, DD y DS (fácil, media, difícil y secreta); la de secretos no dice cuántos son ni muestra siluetas, solo los conseguidos. Las medallas que usaban imágenes de la carpeta vuelven a ser dibujos provisorios (las van a hacer a mano). La imagen de perfil va en un marco cuadrado, y sin nombre de partida ya no queda un hueco en la memory card.
- **BM//OS:** cinco estilos nuevos (Blin-blin, Ola Sinte, Abisal, Cartón y Fotocopia) y ocho mouses nuevos (Bling, Neón, Marea, Kraft, Xerox, Jugador 1, Cachureo y Estuche). El texto de cada estilo se lee en todos (en Reactor quedaba verde sobre negro), la lista ya no elige la fila de arriba al hacer clic, y el dragón de Consola queda en un solo color.
- **Rata nueva:** la rata low-poly que mandó Noctan, en rojo, más chica, con velocidades de muy lenta a muy rápida y un color distinto en cada pasada.
- **Explosión:** los 17 cuadros del video de la carpeta con sus mismos tiempos (el tartamudeo del original, 2 s) y su sonido.
- **66.6 EN VIVO:** el orden es barajado, igual para todxs (sale de la hora, sin servidor), y un tema no se repite antes de 10 temas (prueba en herramientas/test_radio_orden.mjs). Cuando termina un video, el siguiente se carga en el mismo reproductor, así sigue sonando con la pestaña en segundo plano. La ventanita del video es de 200 × 200, el mínimo de YouTube. Doce visualizadores: barras, onda (ahora viva entre golpe y golpe), LED en horizontal, vector en todas las direcciones, tres soles (graves, medios y agudos), líneas independientes como sismógrafos, 3D, cascada, radial, VU de agujas, estrellas y Lissajous.
- **La cabina:** tu imagen de perfil sale cuadrada, como la del DJ.
- **Planilla:** los diálogos del DJ (y el del hombre secreto) quedan en una sola pestaña «DJ», en bloques con filas libres para seguir escribiendo (se pasa al sitio con herramientas/importar_dj.py). Pestaña nueva «Textos» para las ventanitas, los estilos y mouses, el escritorio secreto, la tragamonedas y la lista del archivo; la pestaña «Logros» ya no es solo una copia: las dos se pasan al sitio con herramientas/importar_textos.py. Fuera la columna Aforo de Tocatas.
- **Revisión** (graphify y ponytail-review): sin errores en las páginas ni en las 69 fichas; quedó anotado que, si se cambia en el código un texto que también está en la planilla, hay que cambiarlo allá.

### Versión 13.9

Una sola versión grande: los recursos de la carpeta del colectivo en más lugares (también los logos de marcas y los memes, por decisión del colectivo), juguetes nuevos, logros rehechos y el celular rehecho.

- **Recursos:** logos de Instagram, YouTube y Spotify en los enlaces a esas redes (contacto del inicio y fichas de artista) y el sobre animado en el correo; íconos de Windows en las barras de ventana según su tipo de archivo, en los pasos de la Ticketera y en el menú Inicio del escritorio; memes (epic face, texto chino, Trollface, Tails, Goofy) como stickers y ventanitas. Lo de terceros vive en assets/drive/terceros/ para poder sacarlo rápido. Fuera los stickers del banner y de los costados.
- **Ratita low-poly** roja en lugar de la de antes; al aplastarla (y al formatear la memory card) explota con la explosión de Deltarune.
- **Banner:** sonido y movimiento en una cápsula cromada con pantallitas LCD (LED, rótulo y ON/OFF).
- **Ventanitas al estilo Poolsuite:** se arrastran desde la barra, salen más seguido (la primera a los 20–40 s, después cada 1–2 min, máximo 6 por página) y se turnan chistes con avisos útiles (13 útiles: recordatorio de la próxima tocata, buscador, BM//OS, Esc, movimiento, memory card, radio, fanzine, registro, redes, artistas). 12 chistes nuevos con imágenes. La primera visita trae un aviso «Presiona BM//OS para cambiar el estilo».
- **Radio 66.6 EN VIVO:** el video va en una ventanita 16:9 más plana estilo Windows Media Player, que solo se mueve (sin clics ni información de YouTube encima). El visualizador simulado tiene bombo, caja, platillos y saltos a distintos múltiplos del pulso; la perilla **Visual reactivo** (simulado / real) usa el sonido real de la pestaña si lo autorizas: antes explica por qué lo pide, se analiza en tu navegador y no se graba, guarda ni envía (está en /privacidad). En celular la perilla no está (los navegadores de celular no dejan compartir el sonido de una pestaña).
- **Videoteca y cabina:** el selector de señal con íconos y la guía de canales al estilo de la lista de un reproductor; la cabina con barrido de tubo, esquinas tipo códec y tu imagen de perfil en verde cuando llamas al DJ.
- **propiedades_de_pantalla.exe** rehecho como «Propiedades de pantalla» de Windows 98: pestañas Apariencia y Mouse, monitor de muestra con la mascota de cada estilo, lista de estilos, los diez punteros con su nombre, y Restablecer / Cancelar / Aceptar.
- **Cursores:** las lupas (+/−) quedan centradas en todos los esquemas.
- **Logros:** 36 por color en ventanas que se pasan con flechas (12 por fila), el platino siempre abajo, la ventana de secretos solo aparece cuando tienes uno. 49 logros nuevos y 6 secretos nuevos (109 en total, más 16 secretos), dificultad rebalanceada, e imagen de perfil (20 imágenes de la carpeta). Copia editable en la pestaña «Logros» de la planilla, ordenada por dificultad y con las filas nuevas en amarillo.
- **Escritorio secreto:** un escritorio de Windows 95 (doble clic en el reloj, o «escritorio» en el buscador) con Mi PC, la Papelera de reciclaje con todo el archivo de tocatas, Messenger, Warén Amp y menú Inicio.
- **Tragamonedas:** «Tocata aleatoria» y AL AZAR tiran una tragamonedas de afiches antes de ir a la tocata.
- **Sala de chat:** el archivo de tocatas también se ve como tabla de salas de chat (lugar, «ping» en días y aforo, aprox. 100 personas si la tocata no dice otro), y cada sala muestra los datos reales de esa tocata.
- **Artistas** tienen su propia página (artistas/) en el menú.
- **Entradas:** cada tocata a la venta tiene su página de entradas (entradas/<tocata>), que la Ticketera abre en una pestaña nueva.
- **Publicaciones:** cada una tiene su código LAU-00n fijo, que no depende del orden (prueba en herramientas/test_codigos.py).
- **Qué es Basura Moderna** más corto: seis papeles en vez de diez, con las mismas ideas.
- **Eventos pasados:** el botón queda centrado.
- **Celular rehecho** (mismas direcciones): el menú de abajo con las seis secciones en una fila, márgenes y títulos más chicos, sin etiquetas HUD bajo los títulos, papeles derechos, botones y cajas más chicos (sin bajar de 40 px de alto) y la sala de chat sin la columna de ping. En celular no hay cursores ni pestaña Mouse, ni perilla de visual reactivo, ni stickers; las ventanitas solo salen si hay un hueco libre, que en una pantalla chica casi nunca hay.
- **Revisión** (graphify para las dependencias de los archivos nuevos, ponytail-review del cambio): la construcción automática no publicaba las páginas de entradas (faltaba «entradas» en el flujo de GitHub, arreglado); SABELOTODO no se podía conseguir con el movimiento apagado (arreglado: un aviso que no aplica cuenta como leído); la prueba de códigos LAU revisa cada lista por separado.

### Versión 13.8

Pasada por las capas (punk, Y2K, PS2, glitch) usando la carpeta de recursos visuales del colectivo, y rediseño de lo que se veía soso al lado del resto. La rotación semanal de la radio no se tocó.

- **Recursos de la carpeta del colectivo** (assets/drive, 33 archivos, 0,8 MB): recortados, sin fondo, achicados y en WebP; los GIF pasan a WebP animado más liviano. Quedaron fuera los que traen logos de marcas (Spotify, Instagram, YouTube, Windows, iTunes, MSN) y los personajes con dueño.
- **Ventanitas:** íconos de verdad (info, pregunta, error, biopeligro, «prohibido gatos» para el ratón, sonrisa, espiral, avatar, gato) y 9 chistes nuevos con imágenes: «WARNING fissh» con el pez, «Elige un avatar» con 5 caritas al azar, test de visión con las manos 1 y 2, hipnosis, Messenger con zumbido, caritas escapadas, «no digas eso» con el gatito, fondo de escritorio con los gatos del espacio y una señal desconocida desde el 66.6. Las imágenes solo se descargan si la ventanita aparece.
- **Buscador:** cada resultado lleva su ícono de escritorio (disco para tocatas y radio, paleta para artistas, globo para el mapa, globo de diálogo para Habla Basura, carpeta para ir a una sección).
- **Stickers por estilo:** dos stickers animados en cada banner y algunos en los costados de las pantallas anchas: estrellas de colores (Noctan), burbujas y holograma (Frutiger), dragones (Consola y Reactor), globo «weird wide web» (Ventanas), gato brillante (Calico). Se apagan con «Movimiento: no».
- **Pie:** el globo «weird wide web» al lado de la rata.
- **404:** lluvia azul de fondo y un escritorio con accesos directos (archivo, radio, fanzine, contacto y reportar el enlace roto).
- **Próximos eventos:** la próxima fecha se agranda (afiche chueco con cinta y borde blanco, título más grande) y suma una cuenta regresiva en pantallita LCD («FALTAN 16 DÍAS»), calculada en hora de Chile.
- **Archivo de tocatas:** los años son números enormes en cursiva con contorno y sombra dura; la cantidad va como timbre de boleto.
- **Tipografías:** cada fuente es una hoja de muestra de fundidora, con un «Aa» grande en un bloque de color y el abecedario debajo (sin las letras que le faltan).
- **Haz tu fanzine** más compacto: instrucciones y mandos a la izquierda, la mesa de corte a la derecha (en celular, uno debajo del otro).
- **Estados vacíos:** el registro fotográfico sin fotos es una tira de negativos «SIN REVELAR»; las transmisiones sin nada, una carta de ajuste; el panel del mapa sin local, un radar; los pasos de la Ticketera, talones de entrada.
- **Revisión** (ponytail-review): la cuenta regresiva no se leía con lector de pantalla (arreglado), dos archivos sin uso borrados y una prueba nueva de la cuenta regresiva (herramientas/test_cuenta.mjs).

### Versión 13.7

Remaster «meow mix» (webcore, Y2K, datamosh, PhotoMosh, YouTube Poop, juegos de ritmo), sobre lo que ya había. Informe completo con referencias y justificación en el proyecto.

- **Arreglos pedidos:** vuelve la sombra de color del estilo detrás del logo de la portada; el derretido de la portada queda calzado aunque cambie lo de alrededor; el corte entre páginas dura la mitad (120 ms de fundido, cambio a los 150 ms, 180 ms de llegada); fuera el sonido de ruido blanco (y la estática del kit); fuera los cuadraditos bajo el banner y sobre el pie.
- **Sonido y movimiento** pasan a la esquina del banner (en las páginas sin banner, siguen en el pie). En la fila del pie entran dos botones nuevos: **AL AZAR** (una tocata o artista cualquiera) y **NANOJUEGO**.
- **Azar sin repetición:** tocata aleatoria, artista aleatorio, canal al azar de la videoteca, AL AZAR y las ventanitas sacan de un mazo barajado que no repite hasta mostrar todo.
- **66.6 EN VIVO rehecha:** AL AIRE, una fila compacta con barra de avance (sin duración), «Lo que sonó» desplegable con la hora de cada tema, visualizador a todo el ancho con 7 modos (barras, onda, LED, vector, sol, líneas, 3D) y el video en una ventanita flotante que se arrastra, de 200 × 200 px y sin controles: la radio solo se sintoniza o se apaga desde el reproductor. La ventana ya no se minimiza.
- **Ventanitas:** de vez en cuando aparece una ventana emergente con humor de la casa (16 chistes y 3 con datos reales: la próxima tocata, un artista del archivo y el «neofetch» del colectivo), con sonido, siempre cerrable y solo en huecos vacíos. Los huevos de pascua abren su propia ventanita; el 666 trae una cascada de alertas.
- **Pantallas de puntaje** de juego de ritmo (con números reales) al ganar algunos logros y al terminar los nanojuegos; **«+100»** al ganar cualquier logro.
- **Nanojuegos «BASURA FEVER»:** 7 microjuegos de 4 segundos (aplasta, sintoniza, salta, fotocopia, atrapa, no toques, cierra), 4 vidas y aceleración.
- **Fondos por estilo** con macrobloques de compresión rota (y cielo Y2K con grilla en Frutiger y Ventanas).
- **Objetos 3D de pocos polígonos** que giran junto al título de su sección (CD, casete, VHS, fanzine, memory card, entrada, bolsa de basura); el CD gira más rápido con la radio sintonizada.
- **Publicaciones rehechas:** estante con los lomos, fotocopiadora con luz de escáner, pantallita verde y hoja de contacto, y ventana de propiedades con los datos.
- **Haz tu fanzine rehecho:** la hoja se ve como se imprime (sobre una mesa de corte, con dobleces y corte), instrucciones de boleta y 7 tratamientos para las imágenes, en la vista previa y en el PDF: fotocopia en blanco y negro, fotocopia ácida, quemada, mosheada, chorreada y polígonos.
- **Corte ASCII:** uno de cada tres cortes entre páginas (siempre en el estilo Consola) es un mosaico de letras MX0#.
- **404:** diálogo de jefe de RPG, cascada de la bestia, bolsa 3D. **Archivo:** combo de scroll tipo juego de skate.
- **Privacidad:** se suman el mazo del azar y el visualizador elegido a lo que se guarda en el navegador.
- **Revisiones** (ponytail-review, ponytail-audit, design-critique): 16 arreglos, entre ellos mover la ventanita del video sin arrastrar (doble clic), devolver el foco al salir de los nanojuegos, no abrir ventanitas mientras se escribe, interruptores del banner de 25 px de alto en celular y una prueba nueva del mazo del azar (herramientas/test_mazo.mjs).

### Versión 13.6

Segunda pasada de la estética «meow mix», más fiel y en más lugares (la 13.4 se había quedado corta).

- **Sonidos del kit:** los seis sonidos originales del kit (tartamudeo, cinta que frena, conexión, blip, estática, error) ahora son archivos chicos (assets/sonidos, ~30 KB) y suenan de verdad: en el corte entre páginas, en los clics, en la tocata aleatoria, en la radio en vivo y en los logros secretos.
- **Corte duro, rehecho:** tiempo fijo y sin saltos: la página se funde a macrobloques (200 ms), cambia, y la nueva parte con los mismos bloques desde su primer cuadro y los suelta en un fundido (300 ms). Los bloques son de los colores del estilo elegido, se ven bien en celular, y cada corte suena distinto (6 sonidos).
- **Chorreo con pixel sorting de verdad:** cada columna del logo se ordena por brillo y se estira hacia abajo, con los colores reales del logo. En reposo gotea por abajo y se lee entero; al pasar el mouse se derrite completo. Ahora también en el logo de la portada y en un «404» grande en la página de error.
- **Rotoscopia sin costo:** los logos tiemblan como dibujados a mano dentro del mismo chorreo (8 copias con el trazo corrido), en vez del filtro SVG que se comía los cuadros.
- **Franjas de macrobloques** con los colores del estilo bajo cada banner y sobre el pie.
- **Fotocopia ácida y quemado en todas partes:** reemplazan al relieve de 12.6 en afiches, cartelera, Ticketera, publicaciones, discos, collage y fotos.
- **Mira Y2K en el afiche de cada ficha:** esquinas de recorte, cruz y un globo con el código y la fecha de la tocata que «escanea» al abrir.
- **Logros secretos** salen como ventana de error amarilla («archivo_oculto.exe»), con su sonido.
- **CAPTCHA «No soy una rata»** en la página de error.
- Privacidad: se suma a las notas de la visita el bloque de colores del cambio de página (dura unos segundos).

### Versión 13.5

- **Corte duro, arreglos de la revisión:** si la navegación no ocurre, los bloques se quitan solos a los 1,5 s en vez de dejar la pantalla tapada; ya no corta los enlaces a imágenes ni archivos sueltos (como «Ver afiche completo»), que dejaban pendiente una animación de llegada en la página siguiente; y toma los colores del estilo activo en el momento del corte.

### Versión 13.4

Primera pasada de la estética «meow mix» (webcore, datamosh, fotocopia, rotoscopia), sobre el sitio tal como está. Todo hecho con código propio, en js/webcore.js y css/componentes/webcore.css.

- **Corte duro entre páginas:** al ir a otra página del sitio la pantalla se llena de macrobloques con los colores del estilo y la nueva los suelta (≤200 ms, con sonido de tartamudeo).
- **Rotoscopia:** los logos de los banners y el afiche roto del 404 tiemblan como animación a mano (8 dibujos por segundo, solo mientras se ven).
- **Chorreo:** el logo de cada banner gotea hacia abajo, y gotea más al pasar el mouse.
- **Fotocopia ácida y quemado:** los afiches del archivo se fotocopian en 4 tintas al pasar; las fotos de registro se queman.
- **Globos Y2K:** las etiquetas de sección llevan esquinas de mira y «ESCANEANDO…» mientras cargan; los géneros son globos con colita y mira.
- **Ventana emergente:** el aviso de logro es un cuadro de diálogo de escritorio de los 2000 («logro_desbloqueado.exe»).
- **Sonidos nuevos:** tartamudeo, cinta que frena, conexión de módem y error, sintetizados en el navegador. La radio en vivo los usa al sintonizar, apagar y cuando se corta la señal.
- Con «Movimiento: no» no hay corte ni temblor; con el sonido apagado, no suenan.

### Versión 13.3

- **66.6 EN VIVO, temas bloqueados:** si quien tiene los derechos bloquea un tema fuera de YouTube (por ejemplo, contenido de LatinAutor - UMPG), el reproductor ya no muestra el error de YouTube: sale «Señal interrumpida», cuánto falta para el tema siguiente y un botón para escucharlo en YouTube en el segundo justo. La señal no se salta, para que todos sigan en el mismo punto.

### Versión 13.2

- **66.6 EN VIVO al aire:** la lista de YouTube «66.6 EN VIVO» suena en bucle para todos al mismo tiempo. Cada navegador calcula con el reloj qué tema toca y en qué segundo, desde «inicio» (data/radio.json → enVivo). Letrero ON AIR encendido, tema y tiempo, el que viene, y «Sintonizar» abre el reproductor de YouTube a la vista en el segundo justo; al terminar un tema carga el siguiente. YouTube no se carga hasta sintonizar.
- **La lista se actualiza sola:** `herramientas/en_vivo.py` (dentro de construir.py y la construcción automática) lee la lista de YouTube y anota temas y duraciones. En el panel, «4 · Radio» → «66.6 EN VIVO» tiene la lista y el inicio: agregar o sacar videos de la lista en YouTube basta; el sitio lo toma en la siguiente construcción (al guardar algo o una vez al día).

### Versión 13.1

- **Puerta conectada:** la página escondida de la puerta marca cada entrada en el Worker (`/puerta`, tabla `usadas` en D1), uno solo para todos los celulares: una entrada entra una vez aunque haya varios en la puerta («Ya entró a las 21:14, por otro celular»), y una entrada de un pedido devuelto o anulado no pasa. Contador en vivo «Adentro: 37 de 120 vendidas». Sin internet, la firma se sigue revisando, se marca en el celular y se sube sola al volver la conexión (avisa si alguna ya había entrado por otro). Pide el secreto `PUERTA_CLAVE` en el Worker.
- **Tocata desconocida:** una entrada bien firmada cuya tocata no está en el archivo ya no pasa sola: sale «REVISAR». Las de la tocata simulada salen «PASA · PRUEBA».
- **Pasada la medianoche:** hasta las 6:00 la puerta acepta las entradas de la tocata de la noche anterior (antes decía «OTRO DÍA»).
- **Correo de entradas** con fecha escrita, hora, lugar, tipo y número de cada entrada.
- El botón de la puerta ahora dice «Borrar la memoria de este celular» (lo del servidor queda). /privacidad: el registro de la puerta también se guarda en D1, sin nombres, 30 días.

### Versión 13.0

- **Feedback por correo:** el formulario de /feedback ya envía al Worker `bm-feedback` (Cloudflare + Resend): el reporte llega a contacto@ desde formularios@, con los pantallazos adjuntos. /registro sigue con el correo de respaldo hasta que exista el bucket R2.
- **Aforo:** toda tocata parte con un aforo total de 150 (`aforoPorTocata` en `data/sitio.json`); una tocata puede tener otro con el campo «aforo». Cada tipo de entrada (preventa, general…) puede tener su propio tope opcional con «cantidad»; si no, solo cuenta el aforo. Promociones (2x1, etc.) se definen caso a caso. Lo usará la venta propia para no vender de más.
- **Venta de entradas con Flow** (hasta 10 por compra): el Worker suma `/compra`, `/flow/confirmacion`, `/flow/retorno` y `/entradas`. Precios, aforo y fecha se leen del sitio publicado; el aforo se aparta en D1 en una sola sentencia (no se vende de más aunque compren a la vez); las entradas se numeran seguidas, se firman con la llave BM1 y llegan por correo desde entradas@ con un enlace a la Ticketera, que las muestra con su QR. Solo se venden tocatas con «Venta propia con Flow» marcado; la simulada, solo con `?prueba=<clave>`. Nombre y correo se borran 30 días después de la tocata. Nueva página `herramientas/llave-entradas.html` para crear la llave BM1 en el navegador. /privacidad actualizada antes de abrir la venta. La puerta ahora reconoce solo la llave real BM1; la de muestra (BM0) ya no entra. Tests con D1 simulado.
- **Tocata simulada** (solo en la Ticketera, para probar la venta): ahora es el sábado 25-11-2028 en Espacio La Compañía, con Flores, La Divina Visitante, Rosa Moribunda y Travis Moreno. Precios de prueba: preventa $500, general $1.000.

### Versión 12.10

- **Fotos de Pablo «Ojo Disperso» Bañados** en cinco tocatas más: Flores + Fother Muckers (8, sin backstage), Festival Rizoma (11), Vente Conmigo (11), Viscerap (8) y Aniversario Basura Moderna (13).
- **Cabecera:** «Colectivo artístico Basura Moderna», junto a BM//OS, ahora es un enlace al inicio.
- **DJ Toloza y las notas:** nuevo campo `notaRadio` en la tocata. «seguida» = notas que se responden, la radio las lee todas en orden (Playa gótica, No Somos Indies, Briceño, Antifonda, Tocata a beneficio, Aniversario); «no» = no la cuenta (Festival La Colorina). Editable en el panel.
- **Tipografías:** nueva «Arwen Escripta» de Vicente «Vroppet» Bravo (en obra). Texto de entrada más corto, sin descripciones bajo cada fuente, botón de descarga a la derecha y pie «Nombre 1.0 · por …» (la versión sale de la ficha interna de la fuente; se quitó «OFL 1.1»).
- **Notas de archivo** en negrita y negro sobre un papel más claro, para que se lean mejor.
- **Tocata aleatoria** con el mismo estilo claro que «anterior» y «siguiente».
- **Rendimiento:** las medallas usan un solo filtro SVG por medalla (aro + sombra) en vez de cinco sombras encadenadas; el mapa de Tocatas carga sin capas 3D por baldosa (con CPU lenta el archivo pasa de ~12 a ~4 cuadros largos al hacer scroll); la estática del banner de la radio se dibuja a media resolución (~14 → ~5).
- **CSS:** 40 líneas de la ficha vieja que ya no se usaban.
- **Medallas dibujadas nuevas:** Logro desbloqueado, Rastréame, Éster Ex, Verdadero Huevón, Roguelike, Escenero, Cállate y Basura Begins; nuevas versiones de Pi-rata, Lo vi antes de que lo borraran y Fan real.
- **Rata del inicio:** al hacer clic cambia solo entre colores de la paleta elegida en BM//OS (Noctan rojos, grises, blanco y ácido; Frutiger celestes, verdes y cian; Consola grises; Ventanas grises y azules/verdes apagados; Calico pasteles; Reactor verdes y amarillos).

### Versión 12.9

- **Géneros de artistas:** la columna «Descripción» de la planilla ahora lista géneros como `[[INDIE-ROCK]] ; [[SHOEGAZE]]`. `importar_artistas.py` los pasa a `generos` (unificando variantes como MIDWESTEMO → MIDWEST-EMO o POSTHARDCORE → POST-HARDCORE) y la ficha de artista los muestra como chips. Cada chip lleva al cartel filtrado (`tocatas/?genero=SHOEGAZE#artistas`); el buscador del cartel también encuentra por género. Planilla corregida con las mismas formas. Test en `herramientas/test_importar_artistas.py`.
- **Artistas reimportados** desde la planilla: ciudades, discografías y regiones nuevas.
- **Notas de archivo una a una:** varias notas se separan con «;» y se pasan con ◄ ► y contador; «Nombre:» al inicio queda como firma. La radio cita una sola nota al azar. 24 notas nuevas importadas; corregidas en la planilla las que tenían dos notas pegadas o «Benja;».
- **Odisea Otoñal (11-05-2024):** 22 fotos de Pablo «Ojo Disperso» Bañados (Frucola Frappé, Fórmula Rosa y Posidonia Girl).

### Versión 12.8
- **Se acabó el lag al hacer scroll** (logros, Haz tu fanzine): el fondo de la página usaba «background-attachment: fixed», que obligaba a repintar todo en cada paso. Ahora va en una capa fija propia. En Haz tu fanzine, la vista previa usa una copia chica de cada imagen (el PDF sigue usando la original).
- **Ficha de tocata**: afiche más grande; el crédito solo nombra al artista (sus redes están en su ficha); botón «Ver afiche completo»; tocar el afiche rota entre sus imágenes cuando hay más de una. Debajo, «En el cartel» centrado, descripción y nota de archivo lado a lado, y el registro fotográfico a todo el ancho en una fila, con cada foto entera (sin franjas grises). «Volver al archivo» más grande y «Compartir» en la misma línea, a la derecha. «Tocata aleatoria» muestra nieve de tele al pasar el mouse.
- Sin fotos, el registro muestra cuadros negros de [[registro no encontrado]].
- **Manda tu registro** (/registro): bajo cada carrusel, un botón lleva a un formulario con la tocata ya elegida y su afiche, nombre y apellido, alias, correo opcional y un .zip (o un enlace). Condiciones de crédito, sin pago y curatoría; /privacidad actualizada. El Worker de `herramientas/worker-feedback/` suma la ruta /registro (guarda el .zip en R2 y avisa por correo); mientras no esté publicado, se manda por correo con un enlace.
- Contacto: la tira arrancada separa lo de Basura Moderna de Laucha y Warén.
- Mouses de Rosita y Polnareff: el de enlaces y el de espera, intercambiados.
- Menos burbujas en el fondo de Frutiger. Honey Pot! aparece en «Fuera de Chile».
- Celular: los nombres largos de artista ya no se cortan; «Agregar al calendario» y plegar años, más fáciles de tocar.
- Test nuevo de los códigos fijos BMT/BMA (`herramientas/test_codigos.py`).

### Versión 12.7
- **Ficha de tocata rehecha**: el afiche va en la cabecera, a la izquierda de los datos (sin el HUD de canal, bandas e imágenes). Debajo, «En el cartel» centrado, con todas las bandas del mismo tamaño, entre [[ ]] y de colores (ninguna en blanco). Más abajo, descripción y nota de archivo a la izquierda y el registro fotográfico a la derecha, en tres carruseles con fotos más grandes.
- **Botones secundarios** (Volver al archivo, Tocata anterior/siguiente, Compartir, Calendario…) con la forma de los botones del menú del banner, según el estilo elegido.
- Todos los logos de banner llevan el desfase del color del estilo por detrás, como el del inicio.
- **Manifiesto** en grilla con orden de lectura claro (izquierda a derecha, arriba abajo); las fotos van prendidas a la esquina de algunos papeles.
- **Adornos con sentido**: fuera los botones △○✕□ y las piezas sueltas en los márgenes. Ahora hay una etiqueta por sección, con datos reales: cuántas tocatas y qué años (archivo), cuántos locales (mapa), cuántos artistas, la próxima fecha (cartelera), el código de la próxima tocata (Ticketera), el disco del 66.6 y tu nivel y memory card con los logros que llevas.
- Fondos de cada estilo más tenues. Fuera el sonido nuevo al pasar el mouse (vuelve la estática sola); los de clic se quedan.
- Vista previa de mouses centrada; los mouses del juego elegido se cargan de antemano para que no aparezca el del sistema mientras bajan.

### Versión 12.6
- **Capa PS2 más cargada**: piezas de cromo e interfaz de juego en los márgenes (botones △○✕□, barras HP/MP, código de barras, regla, tribal de cromo, mira, memory card, disco) y sobre las cintas de los titulares (PRESS START, LV., insignias de cromo); uno de cada dos tribales entre secciones sale en cromo con brillo.
- Etiquetas «SEC.0X» siempre a la izquierda. El visor de cámara es más notorio (REC, contador, ISO, batería) y siempre queda bajo la barra que está pegada arriba.
- Los títulos de los banners (Tocatas, Editorial, Radio) llevan la sombra del color del estilo, como el logo del inicio.
- **Manifiesto**: textos nuevos desde la planilla (corregidos), papeles girados, saltados y montados unos sobre otros.
- **Pie**: todos los botones se pueden apretar. «Valparaíso antifascista» abre «perder_el_miedo_a_odiar.txt» y «D.I.Y.» (que absorbió a «Hecho en la V región») abre «no_repliques_la_lógica_empresarial.txt», con el fondo oscurecido. Botón nuevo de feedback.
- **Feedback** (/feedback): formulario con tipo, título, descripción, hasta 3 pantallazos, correo opcional y datos técnicos opcionales. Con el Worker de `herramientas/worker-feedback/` publicado, llega como correo con adjuntos; mientras tanto abre el correo de quien reporta con todo escrito. /privacidad explica qué llega y cuándo se borra.
- Vista previa de mouses: dos a la vez, rotando al pasar el mouse (antes cargaba sesenta imágenes juntas).
- El efecto de los afiches del archivo (colores a tope) ahora también en la cartelera, la Ticketera, el collage, las fotos y afiches de las fichas y las publicaciones.
- Sonidos nuevos: «aceptar» de menú de consola con eco, moneda, cristal, láser y un «tic» al pasar el mouse.
- Fondos con dibujos según el estilo: ojos rojos (Noctan), burbujas (Frutiger), números a lo Matrix (Consola), flores (Calico), salpicaduras (Reactor).

### Versión 12.5
- **Ticketera rehecha**: «Cómo funciona» va primero, sin titular. Las tocatas a la venta son afiches grandes en fila; al tocar uno se abre abajo su ficha: lineup, descripción, fecha y hora, mapa con el local (el mismo del archivo, con un solo punto), precios y la compra. Con boletería externa, el botón lleva allá; con venta propia, el formulario (sin selector de tocata y con todos los campos obligatorios) arma la entrada de muestra al enviarlo. Cajita de privacidad en vez del aviso largo.
- La tocata simulada vuelve, solo en la Ticketera, como relleno con venta propia de muestra.
- **Inicio**: el manifiesto cabe en una pantalla, con papeles lado a lado y fotos chicas que se amplían; el crédito de cada foto sale solo al ampliarla. Los textos salen de `data/inicio.json` y se editan en la pestaña «Inicio» de la planilla (`herramientas/importar_inicio.py`).
- **Contacto**: «Nada como vernos las caras» y bajada nueva. Las tiritas llevan el dato grande, cada una con su letra, sin bajadas repetidas; al pasar el mouse solo se oscurecen.
- **Menos textos obvios**: fuera «Haz clic en el afiche para verlo completo» y «Haz clic en una tocata para ver su ficha» (ahora la cuenta de tocatas); vacíos de la radio más cortos.
- **Capa PS2**: etiquetas de sistema bajo cada titular («SEC.02 ▸ … .DAT» con barra que se carga), desfase de color al pasar por un titular, esquinas de visor en la pantalla, y HUD propio de la Ticketera (alertas, cinta y anotación).
- **Fondo según el estilo**: una trama sutil propia de cada estilo detrás de todo (escáner rojo, cuadrícula celeste, CRT gris, puntos azules, diagonales rosadas, radar verde).
- El mapa del archivo y el de la Ticketera comparten `mapaToner` (js/mapa.js); el visor de fotos pasó a js/comun.js.

### Versión 12.4
- **Entrada nueva**, a la antigua: esquinas recortadas, doble filete, número de serie en rojo, «Admite uno», la tira con el color del afiche y los datos de archivo (como el boleto de la ficha) y el talón perforado con el QR. La Ticketera la arma de muestra con lo que escribes.
- **Código firmado**: el QR lleva tocata, número y tipo de entrada, firmados con Ed25519. No lleva nombre ni correo. Las de la Ticketera usan una llave de muestra («BM0»); la llave real vivirá solo en el servidor de venta.
- **Puerta**: lector de entradas con contraseña, solo por dirección directa (sin enlaces ni buscador). Lee el QR con la cámara (jsQR, cargado recién al abrir), revisa la firma sin internet y anota cada entrada usada en ese celular. Si no lee, se puede pegar el código.
- Privacidad: se agregó el registro de la puerta (código de tocata y número de entrada, sin nombres).
- Periodo Estival Vol. 3: afiche de Ignacio «Noctan» Herrera.
- Librerías nuevas en vendor/qr: qrcode-generator (MIT) y jsQR (Apache 2.0).

### Versión 12.3
- Nueva página **Ticketera** (/ticketera), quinta sección del menú después de Radio: tocatas a la venta en boletos con los tonos de su afiche, compra de muestra (sin cobro, no envía ni guarda nada) con la entrada y su QR de muestra al lado, y «Cómo funciona». Si una tocata vende en otra boletería (campo `ventaEntradas`), el botón lo dice y lleva allá.
- Primera tocata de 2027: **Periodo Estival Vol. 3** (9 de enero, Espacio Underground, Valparaíso), organiza Blum; colaboran Basura Moderna, Flotante Networks, Genérico Producciones, Wareba Records y JoyBoy Records. 17:00 h, con afiche, enlace de compra en Portaltickets y precios (Preventa 1 $5.000 agotada, Preventa 2 $6.000, general $8.000). Se fue la tocata simulada.
- Campos nuevos de tocata en el panel: «Boletería externa» (`ventaEntradas`) y «Precios de entrada» (`tramos`: nombre, precio, agotada). La Ticketera muestra los precios y la compra de muestra deja elegir el tipo de entrada (las agotadas no).
- Nuevas bandas Tchang!, Destruyendo Autos y Honey Pot!; Av. Matta también se encuentra como «Avenida Matta». Nueva sala Espacio Underground.
- Inicio: la sección «Cartelera» ahora se llama «Próximos eventos» y se quitó el subtítulo repetido.
- Rata Recorta: el recorte de la fuente ahora cubre «Escríbenos» y «TICKETERA».

### Versión 12.2

- **Fuera «¿Qué es Laucha?»:** se borraron su código, sus estilos, el campo «sobre» del panel y de data/editorial.json y sus 6 imágenes de muestra (assets/editorial/).
- **Fuera cinco logos sin usar** de assets/marcas/ (Warén en letras negras y blancas, Warén negro, BM negro y Laucha en letras negras).
- **Cajita de frases del banner:** un poco más a la izquierda del título y con más estilo: levemente torcida, rótulo negro «BM» con una luz roja que parpadea (quieta con movimiento reducido), un trozo de cinta adhesiva en la esquina, líneas de escaneo y doble sombra negra y roja. En celular no se corre.
- **66.6 EN VIVO:** el texto del aviso queda en 0 y 1, como todo lo que está «Próximamente».
- **Página de privacidad (/privacidad):** dice en tablas qué se guarda, para qué, cuándo se usa y cuándo se borra; qué no se hace (sin analítica, cookies, publicidad ni perfiles); qué servicios de afuera ven tu IP cuando los usas (GitHub Pages, OpenStreetMap, YouTube, Spotify, Cloudflare), con sus políticas; y cómo pedir que se borre algo. Tiene un botón que borra todo lo que el sitio guardó en el navegador (pide un segundo clic porque borra también los logros). La abre en otra pestaña el botón «Sin rastreo» del pie, que sigue dando el logro RASTRÉAME. En celular, cada fila de las tablas se vuelve una ficha.
- **«Qué $%&! es Basura Moderna» en collage:** el manifiesto, con las mismas palabras, se reparte en seis papeles pegados con cinta (fotocopia, rojo, ácido, cuaderno, negro y recorte de diario, con «derribar el abandono» marcado en rojo), en orden de lectura y con cuatro fotos impresas entremedio. Se fue el carrusel infinito con la foto de prueba: las fotos son de Hasta nunca Flores, de Paula «Malito» Peña, con su crédito y enlace a la ficha. En celular va todo en una columna, con las fotos alternando lados.
- **Contacto como afiche de poste:** un afiche fotocopiado y pegado con cinta, con «Escríbenos» en Rata Recorta (una versión recortada a esas letras, de 16 KB) y tiritas para arrancar, una por cada contacto, escritas de lado con su ícono de cromo. Una tirita ya está arrancada. Al pasar el mouse, la tira se tuerce. El correo ahora es contacto@basuramoderna.cl (antes, la casilla de Gmail).
- Fuera los estilos viejos del manifiesto, la galería del inicio y las tarjetas de contacto.
- **Regla de la casa:** de «no guardamos nada» a «sin rastreo; se guarda solo lo necesario y se dice en /privacidad».
- Fuera un comentario viejo («Sitio provisional en github.io…») de las páginas.

### Versión 12.1

- **Orden y limpieza del código:** se borraron unas 900 líneas de CSS que ya no usaba ninguna página (estilos de diseños anteriores del banner, del reproductor viejo de la FM, del muestrario, de tarjetas y galerías que ya no existen). css/otros.css se sumó a botones.css. Cada archivo de CSS tiene un encabezado que dice qué contiene.
- **Datos sin uso:** los campos «descripción», «descarga» y «cortes» del reproductor de la FM salieron del panel y de data/radio.json (la 11.5 los quitó de la página).
- **Cabos sueltos:** se fueron dos capturas de prueba que estaban en herramientas/, foro.html manda directo a editorial#habla-basura (antes daba dos saltos), y los comentarios de construir.py y del flujo de GitHub ya no hablan de las páginas t/.
- **Tipografías:** el .zip de cada fuente se reescribe solo si cambia lo que lleva adentro (antes, construir en otro computador lo reescribía por diferencias de compresión).
- **README nuevo:** explica cómo está armado el sitio y cómo trabajarlo; este historial pasó a CAMBIOS.md.

### Versión 11.5

- **Radio reordenada:** 66.6 EN VIVO, Frecuencia modulada, Videoteca, Rotación semanal y La cabina.
- **66.6 EN VIVO** (sección nueva, primera): por ahora es el aviso de la radio de Warén FM las 24 horas, con el letrero ON AIR apagado y las cintas de «PRÓXIMAMENTE». La idea para cuando esté la programación: una lista de videos de YouTube con su duración y una hora de partida; cada navegador calcula qué tema toca y en qué segundo, así todos oyen lo mismo al mismo tiempo, sin servidor. YouTube exige que su reproductor se vea (al menos 200 × 200 px) y que nada lo tape, así que irá a la vista.
- **Frecuencia modulada compacta:** a la izquierda la demo, con su pantalla y el medidor que se mueve al sonar, dentro de un reproductor como los de la rotación semanal sin el CD (teclas de casetera, barra de avance y VOL). A la derecha, transmisiones_oficiales.zip. Se fueron la descripción y los cortes del programa.
- **Videoteca con selector:** dos teclas arriba de la tele. VIDEOTECA BM es la videoteca de siempre, y arriba de la guía ahora dice «VIDEOTECA BM PRESENTA:». WARÉN XM (antes una sección aparte) deja la tele rota en pura estática y al lado una guía de 18 canales escritos en 0 y 1, como Habla Basura, bajo las cintas de «PRÓXIMAMENTE». Al cambiar de tecla se corta el video que estuviera sonando. Los enlaces viejos a #waren-xm abren la Videoteca en WARÉN XM.

### Versión 11.4

- **Cabecera nueva (computador y tablet):** el buscador sube a la barra negra de sistema, que crece para que quepa, al centro entre BM//OS y la hora (en tablet, en una fila propia de esa barra). El menú rojo va bajo el banner, donde estaba la cinta amarilla, con los botones centrados; sube con el banner y se pega arriba al llegar. Desde ahí aparece la sub-barra con las partes de la página a la izquierda y el buscador a la derecha; al volver al banner la sub-barra se va y quedan solo la barra negra arriba y la roja bajo el banner. En las páginas sin banner (fichas, 404) la sub-barra sale con solo el buscador cuando la barra negra se va. En tablet la sub-barra usa los nombres cortos. Mientras se escribe en el buscador no se mueve. El celular no cambia: menú abajo y buscador tras la lupa.
- **Plantillas:** `comun:cabecera` trae ahora solo la barra negra y el menú rojo es un bloque aparte, `comun:menu`, que en las páginas con banner va después del banner.
- **Frases en el banner:** la cinta amarilla se fue; sus frases corren como marquesina en una cajita ácida dentro del banner, arriba del título, en Inicio, Tocatas, Editorial y Radio (las fichas, sin banner, no la llevan). En el inicio sigue abriendo con la próxima fecha.
- **HUD del banner:** el BM-SCAN pasa abajo a la izquierda y la alerta abajo a la derecha. En el inicio el logo deja aire abajo para que el radar no lo tape.

### Versión 11.3

- **Editorial reordenada:** se fue el Muestrario virtual. Lo primero ahora es **Publicaciones** (antes «Lo más nuevo»): el fanzine hojeable arriba, su información abajo y flechas a los lados para pasar de una publicación a otra. Mientras no haya publicaciones reales («mostrar» en el panel), rotan tres fanzines de ejemplo armados con afiches del archivo (Papel de tocata, Noches de Valpo y Rata de archivo). Después vienen Habla Basura, Haz tu fanzine y Tipografías. Los enlaces viejos a #ejemplo y #muestrario llevan a #publicaciones.
- **Tipografías:** una caja de papel por fuente, con su nombre escrito en ella y el botón de descarga (.zip) a la izquierda. La barra de arriba reemplaza los nombres por lo que se escriba. Cada fuente se carga recién cuando la sección está por verse. Todas van bajo la **SIL Open Font License 1.1**: subir una al panel es aceptarla. `herramientas/tipografias.py` (paso nuevo de la construcción) le escribe la licencia si no la trae, hace la versión web .woff2, arma el .zip (fuente, OFL.txt y LEEME.txt) y revisa que tenga mayúsculas, minúsculas, Ñ, tildes, ¡¿, números y puntuación; si le falta algo, la caja dice «EN OBRA». El flujo de GitHub ahora instala fonttools y brotli y guarda assets/tipografias y data/editorial.json.
- **Rata Recorta:** tipografía nueva «inspirada en» los títulos recortados del sitio (que no cambian). Solo negro: cada carácter es un papel recortado y torcido, con la letra calada o la letra negra dentro de un marco. Cinco versiones por carácter que rotan solas al escribir (alternativas contextuales), con letras sacadas de cinco fuentes libres (Archivo Black, Playfair Display, DM Serif Display, Courier Prime y Alfa Slab One). La genera `herramientas/rata_recorta.py`.
- **Basura Pixel** para descargar, ahora con puntos suspensivos (…). **Bebida Mágica**, de Ignacio "Noctan" Herrera, queda en obra: por ahora trae solo mayúsculas, tildes en mayúscula y . , ! ?
- **Mouse:** Plata quemada pasa a llamarse **Polnareff** («Carruaje plateado»).

### Versión 11.2

- **Rotación semanal:** se fue la ventana rotación.txt. Lo primero es «SEMANA 01 · AL AIRE» y debajo una sola línea: «Sintoniza todos los lunes para enterarte de la nueva selección semanal, en exclusiva y en [[¡¡¡PRIMERA FILA!!!]]».
- **Un volumen por disco:** cada disco de la rotación y del archivo semanal tiene su propio volumen; mover uno ya no mueve los demás. Empieza en 80 y no se guarda entre visitas. Los que suenan desde Spotify siguen sin volumen propio (Spotify no lo permite) y en iPhone mandan los botones del teléfono.
- **Fichas de tocata con personalidad:** cada ficha se viste con los dos tonos de su propio afiche, que `herramientas/imagenes.py` calcula al construir el sitio («afiches» en `data/espejo.json`; si un tono es muy oscuro se aclara para que se lea sobre negro). Arriba, una cabecera como la de los artistas: el afiche fotocopiado de fondo, un sello de goma («SE HIZO», «PRÓXIMA» o «¡HOY!»), etiquetas de estado, ciudad y gira, el título en letras recortadas, los datos en un boleto con íconos de cromo nuevos (calendario, reloj, pin, megáfono y estrella) y talón perforado con el código, y un HUD con canal, bandas, imágenes y fotos. Abajo, el afiche con sombra de su color y las secciones con título en cinta adhesiva; «En el cartel» se lee como la grilla de nombres de un afiche. En el celular el talón del boleto pasa abajo.

### Versión 11.1

- **Sin textos de entrada:** Tocatas, Editorial y Radio ya no abren con las ventanas basura_en_vivo.txt, editorial_laucha.txt y warén_fm_66-6.txt.
- **Indicaciones al centro:** sobre el archivo dice «Haz clic en una tocata para ver su ficha» y sobre el cartel «Haz clic en un artista para ver su ficha». Al filtrar o buscar, vuelve a decir cuántas quedan.
- **Mouse:** la vista previa de cada juego muestra los diez cursores (también el de escribir, el del mapa, el de arrastrar y las lupas). Nombres nuevos: **Rolinga** (antes Mano de obra), **Computín** (antes Fósforo), Plata quemada, Plaga, **Amador** (antes Tinta y aguja) y **Rosita**, un juego nuevo vaporwave floral en rosa pálido y celeste (flecha en degradé de atardecer, una flor en los enlaces, un sol rayado de espera) que reemplaza a Horario de oficina. Se emparejaron los tamaños: la flecha de Plaga ya no pasa de 32 px y la mira de Plata quemada es del tamaño de las demás.
- **DJ TOLOZA:** el locutor de La cabina se llama solo así. Se fueron «Homo Chan» y el alias «DJ T.H.C» de todas sus frases, del logro de la primera llamada (ahora «DJ TOLOZA»), de la ventana (dj_toloza.exe), de The Bolsing of Noisac y de la planilla.
- **Estilos agudizados:** cada estilo ahora viste también los botones del sistema, la franja de navegación, sus botones y la barra de anclas. Noctan: Windows XP en rojo (botones beige redondeados con brillo naranjo al pasar). Frutiger: aero puro, vidrio, burbujas y botones píldora celestes. Consola: terminal de comandos (C:\BM> en cada título con cursor que parpadea, letra monoespaciada, botones que se invierten). Ventanas: Windows de antaño (gris con relieve, letra Tahoma, botón apretado a cuadritos). Calico: sakura japonés (pétalos en el marco y en la franja, ❀ y ♡ en los títulos, botones píldora rosados). Reactor: ácido y digital (líneas de escaneo y grilla en las ventanas, todo verde con brillo).
- **Estilos** (antes «Paleta de colores»): **Noctan** es el de la casa y ahora tiene la forma de ventana que tenía «Experiencia» (marco grueso, esquinas redondas arriba, título en negrita), en rojo. **Calico** es nuevo: rosado y fucsia, todo redondito, con un corazón en el título. Los demás cambian de nombre: Frutiger (Pecera), Consola (Cenicero), Ventanas (2000) y Reactor. Quien tenía elegido Experiencia u Horario de oficina vuelve a lo de la casa.

### Versión 10.4

- **Direcciones más cortas:** Tocatas pasa a basuramoderna.cl/tocatas, Editorial Laucha a /editorial y Warén FM a /radio. Las de antes (/colectivo, /editorial-laucha, /waren-fm, con o sin «.html») mandan a las nuevas.
- **Repositorio ordenado:** las fichas de artista viven en una sola carpeta: basuramoderna.cl/artistas/BMA005/flores (antes, 203 carpetas sueltas en la raíz). Desaparece la carpeta `t/` (270 páginas que solo redirigían): la 404 reconoce esos enlaces viejos y manda a la ficha nueva.
- **Más liviano:** `data/codigos.json` va compacto (16 KB, unos 6 KB comprimido). Lo que la 10.3 agregó a cada visita es solo ese archivo; las fichas con dirección propia no pesan más que antes.

### Versión 10.3

- **Direcciones sin «.html»:** todos los enlaces del sitio van sin la terminación (basuramoderna.cl/colectivo, /waren-fm, /editorial-laucha). Las direcciones viejas con «.html» siguen funcionando.
- **Códigos del archivo:** cada tocata tiene un código fijo BMT#001, BMT#002… por orden de fecha (BMT#001 es Festival No Somos Indies, del 19-11-2022) y cada artista uno BMA#001… por orden de primera aparición en el archivo. El número no cambia nunca: lo que se agregue después, aunque sea más antiguo, recibe el siguiente. Se ven sobre el título de cada ficha, y el buscador los entiende («BMT#003», «bmt3», «BMA 12»). Los guarda `data/codigos.json`, que escribe `herramientas/codigos.py` en cada construcción. Laucha (BML) y Warén (BMW) quedan para más adelante.
- **Una dirección propia por ficha:** basuramoderna.cl/tocatas/BMT003/donde_emana_la_basura_moderna y basuramoderna.cl/BMA005/flores, desde la 10.4 /artistas/BMA005/flores (en la dirección el código va sin #, porque el # corta todo lo que viene después). Son páginas reales con su vista previa para WhatsApp e Instagram, así que el botón Compartir ya no pasa por `t/`. Las direcciones de antes (`tocata?id=…`, `artista?id=…` y los enlaces compartidos de `t/`) llevan a la nueva. Si cambia el título, cambia la última parte de la dirección; la 404 reconoce el código aunque el resto esté mal o sea viejo (/BMT1, /tocatas/BMT002/titulo_viejo, /bma3).
- **Servidor de prueba:** `python3 herramientas/servidor.py` sirve el sitio como GitHub Pages (sin «.html» y con la 404). `python3 -m http.server` ya no alcanza.

### Versión 10.2

- **WINGDINGS (secreto 4):** una página secreta a la que solo se llega escribiendo su dirección (no tiene enlaces, no sale en el buscador ni en las sugerencias de la 404, y no se indexa). Todo negro, un árbol al medio con las hojas meneándose por separado a saltos de un píxel, y el pequeño Noise caminando (sin disparar). Detrás del árbol, con E, aparece abajo una cabina como la del DJ, con el marco morado y sin nombre, mientras suena un audio en bucle (respeta el silencio del sitio). Al final se puede aceptar un huevo de cromo morado: tocarlo da el logro. Con el logro, la cabina queda en [[SIN SEÑAL]] y, al salir, la página ya no se vuelve a abrir en esa memory card: lleva a la 404 (formatear con NEW GAME+ la reabre). En celular, una palanca y el botón E. Los textos están en la pestaña «Dialogo Secreto» de la planilla y en el panel (Radio → La cabina → Diálogo secreto). El pequeño Noise y su retrato siguen siendo provisorios hasta el sprite dibujado.
- **Planilla al día:** ciudades de unos 30 artistas, ficha nueva de Valentina «wawaxica» Díaz, créditos de la Videoteca, pistas nuevas de TENEMOS QUE IR MÁS PROFUNDO, NEW GAME+ y HACKER, y las frases nuevas del DJ con platino («Cosas raras» y «El roedor extraño»). Se quitó la nota de archivo de Festival Rizoma y se corrigió la descripción de «Hola, soy Dadalú».
- **Redacción de la planilla:** tildes, comas y espacios en el diálogo secreto, las frases del DJ, dos pistas de logros, un título de tocata, una descripción de artista, la Rotación (Catalina Almendra y Déjenme Dormir) y un Instagram que decía «n/a».
- **Letras con tilde pegadas desde otros programas:** las herramientas guardan todo en forma compuesta (una «ó» que venía como «o» más tilde suelta se veía igual, pero el buscador no la encontraba).

### Versión 10.1

Primera versión del día 10: optimización para celulares y tablets según el «Diagnóstico 10.1». El computador se ve igual (comprobado con los estilos calculados de seis páginas antes y después).

- **Lo que no se ve no se mueve:** las animaciones sin fin del CSS se pausan al salir de la pantalla y vuelven a moverse al aparecer (`escena` en `js/comun.js`, clase `fuera-de-vista`). Mientras está abierto el juego Sin señal, toda la página de atrás se detiene (clase `jugando`), incluidos los videos del banner.
- **Lienzos que dibujan solo cuando hace falta:** la estática del banner, las figuras 3D de la capa PS2, la tele de la radio y la estática del códec usan `bucleVisible()`: piden cuadro solo cuando van a dibujar (antes pedían 60 por segundo y descartaban casi todos) y se detienen fuera de la pantalla.
- **Pantallas táctiles, decoración liviana** (celulares y tablets sin mouse, sin importar el ancho; `css/movil.css`): los glitches de títulos, logos y el barrido del banner se mueven solo con `transform`, la marquesina da una vuelta de frases en vez de tres y las cintas amarillas de los títulos quedan quietas.
- **The Bolsing of Noisac en su propia página:** `The_Bolsing_Of_Noisac.html` (basuramoderna.cl/The_Bolsing_Of_Noisac). El botón [[GAMER]] y el buscador la abren en una pestaña nueva, en computador y celular, y la pestaña del sitio queda abierta. El juego ocupa toda la pantalla, con el lienzo en una escala entera de píxeles cuando cabe sin achicarse más de 12 % y, en pantallas táctiles, las palancas abajo. «Volver al sitio» cierra la pestaña; Escape ya no la cierra, para no perder una run por un dedazo. Si se cierra la pestaña sin el botón, igual se guardan el puntaje y HACKER. La 404 manda a la página aunque se escriba con otras mayúsculas (ver «Direcciones mal escritas»).
- **Sin señal, de vuelta:** el juego de cuando se corta internet vuelve a ser la rata que salta bolsas, como el dinosaurio de Chrome, y vive entero en `js/juegos.js` (menos de 7 KB comprimido) para funcionar sin conexión. También se abre buscando «sin señal». Corrige lo que fallaba en la versión de la 8.1:
  - la velocidad dependía de la pantalla (a la mitad en una de 30 cuadros, al doble en una de 120): ahora avanza en pasos fijos de 1/60 s;
  - los choques se medían con una caja más grande que la rata: ahora son cajas ajustadas al dibujo, que perdonan el roce;
  - podían salir bolsas imposibles de saltar: la distancia mínima crece con la velocidad;
  - un toque justo al morir empezaba otra partida sin querer: ahora espera medio segundo;
  - solo se saltaba tocando el dibujo: ahora sirve toda la ventana, y mantener apretado salta más alto;
  - seguía corriendo con la pestaña escondida: ahora se pausa.
  - Además, como en Chrome: grupos de bolsas cuando sube la velocidad, palomas desde los 300 puntos (en pantallas táctiles solo las que se saltan o pasan por arriba), agacharse con flecha abajo, noche cada 700 puntos, marcador con HI y aviso cada 100. El mejor puntaje queda en este navegador y no da logros: NOOB, PRO y HACKER siguen siendo de The Bolsing of Noisac.
- **Direcciones mal escritas:** la 404 compara lo que se escribió con las páginas y secciones del sitio (sin mayúsculas, tildes, «.html» ni signos, aceptando de 1 a 3 letras de diferencia según el largo) y, si algo se parece, va ahí sin mostrar el error: «/tocatas» y «/colectvo» a Tocatas, «/radi» y «/RADIO» a Warén FM, «/mapa» al mapa del circuito, «/cabina» a La cabina, «/noisac» y «/the_bolsing_of_noisac» al juego, «/artsta.html?id=…» a la ficha pedida. Además, un nombre de artista lleva a su ficha: «/Flores», «/la_divina_visitante», «/La Divina Visitante», «/a-veces-milla» o con una letra cambiada («/avecesmila»). Los nombres salen de data/artistas.json (nombre, otros nombres e id) y de los carteles, afiches y fotos de data/tocatas.json; gana el nombre exacto, después una página o sección parecida y al final el artista más parecido, si no hay empate. Mientras busca, la página queda en blanco (como mucho 3 segundos). Lo que no se parece a nada sigue siendo la memory card corrupta (y su logro). Una dirección que termina redirigida no se anota como página rota ni da ese logro: solo cuenta si la 404 se llega a ver.
- **Memory card entre pestañas:** cada pestaña vuelve a leer la memory card cuando otra la cambia (evento `storage`), y actualiza el panel de logros. Antes, una pestaña abierta con una copia vieja podía borrar al guardar un logro ganado en otra.
- **Celular, datos chicos legibles** (hasta 760 px): hora y lugar de las tocatas a 14 px (antes 12), mes y año del boleto y fecha de los afiches a 13 px (antes 11 y 12).
- **Celular, accesibilidad:** los botones de la barra de anclas vuelven a tener nombre para el lector de pantalla; la franja de boletos usa el color de la paleta oscurecido y llega a 4,5:1 en todas las paletas (antes 2,3:1 en Pecera); los nombres de artistas de Tocatas miden 31 px de alto (antes 22).
- **Celular, más pantalla:** el aviso cookies.txt pone texto y botón en una fila (la mitad de alto) y la barra de anclas se esconde al bajar y vuelve al subir. Si sus botones no caben, el borde derecho se desvanece y el botón de la sección actual se asoma solo.
- **Pantallas táctiles, objetivos más grandes sin cambiar el dibujo:** el botón de minimizar se puede tocar 8 px más allá de su borde y los deslizadores de volumen y avance miden 32 px de alto, con perilla más grande.
- **Tokens ordenados, sin cambiar ningún valor** (`css/base/tokens.css`; comprobado con los estilos calculados de seis páginas en computador y celular):
  - Escala de cuerpos de letra `--cuerpo-*` (12, 13 y 16/24/32/48 px de la letra de sistema; .78, .86, .95 y 1rem de texto), usada en 155 declaraciones.
  - Escala de capas `--capa-*` para los 18 z-index altos, de la lista del buscador (60) al juego a pantalla completa (10000).
  - Colores por función (`--fondo`, `--texto-principal`, `--acento`…) para código nuevo, porque las paletas cambian el tono de los `--rojo-*`.
  - `--texto` pasa a `--letra-texto` y `--sistema` a `--letra-ventana`, para que todas las letras empiecen con `--letra-`.
  - Cortes de pantalla, variables que pone el JavaScript y nombres de paleta (aero = Pecera, etc.) documentados en el mismo archivo; `@media` escrito siempre igual.
  - Pendiente con revisión visual: unos 40 cuerpos de letra sueltos (.8rem, .84rem, .87rem…) y unos 700 colores escritos a mano que no son exactamente un token.
- **Resultado en un celular de gama media-baja simulado** (CPU 4 veces más lento, 10 s con la página quieta, medido lado a lado con la 9.11): Inicio usa 63 % menos procesador, Radio 51 %, Editorial 46 %, Tocatas 41 % y la ficha de tocata 89 %. El recálculo de estilos baja a la cuarta parte.
- **Commits con el número de versión:** desde esta versión el título de cada commit es solo el número («10.1»), con el detalle en la descripción, para que GitHub muestre la versión junto a cada carpeta.

### Versión 9.11

- **The Bolsing of Noisac, primera versión:** el juego sin conexión deja de ser «Sin señal» y pasa a ser un roguelike de salas al estilo The Binding of Isaac, con Pequeño Noise (del futuro cómic de Laucha) de protagonista, según el documento de diseño «TBON MASTERDOC». Se abre al caerse internet, con el botón [[GAMER]] o escribiendo «The Bolsing of Noisac» en el buscador.
  - Pantalla de título, primera sala con los controles tallados en el suelo y, desde ahí, la run: cada pieza limpia vale un punto y abre una puerta al azar.
  - 6 pisos al azar (Basural, Cañería, Cerro, Sala de Ensayo, El Vagón y La Cabina), cada uno con su color y sus enemigos; 12 enemigos comunes.
  - 12 jefes, uno cada 10 piezas, con pantalla [[NOISAC]] VS [[JEFE]] y sin repetirse; cuando se acaban vuelven como élites de 8 colores (rojo, azul, amarillo, verde, morado, gris, naranjo y negro). En la pieza 666 espera [[???]]: al vencerlo, un ítem glitcheado corrompe la partida y, al cerrar el juego, se gana HACKER.
  - 14 ítems pasivos que se acumulan y se combinan (cada jefe suelta uno y es obligatorio tomarlo) y 6 activos (tecla Q), escondidos en salas secretas de las piezas terminadas en 6 que se abren con una bomba.
  - Bombas (E), medio corazón muy raro y dificultad que sube cada 3 jefes.
  - Música propia hecha con código: lenta, grave y lúgubre, con batería hardcore punk de doble bombo en los jefes. Se silencia con M o con el botón de la ventana.
  - En pantallas táctiles, dos palancas virtuales y los botones E y Q.
- **Pesa poco y funciona sin internet:** el juego vive en `js/noisac.js` (28 KB comprimido, sin imágenes ni audio: todo se dibuja y suena con código) y `js/juegos.js` queda como un lanzador de 1 KB que lo descarga en segundo plano cuando la página ya cargó.
- **Logros del juego:** NOOB a las 30 piezas, PRO a las 60 (antes 100) y HACKER al terminar la pieza 666. Actualizados también en la planilla.

### Versión 9.10

- **Nombres que llevan a la ficha:** en la rotación semanal, el nombre de la banda (o de cada banda, si son varias) lleva a su ficha. Los que no tienen ficha en el sitio, como muchas bandas invitadas, quedan como texto. Los que llevan a ficha se distinguen por un subrayado punteado. La línea del autor va más chica, en letra monoespaciada.
- **rotación.txt arriba y corregido:** la ventana pasa sobre «SEMANA 0X · AL AIRE», con la redacción y la ortografía revisadas («Curaduría semanal de [[WARÉN FM]] con artistas que alguna vez han apañado las tocatas de Basura Moderna. [[¡¡¡APOYA A TUS AMIGOS!!!]]»).
- **Archivo semanal:** arriba queda solo la semana al aire (sin flechas) y debajo, bajo «ARCHIVO SEMANAL», las semanas que ya pasaron, rotuladas «SEMANA 1», «SEMANA 2»… Cada tema es un botón simple del color complementario a su portada, con el autor y el título: suena ahí mismo (con el mismo reproductor escondido y el mismo volumen), marca su avance en el borde de abajo y pasa solo al siguiente de esa semana. Mientras no haya semanas pasadas, dice que todavía no hay nada archivado.
- **Volumen en vez del botón de ficha:** donde estaba «Ver ficha del artista» ahora hay un control de volumen: VOL silencia, la perilla sube y baja, y el visor muestra el nivel. Es uno solo para toda la rotación (moverlo en un disco mueve los demás) y se recuerda en ese navegador. Funciona con los discos que suenan desde YouTube; Spotify no deja cambiar el volumen desde la página, así que en esos discos queda apagado; en iPhone y iPad el control no aparece, porque ahí el volumen lo manejan solo los botones del teléfono.
- **LA RATASEÑAL más paciente:** la pestaña empieza a llamar («Te fuiste?», «3... 2... 1... AHORA!») después de un minuto fuera, no apenas se cambia de pestaña. La ventana para volver se corre igual.
- **Pistas de los logros reescritas para el DJ:** como DJ T.H.C las presenta como algo que leyó, escuchó o soñó («ME DIJERON ALGO ASÍ COMO...»), ahora suenan a rumor, papelito o rayado de pared en vez de instrucción. Cambiadas en `js/logros.js` y en la pestaña «Logros» de la planilla.
- **Videoteca con 30 canales:** doce nuevos desde la planilla, con más variedad de bandas del archivo (Sabales, Siniestra Pandora, Floresalegría, Refugio Ambulante, Seba Encina, La Divina Visitante, Légamo, Chico Eléctrico, Cauce, Gemeleste, entre otros).
- **«CH ?» en la tele de la Videoteca:** reemplaza al botón de YouTube. Salta a un canal al azar con nieve y el número dando vueltas en pantalla, como la tocata aleatoria. La guía de canales se desplaza sola hasta el canal elegido.
- **Pistas del color de su logro:** en La cabina, la pista sale del color del nivel del logro al que apunta (verde, azul, rojo, amarillo; los secretos, en morado). Pistas corregidas en ortografía y puntuación.
- **La cabina sin despedidas:** cada tema termina con un cierre y después solo queda colgar. Todas las secciones del DJ quedan con 13 frases (Consejos, con 14), en la planilla y en el sitio.
- **La cabina con cosas que solo da el DJ:** se va Consejo (repetía lo que ya dicen las pistas) y llegan cuatro temas nuevos, cada uno con su pestaña en la planilla y 13 frases por columna:
  - **Efemérides:** busca en el archivo una tocata de un día como hoy (o de esa semana) en años anteriores y la cuenta con sus bandas, que llevan a su ficha y a la de la tocata.
  - **Correo:** el DJ lee la carta de un oyente inventado y le responde.
  - **Horóscopo:** lee un signo al azar; para cada signo, la predicción, el color y el número de la suerte son los mismos todo el día.
  - **Boletín:** noticias absurdas del subsuelo, con su remate.
  Los ocho temas quedan en dos filas de cuatro (dos columnas en el celular).

### Versión 9.9

- **Velocidad del CD como en Poolsuite:** el disco acelera parejo hasta unas 3 vueltas por segundo en 1,8 segundos y, al pausar, frena hasta detenerse en 1,4 segundos.
- **La rotación sigue sola:** cuando termina un tema, suena el siguiente disco de la semana; después del último, todo queda quieto.
- **Pantalla bloqueada del celular:** mientras suena la rotación, el teléfono muestra el tema, la banda y la portada, con reproducir, pausar, anterior, siguiente y la barra de avance (en iPhone, los controles que pone YouTube).
- **Mano rockera redibujada** a su tamaño nuevo, con la línea del pulgar nítida.
- **Planilla de la rotación más clara:** la pestaña «Rotación» queda con 4 discos por semana (se fueron «Disco 5» y «Disco 6») y una columna «Estado» con selector «Listo» / «Por completar»: solo las semanas listas pasan al sitio. La banda se escribe entre `[[ ]]`, así todo lo que va antes es el nombre del tema aunque tenga punto y coma («Helíades; Roma, Mar y Sol; [[Javiera Electra]]; …»). Un disco de dos bandas se escribe «[[A Veces Millä]] y [[Benjanubes]]» y muestra un botón de ficha por cada banda que esté en el sitio. En la pantalla del equipo la autoría se lee «de [[Banda]]» o «de [[A]] y [[B]]», con los corchetes a la vista y solo como texto (las fichas van en el botón de abajo). Al importar se limpian los `?si=` de los enlaces de Spotify y los espacios sobrantes.
- **Semanas 1 a 5 de la rotación** al día con la planilla, con portadas. Al aire sigue solo la semana 1: las siguientes aparecen cuando se sube «semana al aire» en el panel (o solas cada lunes si se fija la fecha de la semana 1). El buscador tampoco encuentra las semanas que no han salido, también cuando la semana avanza sola.
- **Sitio más liviano:** videos de los banners recomprimidos (−27 %), logos, dibujos y medallas con la transparencia comprimida (−1 MB), fuentes en WOFF2 (−20 %) y miniaturas de afiches más livianas. En celular el inicio pasa de 2,2 MB a 1,7 MB y Warén FM de 2,9 MB a 2,3 MB. Se borraron stickers y texturas que ya no se usaban.

### Versión 9.8

- **Rotación semanal:** la sección «En rotación» pasa a llamarse así, sin el texto de introducción, con «SEMANA 0X · AL AIRE» más grande y la ventana `rotación.txt` al final.
- **Equipo de cada disco:** arriba de la pantalla va «Desde» la ciudad en color secundario; abajo, teclas de casetera separadas para play y pausa (la apretada queda hundida y la otra se levanta) y, al lado, botones redondos de colores con pictogramas para YouTube, Spotify y Bandcamp. Bajo la pantalla, una barra de avance que se puede arrastrar, con lo que lleva y lo que dura el tema. Abajo sigue «Ver ficha del artista».
- **Giro realista del CD:** arranca rápido, gira mucho más veloz y al pausar se va frenando de a poco.
- **Buscador:** vuelve a encontrar los temas de la rotación (desde la 9.6 los buscaba en el formato antiguo).

### Versión 9.7

- **Videoteca en la planilla:** nueva pestaña «Videoteca» (una fila por canal, en orden: enlace de YouTube, título, crédito y comentarios que no se publican) y `herramientas/importar_videoteca.py` para pasarla al sitio. Ahora son 16 canales y todos muestran su título y su crédito en la guía de canales, en vez de «Canal 01».
- **En rotación como Poolsuite:** cada disco es ahora un CD con la portada impresa en todo el disco, brillo tornasol en rayos y el centro de plástico punteado, que gira mientras suena y asoma por el costado de su equipo (panel claro con pantalla negra y los datos). Un solo botón manda: el ▶ del equipo reproduce y pausa. El reproductor de YouTube (o el de Spotify, si el disco no tiene YouTube) suena escondido detrás del equipo: solo se oye. Spotify se maneja con su control remoto oficial y ya no queda apagado al darle play. La semana 1 ya tiene sus enlaces de YouTube, y la importación de la planilla conserva la tocata de cada disco.
- **Ficha del artista en vez de «Ver tocata»:** cada disco de En rotación tiene un botón «Ver ficha del artista» dentro de su equipo (se encuentra por el nombre de la banda u otro nombre suyo).
- **Guía de canales a toda altura:** la lista de canales de la Videoteca llega hasta abajo, al mismo alto que la tele.

### Versión 9.6

- **En rotación por semanas:** la música se organiza en semanas numeradas (cambia cada lunes); se ve la semana al aire y se puede volver a las anteriores. Cada disco es un vinilo con su portada impresa que gira al darle play: con enlace de YouTube aparece el video chico al lado (YouTube exige que se vea) y, si no, el reproductor de Spotify. Cada disco dice «Desde» su ciudad. Nueva pestaña «Rotación» en la planilla (una fila por semana, cada casilla un disco: «Tema; Banda; Ciudad; YouTube; Spotify; Bandcamp») con una propuesta de 14 semanas, y `herramientas/importar_rotacion.py` para pasarla al sitio.
- **Próximamente:** Habla Basura y Warén XM quedan cruzados por cintas de escena del crimen que dicen «PRÓXIMAMENTE». En Habla Basura los textos se ven en ceros y unos; la tele de Warén XM queda en estática fija. Se apagan desde el panel cuando abran.
- **Artista anterior, aleatorio y siguiente:** al final de cada ficha de artista, en orden alfabético; el aleatorio cambia de canal con nieve, como la tocata aleatoria.
- **La cabina:** cuando la única opción es terminar, solo aparece el botón «Colgar».
- **Cursores:** un poco más grandes (sin agrandar los pixeles) y con dos nuevos en cada juego para el mapa: un alfiler para recorrerlo y una cruz para arrastrarlo.
- **Mapa:** tocar un local también suena.
- **Ratitas:** pasan menos seguido, a intervalos irregulares, a velocidades distintas y en los dos sentidos.
- **Más cosas siguen a la paleta:** la barra de desplazamiento, los deslizadores, la pantalla y el medidor del reproductor de Warén FM y la selección de texto. El reproductor tiene ahora su propia barra al estilo de los 2000 (play, avance, tiempo y volumen) en vez de la del navegador.
- **Celular:** los banners son más bajos y en el inicio el logo y la rata van lado a lado, como en el computador.
- **Orden del código:** se quitaron estilos y piezas que ya no se usaban y el cambio de canal con nieve quedó en una sola función compartida.

### Versión 9.5

- **Página 404 corregida:** ahora es un aviso con la misma forma que los «No se puede encontrar» del sitio: la memory card rota como ícono, el código de la ranura en letra del sistema, el título «No se puede leer esta página.», una frase con la causa en Tahoma y un solo botón, «Ir al inicio». Se quitó el eco de colores del título (que se veía corrido y, según las reglas, es solo para títulos de contenido) y el botón «Buscar en el archivo».

### Versión 9.4

- **Cada paleta con sus propias ventanas:** además del color, cada paleta cambia la forma de las ventanas. Cenicero: plano, esquinas rectas, borde fino y título chico en mayúsculas. Pecera: vidrio translúcido que deja ver el fondo, todo redondeado y con brillo. 2000: marco gris con relieve y barra azul. Experiencia (antes Pradera): marco azul grueso y título en negrita como en XP. Reactor: terminal con doble línea verde, título en barra verde con «>» y botón «[_]». Brasa sigue siendo la ventana roja de siempre.
- **«Ministerio» pasa a llamarse «2000» y «Pradera», «Experiencia».**
- **Cursores al día:** las imágenes de los cursores llevan ahora la versión (?v=), para que el navegador no siga mostrando la imagen vieja después de una actualización.

### Versión 9.3

- **Seis mouse distintos:** el selector de BM//OS ofrece seis juegos de cursores, cada uno con su propia idea y los 8 cursores (normal, enlace, texto, espera, prohibido, lupa +, lupa − y mira): **Mano de obra** (el de la casa: guante que apunta, con nudillos suaves; mano rockera en los enlaces; reloj de arena rojo), **Fósforo** (monitor verde de alambre: flecha hueca, corchetes de selección, giro de carga), **Plata quemada** (cromo de PS2: flecha facetada, destello de cuatro puntas, un CD de espera), **Plaga** (la rata: flecha con cola, cara de rata, queso), **Tinta y aguja** (flash de tatuaje: daga, corazón, calavera, aguja) y **Horario de oficina** (el escritorio de 1998). Todos son pixel art 1:1 y más grandes que antes.
- **Seis paletas con nombre propio:** Brasa (el rojo), Pecera (Frutiger Aero), Cenicero (negro mate), Ministerio (gris Windows 2000), Pradera (azul Windows XP) y la nueva **Reactor**, en verde ácido.
- `herramientas/cursores.py` dibuja los seis juegos y escribe `css/componentes/cursores.css` con los puntos calientes. En celular, el selector no muestra la parte del mouse.

### Versión 9.2

- **Cursores nuevos:** todo el mouse se redibujó en pixel art de verdad, un pixel del dibujo por pixel de la pantalla (antes cada pixel era un bloque de 2 × 2). La mano rockera sigue siendo el puntero de los enlaces, ahora con puño rojo, y hay cursor propio para texto, espera, prohibido, lupa (ampliar y achicar) y mira. Los dibuja `herramientas/cursores.py`.
- **Propiedades de pantalla:** un clic en «BM//OS», en la barra de arriba, abre `propiedades_de_pantalla.exe` para elegir el mouse (Basura, Cromo o Ácido) y la paleta de la interfaz (Basura, Frutiger Aero, Mate, Windows 2000 o Windows XP), con botón Restablecer. La paleta cambia el rojo de ventanas, botones y barras; los afiches y dibujos no cambian. La elección queda solo en ese navegador.
- **Medallas nuevas dibujadas:** FOMO, UN VERDADERO BASURA, LO VI ANTES DE QUE LO BORRARAN y PI-RATA ya tienen su dibujo y su silueta bloqueada.
- **Medallas ampliables:** al hacer clic en cualquier medalla del panel de logros, la página se oscurece y la medalla crece suavemente desde su lugar, con el crédito «Diseño de logos por Vicente "Vroppet" Bravo» abajo. Un clic en cualquier parte (o Escape) la devuelve. En celular, la ficha del logro ya no tapa la medalla al tocarla.
- **La rata de colores:** la rata del banner del inicio recorre 30 colores distintos a saturación máxima, saltando por el círculo cromático para que cada cambio sea notorio. Solo cambia el relleno; los negros y blancos del dibujo quedan intactos.
- **Memory card:** el nombre de la partida y los botones Guardar, Cargar y Formatear se alinean a la derecha.
- **Barra «Ir a:»:** el rótulo queda pegado a la izquierda de los botones de las secciones, para que no parezca otro buscador.

### Versión 9.1

- **Botones del pie:** sonido y movimiento ahora son botones de 88 × 31 como los demás. Sonido: una nota gris; al silenciar, queda dentro de un círculo tachado. Movimiento: un semáforo peatonal, verde con el monito caminando o rojo con el monito quieto.
- **[[GAMER]]:** botón nuevo al final de la fila del pie que abre el minijuego Sin señal sin tener que cortar internet.
- **Productoras enlazadas:** 33 sellos y productoras de «Organiza» y «Colabora» llevan ahora a su Instagram (59 apariciones en el archivo).
- **Fichas de artista renovadas:** cabecera de fotocopia con el afiche más reciente de fondo, nombre en letras recortadas, procedencia en recorte, redes con íconos de cromo y un HUD con tocatas, afiches, registros y año de inicio (sin datos repetidos). La discografía va en tarjetas con la portada de cada disco y un fondo del color complementario a la portada (la construcción automática copia las portadas a `assets/espejo/` y calcula el color). Tocatas, afiches y fotos pasan en carruseles infinitos que se detienen al pasar el mouse o al tocarlos.
- **Contacto del inicio:** cada enlace lleva su ícono de cromo (cámara, sobre, tele).
- **Contador de logros:** los secretos conseguidos se suman aparte, en morado: «44+1 / 60». Siguen sin contar para el total ni para el platino.
- **Banners más limpios:** se quitó el rótulo chico con estrella roja («Tocatas», «Editorial», «Radio») que iba sobre el nombre grande.
- **La cabina:** arriba del texto siempre dice DJ TOLOZA HOMO CHAN · AL AIRE, con el «· AL AIRE» parpadeando entre verde y blanco. Sin llamada, el cuadro de quien llama es estática verde y dice [[SIN SEÑAL]]; al llamar muestra [[conectando...]] con una silueta, un teléfono y tres puntos que cargan, y con la segunda frase aparece la persona ([[tú]] o el nombre de la memory card) junto con los temas. Colgar va en negativo y todos los botones llevan un ícono chico.
- **Nombre de la partida:** sobre los botones de la memory card aparece [[Inserta tu nombre aquí]]. Al hacer clic se escribe un nombre y queda con Enter. El .sav se descarga con ese nombre (BASURA_MODERNA_NOMBRE.sav) y al cargarlo vuelve con él, junto con todos los contadores (ratitas, llamadas, fichas, huevos), que se guardan sin mostrarse.
- **Arreglos de feedback:** el buscador ya no hace subir la página con cada tecla; al volver atrás después de «Tocata aleatoria» ya no queda pegada la estática; en tablet y celular el mapa muestra las coordenadas al moverlo o tocarlo y NOCLIP acepta un toque con más margen.
- **Ícono nuevo:** la pestaña del navegador muestra al rajón rojo, sin el cuadrado de fondo (también como ícono al guardar el sitio en la pantalla de inicio del celular).

### Versión 8.7

- **README ordenado:** solo el historial de versiones. La guía técnica y del panel pasó a un documento de Google Docs del colectivo, «Documentación del sitio Basura Moderna».

### Versión 8.6

- **Metas de Sin señal:** NOOB con 30 puntos, PRO con 100 y HACKER (secreto) sigue con 666. Pista de PRO: «Un puntaje de tres dígitos.»
- **Sin señal:** NOOB, PRO y HACKER ya no se dan con el puntaje del corredor viejo (que contaba otros puntos). El juego anota sus salas en la lista `salasSinSenal`; a quien los recibió por error se le quitan una sola vez.

### Versión 8.5

- **Medallas nuevas de Vroppet** para los 11 primeros logros (de «Donde emana la basura» a «Fan real»), cada una con su silueta bloqueada.
- **La cabina, de nuevo:** frases de locutor, saludos, conversación y cinco temas (Pista, Recomendación, Personal, Consejo, Anécdota). Las pistas salen del panel de logros: solo las da el DJ.
- **Panel arreglado:** los formularios de Radio (cortes del programa) y del Mapa (latitud y longitud) no se podían guardar porque esos números tenían decimales; ahora son texto y aceptan decimales.
- **Logros de la planilla:** 12 logros nuevos (de CTRL + S a OYENTE FRECUENTE; ahora son 60 más los secretos) y 9 secretos (quedan 3 por hacer). RUTA GENOCIDA reemplaza a CONTROL DE PLAGAS: las ratitas vuelven en cada visita y la memoria las suma. Resultados especiales en el buscador («666» y «Quiero un logro»), código Konami en el inicio (o pegado en el buscador), llamadas al DJ sumadas, saltarse la pantalla de arranque, imprimir una ficha y un punto escondido en el mapa. Ortografía revisada.
- **Fichas:** «CH ?» se reemplaza por «Tocata anterior · Tocata aleatoria · Tocata siguiente» al final de cada ficha.
- **Sin señal, de nuevo:** el minijuego pasa de corredor a salas al estilo The Binding of Isaac: 1 punto por sala, un jefe cada 10 salas y velocidad pareja en cualquier pantalla.
- **Logros por nivel:** aro de color en cada medalla (desbloqueada o no) y panel ordenado de verde a amarillo. Sin palabras que lo digan. Lugar preparado para logros secretos (morado), que no se ven ni cuentan hasta conseguirlos.

### Versión 8.4

- **Fichas de artistas desde la planilla:** se importaron las fichas llenadas en la pestaña «Artistas» (109 de 202 con cambios: redes, ciudad, discografía, alias). Dos artistas cambiaron de nombre (El Último Juan → Jota Ampuero, Transparente → Catalina Almendra); el nombre anterior quedó como alias, así siguen ligados a sus tocatas.
- **Importador más tolerante:** `importar_artistas.py` acepta «;» con o sin espacios, discos separados por « : » y discos escritos sin los dos puntos antes del enlace.

### Versión 8.3

- **Dominio propio:** el sitio pasa a `https://basuramoderna.cl/`. Las páginas para compartir, el calendario y la hoja de impresión usan la dirección nueva, y se quitó la marca que le pedía a Google no indexar el sitio.
- **Pistas de logros** escritas por Noctan (las 48).
- **Planilla de artistas:** la pestaña «Artistas» de la planilla tiene una columna por red y una pestaña de instrucciones; `herramientas/importar_artistas.py` la pasa al sitio. La pestaña «Logros» lista las medallas con su requisito, frase y pista.

### Versión 8.2

- **Color ácido recuperado:** en la 8.1 la variable del verde ácido quedó apuntando a sí misma y todo lo ácido se veía negro o desaparecía.
- **Banner del inicio** del mismo alto que los de las otras páginas.
- **Sin introducciones** en Logros, Warén XM, Videoteca y La cabina.
- **La cabina** (antes «Cabina del DJ») pasa al final de la página de la radio, en la ventana `dj_toloza_homo_chan.exe`.
- **Títulos de todas las ventanas en minúsculas** (`warén_fm_66-6.txt`, `memory_card_bm1.sav`, `error_404.exe`).
- **Panel reordenado** para que lo pueda usar cualquiera: secciones numeradas en el orden del menú, campos en el orden en que se llenan (lo obligatorio primero), cada etiqueta dice dónde se ve el dato y si es opcional, ayudas en palabras simples, listas que se pliegan con un resumen legible, opciones con nombres claros («Arriba a la derecha» en vez de «ne»), enlaces de YouTube y años validados, y lo que el sitio llena solo (miniaturas, identificadores) oculto. Guía del panel en este README.

### Versión 8.1

- **Errores corregidos:** el título de la pestaña ya no queda pegado en «Ficha de tocata — …»; el menú del celular tiene cuatro casilleros; el buscador ya no tapa INICIO entre 761 y 1000 px; la barra de anclas del celular va bajo la barra de sistema con nombres cortos; el aviso «Ficha en obra» dice exactamente qué falta; el huevo de cromo del inicio volvió (estaba en una sección que ya no existía), así que VERDADERO HUEVÓN y DEAD GOD vuelven a ser posibles; TURISTA DE LA V y TAS ANY% hablan de las cuatro páginas del menú.
- **Memory card:** siluetas con pista, Guardar/Cargar .sav, torres de memoria; CAZATALENTOS y FISCALIZACIÓN; el aviso de logro sube arriba; RASTRÉAME y la estrella al revés con teclado; el aria del huevo dice «Un huevo...».
- **Funciones nuevas:** cabina del DJ (codec) con DJ Toloza Homo Chan, frecuencias impresas en el buscador, Estática de protesta en Warén XM, «CH ?», hoja de impresión de la ficha, `cartelera.ics` suscribible, páginas `t/` para artistas, galletas de verdad, página rota y «Sin señal». Haz tu fanzine va en su ventana con barra de bloques.
- **Buscador:** alias (valpo, viña, calera, laucha, warén, radio, editorial…), Enter va directo al resultado, la búsqueda conserva lo escrito y cada resultado muestra la ruta (Tocatas › Archivo).
- **Celular:** barra de sistema pegada arriba con lupa, menú en la letra del sistema, más aire entre secciones y piezas, archivo con solo el año en curso abierto, mapa con más zoom y panel compacto, avisos que no tapan el menú.
- **Coherencia:** reglas fijas de ventanas, nombres, botones (cuatro niveles) y letras; bajadas punk en vez de cajas sueltas; errores con gramática de Windows; Tahoma en textos largos; la letra del sistema en su grilla de 16 px y sin el espacio de más después del punto; textos inclusivos (mismx, amigxs).
- **Infraestructura:** construcción automática única (`herramientas/construir.py`) con versión en un solo lugar, partes compartidas de los HTML, miniaturas de afiches, copias locales de portadas e imágenes de YouTube, Leaflet local, la Action espera su turno y se suma a cambios del panel; 404 sin `document.write`; precarga de la letra del sistema; videos del banner que no descargan hasta que les toca (y esperan unos segundos en Safari y Firefox); imágenes del inicio en dos tamaños.
- **Código ordenado:** CSS por componente con `@layer` (antes: por historia), sin `!important` en los estados; JavaScript con índice al principio de cada archivo y los logros separados de la capa PS2.

### Versión 7.4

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

### Versión 7.3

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

### Versión 7.2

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

### Versión 7.1

- **Arreglo:** se recuperaron unas 80 reglas de `css/capa-punk.css` que se habían borrado por error en la 6.5. Vuelven a verse bien Editorial Laucha (gatos que se alternan, Habla Basura y Haz tu fanzine), el botón «Agregar al calendario» del inicio y el aviso sin JavaScript; se acabó el scroll horizontal en Laucha en el celular.
- **Logros:** la fila nueva queda con los nombres y frases de Noctan: Zona de batalla, Basura World Tour, Fiscalizador, Cazador de talentos, Este puerto escurre cultura, Manager, Boca a boca, Hazlo tú mismx, Dímelo, Basura, Sacrilegio, Ciudad de campeones y Uy, quietos. La Mariseñal pasa a llamarse **La Rataseñal**, con su nueva secuencia en la pestaña («Te fuiste?» … «AHORA!» … «en que estabamos?»). Siguen siendo 48, con DEAD GOD al final.
- **Inicio:** un vagón de La Calera junto al manifiesto (logro Ciudad de campeones); la memory card de logros se abre y se cierra con un botón; títulos secundarios sin caja ni cinta.
- **Tocatas:** anclas Mapa · Archivo · Artistas pegadas arriba; los años anteriores del archivo quedan plegados (con búsqueda o filtros se ve todo); sin textos introductorios; la sección se llama «Nuestros amigos artistas» y el cartel ya no tiene cabecera ni talón. El cuadrito de Bar Vienés ya no tapa al de Von Bar.
- **Warén FM:** Warén XM y la Videoteca son un televisor con guía de canales, botones CH ▲/▼ y número de canal en pantalla. Los títulos salen de `data/radio.json` (Panel → Warén FM); los videos sin título aparecen como «Señal sin identificar».
- **Capa Y2K:** barra de sistema arriba (junta la franja del colectivo con el «EN VIVO / reloj»), pantalla de arranque «Basura OS» la primera vez (desde la 7.2, en cada recarga; se salta con un clic o una tecla) y botoncitos de título en las ventanas. Las ventanas no se arrastran ni se minimizan: queda como posibilidad para más adelante.
- **Accesibilidad:** botón «Movimiento: no» en el pie; rojo más profundo bajo el texto blanco (manifiesto y Radio); foco visible en los reproductores; texto de lectura de al menos 13 px; ids de medallas únicos; el lector de pantalla anuncia solo el nombre del local del mapa.
- Número de versión de CSS y JS: `?v=7.1`.

### Versión 6.7

- Arreglo: una llave sin cerrar en `css/capa-punk.css` (desde la 6.5) dejaba sin estilo todo lo que venía después en pantallas de más de 960 px, entre eso el cartel de artistas.
- Artistas rediseñado: buscador en ventana como el de Tocatas (con «Limpiar»), cabecera de cartel («Colectivo Basura Moderna presenta · El circuito»), cintas e imperdible, rótulo por región con su número de artistas, créditos de afiches y fotos como timbre, y talón de entrada al pie.
- 12 logros nuevos, una fila completa (48 en total; DEAD GOD sigue siendo el último): ¿Y dónde queda eso?, Gira anticentralista, Conocedor de baños, Alcanzó a pasar, Groupie, Manager sin sueldo, Cabeza de cartel, No al centralismo, Boca a boca, Los sigo desde el principio, Hazlo tú mismx y Habla, Basura.
- El mapa avisa a los logros con los eventos `bm:local` y `bm:zona`.
- Número de versión de CSS y JS: `?v=6.7`.

### Versión 6.6

- Panel del mapa: los afiches del local pasan como carrusel automático sin pausa (igual que el del inicio). Si hay un solo afiche, el carrusel repite ese afiche. Los afiches se ven completos, todos del mismo tamaño.
- El panel tiene altura fija; solo la caja de tocatas tiene scroll vertical propio.
- El encabezado ahora dice "X tocatas realizadas:" (o "1 tocata realizada:").
- Cartel de artistas: los nombres ya no se cortan entre líneas.
- Afichistas y fotógrafxs aparecen dentro de su región ("Afiches y fotos: …").
- Festival La Colorina: solo quedan registradas las músicas (Javiera Electra, Dadalú, Mora Lucay, Juana Ácido, Ningún Paisaje, Taller de Sueños, Gemeleste); el resto se quitó del archivo y de la planilla.
- Número de versión de CSS y JS: `?v=6.6`.

### Versión 6.5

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

### Versión 6.4

- **Artistas vuelve a Tocatas:** sale del menú (queda Inicio · Tocatas · Editorial · Radio) y pasa a ser la sección «Artistas del circuito», debajo del archivo, en formato de cartel de festival: todos los nombres seguidos y más grandes mientras más tocatas tienen, con un buscador que apaga los que no coinciden. Los visuales van aparte como créditos («Afiches por», «Fotografía por»). Cada nombre sigue llevando a su ficha (`artista.html`). `artistas.html` redirige a la sección y la tarjeta de Explorar del inicio también apunta ahí.
- Logros: «Turista de la V» y «TAS ANY%» ahora piden las cuatro páginas del menú; la ratita y el huevo de cromo que estaban en Artistas pasan a las fichas de artista.
- **Mapa con estética de fotocopia y HUD de PS2:** calles en blanco y negro quemado con textura de tóner, esquinas de visor, rótulo de zona, coordenadas en vivo bajo el mouse, «REC» parpadeando, puntos como stickers rojos con aberración cromática y globos tipo ventana.
- Se quitaron de los artistas las tres bandas de la tocata simulada (Flores queda; Geordie Greep, Niños del Cerro y Sapos sin Lengua no), también en la pestaña «Artistas» de la planilla.
- Coordenadas reales de las 27 salas, tomadas de Google Maps (marcadas como revisadas).
- «You So Fly» (2024) fue en el Von Concert de Valparaíso, no de Viña del Mar: corregido en el sitio y en las planillas.
- Se quitó «Ver como lista» del mapa.
- El filtro de ciudad del archivo junta Santiago, La Florida, Quinta Normal y San Miguel bajo «Santiago» (las fichas siguen diciendo la comuna).
- Número de versión de CSS y JS: `?v=6.4`.

### Versión 6.3

- Conexiones lentas: con «ahorro de datos» activado o en 2G/3G, los banners no descargan los videos de los canales (unos 660 KB por página) y muestran solo la estática dibujada.
- El logo del pie usa una versión chica (`bm-letras-blanco-pie.webp`, 15 KB en vez de 152 KB) que se carga recién al llegar al pie.
- Ningún adorno (estrellas, cintas, marquesina) genera scroll horizontal, ni siquiera en pantallas de 320 px.
- Si el navegador tiene JavaScript desactivado, cada página avisa que lo necesita en vez de quedar vacía.
- Mapa del circuito: el mapa de CARTO empezó a pedir clave de acceso («API key required»), así que ahora usa el mapa estándar de OpenStreetMap, que no la pide, oscurecido con CSS.
- Miniaturas de afiches (`-mini.webp`) a 360 px de ancho en vez de 480: el archivo completo pasa de 4,4 MB a 2,4 MB. En celular se ven igual de nítidas; si en algún momento se ven blandas en pantallas grandes, se pueden volver a generar a 480.
- Número de versión de CSS y JS: `?v=6.3`.

### Versión 6.2

- Los archivos CSS y JS se cargan con el número de versión (`estilos.css?v=6.2`). Así, cuando se publica una versión nueva, los navegadores descargan el código nuevo en vez de usar el que tenían guardado, que podía pedir archivos que ya no existen (como pasó con `afichistas.json` al publicar la 6.1). **En cada versión hay que cambiar ese número en todos los `.html`.**
- Si un archivo de datos secundario (artistas, radio, editorial, ajustes) no carga, el sitio sigue funcionando con el resto. Solo las tocatas son imprescindibles.

### Versión 6.1

- Nueva sección **Artistas** (en el menú, entre Tocatas y Editorial) con fichas de todos los artistas del archivo: 201 musicales y 14 visuales. Cada ficha muestra sus tocatas, afiches o registros fotográficos, y se completa con ciudad, redes, discografía y descripción. Los nombres del cartel y el crédito de afiche de cada tocata enlazan a estas fichas. `data/afichistas.json` pasa a `data/artistas.json`.
- Se quita **Foro** del menú: Habla Basura se muda a Editorial Laucha. `foro.html` redirige allá y su lugar en los logros (páginas visitadas, ratitas, TAS y huevo de cromo) lo toma Artistas.
- **Editorial Laucha** rehecha: Sobre Laucha con imágenes que se alternan (por ahora el gato de muestra en seis colores), Fanzine de ejemplo de portada, seis páginas y contraportada, Habla Basura con su formulario y Haz tu fanzine.
- **Mapa del circuito** en Tocatas, con selector de ciudades y la lista de tocatas de cada sala.
- **Compartir** en cada ficha (vista previa con el afiche en WhatsApp e Instagram) y **Agregar al calendario** en las próximas fechas.
- La ficha de «Hasta nunca Flores» muestra solo su fecha; el afiche de la gira sigue como segunda imagen y la gira se menciona en la descripción.
- Nombres unificados: A Veces Millä, Seba & el Monstruo (también donde decía solo «Seba»), F.A.M.E.H, Aureola Incoherente, Bar La Morada y Casa de la Cultura (ex Piedra Feliz). Tito Castro en Journal queda en Café Journal.
- Los títulos con efecto de eco ya no se leen tres veces en lectores de pantalla.

### Versión 5.4

- Las 33 tocatas que no tenían descripción en el sitio ahora muestran la de la planilla, así que todas las fichas tienen texto.
- Cartelera: cada próxima fecha muestra siempre el botón «Ir a la ticketera» a la derecha (atenuado si aún no hay enlace) y toda la fila lleva a la ticketera. La cartelera ya no enlaza al archivo: el afiche no abre la ficha, los eventos pasados no tienen enlaces y se quitó «Ver archivo de tocatas».
- Tocata simulada: mientras no haya una fecha real, la cartelera muestra «Tocata Simulada» (31 de febrero de 2027, 29:00, Bar Pablo Rebolledo). Se marca con `"simulada": true` en `tocatas.json`, así que no aparece en el archivo ni tiene ficha. Para quitarla, se borra esa entrada o se desmarca «Mostrar en la cartelera».
- Las fechas de la gira de Flores en Santiago (19-12) y Viña (20-12) ya no aparecen en la cartelera (`visibleCartelera: false` en cada parada), aunque siguen listadas en la ficha de La Calera.

### Versión 5.3

- Primera ficha con registro fotográfico propio: «¡Hasta nunca Flores!» en La Calera (5 de diciembre de 2026) trae 18 fotos de Paula "Malito" Peña, seleccionadas de 65. Cada foto tiene dos versiones en `assets/fotos/AAAA-MM-DD-slug/`: la completa (máx. 1600 px, ~85 KB) y una miniatura (`-mini`, ~12 KB) que es la que carga el carrusel; la completa solo se descarga al abrirla.
- Fichas con más de una imagen: el campo `adicionales` de `tocatas.json` agrega imágenes extra que se muestran como un mazo de cartas detrás del afiche, con un botón «Siguiente imagen» para barajar. La gira de despedida de Flores queda separada por fecha: cada una lleva su propio afiche y, como imagen adicional, el afiche de la gira completa.
- «¡Hasta nunca Flores!» (La Calera): afiche propio, hora, descripción, organiza Flores y colaboran Basura Moderna, Centro Cultural La Calera y Municipalidad de La Calera.
- Seis fichas nuevas recuperadas del Instagram del colectivo: «De madres, hijas y otras desobediencias» (27-06, proyección documental en Verde Absenta), «Gonzalo Yáñez en Viña del Mar» (15-08), «Ignacio Redard en Viña del Mar» (21-08), «Tito Castro en Journal» (09-09), «Fin del mundo QL en Cureptano» (27-11) y «Hola, soy Dadalú» (05-12), cada una con su afiche en tres tamaños. El archivo queda en 68 tocatas.
- Cuatro afichistas nuevos con su Instagram: Martín "Alicate" Ossandón, Luca Fabiano, Francisca "Reinadelcachureo" Lombardo y Qaylla Citlali. Un afiche hecho a cuatro manos se anota como «Nombre y Nombre» y el crédito enlaza las redes de cada persona.
- «itamaldita» se escribe así en todo el archivo, y Festival No Somos Indies suma su nota de archivo.

### Versión 5.2

- Archivo de tocatas actualizado desde la planilla de Google del colectivo: 20 descripciones nuevas o reescritas y las primeras notas de archivo (Indie Resurrección y Festival Rizoma), con la ortografía revisada.
- Warén FM: los 2 videos de Warén XM (provisorios, del canal del colectivo) y 6 videos más en la videoteca (12 en total). Se corrigió que los logros LO VI ANTES DE QUE LO BORRARAN y ESCENERO no se desbloqueaban al reproducir.
- La ficha de tocata muestra una versión mediana del afiche (`AAAA-MM-DD-slug-medio.webp`, 1040 px de ancho). Pesa en promedio 270 KB en vez de 700 KB; el original se sigue abriendo al hacer clic.
- Logros: de 23 a 36, en tres filas de 12 (seis por fila en pantallas angostas); el contador dice «MEMORY CARD (BM1) / RANURA 6». Nuevos: FOMO, ROGUELIKE, ÉSTER EX y VERDADERO HUEVÓN (doce huevos de cromo: uno en cada página del menú y siete en fichas especiales: Festival No Somos Indies 1 y 2, Festival Rizoma, Festival Basura y las tres fechas de Phuyu y la Fantasma), OBEDIENCIA (la alerta «HAZ CLIC AQUÍ» del HUD), TAS ANY% (las cinco páginas del menú en menos de 5 segundos), CONTROL DE PLAGAS (seis ratitas que cruzan la pantalla), ORIGINAL WEB USER (los enlaces a Newgrounds de Noctan, Vroppet y Tijerassssss en los créditos de los afiches), QUÉ QUIERES DE MÍ (4 recargas), EL DIABLO EN LOS DETALLES (la estrella que gira al revés en el banner de Editorial Laucha), LA MARISEÑAL (volver a la pestaña cuando el título dice «¡¡AHORA!!»), LA RATA ES UN REPTIL (cambiar de color la rata del inicio 20 veces) y PILLÍN PILLUELO (copiar un texto del sitio). DEAD GOD sigue siendo el último. Las medallas ahora tienen formas que aluden a cada logro (boleto, afiche, rata, huevo, luna, corazón, rayo, televisor, parlante, lupa, corona, etc.). El progreso anterior se conserva.
- Revisión de ortografía y puntuación de los textos del sitio (manifiesto, Warén FM, panel de logros, alertas y fanzine de muestra) y del título "Antropofagia en Valparaíso".

### Versión 5.1

- "En rotación" (Warén FM) rediseñado: cada tema muestra su portada como imagen principal; si tiene enlace de YouTube, al tocar la portada se reproduce ahí mismo (YouTube no se carga hasta que alguien aprieta). Debajo van botones a todas las plataformas donde está el tema (Spotify, Bandcamp, SoundCloud, etc.). En computador se ven 4 por fila; en celular, 2.
- Los cuatro temas ya tienen su enlace de Spotify, y "Walve Cobra Su Parte" también el de Bandcamp. Las portadas se cargan por ahora desde Spotify; se pueden reemplazar por archivos propios en `assets/rotacion/`.
- Archivo de tocatas actualizado desde la planilla: 36 fichas con descripciones nuevas, organizadores y colaboradores separados (cada nombre por separado; Basura Moderna enlaza a su Instagram) y dos lugares corregidos (Ex-Fábrica El Sol, Balmaceda Arte Joven Concepción).
- Las descripciones y notas de archivo aceptan `[[texto]]`, que sale en la letra pixelada verde igual que en los banners.
- En rotación se puede cambiar semana a semana con lo mínimo: canción, banda y link de YouTube. Sin portada propia, se usa la imagen del video.
- Limpieza: se borraron 133 archivos que quedaron de versiones anteriores y el sitio ya no usaba (afiches con el nombre antiguo, la página vieja `editar-cartelera.html` con sus scripts, videos de estática y `boton-diy-antifascismo.png`). El sitio pesa unos 46 MB menos.
- Formato nuevo en `data/radio.json` → `rotacion`: `portada`, `youtube` y `enlaces` (lista de `plataforma` + `url`). El panel ya tiene esos campos.

### Versión 4.6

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

### Versión 4.5

- Polvo más oscuro, como fondo y solo entre el banner y el pie.
- «BM-SCAN» con globo completo, Sudamérica y La Calera (32°47'S 71°12'O).
- Textos nuevos en alertas, cintas y anotaciones; cada anotación con su propia posición.
- Inicio: «Colectivo artístico de la región de Valparaíso».
- 23 logros nuevos con frase; los bloqueados muestran «???».
- Franja del pie de borde a borde, con «COLECTIVO BASURA MODERNA».
- Estrellas de cromo repartidas por los márgenes de la página.

### Versión 4.4

- Nueva capa PS2 con HUD, 3D low poly, cromo, ecos, tribal, polvo, relieve, franja de boletos en el pie y logros.
- Sección **Logros** en el inicio, después de Contáctanos.
- El barrido de señal de los banners cruza ahora todo el ancho.

### Versión 4.3

- Nuevo orden de páginas: Inicio, Tocatas, Editorial, Radio, Foro.
- Banners nuevos «Basura en vivo» (Tocatas) y «66.6 Warén FM» (Radio), textos nuevos en Tocatas, Editorial y Radio, y dibujos de los banners más grandes.
- Sin las flechas laterales «Ir a…», sin el número de canal en el zapping y sin stickers en la portada.
- Manifiesto en texto blanco. En Explorar: «Basura en vivo» y «66.6 Warén FM».
- Página de Warén FM reorganizada: Frecuencia modulada, Transmisiones oficiales, Warén XM, En rotación y Videoteca con videos insertados.

### Versión 4.2

- Cinco videos en el zapping de todos los banners (comprimidos de 9 MB a 1,3 MB, pasados a H.264 y oscurecidos): video completo, nieve al azar de 1,6 a 2,5 s, en orden.
- Estática que varía sobre el video.
- Muchas menos estrellas.
- Marquesina en orden al azar.
- Pie más bajo, con el botón de sonido primero en la fila de botones.
- Banners de sección con el nombre más grande, centrado y la descripción en negrita blanca, como la portada.

### Versión 4.1

- Todos los banners tienen el alto de la portada.
- Más estrellas giratorias, en tres combinaciones de color y tamaños variados, cargadas hacia los bordes de los banners y por los costados de la página (solo en pantallas anchas).
- Portada: logo derecho y texto en negrita, del mismo ancho que el logo.
- Marquesina con frases nuevas y sin pausa al pasar el mouse.
- Carrusel del inicio sin barra de desplazamiento.
- Pie: botones en una fila (en el celular, en dos), con `boton-diy.png` y `boton-valparaiso-antifascista.png` en lugar del botón combinado.

### Versión 3.3

- La barra roja de navegación va arriba, bajo «Colectivo artístico Basura Moderna», en todas las páginas. Bajo cada banner queda solo la marquesina amarilla.
- Portada nueva: logo en letras a la izquierda con un texto introductorio, la rata a la derecha y un banner más alto.
- La estática se hace con código y los banners están listos para el zapping de videos (`canales` en `data/sitio.json`). Se eliminaron `assets/videos/estatica-fina.webm` y `estatica-fina.mp4`.
- Archivo de tocatas con cuatro afiches por fila en pantallas anchas.
- En la ficha, el afiche abre en una pestaña nueva en tamaño completo.
- Botón de sonido en el pie; botones del pie más grandes, en dos filas, con uno nuevo de D.I.Y. y antifascismo (`boton-diy-antifascismo.png`).

### Versión 3.2

**Nuevo:** `css/capa-punk.css`, piezas en `assets/decoracion/` (fotocopia, imperdibles, cintas). En `data/tocatas.json`, los campos `descripcion`, `organiza` y `colabora`. Las notas anteriores pasaron a `descripcion`; `nota` queda para comentarios del colectivo.

**Eliminado de los datos y del panel:** `precio`, `ticketera`, `aviso` y `cronica` (unida a la nota de archivo).

**Cambios visibles:** títulos de sección en mayúscula con letras recortadas y cinta de obra; bajada y manifiesto en negrita; ventanas sin botones falsos; buscador `BUSCAR_TOCATA`; banners de año en el archivo; carruseles en loop infinito sin barra ni botón; nueva ficha de tocata; sonidos de scratch y bajo.

### Versión 3.1

**Archivos eliminados:** `editar-cartelera.html`, `js/editar-cartelera.js`, `js/cartelera.js`, `js/contenido.js`, `js/portal.js`, `assets/videos/estatica.mp4` (no se usaba). Los afiches se renombraron con el formato `AAAA-MM-DD-nombre.webp`.

**Archivos nuevos:** `data/` (contenido), `.pages.yml` (panel), `css/capa-y2k.css`, `js/datos.js`, `js/comun.js`, `js/inicio.js`, `assets/decoracion/`, `assets/compartir.jpg`, `assets/videos/estatica-fina.mp4`, fuentes nuevas, `404.html` y `.nojekyll`.

### Versión 2.1

- Página Foro, afiches reemplazados por versiones de mejor calidad (con sus miniaturas) y más contenido en todas las páginas.

### Versión 2.0

- Traspaso a GitHub y establecimiento del flujo de trabajo.

### Versión 1.0

- Creación de la página en Visual Studio Code y una versión esquemática de sus partes.
