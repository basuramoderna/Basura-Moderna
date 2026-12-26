// NOISAAC (15.2) · datos: pisos, enemigos, jefes, objetos, maldiciones y salas especiales.
// Los nombres y textos se pueden cambiar en la planilla (pestaña «NOISAAC»): NZ.tx("objeto.chela.nombre", …).
"use strict";
(() => {
  const NZ = window.NZ;

  // ---- Pisos -----------------------------------------------------------------------------------
  // enemigos: tierra (caminan), aire (vuelan), torre (quietos o que disparan), duro (más vida)
  NZ.PISOS = [
    { id: "basural", nombre: "BASURAL", musica: "basural", jefes: ["bolsamadre", "reyrata"], enteros: false, color: "#c8a050",
      enemigos: { tierra: ["raton", "bolson"], aire: ["mosca"], torre: ["popup"], duro: ["lata", "bolson"] } },
    { id: "caneria", nombre: "CAÑERÍA", musica: "caneria", jefes: ["humedad", "chupacable"], enteros: false, color: "#2f8f86",
      enemigos: { tierra: ["cucaracha", "guaren"], aire: ["medusa", "mosca"], torre: ["mancha"], duro: ["guaren", "chupacablito"] } },
    { id: "cerro", nombre: "CERRO", musica: "cerro", jefes: ["gaviotaplata", "micro"], enteros: false, color: "#d8b44a",
      enemigos: { tierra: ["quiltro", "paloma"], aire: ["gaviota", "volantin"], torre: ["paloma"], duro: ["quiltro", "lata"] } },
    { id: "ensayo", nombre: "SALA DE ENSAYO", musica: "ensayo", jefes: ["buho", "lardih"], enteros: false, color: "#b04ad8",
      enemigos: { tierra: ["cable", "pedal"], aire: ["mosca", "volantin"], torre: ["parlantito"], duro: ["baqueta", "pedal"] } },
    { id: "fabrica", nombre: "LA FÁBRICA", musica: "fabrica", jefes: ["supertoner", "itamovil"], enteros: true, color: "#e8c228",
      enemigos: { tierra: ["grafitero", "ratamecanica"], aire: ["gaviota", "medusa"], torre: ["soldador"], duro: ["engranaje", "grafitero"] } },
    { id: "vagon", nombre: "EL VAGÓN", musica: "vagon", jefes: ["hada", "portero"], enteros: true, color: "#f0c040",
      enemigos: { tierra: ["borracho", "guardia"], aire: ["fantasma"], torre: ["bolardisco"], duro: ["guardia", "borracho"] } },
    { id: "cabina", nombre: "LA CABINA", musica: "cabina", jefes: ["djtoloza", "popupgigante"], enteros: true, color: "#3ad8ff",
      enemigos: { tierra: ["cursor", "virus"], aire: ["cursor", "fantasma"], torre: ["spam", "popup"], duro: ["virus", "soldador"] } },
    { id: "daemon", nombre: "DAEMON", musica: "daemon", jefes: ["daemon"], enteros: true, color: "#ff2a5a",
      enemigos: { tierra: ["zombi", "troyano"], aire: ["daemonito", "cursor"], torre: ["ojo", "spam"], duro: ["gusano", "zombi"] } }
  ];

  // ---- Enemigos --------------------------------------------------------------------------------
  // vida pensada para el daño base 3,5. conducta: ver js/noisaac/enemigos.js.
  // vuela: ignora pozos y rocas bajas. cuenta: si hay que matarlo para abrir las puertas (por defecto sí).
  NZ.ENEMIGOS = {
    mosca:        { nombre: "MOSCA", vida: 5, r: 6, vel: 1.15, vuela: true, conducta: "errante" },
    raton:        { nombre: "RATÓN", vida: 10, r: 8, vel: 1.05, conducta: "perseguir" },
    bolson:       { nombre: "BOLSÓN", vida: 18, r: 11, vel: 0.55, conducta: "perseguir", alMorir: ["mosca", "mosca"] },
    lata:         { nombre: "LATA", vida: 14, r: 8, vel: 0.5, conducta: "cargar" },
    popup:        { nombre: "POP-UP", vida: 9, r: 10, vel: 0, conducta: "popup" },
    cucaracha:    { nombre: "CUCARACHA", vida: 4, r: 5, vel: 1.9, conducta: "enjambre" },
    guaren:       { nombre: "GUARÉN", vida: 32, r: 13, vel: 0.62, conducta: "perseguir", disparo: "abanico3" },
    mancha:       { nombre: "MANCHA", vida: 22, r: 11, vel: 0, conducta: "torreta4", charco: "verde" },
    chupacablito: { nombre: "CHUPACABLE", vida: 24, r: 10, vel: 0, conducta: "excavar" },
    medusa:       { nombre: "BOLSA MARINA", vida: 12, r: 9, vel: 0.5, vuela: true, conducta: "flotar" },
    quiltro:      { nombre: "QUILTRO", vida: 22, r: 10, vel: 1.25, conducta: "perro" },
    paloma:       { nombre: "PALOMA", vida: 13, r: 8, vel: 0.55, conducta: "bombardear" },
    gaviota:      { nombre: "GAVIOTA", vida: 15, r: 9, vel: 0.9, vuela: true, conducta: "picada" },
    volantin:     { nombre: "VOLANTÍN", vida: 12, r: 9, vel: 0.9, vuela: true, conducta: "orbitar" },
    parlantito:   { nombre: "PARLANTITO", vida: 20, r: 11, vel: 0, conducta: "anillo" },
    cable:        { nombre: "CABLE", vida: 20, r: 8, vel: 0.95, conducta: "serpiente" },
    baqueta:      { nombre: "BAQUETA", vida: 18, r: 8, vel: 0, conducta: "saltar" },
    pedal:        { nombre: "PEDAL", vida: 16, r: 9, vel: 0.85, conducta: "kamikaze" },
    grafitero:    { nombre: "GRAFITERO", vida: 24, r: 9, vel: 1.1, conducta: "grafitear" },
    ratamecanica: { nombre: "RATA MECÁNICA", vida: 14, r: 8, vel: 1.7, conducta: "perseguir", alMorir: ["chispa", "chispa", "chispa"] },
    chispa:       { nombre: "CHISPA", vida: 3, r: 4, vel: 2.0, vuela: true, conducta: "errante", cuenta: true },
    engranaje:    { nombre: "ENGRANAJE", vida: 40, r: 12, vel: 1.5, conducta: "rebotar" },
    soldador:     { nombre: "SOLDADOR", vida: 26, r: 10, vel: 0.4, conducta: "francotirador" },
    fantasma:     { nombre: "FANTASMA", vida: 20, r: 10, vel: 0.75, vuela: true, espectral: true, conducta: "fantasma" },
    bolardisco:   { nombre: "BOLA DISCO", vida: 34, r: 12, vel: 0, conducta: "espiral" },
    borracho:     { nombre: "CURADO", vida: 26, r: 10, vel: 0.7, conducta: "borracho" },
    guardia:      { nombre: "GUARDIA", vida: 38, r: 11, vel: 0.8, conducta: "escudo" },
    cursor:       { nombre: "CURSOR", vida: 8, r: 6, vel: 1.6, vuela: true, conducta: "perseguir" },
    virus:        { nombre: "VIRUS", vida: 24, r: 11, vel: 0.9, conducta: "perseguir", alMorir: ["virusito", "virusito"] },
    virusito:     { nombre: "VIRUS", vida: 10, r: 7, vel: 1.25, conducta: "perseguir", alMorir: ["cursor"] },
    spam:         { nombre: "CORREO SPAM", vida: 26, r: 11, vel: 0, conducta: "generar", cria: "cursor" },
    zombi:        { nombre: "PROCESO ZOMBI", vida: 48, r: 12, vel: 0.7, conducta: "perseguir", disparo: "anillo6" },
    troyano:      { nombre: "TROYANO", vida: 30, r: 9, vel: 1.4, conducta: "troyano" },
    daemonito:    { nombre: "DAEMONITO", vida: 22, r: 8, vel: 1.5, vuela: true, conducta: "orbitar" },
    ojo:          { nombre: "OJO VIGILANTE", vida: 32, r: 11, vel: 0, conducta: "francotirador" },
    gusano:       { nombre: "GUSANO", vida: 60, r: 10, vel: 1.15, conducta: "serpiente", largo: 6 }
  };

  // ---- Jefes -----------------------------------------------------------------------------------
  NZ.JEFES = {
    bolsamadre:   { nombre: "BOLSA MADRE", frase: "Todo lo que botaste vuelve.", vida: 230, r: 22 },
    reyrata:      { nombre: "REY RATA", frase: "El trono es un tarro.", vida: 250, r: 20 },
    humedad:      { nombre: "LA MANCHA DE HUMEDAD", frase: "Siempre estuvo ahí.", vida: 320, r: 0 },
    chupacable:   { nombre: "EL CHUPACABLE", frase: "Se come la señal.", vida: 340, r: 18 },
    gaviotaplata: { nombre: "GAVIOTA DE PLATA", frase: "Reina del muelle.", vida: 380, r: 20 },
    micro:        { nombre: "LA 517", frase: "Pare en la esquina.", vida: 400, r: 26 },
    buho:         { nombre: "BÚHO PARLANTE", frase: "¿Quién? ¿Quién suena?", vida: 420, r: 18 },
    lardih:       { nombre: "LARDIH", frase: "Avanza en ángulo recto.", vida: 450, r: 12 },
    supertoner:   { nombre: "SUPER TONER", frase: "Sin tinta no hay fanzine.", vida: 520, r: 22 },
    itamovil:     { nombre: "ITAMÓVIL", frase: "Sin frenos desde 2009.", vida: 540, r: 22 },
    hada:         { nombre: "HADA FANTASMA", frase: "Concede deseos malos.", vida: 600, r: 18 },
    portero:      { nombre: "EL PORTERO", frase: "Esta noche no entras.", vida: 640, r: 18 },
    djtoloza:     { nombre: "DJ TOLOZA", frase: "Esta va dedicada.", vida: 700, r: 20 },
    popupgigante: { nombre: "POP-UP GIGANTE", frase: "¡Felicidades! Eres el visitante 1.000.000.", vida: 720, r: 30 },
    daemon:       { nombre: "DAEMON", frase: "Proceso en segundo plano.", vida: 1500, r: 26 }
  };

  // ---- Objetos ---------------------------------------------------------------------------------
  // tipo: pasivo | activo | sticker | chapita. calidad 0–4. pozos: tesoro, jefe, kiosco, backstage, secreta.
  // e: efecto en stats (sumas). b: banderas del disparo. Los efectos especiales están en js/noisaac/objetos.js.
  const O = (id, tipo, calidad, pozos, nombre, frase, efecto, extra = {}) => ({ id, tipo, calidad, pozos, nombre, frase, efecto, ...extra });
  const T = ["tesoro"], TJ = ["tesoro", "jefe"], J = ["jefe"], K = ["kiosco"], TK = ["tesoro", "kiosco"], B = ["backstage"], TS = ["tesoro", "secreta"];
  NZ.OBJETOS = [
    // pasivos: stats y comida
    O("chela", "pasivo", 1, TK, "CHELA", "Una heladita.", "+0,3 velocidad y +0,7 cadencia. A veces sale un disparo al azar.", { e: { vel: 0.3, cad: 0.7 } }),
    O("completo", "pasivo", 1, ["tesoro", "jefe", "kiosco"], "COMPLETO", "Con todo, caserito.", "+1 contenedor de corazón, lleno.", { e: { cont: 1, curar: 2 } }),
    O("sopaipilla", "pasivo", 2, TJ, "SOPAIPILLA", "Con pebre.", "+1 contenedor de corazón y +0,3 daño.", { e: { cont: 1, curar: 2, dano: 0.3 } }),
    O("mote", "pasivo", 1, TJ, "MOTE CON HUESILLO", "Refresca el alma.", "+0,7 cadencia y cura un corazón.", { e: { cad: 0.7, curar: 2 } }),
    O("cafe", "pasivo", 1, TK, "CAFÉ DE MÁQUINA", "Tres de azúcar.", "+0,3 velocidad y +0,5 cadencia.", { e: { vel: 0.3, cad: 0.5 } }),
    O("energetica", "pasivo", 1, ["tesoro", "kiosco", "jefe"], "ENERGÉTICA", "Pierde el sueño.", "+0,4 velocidad y +0,4 velocidad de disparo.", { e: { vel: 0.4, vdisp: 0.4 } }),
    O("lentes", "pasivo", 1, TJ, "LENTES OSCUROS", "Aunque sea de noche.", "+1,5 alcance y +0,5 daño.", { e: { alc: 1.5, dano: 0.5 } }),
    O("tatuaje", "pasivo", 1, TJ, "TATUAJE CASERO", "Con aguja e hilo.", "+0,5 daño, +0,5 cadencia, −0,1 velocidad.", { e: { dano: 0.5, cad: 0.5, vel: -0.1 } }),
    O("aro", "pasivo", 2, TJ, "ARO EN LA NARIZ", "Dolió, pero vale.", "+1 daño.", { e: { dano: 1 } }),
    O("mohicano", "pasivo", 1, TJ, "MOHICANO", "Con gel y fe.", "+0,4 velocidad de disparo y +1,5 alcance.", { e: { vdisp: 0.4, alc: 1.5 } }),
    O("polera", "pasivo", 1, ["tesoro", "kiosco", "jefe"], "POLERA DE BANDA", "Talla única.", "+1 contenedor de corazón y +0,2 velocidad.", { e: { cont: 1, curar: 2, vel: 0.2 } }),
    O("walkman", "pasivo", 1, TK, "WALKMAN", "Lado B.", "+2 alcance y +0,3 velocidad de disparo.", { e: { alc: 2, vdisp: 0.3 } }),
    O("cumbia", "pasivo", 1, TK, "CUMBIA", "Pa' bailar.", "+0,3 velocidad, +0,3 cadencia y +1 suerte.", { e: { vel: 0.3, cad: 0.3, suerte: 1 } }),
    O("trebol", "pasivo", 1, TS, "TRÉBOL DE CUATRO", "Encontrado en la plaza.", "+2 suerte.", { e: { suerte: 2 } }),
    O("espejo", "pasivo", 2, ["tesoro", "backstage"], "ESPEJO ROTO", "Siete años de mala suerte.", "+1,5 daño y −2 suerte.", { e: { dano: 1.5, suerte: -2 } }),
    O("compilado", "pasivo", 3, ["tesoro", "jefe", "secreta"], "CASETE COMPILADO", "Lo mejor de 2003.", "+0,3 daño, cadencia, velocidad, alcance y suerte.", { e: { dano: 0.3, cad: 0.3, vel: 0.3, alc: 0.3, suerte: 0.3 } }),
    O("discodeoro", "pasivo", 4, ["backstage", "secreta"], "DISCO DE ORO", "Certificado.", "+2 daño y +2 suerte.", { e: { dano: 2, suerte: 2 } }),
    O("marca", "pasivo", 3, B, "MARCA DEL DIABLO", "Pacto firmado.", "El doble de daño, pero la mitad de los contenedores.", { e: { multDano: 2 } }),
    // pasivos: disparo (banderas que se combinan)
    O("pua", "pasivo", 2, T, "PÚA", "Para el riff.", "Los disparos atraviesan enemigos. +0,3 daño.", { e: { dano: 0.3 }, b: { atraviesa: true } }),
    O("microfono", "pasivo", 3, ["tesoro", "backstage"], "MICRÓFONO", "Un, dos, probando.", "Tres disparos en abanico, pero menos cadencia.", { b: { triple: true }, e: { multCad: 0.72 } }),
    O("vino", "pasivo", 2, T, "VINO EN CAJA", "Tinto, por supuesto.", "Disparos enormes y lentos: más daño, menos cadencia.", { b: { grande: true }, e: { multDano: 1.5, dano: 1, multCad: 0.6, vdisp: -0.3 } }),
    O("fanzine", "pasivo", 2, TS, "FANZINE", "Fotocopiado a medianoche.", "Los disparos rebotan en paredes y rocas.", { b: { rebota: true } }),
    O("cable", "pasivo", 3, T, "CABLE PELADO", "No lo toques.", "Al dar, el disparo salta a otro enemigo cercano.", { b: { cadena: true } }),
    O("modem", "pasivo", 3, ["tesoro", "backstage"], "MÓDEM 56K", "Conectando…", "Los disparos persiguen a los enemigos.", { b: { persigue: true }, e: { vdisp: -0.15 } }),
    O("wifi", "pasivo", 2, T, "WIFI DEL VECINO", "Clave: 12345678.", "Los disparos atraviesan rocas y paredes bajas.", { b: { espectral: true } }),
    O("fotocopia", "pasivo", 2, TK, "FOTOCOPIA", "Copia de la copia.", "30 % de que el disparo salga duplicado.", { b: { duplica: true } }),
    O("antena", "pasivo", 2, T, "ANTENA DE CONEJO", "Mejor señal.", "Los disparos ondulan y llegan más lejos.", { b: { onda: true }, e: { alc: 1.5 } }),
    O("pila", "pasivo", 2, T, "PILA BOTÓN", "No te la tragues.", "Los disparos envenenan.", { b: { veneno: true } }),
    O("bengala", "pasivo", 2, T, "BENGALA", "Del estadio.", "Los disparos queman.", { b: { fuego: true } }),
    O("raspado", "pasivo", 2, TK, "RASPADO", "Del carrito de la esquina.", "Los disparos ralentizan a los enemigos.", { b: { hielo: true } }),
    O("glitch", "pasivo", 2, TS, "GLITCH", "error 0x0000BM", "Cada disparo tiene un efecto al azar.", { b: { glitch: true } }),
    O("ojovidrio", "pasivo", 2, T, "OJO DE VIDRIO", "Mira por ti.", "Un disparo extra hacia atrás.", { b: { atras: true } }),
    O("fibra", "pasivo", 4, B, "FIBRA ÓPTICA", "Gigabit.", "Tus disparos son rayos que cruzan la sala.", { b: { rayo: true } }),
    O("faso", "pasivo", 3, ["tesoro", "backstage"], "FASO", "Relájate.", "Mantén el disparo para cargar una nube de humo que daña.", { b: { carga: true } }),
    O("bombo", "pasivo", 2, TK, "BOMBO", "Pum, pum.", "Tus bombas son más grandes y hacen el doble de daño.", { b: { bombaGrande: true } }),
    // pasivos: defensa y utilidad
    O("audifonos", "pasivo", 2, T, "AUDÍFONOS", "Aislados del mundo.", "Las balas enemigas cerca tuyo van más lento."),
    O("cinta", "pasivo", 2, TJ, "CINTA DE OBRA", "Arregla todo.", "Al recibir daño, una barrera borra las balas cercanas."),
    O("preventa", "pasivo", 2, TK, "ENTRADA PREVENTA", "Llegaste temprano.", "Los enemigos quedan aturdidos 1 segundo al entrar a una sala."),
    O("tinnitus", "pasivo", 2, T, "TINNITUS", "Piiiiii.", "Cada 3 segundos, una onda que daña alrededor."),
    O("antivirus", "pasivo", 3, ["tesoro", "backstage"], "ANTIVIRUS", "Escaneando…", "20 % de bloquear un golpe."),
    O("vpn", "pasivo", 3, ["tesoro", "backstage", "secreta"], "VPN", "Ubicación: oculta.", "Vuelas sobre pozos, rocas y pinchos."),
    O("chaqueta", "pasivo", 2, TJ, "CHAQUETA DE CUERO", "Con tachas.", "Los enemigos que te tocan reciben daño."),
    O("bototos", "pasivo", 2, TK, "BOTOTOS", "Pisan fuerte.", "+0,3 velocidad. Inmune a pinchos y charcos.", { e: { vel: 0.3 } }),
    O("parches", "pasivo", 2, TJ, "PARCHES", "Cosidos a mano.", "+1 corazón azul en cada piso nuevo.", { e: { azules: 2 } }),
    O("disquete", "pasivo", 4, ["backstage", "secreta"], "DISQUETE", "Guarda antes de salir.", "Una vida extra: vuelves con medio corazón."),
    O("adblock", "pasivo", 2, TK, "BLOQUEADOR DE ANUNCIOS", "Sin pop-ups.", "La primera bala que te llega en cada sala se borra."),
    O("captcha", "pasivo", 1, TK, "CAPTCHA", "No soy un robot.", "Más enemigos de color, y sueltan el doble."),
    O("spam", "pasivo", 1, TK, "CORREO SPAM", "¡Ganaste un iPhone!", "Los enemigos a veces sueltan monedas."),
    O("cookies", "pasivo", 1, TK, "COOKIES", "Aceptar todas.", "+1 suerte y las cosas del kiosco bajan de precio.", { e: { suerte: 1 } }),
    O("abono", "pasivo", 3, ["tesoro", "secreta"], "ABONO DE LA TOCATA", "Todas las fechas.", "Los kioscos tienen un objeto más y todo a mitad de precio."),
    O("pendrive", "pasivo", 2, TK, "PENDRIVE", "Formatear y listo.", "Las puertas y cajas con llave se abren solas."),
    O("gps", "pasivo", 1, TK, "GPS", "Recalculando…", "Ves las salas especiales en el mapa."),
    O("croquis", "pasivo", 2, TS, "CROQUIS A MANO", "Hecho en una servilleta.", "Ves el mapa completo de cada piso."),
    O("billetera", "pasivo", 1, TS, "BILLETERA", "Con puras lucas.", "+25 monedas.", { e: { monedas: 25 } }),
    O("llavero", "pasivo", 1, TS, "LLAVERO", "De todas partes.", "+5 llaves.", { e: { llaves: 5 } }),
    O("petardo", "pasivo", 1, TS, "PETARDO", "Año Nuevo en Valpo.", "+5 bombas.", { e: { bombas: 5 } }),
    // familiares
    O("ratita", "pasivo", 1, TK, "RATITA", "Chi, chi.", "Una rata te sigue y muerde a los enemigos.", { familiar: "ratita" }),
    O("gato", "pasivo", 1, TK, "GATO DEL LOCAL", "Dueño del lugar.", "Te sigue y a veces trae monedas al limpiar una sala.", { familiar: "gato" }),
    O("firewall", "pasivo", 2, T, "FIREWALL", "Acceso denegado.", "Un escudo gira a tu alrededor y bloquea balas.", { familiar: "firewall" }),
    O("bot", "pasivo", 2, T, "BOT DE DISCORD", "Respondiendo…", "Un bot que dispara al enemigo más cercano.", { familiar: "bot" }),
    O("dron", "pasivo", 3, ["tesoro", "backstage"], "DRON", "Grabando para el aftermovie.", "Un dron que dispara contigo, copiando tus disparos.", { familiar: "dron" }),
    O("palomaamaestrada", "pasivo", 2, T, "PALOMA AMAESTRADA", "Cucurrucucú.", "Vuela sobre los enemigos y les tira caca.", { familiar: "paloma" }),
    // activos (carga = salas limpias para recargar)
    O("megafono", "activo", 2, TK, "MEGÁFONO", "¡Atención!", "Empuja a todos lejos y borra las balas.", { carga: 3 }),
    O("encendedor", "activo", 1, TK, "ENCENDEDOR", "Prende uno.", "Una línea de fuego hacia donde miras.", { carga: 2 }),
    O("afiche", "activo", 1, T, "AFICHE", "Pegado con engrudo.", "Los enemigos quedan pegados a la pared más cercana 3 s.", { carga: 2 }),
    O("pedal", "activo", 2, T, "PEDAL DE DISTORSIÓN", "Todo al once.", "6 segundos de disparos dobles y más rápidos.", { carga: 4 }),
    O("cassette", "activo", 3, ["tesoro", "secreta"], "CASSETTE REBOBINADO", "Se rebobina con lápiz.", "Vuelves 3 segundos atrás, con la vida de entonces.", { carga: 4 }),
    O("spray", "activo", 1, TK, "LATA DE SPRAY", "Firma en la pared.", "Un rayado en el suelo que daña a quien lo pisa.", { carga: 3 }),
    O("ctrlz", "activo", 3, ["tesoro", "secreta"], "CTRL+Z", "Deshacer.", "Cambia los objetos de los pedestales de la sala.", { carga: 6 }),
    O("imprpant", "activo", 2, T, "IMPR PANT", "Captura.", "Congela a todos los enemigos 4 segundos.", { carga: 4 }),
    O("guitarrazo", "activo", 2, TJ, "GUITARRAZO", "Como en los 90.", "Un golpe fuerte que daña todo alrededor.", { carga: 3 }),
    O("alttab", "activo", 1, TK, "ALT+TAB", "Cambiar de ventana.", "Te lleva a una sala al azar del piso.", { carga: 2 }),
    O("cortedeluz", "activo", 2, T, "CORTE DE LUZ", "Se cortó la luz en el cerro.", "5 segundos en que los enemigos no te ven.", { carga: 4 }),
    O("luca", "activo", 1, K, "PÁSAME UNA LUCA", "Te la devuelvo el lunes.", "Gasta 5 monedas: suelta un corazón, una bomba o una llave.", { carga: 0 }),
    O("chaya", "activo", 1, TK, "CHAYA", "Lluvia de colores.", "Confeti que aturde a todos 2 s y les hace daño.", { carga: 2 }),
    O("selfie", "activo", 1, TK, "SELFIE", "Con flash.", "Aturde a los enemigos que tienes enfrente 3 s.", { carga: 2 }),
    O("parlantebt", "activo", 3, ["tesoro", "backstage"], "PARLANTE BLUETOOTH", "Conectado.", "Deja un parlante que atrae a los enemigos y los daña con ondas.", { carga: 4 }),
    O("bombadehumo", "activo", 1, TK, "MÁQUINA DE HUMO", "Neblina de escenario.", "Humo que te esconde y daña de a poco.", { carga: 3 }),
    // stickers (un uso)
    O("st-mapa", "sticker", 1, ["kiosco", "secreta"], "STICKER DEL MAPA", "Pa' no perderse.", "Muestra todo el mapa del piso."),
    O("st-tesoro", "sticker", 2, ["kiosco", "secreta"], "STICKER VAMOS AL MERCH", "Hay poleras.", "Te lleva a la sala del tesoro."),
    O("st-jefe", "sticker", 1, ["kiosco", "secreta"], "STICKER AL ESCENARIO", "Ya va a tocar.", "Te lleva a la sala del jefe."),
    O("st-boom", "sticker", 1, ["kiosco", "secreta"], "STICKER BOOM", "Ojo.", "Explota todo a tu alrededor (a ti no te hace nada)."),
    O("st-llaves", "sticker", 1, ["kiosco", "secreta"], "STICKER LLAVERO", "Clink.", "+2 llaves."),
    O("st-corazon", "sticker", 1, ["kiosco", "secreta"], "STICKER TE QUIERO", "De verdad.", "Cura 2 corazones."),
    O("st-azul", "sticker", 2, ["kiosco", "secreta"], "STICKER CORAZÓN AZUL", "Por si acaso.", "+2 corazones azules."),
    O("st-quincena", "sticker", 1, ["kiosco", "secreta"], "STICKER QUINCENA", "Llegó el sueldo.", "+15 monedas."),
    O("st-f5", "sticker", 2, ["kiosco", "secreta"], "STICKER F5", "Recargar.", "Cambia los objetos de los pedestales de la sala."),
    O("st-salida", "sticker", 2, ["kiosco", "secreta"], "STICKER SALIDA", "De emergencia.", "Abre una escotilla al piso siguiente."),
    O("st-dios", "sticker", 3, ["secreta"], "STICKER MODO DIOS", "iddqd", "10 segundos invencible y con más daño."),
    O("st-404", "sticker", 1, ["kiosco", "secreta"], "STICKER 404", "No encontrado.", "Un efecto al azar de otro sticker."),
    // chapitas (un pin a la vez; al tomar otra, sueltas la anterior)
    O("ch-rata", "chapita", 1, ["kiosco", "secreta"], "CHAPITA DE LA RATA", "Chi.", "+1 suerte; las bolsas rotas a veces sueltan algo más.", { e: { suerte: 1 } }),
    O("ch-anarquia", "chapita", 1, ["kiosco", "secreta"], "CHAPITA ANARQUÍA", "Sin dios ni jefe.", "+0,5 daño contra jefes; la sala pirata no te daña."),
    O("ch-casete", "chapita", 2, ["kiosco", "secreta"], "CHAPITA CASETE", "Lado A.", "El objeto activo a veces se carga el doble."),
    O("ch-ojo", "chapita", 1, ["kiosco", "secreta"], "CHAPITA OJO", "Te veo.", "Ves la sala secreta en el mapa."),
    O("ch-corazon", "chapita", 1, ["kiosco", "secreta"], "CHAPITA CORAZÓN", "Amor de barrio.", "Los corazones rojos a veces curan el doble."),
    O("ch-peso", "chapita", 1, ["kiosco", "secreta"], "CHAPITA PESO", "Un peso chileno.", "Las monedas a veces valen más."),
    O("ch-boom", "chapita", 1, ["kiosco", "secreta"], "CHAPITA BOOM", "Mecha corta.", "Tus bombas dejan fuego."),
    O("ch-llave", "chapita", 2, ["kiosco", "secreta"], "CHAPITA LLAVE", "Ganzúa.", "Las cajas fuertes se abren sin llave."),
    O("ch-vinilo", "chapita", 1, ["kiosco", "secreta"], "CHAPITA VINILO", "33 RPM.", "+0,3 velocidad de disparo.", { e: { vdisp: 0.3 } }),
    O("ch-calavera", "chapita", 2, ["kiosco", "secreta"], "CHAPITA CALAVERA", "Memento mori.", "Cuando te dañan, los enemigos cercanos también reciben daño."),
    O("ch-estrella", "chapita", 1, ["kiosco", "secreta"], "CHAPITA ESTRELLA", "Rockstar.", "+0,5 suerte por cada piso que terminas."),
    O("ch-sinsenal", "chapita", 1, ["kiosco", "secreta"], "CHAPITA SIN SEÑAL", "Modo avión.", "Los enemigos que vuelan van más lento.")
  ];
  NZ.OBJ = Object.fromEntries(NZ.OBJETOS.map(o => [o.id, o]));

  // ---- Maldiciones («interferencias») ----------------------------------------------------------
  NZ.MALDICIONES = {
    sinsenal: { nombre: "SIN SEÑAL", efecto: "Sin mapa y más salas." },
    pantallazo: { nombre: "PANTALLAZO", efecto: "Todo oscuro, salvo alrededor tuyo." },
    spam: { nombre: "SPAM", efecto: "Más enemigos y más recompensas." },
    e404: { nombre: "ERROR 404", efecto: "Los objetos se ven como «?» hasta tomarlos." }
  };

  // textos de la planilla: «noisaac.objeto.<id>.nombre/frase/efecto», «noisaac.enemigo.<id>.nombre»,
  // «noisaac.jefe.<id>.nombre/frase», «noisaac.piso.<id>.nombre», «noisaac.maldicion.<id>.nombre/efecto»
  NZ.nombreObjeto = o => NZ.tx(`objeto.${o.id}.nombre`, o.nombre);
  NZ.fraseObjeto = o => NZ.tx(`objeto.${o.id}.frase`, o.frase);
  NZ.efectoObjeto = o => NZ.tx(`objeto.${o.id}.efecto`, o.efecto);
  NZ.nombreJefe = id => NZ.tx(`jefe.${id}.nombre`, NZ.JEFES[id].nombre);
  NZ.fraseJefe = id => NZ.tx(`jefe.${id}.frase`, NZ.JEFES[id].frase);
  NZ.nombrePiso = p => NZ.tx(`piso.${p.id}.nombre`, p.nombre);
})();
