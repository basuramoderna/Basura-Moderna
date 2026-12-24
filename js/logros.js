// ==========================================================================
// LOGROS Y MEMORY CARD — versión 8.5
// Medallas que se desbloquean usando el sitio. Todo se guarda solo en este
// navegador (localStorage «bm-logros»): no sale de aquí, no hay cuentas ni rastreo.
// La persona puede llevarse su progreso en un archivo .sav y cargarlo en otro navegador.
//
// Índice
//   1. Catálogo de logros (nombre, cómo, frase y pista)
//   2. Memoria: estado guardado, .sav y mezcla de memorias
//   3. Medallas (SVG) y avisos «LOGRO DESBLOQUEADO»
//   4. Memory card del inicio: medallas, siluetas con pista y torres de memoria
//   5. Disparadores comunes (visitas, clics y eventos «bm:» de las otras páginas)
//   6. Logros secretos (huevos, ratitas, recargas, speedrun, pestaña, estrella…)
//   7. Galletas de verdad (aviso falso de cookies)
//
// Otras partes del sitio piden un logro con:
//   document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id } }))
// y anotan algo en la memoria (para logros futuros) con:
//   document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista, valor } }))
// ==========================================================================
(() => {
  const quieto = movimientoReducido;
  const pagina = paginaActual();
  const decorativo = e => { e.setAttribute("aria-hidden", "true"); return e; };
  const fechaChile = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());

  // ------------------------------------------------------------------
  // 1. Catálogo
  // nombre · como: cómo se consigue (se ve al desbloquear) · texto: la frase (se ve al desbloquear)
  // pista: la da DJ TOLOZA en La cabina de Warén FM (js/radio.js); el panel ya no la muestra.
  //   Las pistas de los secretos solo las da a quien ya tiene el platino, en morado.
  // nivel: el color del borde de la medalla, y el orden en el panel. En el sitio no se nombra nunca:
  //   1 verde · 2 azul · 3 rojo · 4 amarillo (solo el platino) · 5 morado (secretos)
  //   Los de nivel 5 no aparecen hasta desbloquearlos y no cuentan para el total ni para el platino.
  // imagen: la medalla es un dibujo en assets/logros/<id>.webp (y <id>-bloqueado.webp para la silueta);
  //   sin imagen se dibuja con forma, color e icono.
  // ------------------------------------------------------------------
  const LOGROS = [
    { id: "bienvenida", nivel: 1, imagen: true, nombre: "DONDE EMANA LA BASURA", como: "Entra por primera vez al sitio.", texto: "¡Bienvenidx!!!!!!", pista: "Si alguien te está diciendo esto, es porque ya entraste. Bienvenidx al basural.", forma: "hex", color: "rojo", icono: "BM" },
    { id: "turista", nivel: 1, imagen: true, nombre: "TURISTA DE LA V", como: "Visita las cuatro páginas del menú.", texto: "Desde La Calera hasta Playa Ancha.", pista: "La micro del menú tiene cuatro paradas. Las ratas de verdad se bajan en todas.", forma: "escudo", color: "acido", icono: "V" },
    { id: "archivista", nivel: 1, imagen: true, nombre: "SE HACEN TOCATAS", como: "Abre la ficha de una tocata.", texto: "Esta tocata efectivamente pasó.", pista: "Detrás de cada afiche hay una ficha, y detrás de cada ficha, una noche que nadie recuerda bien.", forma: "ticket", color: "cromo", icono: "01" },
    { id: "coleccionista", nivel: 2, imagen: true, nombre: "CATADOR DEL UNDER", como: "Abre la ficha de 10 tocatas distintas.", texto: "Larga trayectoria.", pista: "Conozco a una rata que se sabe diez tocatas de memoria. Las leyó en el archivo, una por una.", forma: "afiche", color: "cian", icono: "10" },
    { id: "fichas20", nivel: 2, imagen: true, nombre: "CÓMO SALGO DE AQUÍ", como: "Abre la ficha de 20 tocatas distintas.", texto: "Hay más cosas en el sitio...", pista: "Veinte fichas leídas y todavía nadie sabe en qué tocata se cortó la luz.", forma: "afiche", color: "magenta", icono: "20" },
    { id: "fichas30", nivel: 3, imagen: true, nombre: "YO SOY ARCHIVO", como: "Abre la ficha de 30 tocatas distintas.", texto: "MAMÁ, SOY ARCHIVO.", pista: "A la ficha número treinta, el archivo te empieza a leer a ti.", forma: "afiche", color: "oro", icono: "30" },
    { id: "fichas40", nivel: 3, imagen: true, nombre: "BASURA Y LOS MODERNOS", como: "Abre la ficha de 40 tocatas distintas.", texto: "¿Te gusta esto?", pista: "Cuarenta fichas... ¿quién tiene tanto tiempo? Alguien que ya va en la treinta y nueve.", forma: "afiche", color: "rojo", icono: "40" },
    { id: "fichas50", nivel: 3, imagen: true, nombre: "ACTIVIDAD OPCIONAL", como: "Abre la ficha de 50 tocatas distintas.", texto: "Bastante tiempo invertido aquí.", pista: "Hay alguien escondido en el archivo que va en la ficha cincuenta y no piensa salir.", forma: "afiche", color: "acido", icono: "50" },
    { id: "fichastodas", nivel: 3, imagen: true, nombre: "UN RATÓN PARA ACABAR CON TODOS LOS RATONES", como: "Abre todas las fichas del archivo.", texto: "Me he convertido en Basura, el hacedor de tocatas.", pista: "El archivo tiene fondo. Muy pocos lo han tocado: hay que abrir hasta la última ficha.", forma: "rata", color: "oro", icono: "★" },
    { id: "ojo", nivel: 1, imagen: true, nombre: "LA IA NUNCA PODRÁ", como: "Abre un afiche en tamaño completo.", texto: "Pirateen todo lo de Adobe.", pista: "Los afiches se miran en grande, hasta que se vean los puntitos de la fotocopia.", forma: "ojo", color: "magenta", icono: "IA" },
    { id: "detective", nivel: 1, imagen: true, nombre: "FAN REAL", como: "Busca una banda en el archivo.", texto: "Y de antes de que fueran famosos.", pista: "¿Tu banda favorita tocó con nosotros? El buscador del archivo nunca miente.", forma: "lupa", color: "cian", icono: "?!" },
    { id: "primera", nivel: 1, imagen: true, nombre: "BASURA BEGINS", como: "Revisa nuestra primera tocata.", texto: "Al día siguiente nos pusimos nombre.", pista: "Todo empezó en noviembre de 2022, en una tocata que todavía no tenía nombre. Sigue ahí, al fondo del archivo.", forma: "estrella5", color: "cromo", icono: "22" },
    { id: "fomo", nivel: 1, imagen: true, nombre: "FOMO", como: "Revisa las tocatas pasadas.", texto: "La pasamos bien en esa.", pista: "Las tocatas que te perdiste no se borran: se van a «Eventos pasados» a juntar polvo.", forma: "circulo", color: "magenta", icono: "<<" },
    { id: "entrada", nivel: 1, imagen: true, nombre: "UN VERDADERO BASURA", como: "Ve a comprar una entrada.", texto: "¡Gracias por el apoyo!", pista: "La mejor forma de apañar es con entrada en mano. El botón está en la cartelera.", forma: "ticket", color: "rojo", icono: "$" },
    { id: "sintonizadx", nivel: 2, imagen: true, nombre: "PI-RATA", como: "Escucha la señal filtrada de Warén FM.", texto: "Las oficiales salen caro.", pista: "La 66.6 se está filtrando por la frecuencia modulada. Nadie sabe quién subió esa demo.", forma: "casete", color: "acido", icono: "FM" },
    { id: "pirata", nivel: 1, imagen: true, nombre: "LO VI ANTES DE QUE LO BORRARAN", como: "Mira un video de Warén XM.", texto: "Y no me gustó.", pista: "En Warén XM pasan videos que no deberían existir. Mejor verlos antes de que los bajen.", forma: "pantalla", color: "rojo", icono: "XM" },
    { id: "escenero", nivel: 2, imagen: true, nombre: "ESCENERO", como: "Mira 3 videos distintos en la videoteca.", texto: "Pero de buen gusto.", pista: "Con tres videos de la videoteca ya puedes decir que conoces la escena sin salir de la casa.", forma: "pantalla", color: "magenta", icono: "x3" },
    { id: "sigilo", nivel: 1, imagen: true, nombre: "CÁLLATE", como: "Silencia el sitio.", texto: "Perdón.", pista: "Hay gente que no aguanta los blips. Para ellos existe la nota musical del pie de página.", forma: "parlante", color: "cromo", icono: "♪" },
    { id: "roguelike", nivel: 2, imagen: true, nombre: "ROGUELIKE", como: "Llega a la página de inicio de tres formas distintas.", texto: "Redundante pero funcional.", pista: "A la página de inicio se llega por más de un camino: por el menú, por el pie... y por alguno más.", forma: "puerta", color: "oro", icono: "x3" },
    { id: "huevo", nivel: 2, imagen: true, nombre: "ÉSTER EX", como: "Encuentra un huevo de cromo.", texto: "Para echarle al pan.", pista: "Hay huevos de cromo escondidos en el sitio. Brillan poquito, pero brillan.", forma: "huevo", color: "cromo", icono: "0" },
    { id: "huevos", nivel: 3, imagen: true, nombre: "VERDADERO HUEVÓN", como: "Encuentra todos los huevos de cromo.", texto: "¡Feliz Pascua!", pista: "Los huevos de cromo son doce: en las páginas, en una ficha de artista y en algunas fichas de tocata. Alguien los contó.", forma: "huevo", color: "cromo", icono: "00" },
    { id: "rastreame", nivel: 1, imagen: true, nombre: "RASTRÉAME", como: "Presiona el botón «Sin rastreo».", texto: "Si insistes...", pista: "Este sitio no rastrea a nadie. Pero en el pie hay un botón que igual te lo ofrece.", forma: "escudo", color: "acido", icono: "!" },
    { id: "contacto", nivel: 1, nombre: "NADA COMO VERNOS LAS CARAS", como: "Abre una de nuestras redes sociales.", texto: "Mándame un zumbido.", pista: "Las redes del colectivo están en el pie de página. Un follow no le hace mal a nadie.", forma: "globo", color: "cian", icono: "@" },
    { id: "noctambulx", nivel: 2, nombre: "NÓCTULO", como: "Visita el sitio en un horario indecente (entre las 00:00 y las 05:00).", texto: "A esta hora salen mobs.", pista: "Entre las doce y las cinco de la mañana es cuando llegan las buenas ideas.", forma: "luna", color: "cian", icono: "Zz" },
    { id: "habitue", nivel: 2, nombre: "LE BASURE HABITUÉL", como: "Visita el sitio en tres días distintos.", texto: "Mi casa, su casa.", pista: "Las ratas de verdad vuelven a su nido. Tres días distintos y ya eres de la casa.", forma: "corazon", color: "oro", icono: "♥" },
    { id: "obediencia", nivel: 2, nombre: "OBEDIENCIA", como: "Haz clic cuando te lo pidan.", texto: "Preguntas sobre el libre albedrío.", pista: "A veces un botón te pide algo. A veces conviene hacerle caso.", forma: "triangulo", color: "cian", icono: "OK?" },
    { id: "tas", nivel: 3, nombre: "TAS ANY%", como: "Recorre las cuatro páginas del menú en menos de 5 segundos.", texto: "El rayo macuín.", pista: "Hay una rata que da la vuelta completa al menú en menos de cinco segundos. Inicio, Tocatas, Editorial, Radio... ¡ZAS!", forma: "rayo", color: "oro", icono: "5s" },
    { id: "plagas", nivel: 3, nombre: "RUTA GENOCIDA", como: "Aplasta 16 ratitas.", texto: "En días como estos... niños como tú...", pista: "Dieciséis ratitas aplastadas. Alguien las contó desde la cabina, con lágrimas en los ojos.", forma: "rata", color: "rojo", icono: "x16" },
    { id: "newgrounds", nivel: 2, nombre: "ORIGINAL WEB USER", como: "Haz clic en un enlace que lleve a Newgrounds.", texto: "De aquí salieron leyendas.", pista: "Por ahí hay un enlace que lleva al sitio donde nació The Binding of Isaac.", forma: "hex", color: "oro", icono: "NG" },
    { id: "logro", nivel: 1, imagen: true, nombre: "LOGRO DESBLOQUEADO", como: "Haz clic en esta medalla.", texto: "Logro desbloqueado.", pista: "Las medallas de la memory card no son solo para mirarlas. Algunas se dejan tocar.", forma: "rombo", color: "acido", icono: "OK" },
    { id: "recarga", nivel: 1, nombre: "QUÉ QUIERES DE MÍ", como: "Recarga la página 4 veces seguidas.", texto: "Se siente como que te hundan la cabeza en el agua.", pista: "Si una página no te quiere, recárgala. Y después hazlo de nuevo, y de nuevo, y de nuevo, por si acaso.", forma: "circulo", color: "cian", icono: "F5" },
    { id: "diablo", nivel: 3, nombre: "EL DIABLO EN LOS DETALLES", como: "Haz clic en la estrella que gira al revés.", texto: "No se le escapa ni una.", pista: "Por allá hay una estrella que no gira igual que las demás.", forma: "diablo", color: "rojo", icono: "666" },
    { id: "marisenal", nivel: 3, nombre: "LA RATASEÑAL", como: "Vuelve a la página en el momento justo.", texto: "Problemas de abandono aquí.", pista: "Si te vas un buen rato, este mundo te empieza a llamar de vuelta.", forma: "estrella", color: "magenta", icono: "!!" },
    { id: "bipolaridad", nivel: 2, nombre: "LA RATA ES UN REPTIL", como: "Cambia al ratón de color 20 veces.", texto: "¿Quién te lo dijo?", pista: "La rata del inicio aprecia los cariños, sobre todo cuando son en abundancia.", forma: "rata", color: "magenta", icono: "20" },
    { id: "copion", nivel: 1, nombre: "PILLÍN PILLUELO", como: "Copia un texto del sitio.", texto: "Recuerda citar la fuente.", pista: "Llévate un pedazo de texto del sitio. Copiar es gratis, pero citar la fuente es obligatorio.", forma: "copia", color: "cromo", icono: "C+V" },
    // 7.1: fila de lo nuevo de la 6.x (mapa, artistas, compartir, Laucha, movimiento). Nombres y frases de Noctan.
    { id: "pin", nivel: 1, nombre: "ZONA DE BATALLA", como: "Abre un local en el mapa del circuito.", texto: "De aquí salen duendes.", pista: "En el mapa del circuito, cada punto es un local donde hicimos una tocata.", forma: "globo", color: "rojo", icono: "M1" },
    { id: "gira", nivel: 2, nombre: "BASURA WORLD TOUR", como: "Recorre todos los mapas, de M1 a M7.", texto: "Hasta a tu living llegamos si queremos.", pista: "Una gira de verdad pasa por todas las zonas del mapa.", forma: "estrella", color: "acido", icono: "M7" },
    { id: "locales", nivel: 3, nombre: "FISCALIZACIÓN", como: "Abre todos los locales del mapa.", texto: "Un poco de todo en el abanico de calidad.", pista: "Un buen caminante pasa por cada local, sin excepción.", forma: "puerta", color: "cromo", icono: "✓" },
    { id: "groupie", nivel: 1, nombre: "CAZATALENTOS", como: "Abre la ficha de un artista.", texto: "Oye, yo a ti te he visto en internet...", pista: "Cada banda del cartel tiene su ficha. Ahí está todo: discos, redes y con quién tocó.", forma: "estrella5", color: "cian", icono: "FAN" },
    { id: "porteno", nivel: 2, nombre: "ESTE PUERTO ESCURRE CULTURA", como: "Abre la ficha de 15 artistas de la región de Valparaíso.", texto: "SANTIAGO, NUNCA TE HEMOS NECESITADO.", pista: "En esta región hay muchos artistas talentosos, y bastantes de ellos han pasado por aquí.", forma: "escudo", color: "acido", icono: "V" },
    { id: "manager", nivel: 3, nombre: "MANAGER", como: "Abre la ficha de 30 artistas distintos.", texto: "Te pagamos con visibilidad.", pista: "Un buen mánager tiene al menos treinta clientes. Treinta, no veintinueve.", forma: "afiche", color: "oro", icono: "30" },
    { id: "compartir", nivel: 1, nombre: "BOCA A BOCA", como: "Comparte una tocata.", texto: "Como un buen beso.", pista: "Cada tocata tiene un botón para compartirla. Que tu amigo que no fue sepa lo que se perdió.", forma: "globo", color: "acido", icono: "↗" },
    { id: "fanzine", nivel: 2, nombre: "HAZLO TÚ MISMX", como: "Genera tu propio fanzine en Haz tu fanzine.", texto: "Imprime, reparte y repite.", pista: "Laucha presta la impresora: en Editorial puedes armar tu propio fanzine.", forma: "copia", color: "magenta", icono: "DIY" },
    { id: "habla", nivel: 1, nombre: "DÍMELO, BASURA", como: "Haz clic en el formulario de Habla Basura.", texto: "Todxs tienen algo que decir.", pista: "Habla Basura recibe textos de cualquiera que tenga algo que decir. El formulario está ahí mismo.", forma: "globo", color: "cromo", icono: "..." },
    { id: "sacrilegio", nivel: 2, nombre: "SACRILEGIO", como: "Hojea un fanzine de principio a fin.", texto: "Definitivamente se siente mejor en físico.", pista: "El fanzine de ejemplo se hojea hasta la última página, como los de papel.", forma: "afiche", color: "cian", icono: "1/8" },
    { id: "campeones", nivel: 2, nombre: "CIUDAD DE CAMPEONES", como: "Haz clic en el vagón (está en el mapa).", texto: "Calera querida, siempre en mi corazón.", pista: "Ese vagón nos vio nacer, allá en La Calera.", forma: "corazon", color: "rojo", icono: "LC" },
    { id: "quietos", nivel: 1, nombre: "UY, QUIETOS", como: "Desactiva el movimiento del sitio.", texto: "Si no te mueves, no te ve.", pista: "Si tanto movimiento te marea, el semáforo lo para todo.", forma: "ojo", color: "cromo", icono: "||" },
    // 8.5: logros nuevos de Noctan (planilla «Logros»)
    { id: "guardar", nivel: 2, nombre: "CTRL + S", como: "Guarda tu memory card en un archivo .sav.", texto: "En caso de accidentes.", pista: "Las memory cards se pierden. Por eso existe el .sav: guárdalo en un lugar seguro.", forma: "copia", color: "cromo", icono: "S" },
    { id: "bestia", nivel: 2, nombre: "LA MARCA DE LA BESTIA", como: "Busca 666 en el buscador y hazle clic.", texto: "La rata es un ángel caído.", pista: "El número de la bestia te revelará un nuevo camino.", forma: "diablo", color: "rojo", icono: "6" },
    { id: "offline", nivel: 2, nombre: "NOOB", como: "Consigue 30 puntos o más en The Bolsing of Noisac.", texto: "Vibe-coded BasuraSlop.", pista: "Con treinta salas limpias, la cosa se empieza a poner seria.", forma: "pantalla", color: "acido", icono: "30" },
    { id: "konami", nivel: 2, nombre: "CÓDIGO RATAMI", como: "↑ ↑ ↓ ↓ ← → ← → B A", texto: "Por supuesto que sí.", pista: "Arriba, arriba, abajo, abajo, izquierda, derecha, izquierda, derecha, B, A.", forma: "estrella", color: "magenta", icono: "BA" },
    { id: "aplastar", nivel: 1, nombre: "NOOOOOO", como: "Aplasta una ratita.", texto: "¡LLAMEN A UNA AMBULANCIA!!!!!!", pista: "Pobrecitas... no las aplastes.", forma: "rata", color: "rojo", icono: "x1" },
    { id: "error", nivel: 2, nombre: "PARTIDA CORRUPTA", como: "Llega a una página rota.", texto: "01000011 01001000 01010101 01010000 01000001 01001100 01001111", pista: "Hay páginas que no existen, pero que igual se pueden alcanzar. Vete a saber tú cómo.", forma: "hex", color: "cromo", icono: "404" },
    { id: "pedido", nivel: 2, nombre: "LOGRO AL DENTE", como: "Pídele un logro al buscador.", texto: "¿Para servir o llevar?", pista: "Si te falta un logro, quizás solo tienes que pedirlo.", forma: "globo", color: "oro", icono: "?" },
    { id: "offline2", nivel: 3, nombre: "PRO", como: "Consigue 60 puntos o más en The Bolsing of Noisac.", texto: "Official Basura Moment #37", pista: "Como mínimo sesenta salas, y ya estaremos hablando de un experto.", forma: "pantalla", color: "oro", icono: "60" },
    { id: "dj", nivel: 1, nombre: "DJ TOLOZA", como: "Llama al DJ.", texto: "¡DJ TOLOZA SINTONIZANDO EN VIVO!!!", pista: "DJ TOLOZA atiende llamadas en La cabina de Warén FM. Llámalo, no muerde.", forma: "casete", color: "cian", icono: "DJ" },
    { id: "zapping", nivel: 1, nombre: "ZAPPING", como: "Haz clic en «Tocata aleatoria» 5 veces.", texto: "Podría hacer esto todo el día.", pista: "Cinco veces seguidas yendo hacia donde sea y ya estás haciendo zapping.", forma: "pantalla", color: "cian", icono: "CH" },
    { id: "impaciente", nivel: 1, nombre: "IMPACIENTE", como: "Sáltate la pantalla de arranque.", texto: "Ey, ey, más despacio, cerebrito.", pista: "La pantalla de arranque se puede saltar. Para los que no tienen tiempo que perder.", forma: "rayo", color: "acido", icono: ">>" },
    { id: "dj2", nivel: 3, nombre: "OYENTE FRECUENTE", como: "Llama al DJ 16 veces.", texto: "¡QUERIDO AUDITOR, LA PROGRAMACIÓN DE HOY ESTÁ DEDICADA A TI!!!", pista: "Los oyentes más fieles llaman a la cabina bien seguido. DJ TOLOZA los anota a todos.", forma: "casete", color: "magenta", icono: "x16" },
    // 13.9: 36 por color (3 filas de 12) y seis secretos más. «foto»: la medalla es una imagen de la carpeta
    // del colectivo (bloqueada, su silueta). «nuevo» marca los que se sumaron en esta versión.
    { id: "arrastre", nivel: 1, nombre: "POOLSUITE", como: "Arrastra una ventanita por la pantalla.", texto: "Ahora vive donde tú quieras.", pista: "Las ventanitas no están clavadas: tómalas de la barra y llévatelas a pasear.", forma: "globo", color: "cian", icono: "<>", nuevo: "13.9" },
    { id: "cerrar3", nivel: 1, nombre: "NO, GRACIAS", como: "Cierra 3 ventanitas.", texto: "Bloqueador de ventanas emergentes, nivel 1.", pista: "Las ventanitas se cierran con la X, con su botón o con Esc. Tres y ya eres alguien.", forma: "pantalla", color: "rojo", icono: "X", nuevo: "13.9" },
    { id: "estilo", nivel: 1, nombre: "REDECORANDO", como: "Cambia el estilo del sitio en BM//OS.", texto: "Se ve distinto. Es la misma basura.", pista: "Arriba a la izquierda está BM//OS: ahí se cambian los colores.", forma: "pantalla", color: "acido", icono: "OS", nuevo: "13.9" },
    { id: "mouse", nivel: 1, nombre: "RATÓN NUEVO", como: "Cambia el mouse en BM//OS.", texto: "Clic, clic.", pista: "En BM//OS hay una pestaña «Mouse» con catorce esquemas.", forma: "rata", color: "cromo", icono: "M", nuevo: "13.9" },
    { id: "visual", nivel: 1, nombre: "OJOS QUE NO VEN", como: "Cambia el modo del visualizador de 66.6 EN VIVO.", texto: "Corazón que siente.", pista: "Debajo del visualizador de la radio en vivo hay doce modos.", forma: "ojo", color: "acido", icono: "~", nuevo: "13.9" },
    { id: "sintonia", nivel: 1, nombre: "66.6", como: "Sintoniza 66.6 EN VIVO.", texto: "Estás escuchando Warén FM.", pista: "La radio en vivo suena para todxs a la vez. Solo hay que sintonizarla.", forma: "parlante", color: "rojo", icono: "66", nuevo: "13.9" },
    { id: "tragamonedas", nivel: 1, nombre: "TRAGAMONEDAS", como: "Tira la palanca de la tocata al azar.", texto: "Todas las tocatas ganan.", pista: "El botón «AL AZAR» del pie ahora es una tragamonedas. Tírale la palanca.", forma: "ticket", color: "oro", icono: "7", nuevo: "13.9" },
    { id: "chat", nivel: 1, nombre: "ENTRÓ AL CHAT", como: "Entra a la sala de chat de una tocata.", texto: "a/s/l?", pista: "En el archivo, cada tocata tiene su sala de chat.", forma: "globo", color: "cian", icono: "ASL", nuevo: "13.9" },
    { id: "artistas", nivel: 1, nombre: "PLAZA DE ARMAS", como: "Visita la página de Artistas.", texto: "Aquí está todo el circuito.", pista: "Lxs artistas se mudaron a su propia página. Está en el menú.", forma: "afiche", color: "acido", icono: "☻", nuevo: "13.9" },
    { id: "tipografia", nivel: 1, nombre: "TIPÓGRAFX", como: "Descarga una tipografía de Laucha.", texto: "Úsala con cariño (y con crédito).", pista: "En la Editorial hay tipografías para descargar, gratis.", forma: "copia", color: "acido", icono: "Aa", nuevo: "13.9" },
    { id: "avatar", nivel: 1, nombre: "CARA DE PERFIL", como: "Elige una imagen de perfil en tu memory card.", texto: "Te ves bien.", pista: "En la memory card, al lado de tu nombre, hay un cuadro para tu foto. Como en el computador del cyber.", forma: "escudo", color: "acido", icono: "☺", nuevo: "13.9" },
    { id: "nombre", nivel: 1, nombre: "INSERTE NOMBRE", como: "Ponle nombre a tu partida.", texto: "Mucho gusto.", pista: "La memory card no sabe cómo te llamas. Díselo.", forma: "casete", color: "cian", icono: "Aa", nuevo: "13.9" },
    { id: "estilos6", nivel: 2, nombre: "CAMALEÓN", como: "Prueba todos los estilos de BM//OS.", texto: "Ninguno te queda mal.", pista: "Once estilos en BM//OS. Pruébatelos todos, no hay probador.", forma: "estrella", color: "magenta", icono: "11", nuevo: "13.9" },
    { id: "mouses6", nivel: 2, nombre: "COLECCIÓN DE PUNTEROS", como: "Prueba todos los mouses de BM//OS.", texto: "El cursor es el mensaje.", pista: "Catorce esquemas de mouse. Uno por cada personalidad.", forma: "rata", color: "oro", icono: "14", nuevo: "13.9" },
    { id: "visuales7", nivel: 2, nombre: "VJ", como: "Usa todos los visualizadores de 66.6 EN VIVO.", texto: "Proyecciones en vivo.", pista: "Barras, onda, LED, vector, soles, líneas, 3D, cascada, radial, VU, estrellas y Lissajous. Un buen VJ los usa todos.", forma: "pantalla", color: "acido", icono: "VJ", nuevo: "13.9" },
    { id: "reactivo", nivel: 2, nombre: "SEÑAL REAL", como: "Pon la perilla del visualizador en «Real».", texto: "Ahora sí se mueve con la música.", pista: "La perilla «Visual reactivo» tiene dos posiciones. La segunda escucha de verdad.", forma: "parlante", color: "cian", icono: "RL", nuevo: "13.9" },
    { id: "popups10", nivel: 2, nombre: "BLOQUEADOR DE POP-UPS", como: "Cierra 10 ventanitas.", texto: "Diez menos, infinitas por venir.", pista: "Las ventanitas siguen llegando. Ciérralas: alguien lleva la cuenta.", forma: "pantalla", color: "cromo", icono: "10", nuevo: "13.9" },
    { id: "util", nivel: 2, nombre: "CONSEJO DE ABUELA", como: "Hazle caso a un aviso útil.", texto: "Hay que escuchar a los mayores.", pista: "No todas las ventanitas son chistes: algunas dicen cosas útiles. Hazles caso.", forma: "globo", color: "cian", icono: "!", nuevo: "13.9" },
    { id: "chats5", nivel: 2, nombre: "OPINÓLOGX", como: "Entra a la sala de chat de 5 tocatas.", texto: "Opinas de todo.", pista: "Cinco salas de chat distintas en el archivo y ya tienes opinión de todo.", forma: "globo", color: "cian", icono: "5", nuevo: "13.9" },
    { id: "nano5", nivel: 2, nombre: "MICROGAMER", como: "Gana 5 nanojuegos.", texto: "Tus reflejos son de otro siglo.", pista: "El botón NANOJUEGO del pie da cinco segundos por juego. Gana cinco.", forma: "rayo", color: "acido", icono: "5", nuevo: "13.9" },
    { id: "ticket", nivel: 2, nombre: "EN LA PUERTA", como: "Abre la página de entradas de una tocata.", texto: "Nos vemos allá.", pista: "Cada tocata a la venta tiene su propia página de entradas, en la Ticketera.", forma: "ticket", color: "cian", icono: "IN", nuevo: "13.9" },
    { id: "photomosh", nivel: 2, nombre: "PHOTOMOSH", como: "Prueba los siete tratamientos de Haz tu fanzine.", texto: "Arte digital, sin tóner.", pista: "Haz tu fanzine tiene siete tratamientos para las imágenes. Pruébalos todos.", forma: "copia", color: "magenta", icono: "7", nuevo: "13.9" },
    { id: "bibliofilx", nivel: 2, nombre: "BIBLIÓFILX", como: "Abre 3 publicaciones de Laucha.", texto: "Lees más que el promedio nacional.", pista: "En Publicaciones hay lomos que se sacan del estante. Saca tres.", forma: "afiche", color: "cromo", icono: "LAU", nuevo: "13.9" },
    { id: "caraacara", nivel: 2, nombre: "CARA A CARA", como: "Llama al DJ con tu imagen de perfil puesta.", texto: "El DJ te reconoció.", pista: "Con imagen de perfil, el DJ te ve la cara cuando llamas a la cabina.", forma: "casete", color: "acido", icono: ":)", nuevo: "13.9" },
    { id: "esteyo", nivel: 2, nombre: "ESTE SOY YO", como: "Elige un avatar en la ventanita «Elige un avatar».", texto: "Te representa perfectamente.", pista: "Una ventanita te pregunta qué carita te representa. Contéstale.", forma: "circulo", color: "cian", icono: "YO", nuevo: "13.9" },
    { id: "backup", nivel: 2, nombre: "BACKUP", como: "Carga una memory card desde un .sav.", texto: "Recuperaste tu partida.", pista: "Un .sav guardado se puede cargar en otro navegador. Pruébalo.", forma: "copia", color: "oro", icono: "SAV", nuevo: "13.9" },
    { id: "jackpot", nivel: 3, nombre: "777", como: "Saca tres iguales en la tragamonedas.", texto: "¡JACKPOT!", pista: "La tragamonedas paga cuando salen tres iguales. Es pura suerte... o insistencia.", forma: "ticket", color: "oro", icono: "777", nuevo: "13.9" },
    { id: "chatstodas", nivel: 3, nombre: "MODERADORX", como: "Entra a la sala de chat de todas las tocatas.", texto: "Baneaste a todxs.", pista: "Cada tocata del archivo tiene su sala. Quien modera las recorre todas.", forma: "globo", color: "rojo", icono: "MOD", nuevo: "13.9" },
    { id: "popups50", nivel: 3, nombre: "CERRAJERX", como: "Cierra 50 ventanitas.", texto: "Cincuenta X.", pista: "Cincuenta ventanitas cerradas. Nadie llega a tanto... ¿o sí?", forma: "pantalla", color: "rojo", icono: "50", nuevo: "13.9" },
    { id: "utilestodos", nivel: 3, nombre: "SABELOTODO", como: "Lee todos los avisos útiles.", texto: "Ya no hay nada que enseñarte.", pista: "Los avisos útiles se van turnando. Léelos todos.", forma: "lupa", color: "cian", icono: "?!", nuevo: "13.9" },
    { id: "chistestodos", nivel: 3, nombre: "HUMOR DE OFICINA", como: "Ve todos los chistes de las ventanitas.", texto: "Ninguno te dio risa.", pista: "Las ventanitas tienen un repertorio de chistes. Velos todos, aunque duela.", forma: "globo", color: "magenta", icono: "jaj", nuevo: "13.9" },
    { id: "nano20", nivel: 3, nombre: "WARIOWARE", como: "Gana 20 nanojuegos.", texto: "Cinco segundos de gloria, veinte veces.", pista: "Veinte nanojuegos ganados. Las manos tiemblan.", forma: "rayo", color: "oro", icono: "20", nuevo: "13.9" },
    { id: "dias7", nivel: 3, nombre: "PARROQUIANX", como: "Visita el sitio en 7 días distintos.", texto: "Siempre en la misma mesa.", pista: "Siete días distintos visitando el sitio. Ya te conocen.", forma: "puerta", color: "cian", icono: "7", nuevo: "13.9" },
    { id: "dias30", nivel: 3, nombre: "VIVO AQUÍ", como: "Visita el sitio en 30 días distintos.", texto: "Paga arriendo.", pista: "Treinta días distintos. Ya vives aquí.", forma: "puerta", color: "oro", icono: "30", nuevo: "13.9" },
    { id: "enciclopedia", nivel: 3, nombre: "ENCICLOPEDIA", como: "Abre la ficha de todxs lxs artistas.", texto: "Sabes más que el colectivo.", pista: "Todxs lxs artistas del archivo tienen ficha. Todxs.", forma: "afiche", color: "oro", icono: "ALL", nuevo: "13.9" },
    { id: "seisseis", nivel: 3, nombre: "SEIS SEIS", como: "Entra al sitio a las 6:06 (de la mañana o de la tarde).", texto: "Casi.", pista: "Hay un minuto del día que casi es la marca de la bestia. Pasa dos veces al día.", forma: "diablo", color: "rojo", icono: "606", nuevo: "13.9" },
    { id: "combo9", nivel: 3, nombre: "COMBO ×9", como: "Llega al multiplicador ×9 bajando el archivo de tocatas.", texto: "¡SUGOI!", pista: "Bajando rápido el archivo de tocatas aparece un combo. Llévalo al máximo.", forma: "estrella", color: "acido", icono: "x9", nuevo: "13.9" },
    { id: "oyente30", nivel: 3, nombre: "OYENTE DE FONDO", como: "Deja sonando 66.6 EN VIVO 30 minutos seguidos.", texto: "Gracias por la compañía.", pista: "Media hora con la radio en vivo sonando, sin apagarla.", forma: "parlante", color: "cian", icono: "30'", nuevo: "13.9" },
    { id: "imprenta5", nivel: 3, nombre: "IMPRENTA", como: "Genera 5 fanzines.", texto: "La fotocopiadora te ama.", pista: "Cinco fanzines hechos en Haz tu fanzine. Para repartir.", forma: "copia", color: "acido", icono: "x5", nuevo: "13.9" },
    { id: "fundidora", nivel: 3, nombre: "FUNDIDORA", como: "Descarga todas las tipografías.", texto: "Coleccionista de letras.", pista: "Todas las tipografías de la Editorial. Todas.", forma: "afiche", color: "magenta", icono: "Aa", nuevo: "13.9" },
    { id: "codigo10", nivel: 3, nombre: "CÓDIGO FUENTE", como: "Busca 10 códigos BMT distintos en el buscador.", texto: "Hablas en código.", pista: "Cada tocata tiene su código, de BMT001 en adelante. Escribe diez en el buscador.", forma: "hex", color: "cromo", icono: "BMT", nuevo: "13.9" },
    { id: "plaga50", nivel: 3, nombre: "PLAGA BÍBLICA", como: "Aplasta 50 ratitas.", texto: "Moisés estaría orgulloso.", pista: "Cincuenta ratitas. Ya no es un accidente.", forma: "rata", color: "rojo", icono: "50", nuevo: "13.9" },
    { id: "maraton", nivel: 3, nombre: "VIDEOCLUB", como: "Mira 10 videos distintos de la videoteca.", texto: "Rebobina antes de devolver.", pista: "Diez videos distintos en la videoteca. Trae cabritas.", forma: "pantalla", color: "rojo", icono: "VHS", nuevo: "13.9" },
    { id: "sinestesia", nivel: 3, nombre: "SINESTESIA", como: "Usa todos los visualizadores con la señal real.", texto: "Ves la música.", pista: "Con la perilla en «Real», prueba todos los visualizadores.", forma: "ojo", color: "magenta", icono: "7", nuevo: "13.9" },
    { id: "mudanza", nivel: 3, nombre: "MUDANZA", como: "Arrastra ventanitas 50 veces.", texto: "Ya te sabes el camino.", pista: "Cincuenta arrastres de ventanitas. Las mueves más que tus muebles.", forma: "globo", color: "oro", icono: "50", nuevo: "13.9" },
    { id: "milcaras", nivel: 3, nombre: "MIL CARAS", como: "Usa las veinte imágenes de perfil.", texto: "No sabes quién eres. Está bien.", pista: "Hay veinte imágenes de perfil. Una persona puede ser muchas.", forma: "corazon", color: "magenta", icono: "20", nuevo: "13.9" },
    { id: "feriado", nivel: 3, nombre: "FERIADO", como: "Visita el sitio en Navidad o en Año Nuevo.", texto: "Feliz basura.", pista: "Hay días en que nadie debería estar navegando. Navidad, por ejemplo.", forma: "estrella", color: "oro", icono: "*", nuevo: "13.9" },
    { id: "aniversario", nivel: 3, nombre: "ANIVERSARIO", como: "Visita el sitio un 10 de febrero.", texto: "Desde 2023 emanando.", pista: "El 10 de febrero de 2023 emanó la Basura Moderna. Ven a soplar las velas.", forma: "corona", color: "rojo", icono: "10.2", nuevo: "13.9" },
    { id: "insomne", nivel: 3, nombre: "INSOMNE", como: "Visita el sitio de madrugada en 5 días distintos.", texto: "Ojeras de cromo.", pista: "Cinco madrugadas distintas, entre las 00:00 y las 05:00.", forma: "luna", color: "cian", icono: "zZ", nuevo: "13.9" },
    { id: "secreto13", nivel: 5, nombre: "ESCRITORIO LIMPIO", como: "Encuentra el escritorio secreto.", texto: "C:\\BASURA\\", pista: "El reloj de la barra esconde un escritorio. El buscador también, si sabes la palabra.", forma: "pantalla", color: "magenta", icono: "C:", nuevo: "13.9" },
    { id: "secreto14", nivel: 5, nombre: "VACIAR PAPELERA", como: "Abre la papelera del escritorio secreto.", texto: "Todo lo que se bota vuelve.", pista: "En el escritorio secreto hay una papelera. Adentro está todo el archivo.", forma: "copia", color: "magenta", icono: "R", nuevo: "13.9" },
    { id: "secreto15", nivel: 5, nombre: "PROBLEM?", como: "Reclama el premio del visitante un millón.", texto: "U mad?", pista: "A veces alguien gana un premio. Siempre es el mismo premio.", forma: "estrella", color: "magenta", icono: "?!", nuevo: "13.9" },
    { id: "secreto16", nivel: 5, nombre: "FISSH", como: "Dile «dont» al pez.", texto: "demasiado tarde.", pista: "Cuando aparezca el pez, no le digas ok.", forma: "ojo", color: "magenta", icono: "><>", nuevo: "13.9" },
    { id: "secreto17", nivel: 5, nombre: "ZUMBIDO", como: "Envía un zumbido por Messenger.", texto: "Noctan_666 aparece como ausente.", pista: "Messenger avisa cuando alguien inicia sesión. Mándale un zumbido.", forma: "rayo", color: "magenta", icono: "BZZ", nuevo: "13.9" },
    { id: "secreto18", nivel: 5, nombre: "SOPLAR EL CARTUCHO", como: "Sopla el cartucho.", texto: "Siempre funciona.", pista: "Si el sitio no corre como en la Genesis, se sopla.", forma: "casete", color: "magenta", icono: "A+B", nuevo: "13.9" },
    // Secretos (nivel 5): no se ven hasta conseguirlos y no cuentan para el total ni para el platino.
    { id: "secreto1", nivel: 5, nombre: "ARG", como: "Encuentra un código impreso.", texto: "El DJ quiere hablar contigo...", pista: "Hay frecuencias que solo existen en papel. Se escriben donde se busca.", forma: "casete", color: "magenta", icono: "#" },
    { id: "secreto2", nivel: 5, nombre: "TENEMOS QUE IR MÁS PROFUNDO", como: "Encuentra todos los códigos impresos.", texto: "CIGARRA6606", pista: "Seis frecuencias impresas... y ninguna repetida. Las ratas que las juntan todas acceden a algo aún más profundo.", forma: "ojo", color: "cromo", icono: "x6" },
    { id: "secreto3", nivel: 5, nombre: "NEW GAME+", como: "Formatea la memory card después de conseguir el platino.", texto: "Un verdadero GAMER.", pista: "Para empezar de nuevo, primero hay que terminarlo todo.", forma: "corona", color: "platino", icono: "+" },
    { id: "secreto4", nivel: 5, nombre: "WINGDINGS", como: "Encuentra un huevo en un espacio intermedio.", texto: "El hombre que habla en Gang Signs.", pista: "Había una vez un hombre... pero no recuerdo nada de él.", forma: "huevo", color: "magenta", icono: "?" },
    { id: "secreto5", nivel: 5, nombre: "CUARTA PARED", como: "Imprime la ficha de una tocata.", texto: "Interacciones ya consideradas.", pista: "Este archivo también existe en papel. Una ficha impresa nunca se pierde.", forma: "copia", color: "cromo", icono: "P" },
    { id: "secreto6", nivel: 5, nombre: "HACKER", como: "Termina The Bolsing of Noisac en la pieza 666.", texto: "giveitem c118\nrepeat 50", pista: "La sala número seiscientos sesenta y seis es la última.", forma: "pantalla", color: "rojo", icono: "666" },
    { id: "secreto7", nivel: 5, nombre: "RUTA RARA", como: "Aplasta 666 ratitas.", texto: "Ella se hizo más fuerte.", pista: "Seiscientas sesenta y seis vidas inocentes. Ella se acuerda de todas.", forma: "rata", color: "magenta", icono: "666" },
    { id: "secreto8", nivel: 5, nombre: "NOCLIP", como: "LAT 66 LNG 666", texto: "La ubicación del objeto.", pista: "Al norte del norte, donde el mapa da la vuelta: 66 y 666.", forma: "estrella", color: "cian", icono: "?" },
    { id: "secreto9", nivel: 5, nombre: "ALQUIMIA RATÓNICA", como: "Haz clic en el logro de platino desbloqueado 66 veces.", texto: "BASURA DE AMATISTA", pista: "El platino se transmuta a fuerza de insistir. Toca y toca y toca...", forma: "corona", color: "magenta", icono: "66" },
    { id: "secreto11", nivel: 5, nombre: "SPAM", como: "Llama al DJ 666 veces.", texto: "HORA DE HACER UN TRATO MUY [[SPECIL]]", pista: "Llama, llama, llama... seiscientas sesenta y seis veces.", forma: "globo", color: "oro", icono: "$" },
    { id: "platino", nivel: 4, nombre: "DEAD GOD", como: "Desbloquea todos los logros.", texto: "BASURA DE PLATINO.", pista: "Dicen que quien junta todas las medallas se convierte en basura de platino.", forma: "corona", color: "platino", icono: "P" }
  ];
  const porId = id => LOGROS.find(l => l.id === id);
  // 13.9: imágenes de perfil de la memory card, como las de Windows XP (assets/drive/perfil, de la carpeta del colectivo)
  const PERFILES = ["rata", "gatos-espacio", "gatito", "uwu", "calavera", "alien", "gato-boca", "trollface", "epic-face", "dientes",
    "hipnosis", "tails", "gato-glitter", "pez", "dragon", "globo", "biopeligro", "sonrisa", "sin-gatos", "avatar-verde"];
  // 14.1: nombre, cómo, frase y pista editables desde la pestaña «Logros» de la planilla (js/textos.js)
  for (const l of LOGROS) Object.assign(l, window.BM_TEXTOS?.logros?.[l.id]);
  const secreto = l => l.nivel === 5;
  const CUENTAN = LOGROS.filter(l => !secreto(l));

  // ------------------------------------------------------------------
  // 2. Memoria
  // ------------------------------------------------------------------
  const CLAVE = "bm-logros";
  const VACIO = () => ({ logros: {}, paginas: [], fichas: [], dias: [], visitas: {} });
  let estado = VACIO();
  try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") }; } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch {} };
  // 10.1: varias pestañas, una sola memory card. Cada pestaña guarda la memoria completa, así que si otra
  // pestaña (por ejemplo The Bolsing of Noisac) la cambió, esta la vuelve a leer antes de seguir; si no,
  // al guardar pisaría lo nuevo con su copia vieja. El navegador avisa con «storage» a las demás pestañas.
  const alCambiarEnOtraPestana = new Set();
  addEventListener("storage", e => {
    if (e.key !== CLAVE) return;
    try { estado = { ...VACIO(), ...JSON.parse(e.newValue || "{}") }; } catch { return; }
    alCambiarEnOtraPestana.forEach(f => { try { f(); } catch {} });
  });
  // 8.6: en la 8.5, NOOB, PRO y HACKER se daban con el puntaje del corredor viejo (otros puntos).
  // Una sola vez: se quitan si no se ganaron jugando las salas (y el platino, si dependía de PRO).
  if (!estado.revisionSinSenal) {
    const salas = Math.max(0, ...(estado.salasSinSenal || []).map(Number).filter(Number.isFinite));
    for (const [id, meta] of [["offline", 30], ["offline2", 60]]) {
      if (estado.logros[id] && salas < meta) {
        delete estado.logros[id];
        if (id === "offline2") delete estado.logros.platino;
      }
    }
    estado.revisionSinSenal = 1;
    guardar();
  }
  const agregarA = (lista, valor) => {
    estado[lista] = Array.isArray(estado[lista]) ? estado[lista] : [];
    if (!estado[lista].includes(valor)) { estado[lista].push(valor); guardar(); }
    return estado[lista].length;
  };
  const sesion = {
    leer(clave, base) { try { return JSON.parse(sessionStorage.getItem("bm-" + clave)) ?? base; } catch { return base; } },
    escribir(clave, valor) { try { sessionStorage.setItem("bm-" + clave, JSON.stringify(valor)); } catch {} }
  };

  // Dos memorias se juntan sin perder nada: logros (con la fecha más antigua), listas sin repetir
  // y contadores con el número mayor. Sirve para cargar un .sav sin borrar lo de este navegador.
  function mezclar(a, b) {
    const resultado = { ...a };
    for (const [campo, valor] of Object.entries(b || {})) {
      const actual = resultado[campo];
      if (campo === "logros") {
        resultado.logros = { ...actual };
        for (const [id, fecha] of Object.entries(valor || {})) {
          if (porId(id) && (!actual?.[id] || String(fecha) < actual[id])) resultado.logros[id] = String(fecha);
        }
      } else if (Array.isArray(valor)) {
        resultado[campo] = [...new Set([...(Array.isArray(actual) ? actual : []), ...valor.filter(v => typeof v !== "object")])];
      } else if (typeof valor === "number") {
        resultado[campo] = Math.max(Number(actual) || 0, valor);
      } else if (valor && typeof valor === "object") {
        resultado[campo] = mezclar(actual && typeof actual === "object" ? actual : {}, valor);
      } else if (actual === undefined) {
        resultado[campo] = valor;
      }
    }
    return resultado;
  }

  // Archivo .sav: el mismo contenido de la memoria, con una cabecera para reconocerlo.
  function exportarSav() {
    const contenido = { formato: "BM1", version: document.documentElement.dataset.version || "", guardado: fechaChile(), memoria: estado };
    // El archivo lleva el nombre de la partida, si tiene: BASURA_MODERNA_NOCTAN.sav
    const nombreArchivo = (estado.nombre || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase().slice(0, 24);
    const archivo = new Blob([JSON.stringify(contenido, null, 1)], { type: "application/octet-stream" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(archivo);
    a.download = "BASURA_MODERNA_" + (nombreArchivo || "BM1") + ".sav";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    agregarA("respaldos", fechaChile());
    desbloquear("guardar");
    return a.download;
  }
  async function importarSav(archivo) {
    const texto = await archivo.text();
    const datos = JSON.parse(texto);
    if (datos?.formato !== "BM1" || typeof datos.memoria?.logros !== "object") throw new Error("formato");
    estado = mezclar(estado, datos.memoria);
    if (typeof datos.memoria.nombre === "string" && datos.memoria.nombre.trim()) estado.nombre = datos.memoria.nombre.trim().slice(0, 32);  // la partida cargada trae su nombre
    if (PERFILES.includes(datos.memoria.perfil)) estado.perfil = datos.memoria.perfil;  // y su imagen (13.9)
    agregarA("traspasos", fechaChile());
    guardar();
    desbloquear("backup");
    revisarPlatino();
    pintarPanel();
  }

  // ------------------------------------------------------------------
  // 3. Medallas y avisos
  // ------------------------------------------------------------------
  const COLORES = {
    rojo: ["#ff8a80", "#ff372f", "#7a0f0b"], acido: ["#f3ffb0", "#c6ff1a", "#4a6600"], cromo: ["#ffffff", "#9aa6b4", "#2b3038"],
    oro: ["#fff2a8", "#f5b821", "#6b4300"], magenta: ["#ffc2f1", "#ff2fd0", "#6b0058"], cian: ["#c9fbff", "#2ff3ff", "#005a63"],
    platino: ["#ffffff", "#d9e6ff", "#6f7c99"]
  };
  const FORMAS = {
    hex: "50,4 90,27 90,73 50,96 10,73 10,27",
    rombo: "50,3 95,50 50,97 5,50",
    escudo: "12,8 88,8 88,52 50,96 12,52",
    estrella: Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 26 : 48, a = -Math.PI / 2 + k * Math.PI / 8; return (50 + r * Math.cos(a)).toFixed(1) + "," + (50 + r * Math.sin(a)).toFixed(1); }).join(" "),
    estrella5: "50,4 62,38 98,38 69,60 80,95 50,74 20,95 31,60 2,38 38,38",
    triangulo: "50,5 97,91 3,91",
    rayo: "60,2 14,58 44,58 34,98 88,38 56,38 70,2",
    corona: "5,84 10,22 32,50 50,10 68,50 90,22 95,84",
    // Formas con curvas (trazos SVG)
    huevo: "M50 4C28 4 13 38 13 60a37 37 0 0 0 74 0C87 38 72 4 50 4Z",
    ticket: "M6 22h88v18a10 10 0 0 0 0 20v18H6V60a10 10 0 0 0 0-20Z",
    afiche: "M18 4h48l16 16v76H18Z",
    pantalla: "M33 24 19 8l5-4 16 20h20l16-20 5 4-14 16h24v62H6V24Z",
    casete: "M4 22h92v60H4Z",
    corazon: "M50 92 12 54C-2 38 8 10 30 10c10 0 16 6 20 14 4-8 10-14 20-14 22 0 32 28 18 44Z",
    luna: "M60 4A46 46 0 1 0 96 66 37 37 0 1 1 60 4Z",
    rata: "M10 74c2-24 20-40 42-40 10 0 18 3 24 8l8-4c6-1 11 5 13 11 1 5-2 9-7 9l-8 2c-5 10-16 18-34 18H12ZM60 34a11 11 0 1 1 20 8ZM12 74C4 74 2 82 8 90l3-2c-4-5-2-10 3-10Z",
    ojo: "M2 50C20 16 80 16 98 50 80 84 20 84 2 50Z",
    lupa: "M42 4a36 36 0 1 1 0 72 36 36 0 1 1 0-72ZM68 62l30 30-8 8-30-30Z",
    parlante: "M8 34h22L58 8v84L30 66H8Z",
    puerta: "M12 96V42a38 38 0 0 1 76 0v54Z",
    globo: "M8 10h84v58H48L24 92V68H8Z",
    diablo: "M18 4l18 24h28L82 4l4 32c7 9 9 19 6 30-6 18-23 30-42 30S14 84 8 66c-3-11-1-21 6-30Z",
    copia: "M6 30h54v64H6ZM40 6h54v64H66V30H40Z"
  };
  // Aro del color del nivel y sombra (12.10): un solo filtro SVG por medalla en vez de cinco
  // drop-shadow encadenados. Cada filtro engorda la silueta (feMorphology), la pinta y le pone sombra.
  // Los colores son los de --borde y --nivel-1…5 en tokens.css (un filtro no puede leer variables CSS).
  {
    const ARO = ["#484843", "#35e05a", "#3a7bff", "#ff2b2b", "#ffd400", "#a944ff"];
    const filtro = (id, color, r, dx, dy) => `<filter id="${id}" x="-15%" y="-15%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="borde"/>
      <feFlood flood-color="${color}"/><feComposite in2="borde" operator="in" result="aro"/>
      ${dx ? `<feOffset in="borde" dx="${dx}" dy="${dy}" result="hueco"/>
      <feFlood flood-color="#000"/><feComposite in2="hueco" operator="in" result="sombra"/>
      <feMerge><feMergeNode in="sombra"/><feMergeNode in="aro"/><feMergeNode in="SourceGraphic"/></feMerge>`
        : `<feMerge><feMergeNode in="aro"/><feMergeNode in="SourceGraphic"/></feMerge>`}
    </filter>`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.innerHTML = ARO.map((c, n) => filtro(`aro-${n}`, c, 2, 0) + filtro(`aro-${n}s`, c, 2, 3, 4) + filtro(`aro-${n}g`, c, 4, 0) + filtro(`aro-${n}gs`, c, 4, 8, 10)).join("");
    document.body.append(svg);
  }
  let numeroMedalla = 0;
  // Bloqueada: solo la silueta de la forma, sin color ni ícono.
  function medalla(logro, desbloqueado) {
    if (logro.imagen) {
      return `<img src="assets/logros/${logro.id}${desbloqueado ? "" : "-bloqueado"}.webp" alt="" width="256" height="256" decoding="async" aria-hidden="true">`;
    }
    const forma = FORMAS[logro.forma] || "";
    const figura = logro.forma === "circulo" ? '<circle cx="50" cy="50" r="44"/>'
      : forma.startsWith("M") ? `<path d="${forma}"/>` : `<polygon points="${forma}"/>`;
    if (!desbloqueado) return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="medalla-silueta">${figura}</g></svg>`;
    const [claro, medio, oscuro] = COLORES[logro.color];
    const g = "g" + logro.id + "-" + (++numeroMedalla);  // id único: la misma medalla puede estar en el aviso y en el panel
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${claro}"/><stop offset=".45" stop-color="${medio}"/><stop offset=".52" stop-color="${oscuro}"/><stop offset=".6" stop-color="${claro}"/><stop offset="1" stop-color="${medio}"/>
      </linearGradient></defs>
      <g fill="url(#${g})" stroke="#050505" stroke-width="5" stroke-linejoin="round">${figura}</g>
      <text x="50" y="59" text-anchor="middle">${logro.icono}</text></svg>`;
  }

  // Sonidos (respetan el botón de silencio del sitio)
  let audio = null;
  function contextoAudio() {
    try { if (localStorage.getItem("bm-sonido") === "no") return null; } catch {}
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    audio = audio || new C();
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  function sonar(frecuencias, tipo = "square", largo = .09, volumen = .05) {
    const c = contextoAudio();
    if (!c || c.state !== "running") return;
    const t = c.currentTime;
    frecuencias.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t + i * largo);
      g.gain.setValueAtTime(volumen, t + i * largo);
      g.gain.exponentialRampToValueAtTime(.0001, t + (i + 1) * largo);
      o.connect(g).connect(c.destination);
      o.start(t + i * largo); o.stop(t + (i + 1) * largo + .02);
    });
  }
  const fanfarria = () => sonar([523, 659, 784, 1047], "square", .1);

  // Avisos «LOGRO DESBLOQUEADO», uno tras otro. Se anuncian sin robar el foco.
  const avisos = nodo("div", "avisos-logro");
  avisos.setAttribute("role", "status");
  avisos.setAttribute("aria-live", "polite");
  document.body.append(avisos);
  const cola = [];
  let mostrando = false;
  function siguienteAviso() {
    if (mostrando || !cola.length) return;
    mostrando = true;
    const logro = cola.shift();
    const aviso = nodo("div", "aviso-logro" + (secreto(logro) ? " aviso-secreto" : ""));
    const icono = nodo("div", "aviso-medalla nivel-" + logro.nivel);
    icono.innerHTML = medalla(logro, true);
    const texto = nodo("div", "aviso-texto");
    texto.append(nodo("span", "aviso-etiqueta", "LOGRO DESBLOQUEADO"), nodo("strong", "", logro.nombre), nodo("small", "", logro.texto));
    aviso.append(icono, texto);
    avisos.append(aviso);
    fanfarria();
    if (secreto(logro)) window.sonidoEfecto?.("error", { volumen: .3 });  // 13.6: los secretos salen como aviso de error
    setTimeout(() => aviso.classList.add("saliendo"), 3600);
    setTimeout(() => { aviso.remove(); mostrando = false; siguienteAviso(); }, 4100);
  }
  function desbloquear(id) {
    if (estado.logros[id]) return;
    const logro = porId(id);
    if (!logro) return;
    estado.logros[id] = fechaChile();
    guardar();
    document.dispatchEvent(new CustomEvent("bm:desbloqueado", { detail: { id, secreto: secreto(logro) } }));  // 13.7: js/ventanitas.js
    cola.push(logro);
    siguienteAviso();
    pintarPanel();
    revisarPlatino();
  }
  function revisarPlatino() {
    if (!estado.logros.platino && CUENTAN.every(l => l.id === "platino" || estado.logros[l.id])) desbloquear("platino");
  }
  document.addEventListener("bm:logro", e => desbloquear(e.detail?.id));
  document.addEventListener("bm:anotar", e => {
    if (!e.detail?.lista) return;
    agregarA(e.detail.lista, e.detail.valor);
    if (e.detail.lista === "frecuencias") revisarFrecuencias();
    if (e.detail.lista === "salasSinSenal") revisarSinSenal();
    // HACKER (9.11): salir de The Bolsing of Noisac con la partida corrupta de la pieza 666
    if (e.detail.lista === "noisac" && e.detail.valor === "hackeado") desbloquear("secreto6");
  });
  // ARG / TENEMOS QUE IR MÁS PROFUNDO: frecuencias impresas encontradas (son 6, ver herramientas/frecuencias.mjs).
  function revisarFrecuencias() {
    const encontradas = (estado.frecuencias || []).length;
    if (encontradas >= 1) desbloquear("secreto1");
    if (encontradas >= 6) desbloquear("secreto2");
  }
  // NOOB / PRO: mejor puntaje de The Bolsing of Noisac en piezas (js/noisac.js; antes, Sin señal).
  // La lista «sinSenal» es del corredor de antes de la 8.5, con otros puntos: no cuenta.
  function revisarSinSenal() {
    const mejor = Math.max(0, ...(estado.salasSinSenal || []).map(Number).filter(Number.isFinite));
    if (mejor >= 30) desbloquear("offline");
    if (mejor >= 60) desbloquear("offline2");
  }

  // Lo que necesitan otras partes: la pantalla de arranque (contador) y el codec de Warén FM (pistas).
  window.BM_LOGROS = {
    total: CUENTAN.length,
    hechos: () => CUENTAN.filter(l => estado.logros[l.id]).length,
    bloqueados: () => CUENTAN.filter(l => !estado.logros[l.id] && l.id !== "platino").map(({ id, nombre, pista, nivel }) => ({ id, nombre, pista, nivel })),
    nombre: () => estado.nombre || "",  // nombre de la partida (La cabina lo usa para quien llama)
    perfil: () => PERFILES.includes(estado.perfil) ? "assets/drive/perfil/" + estado.perfil + ".webp" : "",  // 13.9: su imagen (la cabina la pinta en verde)
    secretosBloqueados: () => LOGROS.filter(l => secreto(l) && !estado.logros[l.id] && l.pista).map(({ id, nombre, pista, nivel }) => ({ id, nombre, pista, nivel })),
    // Resultados especiales del buscador (js/y2k.js). Con «accion» se pueden elegir; sin ella son solo un aviso.
    buscador(texto) {
      const t = String(texto).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:]/g, "").replace(/\s+/g, " ").trim();
      const lista = [];
      // LA MARCA DE LA BESTIA: no lleva a ningún lado y desaparece una vez conseguido.
      if (t === "666" && !estado.logros.bestia) lista.push({ titulo: "666", detalle: "▒▒▒ ▒▒▒▒▒▒ ▒▒▒▒▒", accion: () => desbloquear("bestia") });
      // The Bolsing of Noisac (9.11): escribiendo su nombre completo se abre el juego
      if (t === "the bolsing of noisac") lista.push({ titulo: "The Bolsing of Noisac", detalle: "Jugar en otra pestaña", accion: () => document.dispatchEvent(new CustomEvent("bm:noisac")) });
      // Sin señal (10.1): el juego de cuando se corta internet, también a pedido
      if (t === "sin senal") lista.push({ titulo: "sin_señal.exe", detalle: "Jugar", accion: () => document.dispatchEvent(new CustomEvent("bm:sin-senal")) });
      // ESCRITORIO LIMPIO (13.9): el escritorio secreto también se abre desde aquí
      if (t === "escritorio" || t === "mi pc") lista.push({ titulo: "C:\\ESCRITORIO", detalle: "Abrir", accion: () => abrirEscritorio() });
      // LOGRO AL DENTE: hay que escribir la frase completa.
      if (t === "quiero un logro") lista.push(estado.logros.pedido
        ? { titulo: "Lo siento, es solo uno por persona." }
        : { titulo: "¿Un logro? Claro, aquí tienes.", detalle: "Haz clic para recibirlo", accion: () => desbloquear("pedido") });
      return lista;
    }
  };

  // ------------------------------------------------------------------
  // 4. Memory card del inicio
  // ------------------------------------------------------------------
  function pintarPanel() {
    const lista = document.getElementById("lista-logros");
    if (!lista) return;
    const total = CUENTAN.length, hechos = CUENTAN.filter(l => estado.logros[l.id]).length;
    const contador = document.getElementById("contador-logros");
    if (contador) {
      // Los secretos conseguidos se suman aparte, en morado: «44+1 / 60» (no cuentan para el total ni el platino).
      const secretos = LOGROS.filter(l => secreto(l) && estado.logros[l.id]).length;
      const numero = contador.querySelector(".contador-numero");
      numero.replaceChildren(String(hechos).padStart(2, "0"));
      if (secretos) numero.append(nodo("span", "contador-secretos", "+" + secretos));
      numero.append(" / " + total);
      numero.setAttribute("aria-label", hechos + " de " + total + " logros" + (secretos ? ", más " + secretos + (secretos === 1 ? " secreto" : " secretos") : ""));
      contador.querySelector(".contador-barra i").style.width = Math.round(hechos / total * 100) + "%";
    }
    // 13.9: una «ventana» por color (verdes, azules, rojos y, si ya hay alguno, secretos), de 36 medallas
    // en 3 filas de 12, que se pasan con flechas. El platino queda siempre abajo, fuera de las ventanas.
    const item = logro => {
      const hecho = estado.logros[logro.id];
      const li = nodo("li", "logro nivel-" + logro.nivel + (hecho ? " hecho" : ""));
      li.dataset.logro = logro.id;
      const boton = nodo("button", "logro-medalla");
      boton.type = "button";
      const info = nodo("div", "logro-info");
      info.id = "info-" + logro.id;
      info.setAttribute("role", "tooltip");
      boton.setAttribute("aria-describedby", info.id);
      boton.innerHTML = medalla(logro, !!hecho);
      if (hecho) {
        boton.setAttribute("aria-label", "Logro desbloqueado: " + logro.nombre);
        info.append(nodo("strong", "", logro.nombre), nodo("em", "logro-frase", logro.texto), nodo("span", "logro-como", logro.como),
          nodo("small", "", "Desbloqueado el " + hecho.split("-").reverse().join("/")));
      } else {
        // Silueta sin pista: las pistas las da DJ TOLOZA en La cabina de Warén FM.
        boton.setAttribute("aria-label", "Logro bloqueado");
        info.append(nodo("strong", "", "???"), nodo("small", "logro-ayuda", "Bloqueado"));
      }
      if (logro.id === "logro") boton.addEventListener("click", () => desbloquear("logro"));
      // ALQUIMIA RATÓNICA: 66 clics en la medalla de platino ya desbloqueada.
      if (logro.id === "platino" && hecho) boton.addEventListener("click", () => {
        estado.clicsPlatino = (estado.clicsPlatino || 0) + 1;
        guardar();
        if (estado.clicsPlatino >= 66) desbloquear("secreto9");
      });
      li.append(boton, info);
      return li;
    };
    const hayPorVer = LOGROS.some(l => secreto(l) && estado.logros[l.id]);
    const tandas = NIVELES_PANEL.filter(([nivel]) => nivel !== 5 || hayPorVer);
    if (slidePanel >= tandas.length) slidePanel = 0;
    const pista = nodo("div", "logros-pista");
    tandas.forEach(([nivel, color, nombre, dificultad]) => {
      const propios = LOGROS.filter(l => l.nivel === nivel);
      const hechos = propios.filter(l => estado.logros[l.id]).length;
      const ventana = nodo("section", "logros-slide slide-" + color);
      const barra = nodo("div", "logros-slide-barra");
      barra.append(nodo("span", "", "logros_" + nombre + ".sav"));
      const grilla = nodo("ul", "logros-grilla");
      // 14.1: los secretos no dicen cuántos son: solo se ven los conseguidos, sin conteo ni siluetas
      if (nivel === 5) {
        ventana.setAttribute("aria-label", "Logros de " + dificultad);
        propios.filter(l => estado.logros[l.id]).forEach(l => grilla.append(item(l)));
      } else {
        ventana.setAttribute("aria-label", "Logros de " + dificultad + ": " + hechos + " de " + propios.length);
        barra.append(nodo("span", "logros-slide-cuenta", hechos + " / " + propios.length));
        propios.forEach(l => grilla.append(item(l)));
      }
      ventana.append(barra, grilla);
      pista.append(ventana);
    });
    pista.style.setProperty("--slide", slidePanel);
    const flecha = (dir, etiqueta) => {
      const b = Object.assign(nodo("button", "logros-flecha logros-flecha-" + (dir < 0 ? "izq" : "der"), dir < 0 ? "◀" : "▶"), { type: "button" });
      b.setAttribute("aria-label", etiqueta);
      b.addEventListener("click", () => {
        slidePanel = (slidePanel + dir + tandas.length) % tandas.length;
        pista.style.setProperty("--slide", slidePanel);
        pintarPuntos();
        window.sonidoEfecto?.("blip", { volumen: .3, velocidad: dir < 0 ? .9 : 1.2 });
      });
      return b;
    };
    const puntos = nodo("div", "logros-puntos");
    puntos.setAttribute("aria-hidden", "true");
    const pintarPuntos = () => puntos.replaceChildren(...tandas.map(([, color, nombre], i) => nodo("span", "punto-" + color + (i === slidePanel ? " actual" : ""), nombre)));
    pintarPuntos();
    const vista = nodo("div", "logros-vista");
    vista.append(pista);
    const platino = nodo("ul", "logros-platino");
    platino.append(item(porId("platino")));
    lista.replaceChildren(flecha(-1, "Ver los logros del color anterior"), vista, flecha(1, "Ver los logros del color siguiente"), puntos, platino);
  }
  // 1 verde · 2 azul · 3 rojo · 5 morado (secretos); el slide que se ve sobrevive a los repintados.
  // 14.1: en pantalla, rótulos crípticos (DF, DM, DD, DS); el lector de pantalla oye la dificultad.
  const NIVELES_PANEL = [[1, "verde", "DF", "dificultad fácil"], [2, "azul", "DM", "dificultad media"], [3, "rojo", "DD", "dificultad difícil"], [5, "morado", "DS", "dificultad secreta"]];
  let slidePanel = 0;

  // 9.2: clic en una medalla del panel → la página se oscurece y la medalla crece desde su lugar,
  // con el crédito del dibujante abajo. Un clic en cualquier parte (o Escape) la devuelve.
  // La medalla de platino ampliada sigue contando clics para ALQUIMIA RATÓNICA.
  function ampliarMedalla(boton) {
    if (document.querySelector(".medalla-ampliada")) return;
    const item = boton.closest(".logro");
    const origen = boton.querySelector("svg, img");
    if (!item || !origen) return;
    const nivel = [...item.classList].find(c => c.startsWith("nivel-"));
    const capa = nodo("div", "medalla-ampliada");
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-modal", "true");
    capa.setAttribute("aria-label", (boton.getAttribute("aria-label") || "Logro") + ". Toca en cualquier parte para cerrar.");
    capa.tabIndex = -1;
    const figura = nodo("figure", "medalla-grande logro " + nivel + (item.classList.contains("hecho") ? " hecho" : ""));
    const dibujo = nodo("div", "medalla-grande-dibujo");
    dibujo.innerHTML = origen.outerHTML.replace(/id="(g[^"]+)"/, 'id="$1-grande"').replace(/url\(#(g[^)]+)\)/, "url(#$1-grande)");
    const credito = nodo("figcaption", "medalla-credito", "Diseño de logos por Vicente \u201cVroppet\u201d Bravo");
    figura.append(dibujo, credito);
    capa.append(figura);
    document.body.append(capa);
    // FLIP: arranca con el tamaño y la posición de la medalla chica y crece hasta el centro.
    const chica = origen.getBoundingClientRect(), grande = dibujo.getBoundingClientRect();
    const desde = `translate(${chica.left + chica.width / 2 - (grande.left + grande.width / 2)}px, ${chica.top + chica.height / 2 - (grande.top + grande.height / 2)}px) scale(${chica.width / grande.width})`;
    dibujo.style.transition = "none";  // sin esto, el salto a la posición chica también se animaría
    dibujo.style.transform = desde;
    void dibujo.offsetWidth;
    dibujo.style.transition = "";
    requestAnimationFrame(() => requestAnimationFrame(() => { capa.classList.add("abierta"); dibujo.style.transform = ""; }));
    capa.focus({ preventScroll: true });
    const esPlatino = item.dataset.logro === "platino" && item.classList.contains("hecho");
    let cerrando = false;
    const cerrar = () => {
      if (cerrando) return;
      cerrando = true;
      document.removeEventListener("keydown", tecla, true);
      capa.classList.remove("abierta");
      dibujo.style.transform = desde;
      const fin = () => { capa.remove(); boton.focus({ preventScroll: true }); };
      if (quieto.matches || document.documentElement.classList.contains("quieto")) fin();
      else { dibujo.addEventListener("transitionend", fin, { once: true }); setTimeout(fin, 500); }
    };
    const tecla = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " " || e.key === "Tab") { e.preventDefault(); cerrar(); } };
    document.addEventListener("keydown", tecla, true);
    capa.addEventListener("click", e => {
      if (esPlatino && dibujo.contains(e.target)) {
        estado.clicsPlatino = (estado.clicsPlatino || 0) + 1;
        guardar();
        dibujo.classList.remove("latido"); void dibujo.offsetWidth; dibujo.classList.add("latido");
        if (estado.clicsPlatino >= 66) desbloquear("secreto9");
        return;
      }
      cerrar();
    });
  }
  document.addEventListener("click", e => {
    const boton = e.target.closest?.("#lista-logros .logro-medalla");
    if (boton) ampliarMedalla(boton);
  });

  // Torres de memoria: una torre por sección, que crece con cada visita. No se explica.
  const TORRES = [["inicio", "#ff372f"], ["tocatas", "#c6ff1a"], ["fichas", "#9aa6b4"], ["artistas", "#2ff3ff"], ["editorial", "#ff2fd0"], ["radio", "#f5b821"]];
  function torresDeMemoria(lienzo) {
    if (!window.BM3D) return;
    const pisos = TORRES.map(([seccion]) => Math.min(5, Math.ceil(Math.log2((estado.visitas?.[seccion] || 0) + 1) * 1.2)));
    const vertices = [], caras = [], colores = [];
    const cubo = (x, y, z, l, color) => {
      const b = vertices.length;
      for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) vertices.push([x + dx * l, y - dy * l, z + dz * l]);
      for (const c of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) { caras.push(c.map(i => b + i)); colores.push(color); }
    };
    const lado = .2, separacion = .34;
    pisos.forEach((n, i) => {
      const x = (i - (TORRES.length - 1) / 2) * separacion - lado / 2;
      for (let p = 0; p < n; p++) cubo(x, .62 - p * (lado + .03), -lado / 2, lado, TORRES[i][1]);
    });
    if (!vertices.length) return;
    window.BM3D.animar(lienzo, (ctx, t) => {
      const W = lienzo.width, H = lienzo.height;
      ctx.clearRect(0, 0, W, H);
      window.BM3D.pintarMalla(ctx, vertices, caras, (i, luz) => {
        const c = colores[i];
        const k = .35 + luz * .65;
        const [r, g, b] = [1, 3, 5].map(j => Math.round(parseInt(c.slice(j, j + 2), 16) * k));
        return `rgba(${r},${g},${b},.82)`;
      }, { ancho: W, alto: H, escala: H * 2.4, ay: Math.sin(t * .35) * .5 + .35, ax: .32 });
    }, 10);
  }

  function montarPanel() {
    const panel = document.getElementById("panel-logros");
    if (!panel) return;
    const lienzo = panel.querySelector(".logros-cabeza canvas");
    if (lienzo && window.BM3D) window.BM3D.estrellaDorada(lienzo);
    const torres = panel.querySelector(".torres-memoria");
    if (torres) torresDeMemoria(torres);

    // Guardar, cargar y borrar
    const estadoTarjeta = panel.querySelector(".tarjeta-estado");
    const avisar = texto => { if (estadoTarjeta) estadoTarjeta.textContent = texto; };
    panel.querySelector(".guardar-sav")?.addEventListener("click", () => { const archivo = exportarSav(); avisar("Memoria guardada en " + archivo + "."); });

    // Nombre de la partida: [[Inserta tu nombre aquí]] → clic → se escribe → Enter.
    const botonNombre = panel.querySelector(".nombre-partida");
    const pintarNombre = () => {
      if (!botonNombre) return;
      botonNombre.firstElementChild.textContent = "[[" + (estado.nombre || "Inserta tu nombre aquí") + "]]";
      botonNombre.setAttribute("aria-label", estado.nombre ? "Partida de " + estado.nombre + ". Cambiar el nombre" : "Ponerle nombre a tu partida");
    };
    botonNombre?.addEventListener("click", () => {
      const campo = nodo("input", "campo-nombre-partida");
      campo.type = "text";
      campo.maxLength = 32;
      campo.value = estado.nombre || "";
      campo.placeholder = "Tu nombre";
      campo.setAttribute("aria-label", "Nombre de tu partida");
      campo.autocomplete = "off";
      botonNombre.hidden = true;
      botonNombre.before(campo);
      campo.focus();
      let listo = false;
      const terminar = guardarNombre => {
        if (listo) return;
        listo = true;
        if (guardarNombre) {
          const nombre = campo.value.trim().slice(0, 32);
          if (nombre) estado.nombre = nombre; else delete estado.nombre;
          guardar();
          if (nombre) desbloquear("nombre");
        }
        campo.remove();
        botonNombre.hidden = false;
        pintarNombre();
        botonNombre.focus();
      };
      campo.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); terminar(true); }
        else if (e.key === "Escape") { e.preventDefault(); terminar(false); }
      });
      campo.addEventListener("blur", () => terminar(true));
    });
    pintarNombre();
    // Imagen de perfil (13.9): un cuadro como el de las cuentas de Windows XP; al tocarlo se abre la grilla
    const botonPerfil = panel.querySelector(".perfil-partida");
    const pintarPerfil = () => {
      if (!botonPerfil) return;
      const ruta = window.BM_LOGROS.perfil();
      botonPerfil.querySelector("img").src = ruta || "assets/drive/perfil/rata.webp";
      botonPerfil.classList.toggle("sin-elegir", !ruta);
    };
    botonPerfil?.addEventListener("click", () => {
      const abierta = panel.querySelector(".perfil-grilla");
      if (abierta) { abierta.remove(); botonPerfil.setAttribute("aria-expanded", "false"); return; }
      const grilla = nodo("div", "perfil-grilla");
      grilla.setAttribute("role", "group");
      grilla.setAttribute("aria-label", "Elige tu imagen de perfil");
      grilla.append(nodo("p", "perfil-grilla-titulo", "Elige una imagen. Se verá en tu memory card y cuando llames a la cabina."));
      for (const id of PERFILES) {
        const b = Object.assign(nodo("button", "perfil-opcion"), { type: "button" });
        b.setAttribute("aria-label", "Imagen «" + id.replace(/-/g, " ") + "»");
        b.setAttribute("aria-pressed", String(estado.perfil === id));
        b.append(Object.assign(nodo("img"), { src: "assets/drive/perfil/" + id + ".webp", alt: "", width: 64, height: 64, loading: "lazy" }));
        b.addEventListener("click", () => {
          estado.perfil = id;
          guardar();
          document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que: "perfiles", valor: id, total: PERFILES.length } }));
          pintarPerfil();
          grilla.remove();
          botonPerfil.setAttribute("aria-expanded", "false");
          botonPerfil.focus();
        });
        grilla.append(b);
      }
      botonPerfil.closest(".tarjeta-acciones").after(grilla);
      botonPerfil.setAttribute("aria-expanded", "true");
      grilla.querySelector("button")?.focus();
    });
    pintarPerfil();
    const campoSav = panel.querySelector(".campo-sav");
    panel.querySelector(".cargar-sav")?.addEventListener("click", () => campoSav?.click());
    campoSav?.addEventListener("change", async () => {
      const archivo = campoSav.files?.[0];
      campoSav.value = "";
      if (!archivo) return;
      try { await importarSav(archivo); pintarNombre(); pintarPerfil(); avisar("Memoria cargada. Se sumó a lo que ya tenías en este navegador."); }
      catch { avisar("No se puede leer ese archivo. Elige un .sav descargado desde este sitio."); }
    });
    const borrar = panel.querySelector(".borrar-logros");
    let armado = false, espera;
    borrar?.addEventListener("click", () => {
      if (!armado) {
        armado = true; borrar.textContent = "¿Seguro? Pulsa otra vez";
        espera = setTimeout(() => { armado = false; borrar.textContent = "Formatear"; }, 3500);
        return;
      }
      clearTimeout(espera);
      const r = borrar.getBoundingClientRect();
      explotar(r.left + r.width / 2, r.top + r.height / 2);
      const teniaPlatino = !!estado.logros.platino;
      estado = VACIO();
      if (teniaPlatino) estado.formateos = 1;  // para un logro futuro (NEW GAME+)
      try { ["recargas", "speedrun", "camino"].forEach(c => sessionStorage.removeItem("bm-" + c)); } catch {}
      guardar(); pintarPanel(); pintarNombre(); pintarPerfil();
      armado = false; borrar.textContent = "Formatear";
      avisar("Memory card formateada.");
      if (teniaPlatino) desbloquear("secreto3");
    });
    pintarPanel();
    alCambiarEnOtraPestana.add(() => { pintarPanel(); pintarNombre(); pintarPerfil(); });
  }
  montarPanel();

  // ------------------------------------------------------------------
  // 5. Disparadores comunes
  // ------------------------------------------------------------------
  const hoy = fechaChile();
  const hora = +new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", hourCycle: "h23" }).format(new Date());
  const MENU = ["inicio", "tocatas", "editorial", "radio"];
  const seccion = pagina === "ficha" || pagina === "artista" ? "tocatas" : pagina;
  // Foro (hasta la 6.0) y Artistas (6.1 a 6.3) ya no son páginas del menú: no cuentan.
  estado.paginas = (estado.paginas || []).filter(p => MENU.includes(p));
  if (estado.ratitas) estado.ratitas = estado.ratitas.filter(p => p !== "foro" && p !== "artistas");
  if (MENU.includes(seccion) && !estado.paginas.includes(seccion)) estado.paginas.push(seccion);
  if (!estado.dias.includes(hoy)) estado.dias.push(hoy);
  // Torres de memoria: cuántas veces se ha entrado a cada sección
  const torre = pagina === "ficha" ? "fichas" : pagina === "artista" ? "artistas" : pagina;
  if (TORRES.some(([s]) => s === torre)) {
    estado.visitas = estado.visitas || {};
    estado.visitas[torre] = (estado.visitas[torre] || 0) + 1;
  }
  // Página rota (10.1): solo cuenta si la 404 se llega a ver. Si la dirección era un nombre mal escrito y
  // 404.html redirige a la página o ficha que correspondía, no se anota ni da el logro.
  const raizHtml = document.documentElement;
  const es404 = pagina === "otra" && document.body.classList.contains("pagina-404");
  function paginaRota() {
    if (raizHtml.classList.contains("redirigiendo")) return;
    agregarA("rotas", hoy);
    setTimeout(() => { if (!raizHtml.classList.contains("redirigiendo")) desbloquear("error"); }, 900);
  }
  if (es404) {
    if (raizHtml.classList.contains("buscando-ficha")) document.addEventListener("bm:404-visible", paginaRota, { once: true });
    else paginaRota();
  }
  guardar();
  setTimeout(() => {
    desbloquear("bienvenida");
    if (estado.paginas.length >= MENU.length) desbloquear("turista");
    if (hora < 5) desbloquear("noctambulx");
    if (estado.dias.length >= 3) desbloquear("habitue");
    revisarFrecuencias();
    revisarSinSenal();
  }, 900);

  document.addEventListener("click", e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest(".ver-afiche-completo")) desbloquear("ojo");
    if (t.closest(".ticket-acciones a")) desbloquear("entrada");
    if (t.closest('a[href*="newgrounds.com"]')) desbloquear("newgrounds");
    const red = t.closest(".contacto-enlace");
    if (red && !red.href.startsWith("mailto:")) desbloquear("contacto");
    if (t.closest(".boton-sin-rastreo")) desbloquear("rastreame");
    const sonido = t.closest(".boton-sonido:not(.boton-movimiento)");
    if (sonido && sonido.getAttribute("aria-pressed") === "false") desbloquear("sigilo");
    if (t.closest(".boton-compartir")) desbloquear("compartir");
    if (t.closest("#habla-contenido a[href*='docs.google'], #habla-contenido .habla-intro a")) desbloquear("habla");
  });
  document.addEventListener("play", e => { if (e.target.closest?.("#radio-equipo")) desbloquear("sintonizadx"); }, true);
  // Videos: en la fase de captura, porque el botón del video se reemplaza por el reproductor al hacer clic.
  document.addEventListener("click", e => {
    const video = e.target.closest?.(".video-portada");
    if (!video) return;
    if (video.closest("#xm")) desbloquear("pirata");
    if (video.closest("#videoteca") && video.dataset.video && agregarA("videos", video.dataset.video) >= 3) desbloquear("escenero");
  }, true);
  document.addEventListener("copy", () => { if (String(getSelection()).trim().length >= 3) desbloquear("copion"); });
  document.addEventListener("toggle", e => { if (e.target.matches?.(".eventos-pasados") && e.target.open) desbloquear("fomo"); }, true);
  document.addEventListener("input", e => { if (e.target.name === "consulta" && e.target.value.trim().length >= 3) desbloquear("detective"); });
  document.addEventListener("bm:local", e => {
    desbloquear("pin");
    if (e.detail.sigla === "VGN") desbloquear("campeones");  // El Vagón Multiespacio, en el mapa de La Calera
    if (agregarA("locales", e.detail.sigla) >= e.detail.total) desbloquear("locales");
  });
  document.addEventListener("bm:zona", e => { if (agregarA("zonas", e.detail.zona) >= e.detail.total) desbloquear("gira"); });
  document.addEventListener("bm:fanzine", () => desbloquear("fanzine"));
  document.addEventListener("bm:hojeado", () => desbloquear("sacrilegio"));
  document.addEventListener("bm:quieto", e => { if (e.detail.quieto) desbloquear("quietos"); });
  // DJ TOLOZA / OYENTE FRECUENTE / SPAM: llamadas a la cabina, sumadas entre visitas (js/radio.js).
  document.addEventListener("bm:llamada", () => {
    estado.llamadas = (estado.llamadas || 0) + 1;
    guardar();
    if (estado.llamadas >= 1) desbloquear("dj");
    if (estado.perfil) desbloquear("caraacara");
    if (estado.llamadas >= 16) desbloquear("dj2");
    if (estado.llamadas >= 666) desbloquear("secreto11");
  });
  // ZAPPING: botón «Tocata aleatoria» de las fichas (js/archivo.js), sumado entre visitas.
  document.addEventListener("bm:zapping", () => {
    estado.zapping = (estado.zapping || 0) + 1;
    guardar();
    if (estado.zapping >= 5) desbloquear("zapping");
  });
  // CUARTA PARED: imprimir la ficha de una tocata.
  if (pagina === "ficha") addEventListener("beforeprint", () => desbloquear("secreto5"));
  // CÓDIGO RATAMI: con el teclado en la página de inicio, o pegando las flechas en el buscador (celular).
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let konami = 0;
  if (pagina === "inicio") addEventListener("keydown", e => {
    if (e.target.closest?.("input, textarea, select")) return;
    const tecla = e.key.toLowerCase();
    konami = tecla === KONAMI[konami] ? konami + 1 : tecla === KONAMI[0] ? (konami === 2 ? 2 : 1) : 0;
    if (konami === KONAMI.length) { konami = 0; desbloquear("konami"); }
  });
  document.addEventListener("input", e => {
    if (e.target.id !== "buscador-sitio-campo") return;
    if (e.target.value.replace(/\s+/g, "").toLowerCase() === "↑↑↓↓←→←→ba") desbloquear("konami");
  });

  window.datosListos?.then(datos => {
    const id = idDeFicha();
    if (pagina === "ficha" && datos.tocatas.some(t => t.id === id)) {
      desbloquear("archivista");
      agregarA("fichas", id);
      const vistas = estado.fichas.filter(f => datos.tocatas.some(t => t.id === f)).length;
      [[10, "coleccionista"], [20, "fichas20"], [30, "fichas30"], [40, "fichas40"], [50, "fichas50"]].forEach(([n, logro]) => { if (vistas >= n) desbloquear(logro); });
      if (vistas >= datos.tocatas.length) desbloquear("fichastodas");
      const primera = [...datos.tocatas].sort((x, y) => x.fecha.localeCompare(y.fecha))[0];
      if (primera?.id === id) desbloquear("primera");
    }
    if (pagina === "artista" && (datos.artistas || []).some(a => a.id === id)) {
      desbloquear("groupie");
      if (agregarA("artistas", id) >= 30) desbloquear("manager");
      // ESTE PUERTO ESCURRE CULTURA: 15 fichas distintas de artistas de la región de Valparaíso
      const porRegion = new Map((datos.artistas || []).map(a => [a.id, a.region]));
      if (estado.artistas.filter(a => porRegion.get(a) === "Región de Valparaíso").length >= 15) desbloquear("porteno");
    }
  }).catch(() => {});

  // 13.9: lo que hacen las otras partes del sitio, con una sola señal:
  //   document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que, valor, total } }))
  // Con «valor» se cuentan valores distintos (estilos probados, salas de chat); sin él, veces (ventanitas
  // cerradas). Cada meta es [cuántos, logro]; «todos» es el «total» que manda quien avisa.
  const METAS = {
    cerradas: [[3, "cerrar3"], [10, "popups10"], [50, "popups50"]],
    arrastres: [[1, "arrastre"], [50, "mudanza"]],
    estilos: [["todos", "estilos6"]],
    mouses: [["todos", "mouses6"]],
    visuales: [["todos", "visuales7"]],
    sinestesia: [["todos", "sinestesia"]],
    chats: [[1, "chat"], [5, "chats5"], ["todos", "chatstodas"]],
    chistes: [["todos", "chistestodos"]],
    utiles: [["todos", "utilestodos"]],
    nanos: [[5, "nano5"], [20, "nano20"]],
    tratamientos: [["todos", "photomosh"]],
    publicaciones: [[3, "bibliofilx"]],
    tipografias: [[1, "tipografia"], ["todos", "fundidora"]],
    perfiles: [[1, "avatar"], ["todos", "milcaras"]],
    codigos: [[10, "codigo10"]],
    tiradas: [[1, "tragamonedas"]]
  };
  document.addEventListener("bm:hecho", e => {
    const { que, valor, total } = e.detail || {};
    if (!METAS[que]) return;
    let n;
    if (valor === undefined) { estado.cuentas = estado.cuentas || {}; n = estado.cuentas[que] = (estado.cuentas[que] || 0) + 1; guardar(); }
    else n = agregarA("h-" + que, String(valor));
    for (const [meta, id] of METAS[que]) if (n >= (meta === "todos" ? total || Infinity : meta)) desbloquear(id);
  });
  // Los que se piden directo (la tragamonedas, la radio, las ventanitas…) usan «bm:logro» como siempre.
  document.addEventListener("bm:fanzine", () => {
    estado.fanzines = (estado.fanzines || 0) + 1;
    guardar();
    if (estado.fanzines >= 5) desbloquear("imprenta5");
  });
  document.addEventListener("click", e => {
    const descarga = e.target.closest?.(".caja-tipografia a[download], .caja-tipografia .bajar-tipografia");
    if (descarga) document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que: "tipografias", valor: descarga.getAttribute("href"), total: document.querySelectorAll(".caja-tipografia").length } }));
    const video = e.target.closest?.("#videoteca .video-portada");
    if (video?.dataset.video && agregarA("videos", video.dataset.video) >= 10) desbloquear("maraton");
  }, true);
  document.addEventListener("input", e => {
    if (e.target.id !== "buscador-sitio-campo") return;
    const codigo = e.target.value.trim().toUpperCase();
    if (/^BMT\d{3}$/.test(codigo)) document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que: "codigos", valor: codigo } }));
  });
  setTimeout(() => {
    const [, mes, dia] = hoy.split("-");
    if (estado.dias.length >= 7) desbloquear("dias7");
    if (estado.dias.length >= 30) desbloquear("dias30");
    if ((mes === "12" && (dia === "24" || dia === "25" || dia === "31")) || (mes === "01" && dia === "01")) desbloquear("feriado");
    if (mes === "02" && dia === "10") desbloquear("aniversario");
    if (hora < 5 && agregarA("madrugadas", hoy) >= 5) desbloquear("insomne");
    if (pagina === "artistas") desbloquear("artistas");
    if (pagina === "entradas") desbloquear("ticket");
  }, 900);
  // SEIS SEIS: se mira al entrar y luego cada 20 segundos (6:06 o 18:06, hora de Chile)
  const minutoChile = () => new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const revisarSeisSeis = () => { if (["06:06", "18:06"].includes(minutoChile())) desbloquear("seisseis"); };
  revisarSeisSeis();
  setInterval(revisarSeisSeis, 20000);

  // ------------------------------------------------------------------
  // 6. Logros secretos
  // ------------------------------------------------------------------
  // QUÉ QUIERES DE MÍ: cuatro recargas seguidas de la misma página.
  const navegacion = performance.getEntriesByType?.("navigation")[0];
  const recargas = navegacion?.type === "reload" ? sesion.leer("recargas", 0) + 1 : 0;
  sesion.escribir("recargas", recargas);
  if (recargas >= 4) setTimeout(() => desbloquear("recarga"), 1000);

  // TAS ANY%: las cuatro páginas del menú en menos de 5 segundos.
  if (MENU.includes(pagina)) {
    const ahora = Date.now();
    const visitas = { ...sesion.leer("speedrun", {}), [pagina]: ahora };
    sesion.escribir("speedrun", visitas);
    const tiempos = MENU.filter(p => visitas[p]).map(p => visitas[p]);
    if (tiempos.length === MENU.length && ahora - Math.min(...tiempos) <= 5000) setTimeout(() => desbloquear("tas"), 600);
  }

  // ROGUELIKE: llegar al inicio por tres caminos distintos (menú, logo del pie, botón 88×31, página 404...).
  document.addEventListener("click", e => {
    const enlaceInicio = e.target.closest?.('a[href="./"], a[href="./"], a[href="/"]');
    if (!enlaceInicio) return;
    const camino = enlaceInicio.closest("nav") ? "menu"
      : enlaceInicio.closest(".botones-88") ? "boton"
      : enlaceInicio.closest("footer") ? "pie"
      : enlaceInicio.closest(".error-404") ? "error"
      : enlaceInicio.closest("header") ? "cabecera" : "otro";
    sesion.escribir("camino", camino);
  });
  if (pagina === "inicio") {
    const camino = sesion.leer("camino", null);
    sesion.escribir("camino", null);
    if (camino && agregarA("caminos", camino) >= 3) setTimeout(() => desbloquear("roguelike"), 900);
  }

  // LA RATASEÑAL: la pestaña llama de vuelta; hay que volver justo cuando dice «AHORA!».
  // El título se lee al salir (las fichas lo cambian después de cargar) y se devuelve al volver.
  // 9.10: los llamados empiezan después de un minuto fuera (antes saltaban apenas se cambiaba de pestaña).
  let tituloOriginal = document.title, salida = 0, relojTitulo = 0;
  const ESPERA = 60;  // segundos fuera antes del primer «Te fuiste?»
  const LLAMADOS = [[0, "Te fuiste?"], [3, "Está bien..."], [6, "oye pero..."], [9, "hay un secreto"], [12, "si vuelves en..."],
    [15, "3..."], [16, "2..."], [17, "1..."], [18, "AHORA!"], [20.5, "fua.."], [23, "bueno ya fue"], [26, "en que estabamos?"], [29, null]]
    .map(([desde, texto]) => [desde + ESPERA, texto]);
  const AHORA = [18 + ESPERA, 20.5 + ESPERA];  // ventana para volver
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      tituloOriginal = document.title;
      salida = Date.now();
      relojTitulo = setInterval(() => {
        const s = (Date.now() - salida) / 1000;
        document.title = LLAMADOS.filter(([desde]) => s >= desde).pop()?.[1] || tituloOriginal;
        if (s >= LLAMADOS[LLAMADOS.length - 1][0]) clearInterval(relojTitulo);
      }, 250);
    } else if (salida) {
      clearInterval(relojTitulo);
      document.title = tituloOriginal;
      const s = (Date.now() - salida) / 1000;
      if (s >= AHORA[0] && s < AHORA[1]) desbloquear("marisenal");
      salida = 0;
    }
  });

  // EL DIABLO EN LOS DETALLES: una estrella del banner de Editorial Laucha gira al revés.
  // Es un botón de verdad: se alcanza con el teclado y el lector la nombra sin decir cuál es el secreto.
  if (pagina === "editorial") setTimeout(() => {
    const estrellas = [...document.querySelectorAll(".capa-estrellas .estrella-sembrada")];
    const elegida = estrellas[estrellas.length - 1];
    if (!elegida) return;
    const boton = nodo("button", "estrella-contraria");
    boton.type = "button";
    boton.setAttribute("aria-label", "Una estrella");
    boton.style.cssText = elegida.style.cssText;
    elegida.removeAttribute("style");
    elegida.classList.remove("estrella-sembrada");
    elegida.replaceWith(boton);
    boton.append(elegida);
    boton.closest("[aria-hidden]")?.removeAttribute("aria-hidden");  // las otras estrellas tienen alt vacío: el lector las ignora
    boton.addEventListener("click", () => { sonar([1400, 700]); desbloquear("diablo"); });
  }, 1200);

  // LA RATA ES UN REPTIL: la rata del inicio cambia de color con cada clic.
  // El relleno del dibujo es rojo puro y el resto es gris, así que un feColorMatrix cambia solo
  // el rojo por el color nuevo (negros y blancos quedan igual).
  // 12.10: solo colores de la paleta elegida en BM//OS, ordenados para que dos seguidos no se parezcan.
  const rata = document.querySelector(".raton-portada > img:first-child");
  if (rata) {
    const SVG = "http://www.w3.org/2000/svg";
    const lienzo = document.createElementNS(SVG, "svg");
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.setAttribute("width", "0");
    lienzo.setAttribute("height", "0");
    lienzo.style.position = "absolute";
    lienzo.innerHTML = '<filter id="tinte-rata" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>';
    document.body.append(lienzo);
    const matriz = lienzo.querySelector("feColorMatrix");
    const COLORES_RATA = {
      basura: ["#b3b3b3", "#8b0000", "#ffffff", "#ff6f61", "#4a4a4a", "#c6ff1a", "#c4001a", "#7a7a7a", "#ff372f"],
      aero: ["#7fd3ff", "#3cb043", "#00e5ff", "#8ee000", "#36b4ff", "#5fd35f", "#00c2c7", "#b8f0ff"],
      mate: ["#ffffff", "#444444", "#cccccc", "#111111", "#999999", "#666666", "#eeeeee", "#222222"],
      w2k: ["#3a6ea5", "#a0a0a0", "#5f8f7a", "#c0c0c0", "#6d8fb3", "#808080", "#7a9e87", "#5a6e8c"],
      calico: ["#ffb6c1", "#a8d8ff", "#fdfd96", "#ff8fb8", "#b5ead7", "#c3b1e1", "#8ecae6", "#f7a8d8"],
      acido: ["#39ff14", "#ffd600", "#00c853", "#fff176", "#7cfc00", "#ffeb3b", "#b2ff59", "#ccff00"]
    };
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    let vuelta = 0;
    rata.classList.add("rata-tocable");
    rata.addEventListener("click", () => {
      const lista = COLORES_RATA[document.documentElement.dataset.paleta] || COLORES_RATA.basura;
      vuelta++;
      const [r, g, b] = rgb(lista[vuelta % lista.length]);
      // Salida = gris de entrada (canal G) + (R − G) × color: el rojo puro pasa a ser el color, los grises no cambian.
      matriz.setAttribute("values", `${r} ${1 - r} 0 0 0  ${g} ${1 - g} 0 0 0  ${b} ${1 - b} 0 0 0  0 0 0 1 0`);
      rata.parentElement.style.filter = "url(#tinte-rata)";  // en el contenedor: la imagen ya anima su propio filtro
      sonar([300 + (vuelta % 30) * 12, 500 + (vuelta % 30) * 12], "triangle", .05);
      estado.colores = (estado.colores || 0) + 1;
      guardar();
      if (estado.colores >= 20) desbloquear("bipolaridad");
    });
  }

  // ÉSTER EX / VERDADERO HUEVÓN: doce huevos de cromo, cada uno en un lugar distinto.
  // Uno en cada página del menú, uno en las fichas de artista y seis en fichas especiales de tocata.
  const NIDOS = {
    "inicio": ["section.contacto", "right:4px;bottom:4px;--giro:-24deg"],
    "tocatas": ["#archivo", "right:6px;top:4px;--giro:14deg"],
    "editorial": ["#mesa", "left:-6px;top:58%;--giro:-80deg"],
    "radio": ["#rotacion", "left:47%;bottom:2px;--giro:180deg"],
    "artista": ["#ficha-artista", "right:4px;top:4px;--giro:8deg"],
    "ficha:2022-11-19-festival-no-somos-indies": [".figura-afiche", "right:-10px;bottom:22%;--giro:30deg"],
    "ficha:2023-04-14-festival-no-somos-indies-2": [".nota-archivo", "right:2px;bottom:2px;--giro:-12deg"],
    "ficha:2024-11-01-festival-rizoma": [".desc-evento", "right:0;top:0;--giro:20deg"],
    "ficha:2026-09-05-festival-basura": [".figura-afiche", "left:-8px;top:10px;--giro:-35deg"],
    "ficha:2023-09-16-antifonda-basura-moderna": [".nota-archivo", "left:2px;bottom:2px;--giro:200deg"],
    "ficha:2025-04-12-antropofagia-en-valparaiso": [".figura-afiche", "left:-8px;top:-8px;--giro:-150deg"],
    "ficha:2026-08-01-phuyu-y-la-fantasma-en-valpo": [".boleto-tocata", "right:2px;bottom:-2px;--giro:95deg"]
  };
  const TOTAL_HUEVOS = Object.keys(NIDOS).length;
  function esconderHuevo() {
    const clave = pagina === "ficha" ? "ficha:" + idDeFicha() : pagina;
    if (!NIDOS[clave] || (estado.huevos || []).includes(clave)) return;
    const [selector, lugarHuevo] = NIDOS[clave];
    const nido = document.querySelector(selector);
    if (!nido) return;
    if (getComputedStyle(nido).position === "static") nido.style.position = "relative";
    const huevo = nodo("button", "huevo-cromo");
    huevo.type = "button";
    huevo.style.cssText = lugarHuevo;
    huevo.setAttribute("aria-label", "Un huevo...");
    huevo.innerHTML = '<svg viewBox="0 0 40 52" aria-hidden="true"><defs><linearGradient id="cromo-huevo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9aa6b4"/><stop offset=".5" stop-color="#2b3038"/><stop offset=".58" stop-color="#e8edf3"/><stop offset="1" stop-color="#6f7c99"/></linearGradient></defs><path d="M20 2C9 2 2 20 2 32a18 18 0 0 0 36 0C38 20 31 2 20 2Z" fill="url(#cromo-huevo)" stroke="#050505" stroke-width="2.5"/><ellipse cx="13" cy="18" rx="4" ry="7" fill="#fff" opacity=".8"/></svg>';
    huevo.addEventListener("click", () => {
      sonar([880, 1320, 1760]);
      huevo.classList.add("encontrado");
      setTimeout(() => huevo.remove(), 600);
      desbloquear("huevo");
      const encontrados = (agregarA("huevos", clave), estado.huevos.filter(k => NIDOS[k]).length);
      if (encontrados >= TOTAL_HUEVOS) desbloquear("huevos");
      else avisoHuevos(encontrados);
    }, { once: true });
    nido.append(huevo);
  }
  // Contador discreto: «HUEVO 3/12» en un aviso corto.
  function avisoHuevos(cuantos) {
    const aviso = nodo("div", "aviso-huevos", "HUEVO " + Math.min(cuantos, TOTAL_HUEVOS) + "/" + TOTAL_HUEVOS);
    aviso.setAttribute("role", "status");
    document.body.append(aviso);
    setTimeout(() => aviso.remove(), 2200);
  }

  // NOOOOOO / RUTA GENOCIDA / RUTA RARA: una ratita cruza estas páginas de vez en cuando, en cada
  // visita. Cuando se aplasta una, otra vuelve a pasar más tarde. La memoria cuenta todas las aplastadas.
  const LUGARES_RATITAS = ["inicio", "tocatas", "ficha", "artista", "editorial", "radio"];
  if (typeof estado.aplastadas !== "number") estado.aplastadas = (estado.ratitas || []).length;  // antes de la 8.5: una por página
  function soltarRatita(primera = true) {
    if (!LUGARES_RATITAS.includes(pagina)) return;
    const ratita = nodo("button", "ratita");
    ratita.type = "button";
    ratita.setAttribute("aria-label", "Aplastar a la ratita");
    ratita.innerHTML = '<img src="assets/drive/ratita-lowpoly.webp" alt="" width="84" height="24" decoding="async">';  // 14.1: la rata low-poly de Noctan, en rojo
    let vuelta = 0;
    // 9.6: pasa menos seguido y sin ritmo fijo (entre 45 s y 3 min), a veces de derecha a izquierda.
    // 14.1: cada pasada con su velocidad, de muy rápida (1,2 s) a muy lenta (26 s), y su color: roja
    // la mitad de las veces y si no, de cualquier tono.
    const espera = () => 45000 + Math.random() * Math.random() * 135000;
    const cruzar = () => {
      if (document.hidden || !ratita.isConnected) { vuelta = setTimeout(cruzar, 5000); return; }
      ratita.classList.remove("corriendo"); void ratita.offsetWidth;
      ratita.classList.toggle("al-reves", Math.random() < .5);
      ratita.style.setProperty("--carrera", (1.2 * 22 ** Math.random()).toFixed(1) + "s");
      const tono = Math.random() < .5 ? 0 : Math.round(Math.random() * 360);
      ratita.style.setProperty("--tinte", `hue-rotate(${tono}deg) saturate(${(.7 + Math.random() * .9).toFixed(2)}) brightness(${(.85 + Math.random() * .4).toFixed(2)})`);
      ratita.classList.add("corriendo");
      vuelta = setTimeout(cruzar, espera());
    };
    ratita.addEventListener("click", () => {
      clearTimeout(vuelta);
      const caja = ratita.getBoundingClientRect(), x = caja.left;
      explotar(caja.left + caja.width / 2, caja.top + caja.height / 2);
      ratita.classList.remove("corriendo");
      ratita.classList.add("aplastada");
      ratita.style.left = x + "px";
      ratita.disabled = true;
      setTimeout(() => ratita.remove(), 2500);
      estado.aplastadas = (estado.aplastadas || 0) + 1;
      guardar();
      if (estado.aplastadas >= 1) desbloquear("aplastar");
      if (estado.aplastadas >= 16) desbloquear("plagas");
      if (estado.aplastadas >= 50) desbloquear("plaga50");
      if (estado.aplastadas >= 666) desbloquear("secreto7");
      setTimeout(() => soltarRatita(false), 40000 + Math.random() * 80000);  // viene otra
    }, { once: true });
    document.body.append(ratita);
    if (quieto.matches) ratita.classList.add("asomada");  // sin movimiento: se queda asomada en una esquina
    else vuelta = setTimeout(cruzar, primera ? 12000 + Math.random() * 40000 : 0);
  }
  // Los huevos de las fichas esperan a que la ficha exista.
  (window.datosListos || Promise.resolve()).finally(() => setTimeout(() => { esconderHuevo(); soltarRatita(); }, 600));

  // ------------------------------------------------------------------
  // 7. Galletas de verdad: un aviso de cookies que no pide nada, una sola vez por navegador.
  // ------------------------------------------------------------------
  function galletas() {
    if (estado.galletas || pagina === "otra") return;
    const caja = nodo("div", "galletas ventana");
    caja.setAttribute("role", "region");
    caja.setAttribute("aria-label", "Aviso sobre cookies");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "cookies.txt"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    const aceptar = nodo("button", "boton-sistema", "Aceptar");
    aceptar.type = "button";
    cuerpo.append(nodo("p", "", "Este sitio no usa cookies, solo una memory card. Lo que juegas aquí se queda en tu navegador."), aceptar);
    caja.append(barra, cuerpo);
    aceptar.addEventListener("click", () => {
      estado.galletas = fechaChile();  // para un logro futuro (NI COOKIES NI GALLETAS)
      guardar();
      caja.remove();
    });
    document.body.append(caja);
  }
  // Después de la pantalla de arranque y del primer logro, para no amontonar avisos.
  setTimeout(galletas, document.querySelector(".arranque") ? 7000 : 5000);
})();
