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
  // proximamente: todavía no se puede conseguir (sale con ese rótulo y no cuenta). 15.4: el catálogo sigue
  //   el orden y los colores de la pestaña «Logros» de la planilla.
  // imagen: la medalla es un dibujo en assets/logros/<id>.webp (y <id>-bloqueado.webp para la silueta);
  //   sin imagen se dibuja con forma, color e icono.
  // ------------------------------------------------------------------
  const LOGROS = [
    { id: "bienvenida", nivel: 1, imagen: true, nombre: "DONDE EMANA LA BASURA", como: "Entra por primera vez al sitio.", texto: "¡Bienvenidx!!!!!!", pista: "Si alguien te está diciendo esto, es porque ya entraste. Bienvenidx al basural.", forma: "hex", color: "rojo", icono: "BM" },
    { id: "turista", nivel: 1, imagen: true, nombre: "TURISTA DE LA V", como: "Visita las cuatro páginas del menú.", texto: "Desde La Calera hasta Playa Ancha.", pista: "La micro del menú tiene cuatro paradas. Las ratas de verdad se bajan en todas.", forma: "escudo", color: "acido", icono: "V" },
    { id: "archivista", nivel: 1, imagen: true, nombre: "SE HACEN TOCATAS", como: "Abre la ficha de una tocata.", texto: "Esta tocata efectivamente pasó.", pista: "Detrás de cada afiche hay una ficha, y detrás de cada ficha, una noche que nadie recuerda bien.", forma: "ticket", color: "cromo", icono: "01" },
    { id: "ojo", nivel: 1, imagen: true, nombre: "LA IA NUNCA PODRÁ", como: "Abre un afiche en tamaño completo.", texto: "Pirateen todo lo de Adobe.", pista: "Los afiches se miran en grande, hasta que se vean los puntitos de la fotocopia.", forma: "ojo", color: "magenta", icono: "IA" },
    { id: "detective", nivel: 1, imagen: true, nombre: "FAN REAL", como: "Busca una banda en el archivo.", texto: "Y de antes de que fueran famosos.", pista: "¿Tu banda favorita tocó con nosotros? El buscador del archivo nunca miente.", forma: "lupa", color: "cian", icono: "?!" },
    { id: "primera", nivel: 1, imagen: true, nombre: "BASURA BEGINS", como: "Revisa nuestra primera tocata.", texto: "Al día siguiente nos pusimos nombre.", pista: "Todo empezó en noviembre de 2022, en una tocata que todavía no tenía nombre. Sigue ahí, al fondo del archivo.", forma: "estrella5", color: "cromo", icono: "22" },
    { id: "fomo", nivel: 1, imagen: true, nombre: "FOMO", como: "Revisa las tocatas pasadas.", texto: "La pasamos bien en esa.", pista: "Las tocatas que te perdiste no se borran: se van a «Eventos pasados» a juntar polvo.", forma: "circulo", color: "magenta", icono: "<<" },
    { id: "calendario", nivel: 1, nombre: "RECORDÁ", como: "agrega una fecha al calendario", texto: "El accidente no fue tu culpá", pista: "Cada tocata que viene se puede anotar en tu calendario. Así no hay excusa para olvidarse.", forma: "escudo", color: "acido", icono: "RE" },
    { id: "pirata", nivel: 1, imagen: true, proximamente: true, nombre: "LO VI ANTES DE QUE LO BORRARAN", como: "Mira un video de Warén XM.", texto: "Y no me gustó.", pista: "En Warén XM pasan videos que no deberían existir. Mejor verlos antes de que los bajen.", forma: "pantalla", color: "rojo", icono: "XM" },
    { id: "sigilo", nivel: 1, imagen: true, nombre: "CÁLLATE", como: "Silencia el sitio.", texto: "Perdón.", pista: "Hay gente que no aguanta los blips. Para ellos existe la nota musical del pie de página.", forma: "parlante", color: "cromo", icono: "♪" },
    { id: "rastreame", nivel: 1, imagen: true, nombre: "RASTRÉAME", como: "Presiona el botón «Sin rastreo».", texto: "Si insistes...", pista: "Este sitio no rastrea a nadie. Pero en el pie hay un botón que igual te lo ofrece.", forma: "escudo", color: "acido", icono: "!" },
    { id: "contacto", nivel: 1, nombre: "NADA COMO VERNOS LAS CARAS", como: "Abre una de nuestras redes sociales.", texto: "Mándame un zumbido.", pista: "Las redes del colectivo están en el pie de página. Un follow no le hace mal a nadie.", forma: "globo", color: "cian", icono: "@" },
    { id: "logro", nivel: 1, imagen: true, nombre: "LOGRO DESBLOQUEADO", como: "Haz clic en esta medalla.", texto: "Ah ya.", pista: "Las medallas de la memory card no son solo para mirarlas. Algunas se dejan tocar.", forma: "rombo", color: "acido", icono: "OK" },
    { id: "recarga", nivel: 1, nombre: "QUÉ QUIERES DE MÍ", como: "Recarga la página 4 veces seguidas.", texto: "Se siente como que te hundan la cabeza en el agua.", pista: "Si una página no te quiere, recárgala. Y después hazlo de nuevo, y de nuevo, y de nuevo, por si acaso.", forma: "circulo", color: "cian", icono: "F5" },
    { id: "fanzine", nivel: 1, nombre: "D.I.Y", como: "Genera tu propio fanzine en Haz tu fanzine.", texto: "Imprime, reparte y repite.", pista: "Laucha presta la impresora: en Editorial puedes armar tu propio fanzine.", forma: "copia", color: "magenta", icono: "DIY" },
    { id: "pin", nivel: 1, nombre: "ZONA DE BATALLA", como: "Abre un local en el mapa del circuito.", texto: "De aquí salen duendes.", pista: "En el mapa del circuito, cada punto es un local donde hicimos una tocata.", forma: "globo", color: "rojo", icono: "M1" },
    { id: "groupie", nivel: 1, nombre: "CAZATALENTOS", como: "Abre la ficha de un artista.", texto: "Oye, yo a ti te he visto en internet...", pista: "Cada banda del cartel tiene su ficha. Ahí está todo: discos, redes y con quién tocó.", forma: "estrella5", color: "cian", icono: "FAN" },
    { id: "bibliofilx", nivel: 1, nombre: "LITERATUS", como: "Abre 3 publicaciones de Laucha.", texto: "Más lectura que el promedio nacional.", pista: "En Publicaciones hay lomos que se sacan del estante. Saca tres.", forma: "afiche", color: "cromo", icono: "LAU" },
    { id: "habla", nivel: 1, proximamente: true, nombre: "DÍMELO, BASURA", como: "Haz clic en el formulario de Habla Basura.", texto: "Todxs tienen algo que decir.", pista: "Habla Basura recibe textos de cualquiera que tenga algo que decir. El formulario está ahí mismo.", forma: "globo", color: "cromo", icono: "..." },
    { id: "quietos", nivel: 1, nombre: "UY, QUIETOS", como: "Desactiva el movimiento del sitio.", texto: "Si no te mueves, no te ve.", pista: "Si tanto movimiento te marea, el semáforo lo para todo.", forma: "ojo", color: "cromo", icono: "||" },
    { id: "aplastar", nivel: 1, nombre: "NOOOOOO", como: "Aplasta una ratita.", texto: "¡LLAMEN A UNA AMBULANCIA!!!!!!", pista: "Pobrecitas... no las aplastes.", forma: "rata", color: "rojo", icono: "x1" },
    { id: "dj", nivel: 1, nombre: "TU NUEVO DJ DE CONFIANZA", como: "Llama al DJ.", texto: "¡DJ TOLOZA SINTONIZANDO EN VIVO!!!", pista: "DJ TOLOZA atiende llamadas en La cabina de Warén FM. Llámalo, no muerde.", forma: "casete", color: "cian", icono: "DJ" },
    { id: "zapping", nivel: 1, nombre: "ZAPPING", como: "Haz clic en «Tocata aleatoria» 5 veces.", texto: "Podría hacer esto todo el día.", pista: "Cinco veces seguidas yendo hacia donde sea y ya estás haciendo zapping.", forma: "pantalla", color: "cian", icono: "CH" },
    { id: "gamer", nivel: 1, nombre: "GAMER", como: "Encuentra un juego en la página", texto: "En eterno early access", pista: "En este sitio hay más de un juego escondido. El buscador y el pie de página saben dónde.", forma: "escudo", color: "acido", icono: "GA" },
    { id: "arrastre", nivel: 1, nombre: "ESTÁ VIVO!!!!!!", como: "Arrastra una ventanita por la pantalla.", texto: "Ahora vive donde tú quieras.", pista: "Las ventanitas no están clavadas: tómalas de la barra y llévatelas a pasear.", forma: "globo", color: "cian", icono: "<>" },
    { id: "cerrar3", nivel: 1, nombre: "NO GRACIAS", como: "Cierra 3 ventanitas.", texto: "vale compita", pista: "Las ventanitas se cierran con la X, con su botón o con Esc. Tres y ya eres alguien.", forma: "pantalla", color: "rojo", icono: "X" },
    { id: "estilo", nivel: 1, nombre: "OTRO CORTE", como: "Cambia el estilo del sitio en BM//OS.", texto: "Se ve distinto. Es la misma basura.", pista: "Arriba a la izquierda está BM//OS: ahí se cambian los colores.", forma: "pantalla", color: "acido", icono: "OS" },
    { id: "mouse", nivel: 1, nombre: "RATÓN NUEVO", como: "Cambia el mouse en BM//OS.", texto: "Cualquier ratón aqui.", pista: "En BM//OS hay una pestaña «Mouse» con catorce esquemas.", forma: "rata", color: "cromo", icono: "M" },
    { id: "visual", nivel: 1, nombre: "ESTIMULACIÓN", como: "Cambia el modo del visualizador de 66.6 EN VIVO 5 veces distintas.", texto: "Cada uno lo siente distinto", pista: "Debajo del visualizador de la radio en vivo hay veinticuatro modos.", forma: "ojo", color: "acido", icono: "~" },
    { id: "sintonia", nivel: 1, nombre: "TODO EL DÍA, TODOS LOS DÍAS!!!", como: "Sintoniza 66.6 EN VIVO.", texto: "QUERIDO AUDITOR, BIENVENIDO A LA 66.6 EN VIVO!!!!!!", pista: "La radio en vivo suena para todxs a la vez. Solo hay que sintonizarla.", forma: "parlante", color: "rojo", icono: "66" },
    { id: "tragamonedas", nivel: 1, nombre: "BASURETANO", como: "Tira la palanca de RANDOM.", texto: "Proximamente cobraremos por esto.", pista: "El botón RANDOM del pie es una tragamonedas. Tírale la palanca.", forma: "ticket", color: "oro", icono: "7" },
    { id: "camaleon1", nivel: 1, nombre: "LA RATA ES UN REPTIL", como: "Cambia de color al ratón 6 veces", texto: "Para ser mas exactos: un pulpo", pista: "La rata del inicio aprecia los cariños, sobre todo cuando son en abundancia.", forma: "escudo", color: "acido", icono: "LA" },
    { id: "semanal", nivel: 1, nombre: "DIRECTO DEL SEMANERO", como: "Escucha la rotación semanal", texto: "Mira como gira mira como gira ooooo.", pista: "En Warén FM rota una selección nueva cada semana. Dale play a uno de esos temas.", forma: "escudo", color: "acido", icono: "DI" },
    { id: "tipografia", nivel: 1, nombre: "GRANDE ADASME", como: "Descarga una tipografía de Laucha.", texto: "Te mando mis respetos.", pista: "En la Editorial hay tipografías para descargar, gratis.", forma: "copia", color: "acido", icono: "Aa" },
    { id: "avatar", nivel: 1, nombre: "BASURITA OFICIAL", como: "Ponle nombre y foto a tu memory card", texto: "Me enamoré de ti.", pista: "En la memory card, al lado de tu nombre, hay un cuadro para tu foto. Como en el computador del cyber.", forma: "escudo", color: "acido", icono: "☺" },
    { id: "etica", nivel: 1, nombre: "CLASES DE ÉTICA", como: "Revisa nuestra política de privacidad", texto: "Deberías hacerte el habito de leer estas cosas...", pista: "Hay una página donde explicamos qué guardamos de ti (casi nada). Está en el pie, por si alguien la lee.", forma: "escudo", color: "acido", icono: "CL" },
    { id: "coleccionista", nivel: 2, imagen: true, nombre: "CATADOR DEL UNDER", como: "Abre la ficha de 10 tocatas distintas.", texto: "Larga trayectoria.", pista: "Conozco a una rata que se sabe diez tocatas de memoria. Las leyó en el archivo, una por una.", forma: "afiche", color: "cian", icono: "10" },
    { id: "fichas20", nivel: 2, imagen: true, nombre: "CÓMO SALGO DE AQUÍ", como: "Abre la ficha de 20 tocatas distintas.", texto: "Hay más cosas en el sitio...", pista: "Veinte fichas leídas y todavía nadie sabe en qué tocata se cortó la luz.", forma: "afiche", color: "magenta", icono: "20" },
    { id: "sintonizadx", nivel: 2, imagen: true, nombre: "PI-RATA", como: "Escucha la señal filtrada de Warén FM.", texto: "Las oficiales salen caro.", pista: "La 66.6 se está filtrando por la frecuencia modulada. Nadie sabe quién subió esa demo.", forma: "casete", color: "acido", icono: "FM" },
    { id: "escenero", nivel: 2, imagen: true, nombre: "ESCENERO", como: "Mira 3 videos distintos en la videoteca.", texto: "Pero de buen gusto.", pista: "Con tres videos de la videoteca ya puedes decir que conoces la escena sin salir de la casa.", forma: "pantalla", color: "magenta", icono: "x3" },
    { id: "roguelike", nivel: 2, imagen: true, nombre: "ROGUELIKE", como: "Llega a la página de inicio de tres formas distintas.", texto: "Redundante pero funcional.", pista: "A la página de inicio se llega por más de un camino: por el menú, por el pie... y por alguno más.", forma: "puerta", color: "oro", icono: "x3" },
    { id: "huevo", nivel: 2, imagen: true, nombre: "ÉSTER EX", como: "Encuentra un huevo de cromo.", texto: "Para echarle al pan.", pista: "Hay huevos de cromo escondidos en el sitio. Brillan poquito, pero brillan.", forma: "huevo", color: "cromo", icono: "0" },
    { id: "noctambulx", nivel: 2, nombre: "NÓCTULO", como: "Visita el sitio en un horario indecente (entre las 00:00 y las 05:00).", texto: "A esta hora salen mobs.", pista: "Entre las doce y las cinco de la mañana es cuando llegan las buenas ideas.", forma: "luna", color: "cian", icono: "Zz" },
    { id: "habitue", nivel: 2, nombre: "LE BASURE HABITUÉL", como: "Visita el sitio en tres días distintos.", texto: "Mi casa, su casa.", pista: "Las ratas de verdad vuelven a su nido. Tres días distintos y ya eres de la casa.", forma: "corazon", color: "oro", icono: "♥" },
    { id: "obediencia", nivel: 2, nombre: "OBEDIENCIA", como: "Haz clic cuando te lo pidan.", texto: "Preguntas sobre el libre albedrío.", pista: "A veces un botón te pide algo. A veces conviene hacerle caso.", forma: "triangulo", color: "cian", icono: "OK?" },
    { id: "vroppet", nivel: 2, nombre: "EL CHACAL DE RODELILLO", como: "Metete a la ficha del vroppet", texto: "Adivina con que dibujó este logro.", pista: "El que dibuja estas medallas también tiene su ficha de artista. Búscalo por su apodo.", forma: "rombo", color: "cian", icono: "EL" },
    { id: "camaleon2", nivel: 2, nombre: "LA RATA ES UN CEFALÓPODO", como: "Cambia al ratón de color 66 veces.", texto: "¿Quién te lo dijo?", pista: "La rata del inicio aprecia los cariños, quizás demasiado... sesenta y seis colores.", forma: "rombo", color: "cian", icono: "LA" },
    { id: "gira", nivel: 2, nombre: "BASURA WORLD TOUR", como: "Recorre todos los mapas.", texto: "Hasta a tu living llegamos si queremos.", pista: "Una gira de verdad pasa por todas las zonas del mapa.", forma: "estrella", color: "acido", icono: "M7" },
    { id: "porteno", nivel: 2, nombre: "ESTE PUERTO ESCURRE CULTURA", como: "Abre la ficha de 15 artistas de la región de Valparaíso.", texto: "SANTIAGO, NUNCA TE HEMOS NECESITADO.", pista: "En esta región hay muchos artistas talentosos, y bastantes de ellos han pasado por aquí.", forma: "escudo", color: "acido", icono: "V" },
    { id: "pregunton", nivel: 2, nombre: "PREGUNTÓN", como: "abre todas las preguntas frecuentes de la ticketera", texto: "se andan cogiendo a los curiosos", pista: "La Ticketera tiene preguntas frecuentes. Ábrelas todas, una por una, como buen curioso.", forma: "rombo", color: "cian", icono: "PR" },
    { id: "sacrilegio", nivel: 2, nombre: "SACRILEGIO", como: "Hojea un fanzine de principio a fin.", texto: "Definitivamente se siente mejor en físico.", pista: "El fanzine de ejemplo se hojea hasta la última página, como los de papel.", forma: "afiche", color: "cian", icono: "1/8" },
    { id: "campeones", nivel: 2, nombre: "CIUDAD DE CAMPEONES", como: "Haz clic en el vagón (está en el mapa).", texto: "Calera querida, siempre en mi corazón.", pista: "Ese vagón nos vio nacer, allá en La Calera.", forma: "corazon", color: "rojo", icono: "LC" },
    { id: "guardar", nivel: 2, nombre: "CTRL + S", como: "Guarda tu memory card en un archivo .sav.", texto: "En caso de accidentes.", pista: "Las memory cards se pierden. Por eso existe el .sav: guárdalo en un lugar seguro.", forma: "copia", color: "cromo", icono: "S" },
    { id: "bestia", nivel: 2, nombre: "LA MARCA DE LA BESTIA", como: "Busca 666 en el buscador y hazle clic.", texto: "La rata es un ángel caído.", pista: "El número de la bestia te revelará un nuevo camino.", forma: "diablo", color: "rojo", icono: "6" },
    { id: "offline", nivel: 2, nombre: "NOOB", como: "Limpia 30 salas en una partida de NOISAAC.", texto: "Vibe-coded BasuraSlop.", pista: "Con treinta salas limpias, la cosa se empieza a poner seria.", forma: "pantalla", color: "acido", icono: "30" },
    { id: "magia", nivel: 2, nombre: "SHADOW WIZARD MONEY GANG", como: "Escucha la 66.6 EN VIVO en su reproductor externo", texto: "MAGIA NEGRA!!!!!!", pista: "La 66.6 EN VIVO se puede sacar a su propia ventanita y seguir sonando mientras navegas.", forma: "rombo", color: "cian", icono: "SH" },
    { id: "error", nivel: 2, nombre: "PARTIDA CORRUPTA", como: "Llega a una página rota.", texto: "01000011 01001000 01010101 01010000 01000001 01001100 01001111", pista: "Hay páginas que no existen, pero que igual se pueden alcanzar. Vete a saber tú cómo.", forma: "hex", color: "cromo", icono: "404" },
    { id: "pedido", nivel: 2, nombre: "LOGRO AL DENTE", como: "Pídele un logro al buscador.", texto: "¿Para servir o llevar?", pista: "Si te falta un logro, quizás solo tienes que pedirlo.", forma: "globo", color: "oro", icono: "?" },
    { id: "accidental", nivel: 2, nombre: "LUDOPATÍA", como: "Deja que RANDOM te lleve a 20 páginas.", texto: "Puedo parar cuando yo quiera!!! el tema es que no quiero.", pista: "El botón RANDOM del pie lleva a cualquier parte. Veinte viajes y ya eres de aquí.", forma: "estrella", color: "oro", icono: "13" },
    { id: "plagas", nivel: 2, nombre: "POSIBLES RASGOS SOCIÓPATAS", como: "Aplasta 16 ratitas.", texto: "Por motivos legales, medicos y morales, no podemos diagnosticarte.", pista: "Dieciséis ratitas aplastadas. Alguien las contó desde la cabina, con lágrimas en los ojos.", forma: "rata", color: "rojo", icono: "x16" },
    { id: "visuales7", nivel: 2, nombre: "SINESTESIA", como: "Usa todos los visualizadores de 66.6 EN VIVO.", texto: "Hermanito mio yo VEO la música.", pista: "Veinticuatro modos, de las barras al radar. Un buen VJ los usa todos.", forma: "pantalla", color: "acido", icono: "VJ" },
    { id: "reactivo", nivel: 2, nombre: "WEÓN REAL", como: "Pon la perilla del visualizador en «Real».", texto: "vo soi de verdad hno vo no soi dementira como los demás.", pista: "La perilla «Visual reactivo» tiene dos posiciones. La segunda escucha de verdad.", forma: "parlante", color: "cian", icono: "RL" },
    { id: "popups10", nivel: 2, nombre: "ADBLOCKER", como: "Cierra 10 ventanitas.", texto: "HDP TE VAMOS A BOMBARDEAR CON 50MIL POPUPS MÁS PREPÁRATE AQUI VIENEN.", pista: "Las ventanitas siguen llegando. Ciérralas: alguien lleva la cuenta.", forma: "pantalla", color: "cromo", icono: "10" },
    { id: "fichas30", nivel: 2, imagen: true, nombre: "YO SOY ARCHIVO", como: "Abre la ficha de 30 tocatas distintas.", texto: "MAMÁ, SOY ARCHIVO.", pista: "A la ficha número treinta, el archivo te empieza a leer a ti.", forma: "afiche", color: "oro", icono: "30" },
    { id: "milcaras", nivel: 2, nombre: "SKINWALKER", como: "Usa todas las imágenes de perfil.", texto: "Yapo decídete que tenemos que salir rápido.", pista: "Hay veintiocho imágenes de perfil. Una persona puede ser muchas.", forma: "corazon", color: "magenta", icono: "20" },
    { id: "nano5", nivel: 2, nombre: "GUATÓN AMARILLO", como: "Gana 10 microjuegos seguidos de BASURAWARE.", texto: "EN MOTO.", pista: "El botón BASURAWARE del pie abre microjuegos de cuatro segundos. Diez seguidos sin perder.", forma: "rayo", color: "acido", icono: "5" },
    { id: "colegas", nivel: 2, nombre: "RELACIONES LABORALES", como: "Abre la ficha de todos nuestros colegas", texto: "Relaciones sentimentales...?", pista: "En el inicio desfilan los logos de nuestros colegas. Abre la ficha de cada uno.", forma: "rombo", color: "cian", icono: "RE" },
    { id: "photomosh", nivel: 2, nombre: "EL TERROR DE LA RISO", como: "Genera un fanzine con cada uno de los tratamientos distintos.", texto: "Yapo telken te juro que esto si se puede imprimir asi tal cual no le cambiemos nada.", pista: "Haz tu fanzine tiene siete tratamientos para las imágenes. Pruébalos todos.", forma: "copia", color: "magenta", icono: "7" },
    { id: "impaciente", nivel: 2, nombre: "IMPACIENTE", como: "Sáltate la pantalla de arranque.", texto: "Ey, ey, más despacio cerebrito.", pista: "La pantalla de arranque se puede saltar. Para los que no tienen tiempo que perder.", forma: "rayo", color: "acido", icono: ">>" },
    { id: "compartir", nivel: 2, nombre: "BOCA A BOCA", como: "Haz click en \"compartir\".", texto: "Como un buen beso.", pista: "Cada tocata tiene un botón para compartirla. Que tu amigo que no fue sepa lo que se perdió.", forma: "globo", color: "acido", icono: "↗" },
    { id: "manager", nivel: 2, nombre: "MANAGER", como: "Abre la ficha de 30 artistas distintos.", texto: "Te pagamos con visibilidad.", pista: "Un buen mánager tiene al menos treinta clientes. Treinta, no veintinueve.", forma: "afiche", color: "oro", icono: "30" },
    { id: "locales", nivel: 2, nombre: "FISCALIZACIÓN", como: "Abre todos los locales del mapa.", texto: "Un poco de todo en el abanico de calidad.", pista: "Un buen caminante pasa por cada local, sin excepción.", forma: "puerta", color: "cromo", icono: "✓" },
    { id: "konami", nivel: 3, nombre: "CÓDIGO RATAMI", como: "↑ ↑ ↓ ↓ ← → ← → B A", texto: "Por supuesto que sí.", pista: "Arriba, arriba, abajo, abajo, izquierda, derecha, izquierda, derecha, B, A.", forma: "estrella", color: "magenta", icono: "BA" },
    { id: "fichas40", nivel: 3, imagen: true, nombre: "BASURA Y LOS MODERNOS", como: "Abre la ficha de 40 tocatas distintas.", texto: "¿Te gusta esto?", pista: "Cuarenta fichas... ¿quién tiene tanto tiempo? Alguien que ya va en la treinta y nueve.", forma: "afiche", color: "rojo", icono: "40" },
    { id: "copion", nivel: 3, nombre: "TE PILLÉ", como: "Copia un texto del sitio.", texto: "Recuerda citar la fuente.", pista: "Llévate un pedazo de texto del sitio. Copiar es gratis, pero citar la fuente es obligatorio.", forma: "copia", color: "cromo", icono: "C+V" },
    { id: "calera", nivel: 3, nombre: "SEÑORA YO SOY DEL ROJO DESDE LA CUNA", como: "Pon las coordenadas de calera en el buscador", texto: "Y VAMO A SALIR CAMPEONES NO TENGO DUDA, NINGUNA!!!!!!", pista: "El BM-SCAN de la esquina marca dónde estamos. Copia esas coordenadas en el buscador.", forma: "estrella", color: "rojo", icono: "SE" },
    { id: "huevos", nivel: 3, imagen: true, nombre: "HUEVÓN", como: "Encuentra todos los huevos de cromo.", texto: "Ostia, buenos huevos broder.", pista: "Los huevos de cromo son dieciséis, repartidos por todo el sitio. Alguien los contó.", forma: "huevo", color: "cromo", icono: "00" },
    { id: "tas", nivel: 3, nombre: "TAS ANY%", como: "Recorre las cuatro páginas del menú en menos de 5 segundos.", texto: "El rayo macuín.", pista: "Hay una rata que da la vuelta completa al menú en menos de cinco segundos. Inicio, Tocatas, Editorial, Radio... ¡ZAS!", forma: "rayo", color: "oro", icono: "5s" },
    { id: "newgrounds", nivel: 3, nombre: "ORIGINAL WEB USER", como: "Haz clic en un enlace que lleve a Newgrounds.", texto: "De aquí salieron leyendas.", pista: "Por ahí hay un enlace que lleva al sitio donde nació The Binding of Isaac.", forma: "hex", color: "oro", icono: "NG" },
    { id: "diablo", nivel: 3, nombre: "EL DIABLO EN LOS DETALLES", como: "Haz clic en la estrella que gira al revés.", texto: "No se le escapa ni una.", pista: "Por allá hay una estrella que no gira igual que las demás.", forma: "diablo", color: "rojo", icono: "666" },
    { id: "marisenal", nivel: 3, nombre: "LA RATASEÑAL", como: "Vuelve a la página en el momento justo.", texto: "Problemas de abandono aquí.", pista: "Si te vas un buen rato, este mundo te empieza a llamar de vuelta.", forma: "estrella", color: "magenta", icono: "!!" },
    { id: "profesional", nivel: 3, nombre: "THE INVENTOR OF COITAL RELATIONS", como: "encuentra al profesional", texto: "Tu no lo encuentras a el, el te encuentra a ti", pista: "Hay un profesional que no sale en ningún menú. Dicen que vive en su propia dirección.", forma: "estrella", color: "rojo", icono: "TH" },
    { id: "fichas50", nivel: 3, imagen: true, nombre: "ACTIVIDAD OPCIONAL", como: "Abre la ficha de 50 tocatas distintas.", texto: "Bastante tiempo invertido aquí.", pista: "Hay alguien escondido en el archivo que va en la ficha cincuenta y no piensa salir.", forma: "afiche", color: "acido", icono: "50" },
    { id: "offline2", nivel: 3, nombre: "PRO", como: "Limpia 60 salas en una partida de NOISAAC.", texto: "Official Basura Moment #37", pista: "Como mínimo sesenta salas, y ya estaremos hablando de un experto.", forma: "pantalla", color: "oro", icono: "60" },
    { id: "dj2", nivel: 3, nombre: "OYENTE FRECUENTE", como: "Llama al DJ 66 veces.", texto: "¡QUERIDO AUDITOR, LA PROGRAMACIÓN DE HOY ESTÁ DEDICADA A TI!!!", pista: "Los oyentes más fieles llaman a la cabina bien seguido. DJ TOLOZA los anota a todos.", forma: "casete", color: "magenta", icono: "x16" },
    { id: "jackpot", nivel: 3, nombre: "0% CUEA 100% HABILIDAD", como: "Saca un JACKPOT en el tragamonedas", texto: "El 99% de los apostadores se retira justo antes de sacar este logro.", pista: "La tragamonedas paga con tres ratas: no te lleva a ninguna parte, pero explota. Es pura suerte... o insistencia.", forma: "ticket", color: "oro", icono: "777" },
    { id: "mitad", nivel: 3, nombre: "TODO A MEDIAS", como: "Consigue el 50% de todos los logros", texto: "Tssss Ahora regalan logros...", pista: "La mitad de los logros. Ni más ni menos.", forma: "estrella", color: "rojo", icono: "TO" },
    { id: "popups50", nivel: 3, nombre: "TE ODIO MARCOS SUKERBERG", como: "Cierra 66 ventanitas.", texto: "ESTOY A PUNTO DE COMETER UNA LOCURA.", pista: "Sesenta y seis ventanitas cerradas. Nadie llega a tanto... ¿o sí?", forma: "pantalla", color: "rojo", icono: "50" },
    { id: "yuri", nivel: 3, nombre: "YURI TIME", como: "Visita la página de sello lardiza", texto: "Yo también tengo una página web... deberíamos besarnos.", pista: "Uno de nuestros colegas tiene página web propia. Pásate a visitarla desde su ficha.", forma: "estrella", color: "rojo", icono: "YU" },
    { id: "harshnoise", nivel: 3, nombre: "HARSH NOISE", como: "Mata a todos los jefes normales del noisaac almenos 1 vez", texto: "nuevo personaje desbloqueado", pista: "Cada jefe de NOISAAC tiene que caer al menos una vez. Todos menos el último, ese es otra historia.", forma: "estrella", color: "rojo", icono: "HA" },
    { id: "nano20", nivel: 3, nombre: "FLACO MORAO", como: "Gana 66 microjuegos seguidos de BASURAWARE.", texto: "EN EL PINBOL.", pista: "Sesenta y seis microjuegos seguidos en BASURAWARE, sin perder ni uno. Las manos tiemblan.", forma: "rayo", color: "oro", icono: "20" },
    { id: "dias7", nivel: 3, nombre: "UNO MÁS DE LA CASA", como: "Visita el sitio en 7 días distintos.", texto: "Su lugar designado en la mesa.", pista: "Siete días distintos visitando el sitio. Ya te conocen.", forma: "puerta", color: "cian", icono: "7" },
    { id: "warenfmfull", nivel: 3, proximamente: true, nombre: "ABSOLUTE WARÉN", como: "Descarga todas las transmisiones oficiales", texto: "DISFRUTALAS, NUNCA HAREMOS MÁS!!!!!!", pista: "Las transmisiones oficiales de Warén FM se van a poder bajar. Todas.", forma: "estrella", color: "rojo", icono: "AB" },
    { id: "enciclopedia", nivel: 3, nombre: "BASURICAN PSYCHO", como: "Abre la ficha de todxs lxs artistas.", texto: "Todos fichaos.", pista: "Todxs lxs artistas del archivo tienen ficha. Todxs.", forma: "afiche", color: "oro", icono: "ALL" },
    { id: "seisseis", nivel: 3, nombre: "CHOLGUAN HOUR", como: "Entra al sitio a las 6:06 (de la mañana o de la tarde).", texto: "Vayan a acostarse que a esta hora sale el Pablo.", pista: "Hay un minuto del día que casi es la marca de la bestia. Pasa dos veces al día.", forma: "diablo", color: "rojo", icono: "606" },
    { id: "feedback", nivel: 3, nombre: "CRÍTICA DESTRUCTIVA", como: "Mandanos feedback", texto: "Sugerencia: mátense", pista: "En el pie de página hay un buzón para decirnos lo que piensas. Sin filtro.", forma: "estrella", color: "rojo", icono: "CR" },
    { id: "oyente30", nivel: 3, nombre: "OYENTE PROFESIONAL", como: "Deja sonando 66.6 EN VIVO 30 minutos seguidos.", texto: "QUERIDOS AUDITORES ESTAMOS EN PRESENCIA DE UN WARÉN DE GUSTOS REFINADOS!!!!!!", pista: "Media hora con la radio en vivo sonando, sin apagarla.", forma: "parlante", color: "cian", icono: "30'" },
    { id: "imprenta5", nivel: 3, nombre: "IMPRENTA", como: "Genera 5 fanzines.", texto: "La fotocopiadora te ama.", pista: "Cinco fanzines hechos en Haz tu fanzine. Para repartir.", forma: "copia", color: "acido", icono: "x5" },
    { id: "fundidora", nivel: 3, nombre: "TROYANO SANS", como: "Descarga todas las tipografías.", texto: "Descomprimelas todas manito, CONFIÁ", pista: "Todas las tipografías de la Editorial. Todas.", forma: "afiche", color: "magenta", icono: "Aa" },
    { id: "entrada", nivel: 3, imagen: true, proximamente: true, nombre: "VERDADERO BASURA", como: "Ve a comprar una entrada en basuratickets.", texto: "¡Gracias por el apoyo!", pista: "La mejor forma de apañar es con entrada en mano, comprada en nuestra propia Ticketera.", forma: "ticket", color: "rojo", icono: "$" },
    { id: "plaga50", nivel: 3, nombre: "RUTA GENOCIDA", como: "Aplasta 50 ratitas.", texto: "En días como estos... niños como tu...", pista: "Cincuenta ratitas. Ya no es un accidente.", forma: "rata", color: "rojo", icono: "50" },
    { id: "maraton", nivel: 3, nombre: "MELÓMANO CINÉFILO", como: "Mira todos los videos de la videoteca.", texto: "El verdadero maestro de la 666", pista: "Treinta videos distintos. Trae cabritas.", forma: "pantalla", color: "rojo", icono: "VHS" },
    { id: "dias30", nivel: 3, nombre: "BASURA NOSTRA", como: "Visita el sitio en 30 días distintos.", texto: "Te vamos a empezar a cobrar el arriendo ya...", pista: "Treinta días distintos. Ya vives aquí.", forma: "puerta", color: "oro", icono: "30" },
    { id: "consumidor", nivel: 3, nombre: "DISTINGUIDO CONSUMIDOR", como: "Escucha la rotación semanal durante 6 semanas seguidas.", texto: "PRÓXIMA SEMANA: 4 TEMAS DEL JB", pista: "La rotación semanal cambia cada lunes. Escúchala seis semanas sin saltarte ninguna.", forma: "estrella", color: "rojo", icono: "DI" },
    { id: "fichastodas", nivel: 3, imagen: true, nombre: "UN RATÓN PARA ACABAR CON TODOS LOS RATONES", como: "Abre todas las fichas del archivo.", texto: "Me he convertido en Basura, el hacedor de tocatas.", pista: "El archivo tiene fondo: hay que abrir hasta la última ficha.", forma: "rata", color: "oro", icono: "★" },
    { id: "feriado", nivel: 3, nombre: "FELEZ NEVEDED", como: "Visita el sitio en una festividad", texto: "Me voy a quedar en la casa haciendo la dieta del caballo.", pista: "Hay días en que nadie debería estar navegando. Navidad, por ejemplo.", forma: "estrella", color: "oro", icono: "*" },
    { id: "aniversario", nivel: 3, nombre: "CUMPLECAÑOS", como: "Visita el sitio un 10 de febrero.", texto: "Dando la cacha desde tiempos inmemoriales", pista: "El 10 de febrero de 2023 emanó la Basura Moderna. Ven a soplar las velas.", forma: "corona", color: "rojo", icono: "10.2" },
    { id: "maximo", nivel: 3, proximamente: true, nombre: "BASURA MÁXIMA SUPREMA", como: "Anda a comprar entradas en 6 tocatas distintas", texto: "Nos ponemos de rodillas frente a ti. MUCHAS GRACIAS!!!!!!", pista: "Seis tocatas distintas con entrada comprada en la Ticketera de la casa. Eso es amor.", forma: "estrella", color: "rojo", icono: "BA" },
    { id: "secreto1", nivel: 5, nombre: "ARG", como: "Encuentra un código impreso.", texto: "El DJ quiere hablar contigo...", pista: "Hay frecuencias que solo existen en papel. Se escriben donde se busca.", forma: "casete", color: "magenta", icono: "#" },
    { id: "secreto2", nivel: 5, nombre: "TENEMOS QUE IR MÁS PROFUNDO", como: "Encuentra todos los códigos impresos.", texto: "CIGARRA6606", pista: "Seis frecuencias impresas... y ninguna repetida. Las ratas que las juntan todas acceden a algo aún más profundo.", forma: "ojo", color: "cromo", icono: "x6" },
    { id: "secreto3", nivel: 5, nombre: "NEW GAME+", como: "Formatea la memory card después de conseguir el platino.", texto: "Un verdadero GAMER.", pista: "Para empezar de nuevo, primero hay que terminarlo todo.", forma: "corona", color: "platino", icono: "+" },
    { id: "secreto4", nivel: 5, nombre: "WINGDINGS", como: "Encuentra un huevo en un espacio intermedio.", texto: "El hombre que habla en Gang Signs.", pista: "Había una vez un hombre... pero no recuerdo nada de él.", forma: "huevo", color: "magenta", icono: "?" },
    { id: "secreto5", nivel: 5, nombre: "CUARTA PARED", como: "Imprime la ficha de una tocata.", texto: "Interacciones ya consideradas.", pista: "Este archivo también existe en papel. Una ficha impresa nunca se pierde.", forma: "copia", color: "cromo", icono: "P" },
    { id: "secreto6", nivel: 5, nombre: "HACKER", como: "Vence a DAEMON, el último jefe de NOISAAC.", texto: "giveitem c118\nrepeat 50", pista: "Debajo de la cabina hay un proceso que nunca se apaga.", forma: "pantalla", color: "rojo", icono: "666" },
    { id: "secreto7", nivel: 5, nombre: "RUTA RARA", como: "Aplasta 666 ratitas.", texto: "Ella se hizo más fuerte.", pista: "Seiscientas sesenta y seis vidas inocentes. Ella se acuerda de todas.", forma: "rata", color: "magenta", icono: "666" },
    { id: "secreto8", nivel: 5, nombre: "NOCLIP", como: "LAT 66 LNG 666", texto: "La ubicación del objeto.", pista: "Al norte del norte, donde el mapa da la vuelta: 66 y 666.", forma: "estrella", color: "cian", icono: "?" },
    { id: "secreto9", nivel: 5, nombre: "ALQUIMIA RATÓNICA", como: "Haz clic en el logro de platino desbloqueado 66 veces.", texto: "BASURA DE AMATISTA", pista: "El platino se transmuta a fuerza de insistir. Toca y toca y toca...", forma: "corona", color: "magenta", icono: "66" },
    { id: "secreto11", nivel: 5, nombre: "SPAM", como: "Llama al DJ 666 veces.", texto: "HORA DE HACER UN TRATO MUY [[SPECIL]]", pista: "Llama, llama, llama... seiscientas sesenta y seis veces.", forma: "globo", color: "oro", icono: "$" },
    { id: "secreto13", nivel: 5, nombre: "DAÑO NEUROLÓGICO IRREVERSIBLE", como: "Escucha la 66.6 EN VIVO por 66 horas en total.", texto: "Un vehiculo de primeros auxilios se dirige hacia tu hogar.", pista: "Hay oyentes que dejan la 66.6 sonando días enteros. El cuerpo aguanta hasta las sesenta y seis horas.", forma: "corona", color: "magenta", icono: "DA" },
    { id: "secreto14", nivel: 5, nombre: "HORARIO DE CAMPEONES", como: "Visita el sitio de madrugada en 6 días distintos.", texto: "Novato... yo a esta hora almuerzo.", pista: "Seis madrugadas distintas, entre las tres y las seis. La hora en que almuerzan los de verdad.", forma: "corona", color: "magenta", icono: "HO" },
    { id: "secreto15", nivel: 5, nombre: "LA RATA ES UN CRÍPTIDO", como: "Cambia al ratón de color 666 veces.", texto: "ya si se entendió ya.", pista: "La rata del inicio cambia de color... seiscientas sesenta y seis veces. Ya, se entendió.", forma: "corona", color: "magenta", icono: "LA" },
    { id: "secreto16", nivel: 5, nombre: "PASTA BASURA", como: "Visita el sitio en 66 días distintos.", texto: "Pronta recuperación...", pista: "Sesenta y seis días distintos visitando el sitio. Esto ya no es un hábito.", forma: "corona", color: "magenta", icono: "PA" },
    { id: "platino", nivel: 4, nombre: "BASURA DE PLATINO", como: "Desbloquea todos los logros.", texto: "DEAD GOD!!!!!!", pista: "Dicen que quien junta todas las medallas se convierte en basura de platino.", forma: "corona", color: "platino", icono: "P" }
  ];
  const porId = id => LOGROS.find(l => l.id === id);
  // 13.9: imágenes de perfil de la memory card, como las de Windows XP (assets/drive/perfil, de la carpeta del colectivo)
  const PERFILES = ["rata", "gatos-espacio", "gatito", "uwu", "calavera", "alien", "gato-boca", "trollface", "epic-face", "dientes",
    "hipnosis", "tails", "gato-glitter", "pez", "dragon", "globo", "biopeligro", "sonrisa", "sin-gatos", "avatar-verde",
    "pinguino", "gato-flechas", "planta-pucho", "blingee", "rockero", "mundo-audifonos", "gato-v", "gato-amor"];  // 16.5: filas de 7
  // 14.1: nombre, cómo, frase y pista editables desde la pestaña «Logros» de la planilla (js/textos.js)
  for (const l of LOGROS) Object.assign(l, window.BM_TEXTOS?.logros?.[l.id]);
  const secreto = l => l.nivel === 5;
  // 15.4: los «proximamente» (todavía no se pueden conseguir) se ven en la memory card con su rótulo,
  // pero no cuentan para el total, el platino ni las pistas del DJ, hasta que se puedan conseguir.
  const CUENTAN = LOGROS.filter(l => !secreto(l) && !l.proximamente);

  // ------------------------------------------------------------------
  // 2. Memoria
  // ------------------------------------------------------------------
  const CLAVE = "bm-logros";
  const VACIO = () => ({ logros: {}, paginas: [], fichas: [], dias: [], visitas: {} });
  let estado = VACIO();
  try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") }; } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch {} };
  // 10.1: varias pestañas, una sola memory card. Cada pestaña guarda la memoria completa, así que si otra
  // pestaña (por ejemplo NOISAAC) la cambió, esta la vuelve a leer antes de seguir; si no,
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
  // 15.4: secreto15 y secreto16 ahora son LA RATA ES UN CRÍPTIDO y PASTA BASURA; los de antes (PROBLEM? y
  // FISSH, que salían de unas ventanitas) se fueron. Una sola vez, se borran si se ganaron antes.
  if (!estado.revision154) {
    delete estado.logros.secreto15;
    delete estado.logros.secreto16;
    estado.revision154 = 1;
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
    // 16.3: y su sticker rayado (solo una imagen PNG, de tamaño razonable) y su último logro
    const dibujo = datos.memoria.dibujo;
    if (typeof dibujo === "string" && dibujo.startsWith("data:image/png;base64,") && dibujo.length < 400000) estado.dibujo = dibujo;
    if (porId(datos.memoria.ultimo) && estado.logros[datos.memoria.ultimo]) estado.ultimo = datos.memoria.ultimo;
    agregarA("traspasos", fechaChile());
    guardar();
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
    estado.ultimo = id;  // 16.3: para la ventanita «último logro» de la memory card
    guardar();
    document.dispatchEvent(new CustomEvent("bm:desbloqueado", { detail: { id, secreto: secreto(logro) } }));  // 13.7: js/ventanitas.js
    cola.push(logro);
    siguienteAviso();
    pintarPanel();
    revisarPlatino();
  }
  function revisarPlatino() {
    // TODO A MEDIAS: la mitad de los que cuentan
    if (CUENTAN.filter(l => estado.logros[l.id]).length >= Math.ceil(CUENTAN.length / 2)) desbloquear("mitad");
    if (!estado.logros.platino && CUENTAN.every(l => l.id === "platino" || estado.logros[l.id])) desbloquear("platino");
  }
  document.addEventListener("bm:logro", e => desbloquear(e.detail?.id));
  document.addEventListener("bm:anotar", e => {
    if (!e.detail?.lista) return;
    agregarA(e.detail.lista, e.detail.valor);
    if (e.detail.lista === "frecuencias") revisarFrecuencias();
    if (e.detail.lista === "salasSinSenal") revisarSinSenal();
    // HACKER: vencer a DAEMON, el último jefe de NOISAAC (15.2; antes, la pieza 666)
    if (e.detail.lista === "noisac" && e.detail.valor === "hackeado") desbloquear("secreto6");
    // HARSH NOISE (15.4): todos los jefes de NOISAAC menos DAEMON vencidos alguna vez (js/noisaac/juego.js)
    if (e.detail.lista === "noisac" && e.detail.valor === "jefes") desbloquear("harshnoise");
  });
  // ARG / TENEMOS QUE IR MÁS PROFUNDO: frecuencias impresas encontradas (son 6, ver herramientas/frecuencias.mjs).
  function revisarFrecuencias() {
    const encontradas = (estado.frecuencias || []).length;
    if (encontradas >= 1) desbloquear("secreto1");
    if (encontradas >= 6) desbloquear("secreto2");
  }
  // NOOB / PRO: más salas limpias en una partida de NOISAAC (js/noisaac/juego.js; antes, Sin señal).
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
      // NOISAAC (9.11; antes «The Bolsing of Noisac»): escribiendo su nombre se abre el juego
      if (t === "basuraware" || t === "nanojuego" || t === "microjuegos") lista.push({ titulo: "BASURAWARE", detalle: "Jugar en una ventana aparte", accion: () => abrirJuego("basuraware") });
      if (t === "noisaac" || t === "noisac" || t === "the bolsing of noisac") lista.push({ titulo: "NOISAAC", detalle: "Jugar en una ventana aparte", accion: () => document.dispatchEvent(new CustomEvent("bm:noisac")) });
      // Sin señal (10.1): el juego de cuando se corta internet, también a pedido
      if (t === "sin senal") lista.push({ titulo: "sin_señal.exe", detalle: "Jugar", accion: () => document.dispatchEvent(new CustomEvent("bm:sin-senal")) });
      // SEÑORA YO SOY DEL ROJO DESDE LA CUNA (15.4): las coordenadas de La Calera, como las del BM-SCAN o en decimales
      const crudo = String(texto).toLowerCase().replace(/\s+/g, "");
      if (/^-?32\D{1,3}47\D{0,4}(s|sur)?,?-?71\D{1,3}12\D{0,4}(o|w|oeste)?$/.test(crudo) || /^-32[.,]7[6-9]\d*,-71[.,][12]\d*$/.test(crudo))
        lista.push({ titulo: "LA CALERA", detalle: "Ciudad de campeones", accion: () => desbloquear("calera") });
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
      contador.querySelector(".contador-barra").dataset.porcentaje = Math.floor(hechos / total * 100) + " %";  // 16.3: progreso general
    }
    pintarUltimo();
    // 13.9: una «ventana» por color (verdes, azules, rojos y, si ya hay alguno, secretos), de 36 medallas
    // en 3 filas de 12, que se pasan con flechas. El platino queda siempre abajo, fuera de las ventanas.
    const item = logro => {
      const hecho = estado.logros[logro.id];
      const li = nodo("li", "logro nivel-" + logro.nivel + (hecho ? " hecho" : "") + (logro.proximamente && !hecho ? " proximamente" : ""));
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
      } else if (logro.proximamente) {
        boton.setAttribute("aria-label", "Logro próximamente");
        info.append(nodo("strong", "", "???"), nodo("small", "logro-ayuda", "PRÓXIMAMENTE"));
        li.append(decorativo(nodo("span", "logro-pronto", "PRÓXIMAMENTE")));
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
    // 16.0: en la memory card, un nodo por color: un cuadrito por logro, prendido si ya lo tienes. Al tocarlo
    // se abre la ventana .SAV de ese color con sus medallas (en cascada; se mueven, se minimizan y se cierran).
    // Los secretos no dicen cuántos son: su nodo sale con el primero y solo tiene los conseguidos.
    const hayPorVer = LOGROS.some(l => secreto(l) && estado.logros[l.id]);
    const tandas = NIVELES_PANEL.filter(([nivel]) => nivel !== 5 || hayPorVer);
    const nodos = nodo("div", "logros-nodos");
    const grillaDe = nivel => {
      const grilla = nodo("ul", "logros-grilla");
      LOGROS.filter(l => l.nivel === nivel && (nivel !== 5 || estado.logros[l.id])).forEach(l => grilla.append(item(l)));
      return grilla;
    };
    const cuentaDe = nivel => {
      const propios = LOGROS.filter(l => l.nivel === nivel);
      return [propios.filter(l => estado.logros[l.id]).length, propios.filter(l => !l.proximamente).length];
    };
    tandas.forEach(([nivel, color, nombre, dificultad]) => {
      const [hechos, cuentan] = cuentaDe(nivel);
      const b = Object.assign(nodo("button", "logros-nodo nodo-" + color), { type: "button" });
      b.setAttribute("aria-label", "Logros de " + dificultad + (nivel === 5 ? "" : ": " + hechos + " de " + cuentan) + ". Abrir su ventana");
      b.dataset.sonidoPropio = "";
      const celdas = nodo("span", "logros-nodo-celdas");
      celdas.setAttribute("aria-hidden", "true");
      LOGROS.filter(l => l.nivel === nivel && (nivel !== 5 || estado.logros[l.id]))
        .forEach(l => celdas.append(nodo("i", estado.logros[l.id] ? "prendido" : l.proximamente ? "pronto" : "")));
      // 16.2: el nodo es un chip de memoria: luces que se prenden, patitas y su rótulo abajo
      b.append(celdas, Object.assign(nodo("span", "logros-nodo-rotulo", nombre + (nivel === 5 ? "" : " " + hechos + "/" + cuentan)), { ariaHidden: "true" }));
      b.addEventListener("click", () => abrirVentanaNivel(nivel, color, nombre, dificultad));
      nodos.append(b);
      // Si su ventana está abierta, se pone al día sin moverla
      const abierta = ventanasNivel.get(nivel);
      if (abierta?.isConnected) {
        abierta.querySelector(".logros-grilla").replaceWith(grillaDe(nivel));
        const cuenta = abierta.querySelector(".logros-slide-cuenta");
        if (cuenta) cuenta.textContent = hechos + " / " + cuentan;
      }
    });
    grillaPanel = grillaDe;
    cuentaPanel = cuentaDe;
    const platino = nodo("ul", "logros-platino");
    platino.append(item(porId("platino")));
    lista.replaceChildren(nodos);
    // El platino va en la franja roja de la tarjeta (sin tarjeta, debajo de los nodos)
    const banda = lista.closest(".tarjeta-sd")?.querySelector(".sd-banda");
    banda?.querySelector(".logros-platino")?.remove();
    if (banda) banda.prepend(platino); else lista.append(platino);
  }
  // 1 verde · 2 azul · 3 rojo · 5 morado (secretos).
  // 14.1: en pantalla, rótulos crípticos (DF, DM, DD, DS); el lector de pantalla oye la dificultad.
  const NIVELES_PANEL = [[1, "verde", "DF", "dificultad fácil"], [2, "azul", "DM", "dificultad media"], [3, "rojo", "DD", "dificultad difícil"], [5, "morado", "DS", "dificultad secreta"]];
  // Dónde se abre cada ventana, como en una cascada: [x, y] en px desde la esquina de la memory card
  const LUGAR_VENTANA = { 1: [300, -90], 2: [550, 14], 3: [855, 142], 5: [515, 266] };
  const ANCHO_NIVEL = 900;  // 16.5: más grandes, para que se vean bien las medallas (también en css/componentes/logros.css)
  const ventanasNivel = new Map();
  let grillaPanel = () => nodo("ul"), cuentaPanel = () => [0, 0];
  function abrirVentanaNivel(nivel, color, nombre, dificultad) {
    const abierta = ventanasNivel.get(nivel);
    if (abierta?.isConnected) { abierta.restaurar(); return; }
    const padre = document.querySelector("#panel-logros .ventanas-logros");
    if (!padre) return;
    const [hechos, cuentan] = cuentaPanel(nivel);
    const ancho = padre.clientWidth, [x, y] = LUGAR_VENTANA[nivel];
    // En pantallas angostas van bajo la tarjeta, para no tapar los nodos
    const angosto = ancho < 900, sd = padre.parentElement.querySelector(".tarjeta-sd");
    const debajo = angosto && sd ? sd.offsetTop + sd.offsetHeight + 12 : 0;
    const ventana = ventanaMovil({ titulo: "LOGROS_" + nombre + ".SAV", clase: "ventana-nivel slide-" + color, contenido: [grillaPanel(nivel)], padre,
      x: angosto ? 0 : Math.max(0, Math.min(x, ancho - ANCHO_NIVEL)), y: angosto ? debajo + [1, 2, 3, 5].indexOf(nivel) * 40 : y });
    ventana.setAttribute("aria-label", "Logros de " + dificultad);
    if (nivel !== 5) ventana.querySelector(".ventanita-barra > span").after(nodo("span", "logros-slide-cuenta", hechos + " / " + cuentan));
    ventanasNivel.set(nivel, ventana);
    window.sonidoEfecto?.("blip", { volumen: .3 });
    ventana.querySelector(".ventanita-barra").focus({ preventScroll: true });
  }

  // 16.5: en las ventanas de nivel la pista sale flotando sobre todo, sin quedar cortada por su ventana.
  // Es una copia solo para la vista: el lector de pantalla sigue leyendo la original (aria-describedby).
  const ESCRITORIO = matchMedia("(min-width: 761px)");
  let flotante = null, pistaDe = null;
  const soltarPista = () => { flotante?.remove(); flotante = pistaDe = null; };
  const mostrarPista = li => {
    if (li === pistaDe) return;
    soltarPista();
    const info = li.querySelector(".logro-info");
    if (!ESCRITORIO.matches || !info) return;
    pistaDe = li;
    flotante = nodo("div", "logro logro-flotante" + (li.classList.contains("hecho") ? " hecho" : ""));
    flotante.setAttribute("aria-hidden", "true");
    const copia = info.cloneNode(true);
    copia.removeAttribute("id");
    copia.removeAttribute("role");
    flotante.append(copia);
    document.body.append(flotante);
    const m = li.getBoundingClientRect(), w = flotante.offsetWidth, h = flotante.offsetHeight, arriba = m.top - h - 6;
    flotante.style.left = Math.max(8, Math.min(m.left + m.width / 2 - w / 2, innerWidth - w - 8)) + "px";
    flotante.style.top = (arriba >= 8 ? arriba : m.bottom + 6) + "px";
  };
  const pistaPara = e => { const li = e.target.closest?.(".ventana-nivel .logro"); if (li) mostrarPista(li); else soltarPista(); };
  document.addEventListener("pointerover", pistaPara);
  document.addEventListener("focusin", pistaPara);
  document.addEventListener("click", soltarPista);
  document.addEventListener("scroll", soltarPista, { passive: true, capture: true });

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
    // 15.4: arriba, el nombre y la frase (si está desbloqueado; si no, «???» o «PRÓXIMAMENTE»)
    const logro = porId(item.dataset.logro), hecho = logro && estado.logros[logro.id];
    const cabeza = nodo("div", "medalla-grande-titulo");
    cabeza.append(nodo("strong", "", hecho ? logro.nombre : "???"));
    if (hecho) cabeza.append(nodo("em", "", logro.texto));
    else if (logro?.proximamente) cabeza.append(nodo("em", "", "PRÓXIMAMENTE"));
    figura.append(cabeza, dibujo, credito);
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
    const boton = e.target.closest?.("#panel-logros .logro-medalla");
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

  // 16.3: el último logro conseguido (los de antes de la 16.3 no guardaban cuál: el de fecha más nueva)
  function ultimoLogro() {
    if (porId(estado.ultimo) && estado.logros[estado.ultimo]) return porId(estado.ultimo);
    return LOGROS.reduce((mejor, l) => (estado.logros[l.id] && (!mejor || estado.logros[l.id] >= estado.logros[mejor.id]) ? l : mejor), null);
  }
  function pintarUltimo() {
    const cuerpo = document.querySelector(".ultimo-logro-cuerpo");
    if (!cuerpo) return;
    const logro = ultimoLogro();
    if (!logro) { cuerpo.replaceChildren(nodo("p", "ultimo-logro-vacio", "Todavía no tienes logros. Date una vuelta por el sitio.")); return; }
    const dibujo = nodo("div", "ultimo-logro-medalla logro nivel-" + logro.nivel + " hecho");
    dibujo.innerHTML = medalla(logro, true);
    const info = nodo("div", "ultimo-logro-info");
    info.append(nodo("small", "", "Último logro desbloqueado"), nodo("strong", "", logro.nombre), nodo("em", "", logro.texto),
      nodo("span", "", logro.como), nodo("small", "", estado.logros[logro.id].split("-").reverse().join("/")));
    cuerpo.replaceChildren(dibujo, info);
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
      // 16.4: el nombre reemplaza a MEMORYCARD en la tarjeta, entre [[ ]]; la letra se achica si es largo
      const rotulo = "[[" + (estado.nombre || "MEMORYCARD") + "]]";
      botonNombre.firstElementChild.textContent = rotulo;
      botonNombre.style.setProperty("--largo", rotulo.length);
      botonNombre.setAttribute("aria-label", estado.nombre ? "Memory card de " + estado.nombre + ". Cambiar el nombre" : "Ponerle nombre a tu memory card");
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
          if (nombre && estado.perfil) desbloquear("avatar");  // BASURITA OFICIAL (15.4): nombre y foto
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
    // 16.3: el sticker «Hola, mi nombre es» se raya manteniendo el clic y arrastrando, encima de todo el sticker
    // (el lienzo lo cubre entero y nada sale de sus bordes; 16.4: solo dibujo, el nombre va en la tarjeta).
    // El dibujo se guarda en la memory card (y viaja en el .sav).
    const etiqueta = panel.querySelector(".etiqueta-nombre"), lienzoDibujo = panel.querySelector(".etiqueta-dibujo");
    const borrarDibujo = panel.querySelector(".etiqueta-borrar");
    const pintarDibujo = () => {
      if (!lienzoDibujo) return;
      const ctx = lienzoDibujo.getContext("2d");
      ctx.clearRect(0, 0, lienzoDibujo.width, lienzoDibujo.height);
      if (borrarDibujo) borrarDibujo.hidden = !estado.dibujo;
      if (!estado.dibujo) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, lienzoDibujo.width, lienzoDibujo.height);
      img.src = estado.dibujo;
    };
    if (etiqueta && lienzoDibujo) {
      const ctx = lienzoDibujo.getContext("2d");
      const punto = e => [e.offsetX / lienzoDibujo.clientWidth * lienzoDibujo.width, e.offsetY / lienzoDibujo.clientHeight * lienzoDibujo.height];
      let previo = null, rayo = false;
      lienzoDibujo.addEventListener("pointerdown", e => {
        if (e.button) return;
        lienzoDibujo.setPointerCapture(e.pointerId);
        previo = punto(e); rayo = false;
      });
      lienzoDibujo.addEventListener("pointermove", e => {
        if (!previo) return;
        rayo = true;
        const ahora = punto(e);
        Object.assign(ctx, { strokeStyle: "#111", lineWidth: 7, lineCap: "round", lineJoin: "round" });
        ctx.beginPath(); ctx.moveTo(...previo); ctx.lineTo(...ahora); ctx.stroke();
        previo = ahora;
      });
      const soltar = () => {
        if (!previo) return;
        previo = null;
        if (!rayo) return;
        estado.dibujo = lienzoDibujo.toDataURL("image/png");
        guardar();
        if (borrarDibujo) borrarDibujo.hidden = false;
      };
      lienzoDibujo.addEventListener("pointerup", soltar);
      lienzoDibujo.addEventListener("pointercancel", soltar);
      borrarDibujo?.addEventListener("click", () => { delete estado.dibujo; guardar(); pintarDibujo(); });
      pintarDibujo();
    }
    // Imagen de perfil (13.9): un cuadro como el de las cuentas de Windows XP; al tocarlo se abre la grilla
    const botonPerfil = panel.querySelector(".perfil-partida");
    const pintarPerfil = () => {
      if (!botonPerfil) return;
      const ruta = window.BM_LOGROS.perfil();
      botonPerfil.querySelector("img").src = ruta || "assets/drive/perfil/rata.webp";
      botonPerfil.classList.toggle("sin-elegir", !ruta);
    };
    // 16.2: el selector se abre en una ventana que se arrastra, se minimiza y se cierra (cambiar_imagen.exe)
    let ventanaPerfil = null;
    const cerrarPerfil = () => { ventanaPerfil?.remove(); ventanaPerfil = null; botonPerfil.setAttribute("aria-expanded", "false"); };
    botonPerfil?.addEventListener("click", () => {
      if (ventanaPerfil?.isConnected) { ventanaPerfil.restaurar(); return; }  // 17.1: solo su ✕ la cierra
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
          // 17.1: la ventana queda abierta para probar otras; se cierra solo con su ✕
          grilla.querySelectorAll(".perfil-opcion").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
        });
        grilla.append(b);
      }
      // Junto a la foto: a su izquierda si cabe, si no debajo
      const padre = panel.querySelector(".ventanas-logros") || panel;
      const caja = padre.getBoundingClientRect(), foto = botonPerfil.getBoundingClientRect();
      const ancho = Math.min(480, caja.width);
      const x = foto.left - caja.left - ancho - 16 >= 0 ? foto.left - caja.left - ancho - 16 : Math.max(0, Math.min(foto.left - caja.left, caja.width - ancho));
      const y = foto.left - caja.left - ancho - 16 >= 0 ? foto.top - caja.top : foto.bottom - caja.top + 12;
      ventanaPerfil = ventanaMovil({ titulo: "cambiar_imagen.exe", clase: "ventana-perfiles", contenido: [grilla], padre, x: Math.round(x), y: Math.round(y), alCerrar: cerrarPerfil });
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
      try { await importarSav(archivo); pintarNombre(); pintarPerfil(); pintarDibujo(); avisar("Memoria cargada. Se sumó a lo que ya tenías en este navegador."); }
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
      guardar(); pintarPanel(); pintarNombre(); pintarPerfil(); pintarDibujo();
      armado = false; borrar.textContent = "Formatear";
      avisar("Memory card formateada.");
      if (teniaPlatino) desbloquear("secreto3");
    });
    pintarPanel();
    alCambiarEnOtraPestana.add(() => { pintarPanel(); pintarNombre(); pintarPerfil(); pintarDibujo(); });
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
    if (t.closest('a[href*="newgrounds.com"]')) desbloquear("newgrounds");
    const red = t.closest(".contacto-enlace");
    if (red && !red.href.startsWith("mailto:")) desbloquear("contacto");
    if (t.closest(".boton-sin-rastreo")) desbloquear("rastreame");
    const sonido = t.closest(".boton-sonido:not(.boton-movimiento)");
    if (sonido && sonido.getAttribute("aria-pressed") === "false") desbloquear("sigilo");
    if (t.closest(".boton-compartir")) desbloquear("compartir");
    if (t.closest("#habla-contenido a[href*='docs.google'], #habla-contenido .habla-intro a")) desbloquear("habla");
    if (t.closest(".boton-calendario")) desbloquear("calendario");  // RECORDÁ (15.4)
    if (t.closest('.ficha-colega a[href*="lardiza.cl"]')) desbloquear("yuri");  // YURI TIME (15.4)
  });
  document.addEventListener("play", e => { if (e.target.closest?.("#radio-equipo")) desbloquear("sintonizadx"); }, true);
  // Videos: en la fase de captura, porque el botón del video se reemplaza por el reproductor al hacer clic.
  document.addEventListener("click", e => {
    const video = e.target.closest?.(".video-portada");
    if (!video) return;
    if (video.closest("#xm")) desbloquear("pirata");
    if (video.closest("#videoteca") && video.dataset.video && agregarA("videos", video.dataset.video) >= 3) desbloquear("escenero");
  }, true);
  // CRÍTICA DESTRUCTIVA (15.4): mandar el formulario de feedback (solo se manda si está bien llenado)
  document.addEventListener("submit", e => { if (e.target.id === "form-feedback") desbloquear("feedback"); }, true);
  // PREGUNTÓN (15.4): abrir todas las preguntas frecuentes de la Ticketera
  document.addEventListener("toggle", e => {
    if (!e.target.open || !e.target.closest?.(".dudas-ticketera")) return;
    const todas = document.querySelectorAll(".dudas-ticketera details");
    if (agregarA("dudas", e.target.querySelector("summary")?.textContent || "") >= todas.length) desbloquear("pregunton");
  }, true);
  document.addEventListener("copy", () => { if (String(getSelection()).trim().length >= 3) desbloquear("copion"); });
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
    if (estado.llamadas >= 66) desbloquear("dj2");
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
      const porRegion = new Map((datos.artistas || []).map(a => [a.id, a.region]));
      if (agregarA("artistas", id) >= 30) desbloquear("manager");
      if (id === "vicente-vroppet-bravo") desbloquear("vroppet");  // EL CHACAL DE RODELILLO (15.4)
      // BASURICAN PSYCHO: todas las fichas de artistas
      if (estado.artistas.filter(a => porRegion.has(a)).length >= (datos.artistas || []).length) desbloquear("enciclopedia");
      // ESTE PUERTO ESCURRE CULTURA: 15 fichas distintas de artistas de la región de Valparaíso
      if (estado.artistas.filter(a => porRegion.get(a) === "Región de Valparaíso").length >= 15) desbloquear("porteno");
    }
  }).catch(() => {});

  // 13.9: lo que hacen las otras partes del sitio, con una sola señal:
  //   document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que, valor, total } }))
  // Con «valor» se cuentan valores distintos (estilos probados, salas de chat); sin él, veces (ventanitas
  // cerradas). Cada meta es [cuántos, logro]; «todos» es el «total» que manda quien avisa.
  const METAS = {
    cerradas: [[3, "cerrar3"], [10, "popups10"], [66, "popups50"]],
    arrastres: [[1, "arrastre"]],
    visuales: [[5, "visual"], ["todos", "visuales7"]],
    colegas: [["todos", "colegas"]],  // 15.4: RELACIONES LABORALES
    compras: [[1, "entrada"], [6, "maximo"]],  // 15.4: solo la compra en la Ticketera de la casa (js/ticketera.js)
    tratamientos: [["todos", "photomosh"]],
    publicaciones: [[3, "bibliofilx"]],
    tipografias: [[1, "tipografia"], ["todos", "fundidora"]],
    perfiles: [["todos", "milcaras"]],
    tiradas: [[1, "tragamonedas"]],
    random: [[20, "accidental"]]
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
  // 15.4: DIRECTO DEL SEMANERO (play en la rotación semanal) y DISTINGUIDO CONSUMIDOR (6 semanas seguidas,
  // contadas por el lunes de cada semana, hora de Chile)
  document.addEventListener("bm:rotacion", () => {
    desbloquear("semanal");
    const [a, m, d] = hoy.split("-").map(Number), dia = new Date(Date.UTC(a, m - 1, d));
    dia.setUTCDate(dia.getUTCDate() - (dia.getUTCDay() + 6) % 7);
    agregarA("semanasRotacion", dia.toISOString().slice(0, 10));
    const lunes = new Set(estado.semanasRotacion);
    if (estado.semanasRotacion.some(l => [1, 2, 3, 4, 5].every(k => lunes.has(new Date(Date.parse(l) + k * 7 * 864e5).toISOString().slice(0, 10))))) desbloquear("consumidor");
  });
  // DAÑO NEUROLÓGICO IRREVERSIBLE (15.4): 66 horas en total con 66.6 EN VIVO sonando (js/radio.js avisa cada minuto)
  document.addEventListener("bm:minuto-en-vivo", () => {
    estado.minutosEnVivo = (estado.minutosEnVivo || 0) + 1;
    guardar();
    if (estado.minutosEnVivo >= 66 * 60) desbloquear("secreto13");
  });
  document.addEventListener("bm:fanzine", () => {
    estado.fanzines = (estado.fanzines || 0) + 1;
    guardar();
    if (estado.fanzines >= 5) desbloquear("imprenta5");
  });
  document.addEventListener("click", e => {
    const descarga = e.target.closest?.(".caja-tipografia a[download], .caja-tipografia .bajar-tipografia");
    if (descarga) document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que: "tipografias", valor: descarga.getAttribute("href"), total: document.querySelectorAll(".caja-tipografia").length } }));
    const video = e.target.closest?.("#videoteca .video-portada");
    const totalVideos = new Set([...document.querySelectorAll("#videoteca .video-portada")].map(v => v.dataset.video)).size;
    if (video?.dataset.video && agregarA("videos", video.dataset.video) >= totalVideos) desbloquear("maraton");  // 15.4: todos
  }, true);
  setTimeout(() => {
    const [, mes, dia] = hoy.split("-");
    if (estado.dias.length >= 7) desbloquear("dias7");
    if (estado.dias.length >= 30) desbloquear("dias30");
    if ((mes === "12" && (dia === "24" || dia === "25" || dia === "31")) || (mes === "01" && dia === "01")) desbloquear("feriado");
    if (mes === "02" && dia === "10") desbloquear("aniversario");
    if (estado.dias.length >= 66) desbloquear("secreto16");  // PASTA BASURA (15.4)
    if (hora >= 3 && hora < 6 && agregarA("madrugadas36", hoy) >= 6) desbloquear("secreto14");  // HORARIO DE CAMPEONES (15.4)
    if (document.body.classList.contains("pagina-privacidad")) desbloquear("etica");  // CLASES DE ÉTICA (15.4)
    if (document.body.classList.contains("pagina-juego")) desbloquear("gamer");  // GAMER (15.4)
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
    const enlaceInicio = e.target.closest?.('a[href="./"], a[href="./#inicio"], a[href="/"]');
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
    // 17.0: diez colores saturados y propios de cada estilo (ninguno se repite entre estilos); el primero es
    // el del estilo y se pone apenas se elige
    const COLORES_RATA = {
      basura: ["#ff372f", "#d6001c", "#ff1f6b", "#ff5a1f", "#a8002a", "#c6ff1a", "#ff9100", "#ff0048", "#e4ff3a", "#ff3c00"],
      aero: ["#2fb4ff", "#00d4ff", "#3ddc84", "#7ae300", "#00b3a4", "#0a84ff", "#59f0c8", "#1fd655", "#4fc3f7", "#00e0b0"],
      mate: ["#33ff33", "#ffb000", "#00ffcc", "#66ff00", "#ff6600", "#00ff66", "#ccff00", "#ff9933", "#00e5a0", "#b6ff6b"],
      w2k: ["#0000ff", "#ff0000", "#00ff00", "#ffff00", "#ff00ff", "#00ffff", "#0000aa", "#aa00aa", "#00aa00", "#ff5555"],
      calico: ["#ff4fa3", "#f72585", "#c77dff", "#ff6fb5", "#4cc9f0", "#b5179e", "#9d4edd", "#ff5d8f", "#ff85e4", "#7b2cbf"],
      acido: ["#b4f01a", "#39ff14", "#e6ff00", "#00ff9f", "#ff36d8", "#76ff03", "#00ffd5", "#ff00a8", "#d4ff00", "#5dff2a"],
      oro: ["#ffb300", "#ffd700", "#ff8f00", "#ffc800", "#ff6f00", "#3ef3ff", "#e0115f", "#00c26b", "#a34dff", "#1f5bff"],
      sinte: ["#b14cff", "#ff2bd6", "#2bfdff", "#ff6ec7", "#7b2bff", "#ff9e00", "#ff0055", "#d500f9", "#ffe600", "#00a8ff"],
      abisal: ["#19d3c5", "#00e5ff", "#1de9b6", "#2979ff", "#ff7ad9", "#651fff", "#00b8d4", "#7cffcb", "#ff4fd8", "#18a0ff"],
      carton: ["#ff8c1a", "#ff3d00", "#ffd000", "#e65100", "#2962ff", "#00c853", "#d50000", "#ffab00", "#c2185b", "#0097a7"],
      fotocopia: ["#f2ff2e", "#ff2e9a", "#29f0ff", "#39ff88", "#ff6a00", "#b400ff", "#ff1744", "#3d7bff", "#00e676", "#ffd600"]
    };
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const listaRata = () => COLORES_RATA[document.documentElement.dataset.paleta] || COLORES_RATA.basura;
    const tenir = color => {
      const [r, g, b] = rgb(color);
      // Salida = gris de entrada (canal G) + (R − G) × color: el rojo puro pasa a ser el color, los grises no cambian.
      matriz.setAttribute("values", `${r} ${1 - r} 0 0 0  ${g} ${1 - g} 0 0 0  ${b} ${1 - b} 0 0 0  0 0 0 1 0`);
      rata.parentElement.style.filter = "url(#tinte-rata)";  // en el contenedor: la imagen ya anima su propio filtro
    };
    let vuelta = 0;
    tenir(listaRata()[0]);
    new MutationObserver(() => { vuelta = 0; tenir(listaRata()[0]); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-paleta"] });
    rata.classList.add("rata-tocable");
    rata.addEventListener("click", () => {
      const lista = listaRata();
      vuelta++;
      tenir(lista[vuelta % lista.length]);
      sonar([300 + (vuelta % 30) * 12, 500 + (vuelta % 30) * 12], "triangle", .05);
      estado.colores = (estado.colores || 0) + 1;
      guardar();
      // LA RATA ES UN REPTIL / CEFALÓPODO / CRÍPTIDO (15.4)
      [[6, "camaleon1"], [66, "camaleon2"], [666, "secreto15"]].forEach(([n, id]) => { if (estado.colores >= n) desbloquear(id); });
    });
  }

  // ÉSTER EX / VERDADERO HUEVÓN: doce huevos de cromo, cada uno en un lugar distinto.
  // Uno en cada página del menú, uno en las fichas de artista y seis en fichas especiales de tocata.
  // 15.4: dieciséis nidos, uno por página (o por ficha): la clave es la página, «ficha:<id>», «artista:<id>»
  // o, en las páginas sueltas, «otra:<clase del body>».
  const NIDOS = {
    "inicio": ["section.colegas", "right:6px;top:2px;--giro:-18deg"],
    "tocatas": ["#circuito", "left:4px;bottom:4px;--giro:22deg"],
    "artistas": ["#artistas", "right:6px;bottom:6px;--giro:-30deg"],
    "editorial": ["#tipografias", "right:6px;bottom:6px;--giro:-80deg"],
    "radio": ["#rotacion", "left:47%;bottom:2px;--giro:180deg"],
    "ticketera": [".dudas-ticketera", "right:-6px;bottom:8px;--giro:40deg"],
    "entradas": [".ficha-venta", "right:4px;top:4px;--giro:-10deg"],
    "otra:pagina-privacidad": ["#privacidad", "right:4px;bottom:4px;--giro:160deg"],
    "otra:pagina-feedback": ["#form-feedback", "right:6px;top:6px;--giro:12deg"],
    "otra:pagina-404": [".error-404", "left:6px;bottom:6px;--giro:-60deg"],
    "artista:vicente-vroppet-bravo": ["main.ficha-artista", "right:4px;top:4px;--giro:8deg"],
    "artista:flores": ["main.ficha-artista", "left:4px;bottom:4px;--giro:-120deg"],
    "ficha:2022-11-19-festival-no-somos-indies": [".figura-afiche", "right:-10px;bottom:22%;--giro:30deg"],
    "ficha:2024-11-01-festival-rizoma": [".desc-evento", "right:0;top:0;--giro:20deg"],
    "ficha:2025-04-12-antropofagia-en-valparaiso": [".figura-afiche", "left:-8px;top:-8px;--giro:-150deg"],
    "ficha:2026-09-05-festival-basura": [".figura-afiche", "left:-8px;top:10px;--giro:-35deg"]
  };
  const TOTAL_HUEVOS = Object.keys(NIDOS).length;
  function esconderHuevo(intento = 0) {
    const clave = pagina === "ficha" || pagina === "artista" ? pagina + ":" + idDeFicha()
      : pagina === "otra" ? "otra:" + (document.body.className.match(/pagina-[\w-]+/)?.[0] || "") : pagina;
    if (!NIDOS[clave] || (estado.huevos || []).includes(clave)) return;
    const [selector, lugarHuevo] = NIDOS[clave];
    const nido = document.querySelector(selector);
    if (!nido) { if (intento < 6) setTimeout(() => esconderHuevo(intento + 1), 800); return; }  // lo que arma el JS puede tardar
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
  // Contador discreto: «HUEVO 3/16» en un aviso corto.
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
    ratita.innerHTML = '<span class="ratita-cuerpo"></span>';  // 14.2: la rata de Noctan, recta, con tres cuadros de patitas (CSS)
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
    // 15.3: explota al apretar (no al soltar), justo donde está; con teclado, al hacer clic
    const aplastar = () => {
      if (!ratita.isConnected) return;
      clearTimeout(vuelta);
      // 14.2: la rata no se aplasta: en su lugar queda la explosión
      const caja = ratita.getBoundingClientRect();
      explotar(caja.left + caja.width / 2, caja.top + caja.height / 2);
      ratita.remove();
      estado.aplastadas = (estado.aplastadas || 0) + 1;
      guardar();
      if (estado.aplastadas >= 1) desbloquear("aplastar");
      if (estado.aplastadas >= 16) desbloquear("plagas");
      if (estado.aplastadas >= 50) desbloquear("plaga50");
      if (estado.aplastadas >= 666) desbloquear("secreto7");
      setTimeout(() => soltarRatita(false), 40000 + Math.random() * 80000);  // viene otra
    };
    ratita.addEventListener("pointerdown", aplastar);
    ratita.addEventListener("click", aplastar);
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
