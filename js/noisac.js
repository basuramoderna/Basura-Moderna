// ==========================================================================
// NOISAAC — versión 10.1 (14.2: antes «The Bolsing of Noisac»)
// El juego del sitio: un roguelike de salas al estilo The Binding of Isaac,
// con Pequeño Noise (del futuro cómic de Laucha) limpiando piezas del basural.
// Diseño: «TBON MASTERDOC» (Google Docs del colectivo).
//
// 10.1: tiene su propia página, noisaac.html (14.2; la dirección vieja The_Bolsing_Of_Noisac lleva ahí),
// que el botón [[GAMER]] y el buscador abren en una pestaña nueva. Ya no es el juego de cuando se
// corta internet: ese volvió a ser la rata que salta (Sin señal, en js/juegos.js).
// No descarga nada más: los dibujos, la música y los sonidos se hacen con código.
// Los dibujos están en SPRITES (pixel art en texto, uno por letra de la paleta); cuando lleguen
// los sprites dibujados a mano, basta con cambiar esas figuras o cargar una hoja PNG ahí mismo.
//
// Índice
//   1. Ajustes y utilidades
//   2. Letra de 3 × 5 y paleta
//   3. Sprites
//   4. Música y sonidos
//   5. Datos: pisos, enemigos, jefes, élites e ítems
//   6. El juego (ventana, estado, salas, paso, dibujo, controles)
// ==========================================================================
(() => {
  // ------------------------------------------------------------------
  // 1. Ajustes y utilidades
  // ------------------------------------------------------------------
  const W = 272, H = 176, P = 16;
  const IZQ = P, ARR = P, DER = W - P, ABA = H - P;
  const CX = W / 2, CY = (ARR + ABA) / 2;
  const PASO = 1000 / 60;
  const azar = (a, b) => a + Math.random() * (b - a);
  const elegir = lista => lista[Math.floor(Math.random() * lista.length)];
  const barajar = lista => { const c = [...lista]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angulo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const OPUESTO = { arriba: "abajo", abajo: "arriba", izq: "der", der: "izq" };
  const PUERTA = { arriba: { x: CX, y: ARR }, abajo: { x: CX, y: ABA }, izq: { x: IZQ, y: CY }, der: { x: DER, y: CY } };
  const LADOS = ["arriba", "abajo", "izq", "der"];

  // ------------------------------------------------------------------
  // 2. Letra de 3 × 5 (para el suelo tallado, el marcador y los carteles) y paleta propia
  // ------------------------------------------------------------------
  const LETRA = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
    F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
    K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
    P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
    Z: "111001010100111", "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
    "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010", "8": "111101111101111",
    "9": "111101111001110", ".": "000000000000010", ",": "000000000010100", ":": "000010000010000", "!": "010010010000010",
    "?": "110001010000010", "-": "000000111000000", "+": "000010111010000", "/": "001001010100100", "[": "110100100100110",
    "]": "011001001001011", "(": "010100100100010", ")": "010001001001010", "·": "000000010000000", "'": "010010000000000",
    "<": "001010100010001", ">": "100010001010100", "^": "010101000000000", "=": "000111000111000", "%": "101001010100101",
    "×": "000101010101000", "#": "101111101111101", "*": "000101010101000", "|": "010010010010010", "¡": "010000010010010", "¿": "010000010100011"
  };
  const SIN_TILDE = { Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ü: "U", Ñ: "N", "«": "<", "»": ">", "…": "." };
  // Paleta propia del juego (desde la 9.11): una letra por color en los sprites
  const PALETA = {
    k: "#0d0b10", w: "#f2efe4", g: "#9a968a", G: "#55524b", h: "#2c2a28", r: "#ff3b30", R: "#8f1c17", y: "#f7c531",
    o: "#ff8a24", v: "#c6ff1a", n: "#38d16a", N: "#16703a", b: "#4a86ff", B: "#1f3487", p: "#ff3fcf", m: "#9a4dff",
    M: "#4d2393", c: "#62e4ff", e: "#b06c33", E: "#5e3618", s: "#f1c9a0", x: "#ffffff"
  };

  // ------------------------------------------------------------------
  // 3. Sprites: cada figura es una lista de filas; «.» es transparente.
  //    Son provisorios: el colectivo los va a reemplazar por los dibujados a mano.
  // ------------------------------------------------------------------
  const SPRITES = {
    // Pequeño Noise: cabeza grande, pelo de estática (se dibuja encima), dos cuadros para caminar
    noisac: [[
      "...kkkkkk...",
      "..kwwwwwwk..",
      ".kwwwwwwwwk.",
      ".kwkkwwkkwk.",
      ".kwkvwwkvwk.",
      ".kwwwwwwwwk.",
      ".kwwwkkwwwk.",
      "..kwwwwwwk..",
      "...kkkkkk...",
      "..kGGGGGGk..",
      ".kwkGGGGkwk.",
      "..kGGGGGGk..",
      "..kGk..kGk..",
      "..kk....kk.."
    ], [
      "...kkkkkk...",
      "..kwwwwwwk..",
      ".kwwwwwwwwk.",
      ".kwkkwwkkwk.",
      ".kwkvwwkvwk.",
      ".kwwwwwwwwk.",
      ".kwwwkkwwwk.",
      "..kwwwwwwk..",
      "...kkkkkk...",
      "..kGGGGGGk..",
      ".kwkGGGGkwk.",
      "..kGGGGGGk..",
      "...kGkkGk...",
      "...kk..kk..."
    ]],
    mosca: [["k.k.k", ".kGk.", "kkrkk", ".kkk."], [".....", "kkGkk", "kkrkk", ".kkk."]],
    raton: [[
      ".kk....kk.",
      "kggk..kggk",
      ".kggggggk.",
      "kgrggggrgk",
      "kgggkkgggk",
      ".kgggggg.k",
      "..kkkkkkk."
    ], [
      ".kk....kk.",
      "kggk..kggk",
      ".kggggggk.",
      "kgrggggrgk",
      "kgggkkgggk",
      ".kgggggg.k",
      ".kk.kk.kk."
    ]],
    bolsa: [[
      "....kk....",
      "...kGGk...",
      "..khhhhk..",
      ".khhhhhhk.",
      "khhGhhhGhk",
      "khhhhhhhhk",
      "khhhhvhhhk",
      ".khhhhhhk.",
      "..kkkkkk.."
    ]],
    lata: [[
      ".kkkkkk.",
      "kggggggk",
      "kGGGGGGk",
      "krrrrrrk",
      "krwwwwrk",
      "krrrrrrk",
      "kggggggk",
      ".kkkkkk."
    ], [
      ".kkkkkk.",
      "kggggggk",
      "kGGGGGGk",
      "kwwwwwwk",
      "kwrrrrwk",
      "kwwwwwwk",
      "kggggggk",
      ".kkkkkk."
    ]],
    cucaracha: [["k.kk.k", ".keek.", "keEEek", ".keek.", "k.kk.k"], [".k..k.", "kkeekk", ".eEEe.", "kkeekk", ".k..k."]],
    paloma: [[
      "..kk....",
      ".kggk...",
      "kgwggkkk",
      ".kggggGk",
      ".kgggGGk",
      "..kkkkk.",
      "...k.k.."
    ], [
      "..kk....",
      ".kggk...",
      "kgwggkkk",
      ".kggggGk",
      ".kgggGGk",
      "..kkkkk.",
      "..k...k."
    ]],
    gaviota: [[
      "k........k",
      ".kw....wk.",
      "..kwwwwk..",
      "...kwwk...",
      "....yy...."
    ], [
      "..........",
      "kkww..wwkk",
      "..kwwwwk..",
      "...kwwk...",
      "....yy...."
    ]],
    parlantito: [[
      "kkkkkkkk",
      "kGGGGGGk",
      "kGkkkkGk",
      "kGkvvkGk",
      "kGkvvkGk",
      "kGkkkkGk",
      "kGGGGGGk",
      "kkkkkkkk"
    ]],
    cable: [["..kkk...", ".kyyyk..", "kykkkyk.", "kk...kyk", "......kk"], ["...kkk..", "..kyyyk.", ".kykkkyk", "kyk...kk", "kk......"]],
    fantasma: [[
      "..kkkk..",
      ".kwwwwk.",
      "kwkwwkwk",
      "kwwwwwwk",
      "kwwkkwwk",
      "kwwwwwwk",
      "kwkwwkwk",
      "k.k..k.k"
    ]],
    guaren: [[
      "..kk......kk..",
      ".kGGk....kGGk.",
      ".kGGGkkkkGGGk.",
      "kGGGGGGGGGGGGk",
      "kGrGGGGGGGGrGk",
      "kGGGGGkkGGGGGk",
      "kGGGGwkkwGGGGk",
      ".kGGGGGGGGGGkk",
      "..kGGGGGGGGk.k",
      "..kk.kk.kk.k.."
    ], [
      "..kk......kk..",
      ".kGGk....kGGk.",
      ".kGGGkkkkGGGk.",
      "kGGGGGGGGGGGGk",
      "kGrGGGGGGGGrGk",
      "kGGGGGkkGGGGGk",
      "kGGGGwkkwGGGGk",
      ".kGGGGGGGGGGkk",
      "..kGGGGGGGGk.k",
      ".kk.kk.kk.kk.."
    ]],
    mancha: [[
      ".kkk.k..",
      "kNnNkNk.",
      "kNnnNnNk",
      ".kNvvNk.",
      "kNnvvnNk",
      "kNNnnNk.",
      ".kkNNk..",
      "...kk..."
    ]],
    // Jefes
    bolsamadre: [[
      ".......kkkkkk.......",
      "......kGGGGGGk......",
      ".....kGkkkkkkGk.....",
      "....khhhhhhhhhhk....",
      "...khhhhhhhhhhhhk...",
      "..khhGGhhhhhhGGhhk..",
      ".khhGkkGhhhhGkkGhhk.",
      ".khhGkrGhhhhGkrGhhk.",
      "khhhhGGhhhhhhGGhhhhk",
      "khhhhhhhhhhhhhhhhhhk",
      "khhhhhhkkkkkkhhhhhhk",
      "khhhhhkvvvvvvkhhhhhk",
      "khhhhhhkkkkkkhhhhhhk",
      "khhhhhhhhhhhhhhhhhhk",
      ".khhhhhhhhhhhhhhhhk.",
      ".khhvhhhhhhhhhhvhhk.",
      "..khhhhhhhhhhhhhhk..",
      "...kkkkkkkkkkkkkk..."
    ]],
    itamovil: [[
      "....kkkkkkkkkk......",
      "...kbbbbbbbbbbk.....",
      "..kbcckbcckbbbbk....",
      "..kbcckbcckbbbbbkkk.",
      "kkkbbbbbbbbbbbbbbbbk",
      "kyybbbbbbbbbbbbbbbyk",
      "kbbbbbbbbbbbbbbbbbbk",
      "kbbbkkkbbbbbbkkkbbbk",
      ".kkkGGGkkkkkkGGGkkk.",
      "...kGwGk....kGwGk...",
      "....kkk......kkk...."
    ]],
    reyrata: [[
      ".....y.y.y.y......",
      ".....yyyyyyy......",
      "..kk.kyyyyyk.kk...",
      ".kggkkkkkkkkkggk..",
      ".kggggggggggggggk.",
      "kgggrrggggggrrgggk",
      "kgggrkggggggrkgggk",
      "kgggggggggggggggk.",
      "kggggggkkkkgggggk.",
      ".kggggggwwgggggk..",
      ".kRRRRRRRRRRRRRRk.",
      "kRRyRRRRRRRRRRyRRk",
      "kRRRRRRRRRRRRRRRRk",
      ".kkkkkkkkkkkkkkkk."
    ]],
    lardih: [[".kkkkkk.", "kooooook", "korkkrok", "kooooook", "kokkkkok", "kooooook", ".kkkkkk."]],
    lardihcuerpo: [[".kkkkkk.", "keeeeeek", "keEeeEek", "keeeeeek", "keEeeEek", "keeeeeek", ".kkkkkk."]],
    buho: [[
      "k..kkkkkk..k",
      "kk.kmmmmk.kk",
      ".kmmmmmmmmk.",
      "kmwwmmmmwwmk",
      "kwkywmmwykwk",
      "kmwwmyymwwmk",
      ".kmmmyymmmk.",
      ".kMmmmmmmMk.",
      "..kMMMMMMk..",
      "...kk..kk..."
    ]],
    parlante: [[
      "kkkkkkkkkkkkkk",
      "kGGGGGGGGGGGGk",
      "kGkkkkkkkkkkGk",
      "kGkhhhhhhhhkGk",
      "kGkhhkkkkhhkGk",
      "kGkhkkvvkkhkGk",
      "kGkhkvvvvkhkGk",
      "kGkhkkvvkkhkGk",
      "kGkhhkkkkhhkGk",
      "kGkhhhhhhhhkGk",
      "kGkkkkkkkkkkGk",
      "kGGGGkkkkGGGGk",
      "kkkkkkkkkkkkkk"
    ]],
    djthc: [[
      "..kk........kk..",
      ".knnk......knnk.",
      ".knnnkkkkkknnnk.",
      "knnnnnnnnnnnnnnk",
      "knkkkkknnkkkkknk",
      "knkcckknnkcckknk",
      "knkkkkknnkkkkknk",
      "knnnnnnnnnnnnnnk",
      ".knnnnnkknnnnnk.",
      ".knnnnnwwnnnnnk.",
      "..kNNNNNNNNNNk..",
      "..kvNNNNNNNNvk..",
      "...kkkkkkkkkk..."
    ]],
    gaviotaplata: [[
      "kk................kk",
      "kgk..............kgk",
      ".kgk............kgk.",
      "..kggkk......kkggk..",
      "...kgggkkkkkkgggk...",
      "....kgggwwwwgggk....",
      ".....kkwwkkwwkk.....",
      ".......kwwwwk.......",
      "........kyyk........",
      ".........kk........."
    ]],
    supertoner: [[
      "kkkkkkkkkkkkkkkkkk",
      "kggggggggggggggggk",
      "kgkkkkkkkkkkkkkkgk",
      "kgkccccccccccccgkk",
      "kgkkkkkkkkkkkkkkgk",
      "kggggggggggggggggk",
      "kgGGGGGGGGGGGGGGgk",
      "kgGkkkkkkkkkkkkGgk",
      "kgGkwwwwwwwwwwkGgk",
      "kgGkkkkkkkkkkkkGgk",
      "kggggggggggrgvgggk",
      "kkkkkkkkkkkkkkkkkk"
    ]],
    hada: [[
      "kk...........kk",
      "kck...kkk...kck",
      "kcck.kwwwk.kcck",
      ".kcckwkwkwkcck.",
      "..kcckwwwkcck..",
      "...kkkwwwkkk...",
      "....kwwwwwk....",
      "...kwwwwwwwk...",
      "...kwkwwwkwk...",
      "....k.k.k.k...."
    ]],
    portero: [[
      "....kkkkkk....",
      "...khhhhhhk...",
      "...khkkkkhk...",
      "...ksskksssk..",
      "...kssssssk...",
      "..kkhhhhhhkk..",
      ".khhhhhhhhhhk.",
      "khhhhhhhhhhhhk",
      "khhhyyhhhhhhhk",
      "khhhhhhhhhhhhk",
      ".kkhhhhhhhhkk.",
      "...khhk.khhk..",
      "...kkkk.kkkk.."
    ]],
    micro: [[
      "kkkkkkkkkkkkkkkkkkkkkkkkkk",
      "kyyyyyyyyyyyyyyyyyyyyyyyyk",
      "kykccckccckccckccckccckyyk",
      "kykccckccckccckccckccckycK",
      "kyyyyyyyyyyyyyyyyyyyyyyyyk",
      "kyyykkkyyyyyyyyyykkkyyyyk",
      "kkkkGwGkkkkkkkkkkkGwGkkkkk",
      "....kkk...........kkk....."
    ]],
    nucleo: [["..kkkk..", ".knnnnk.", "knNvvNnk", "knvwwvnk", "knvwwvnk", "knNvvNnk", ".knnnnk.", "..kkkk.."]],
    // Cosas
    bomba: [["....kk", "...ky.", ".kkkk.", "khhhhk", "khwhhk", "khhhhk", ".kkkk."]],
    corazon: [[".kk.kk.", "krrkrrk", "krrrrrk", ".krrrk.", "..krk..", "...k..."]],
    mediocorazon: [[".kk....", "krrk...", "krrk...", ".krk...", "..kk...", "......."]],
    pedestal: [["kkkkkkkkkk", "kggggggggk", "kGGGGGGGGk", ".kGGGGGGk.", ".kkkkkkkk."]],
    roca: [[
      "...kkkkkkkk.....",
      "..kggggggggkk...",
      ".kgggwgggggggk..",
      "kggwwggggggGggk.",
      "kggggggggGGgggk.",
      "kgggggGGGggggggk",
      "kggggggggggGgggk",
      "kGggggggggGGgggk",
      "kGGggggggggggGgk",
      ".kGGGgggggggGGk.",
      "..kGGGGGGGGGGk..",
      "...kkkkkkkkkk..."
    ]]
  };
  // Íconos de ítems (8 × 8)
  const ICONOS = {
    chela: ["..kkkk..", ".kyyyyk.", ".kwwwwk.", ".kyyyyk.", ".kyyyyk.", ".kyrryk.", ".kyyyyk.", "..kkkk.."],
    faso: ["........", "......gg", ".....g..", "kkkkkk..", "kwwwwwok", "kkkkkkk.", "........", "........"],
    marca: ["r......r", "rr....rr", ".rr..rr.", "..rrrr..", "..rRRr..", ".rr..rr.", "rr....rr", "r......r"],
    microfono: ["..kkk...", ".kgggk..", ".kgGgk..", ".kgggk..", "..kkk...", "...k....", "...k....", "..kkk..."],
    pua: ["...kk...", "..kyyk..", ".kyyyyk.", ".kyyyyk.", "..kyyk..", "..kyyk..", "...kk...", "........"],
    tinnitus: ["....k...", "...kwk..", "k.kwwk.k", ".kwwwwk.", "kkwwwwkk", ".kwwwwk.", "k.kwwk.k", "...kk..."],
    cable: ["kk......", "kyk.....", ".kyk....", "..kykk..", "...kyyk.", "....kyyk", ".....kyk", "......kk"],
    preventa: ["kkkkkkkk", "kyyyyyyk", "kykkkkyk", "kyyyyyyk", "k.k.k.kk", "kyyyyyyk", "kkkkkkkk", "........"],
    completo: ["........", ".kkkkkk.", "kyyyyyyk", "krrrrrrk", "kggggggk", "keeeeeek", ".kkkkkk.", "........"],
    vino: [".kkkkkk.", "kmmmmmmk", "kmwwwwmk", "kmwMMwmk", "kmwwwwmk", "kmmmmmmk", "kmmmmmmk", ".kkkkkk."],
    fotocopia: ["kkkkk...", "kwwwkk..", "kwkwwk..", "kwkkkkkk", "kwwkwwwk", "kkkkwkwk", "...kwwwk", "...kkkkk"],
    fanzine: ["kkkkkkkk", "kwwwkwwk", "kwkwkwkk", "kwwwkwwk", "kwkwkwkk", "kwwwkwwk", "kkkkkkkk", "........"],
    cinta: ["kkkkkkkk", "kykykyky", "kkykykyk", "kykykyky", "kkkkkkkk", "........", "........", "........"],
    audifonos: ["..kkkk..", ".k....k.", "k......k", "k......k", "kvk..kvk", "kvk..kvk", "kkk..kkk", "........"],
    megafono: ["......kk", "....kkwk", "kkkkwwwk", "krrwwwwk", "krrwwwwk", "kkkkwwwk", "....kkwk", "......kk"],
    encendedor: ["...rr...", "..royr..", "..ryyr..", "...rr...", ".kkkkk..", ".kbbbk..", ".kbbbk..", ".kkkkk.."],
    afiche: ["kkkkkkkk", "kwwwwwwk", "kwrrrrwk", "kwrkkrwk", "kwrrrrwk", "kwwwwwwk", "kwkkkkwk", "kkkkkkkk"],
    pedal: ["........", "kkkkkkkk", "krrrrrrk", "krkrrkrk", "krrrrrrk", "kgggggrk", "kkkkkkkk", "........"],
    cassette: ["kkkkkkkk", "kwwwwwwk", "kwkwwkwk", "kwkwwkwk", "kwwwwwwk", "kgggggk.", "kkkkkkkk", "........"],
    spray: ["..kk....", ".kGGk...", ".kppk...", ".kppk.p.", ".kppk..p", ".kppkp..", ".kppk...", ".kkkk..."],
    glitch: ["mcmcmcmc", "c.k.r.v.", "mkvkmkck", ".r.c.m.v", "vcmkcvmk", "k.v.c.r.", "cmvcmkmc", "v.c.m.k."]
  };

  const lienzosSprite = new Map();
  // Dibuja una figura en un lienzo aparte (una vez) y lo reutiliza; «tinte» pinta encima la capa de color de los élites.
  function lienzoDe(nombre, cuadro = 0, tinte = "", negativo = false) {
    const clave = nombre + ":" + cuadro + ":" + tinte + ":" + negativo;
    if (lienzosSprite.has(clave)) return lienzosSprite.get(clave);
    const filas = SPRITES[nombre] ? SPRITES[nombre][cuadro % SPRITES[nombre].length] : ICONOS[nombre];
    const ancho = Math.max(...filas.map(f => f.length)), alto = filas.length;
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho; lienzo.height = alto;
    const c = lienzo.getContext("2d");
    filas.forEach((fila, y) => [...fila].forEach((letra, x) => {
      if (!PALETA[letra] && letra !== "K") return;
      let color = PALETA[letra] || PALETA.k;
      if (negativo) color = "#" + (0xffffff ^ parseInt(color.slice(1), 16)).toString(16).padStart(6, "0");
      c.fillStyle = color;
      c.fillRect(x, y, 1, 1);
    }));
    if (tinte) {
      c.globalCompositeOperation = "source-atop";
      c.globalAlpha = .45;
      c.fillStyle = tinte;
      c.fillRect(0, 0, ancho, alto);
    }
    lienzosSprite.set(clave, lienzo);
    return lienzo;
  }

  // ------------------------------------------------------------------
  // 4. Música y sonidos, hechos con WebAudio (no se descarga ningún archivo)
  //    El tema es propio: lento, grave y lúgubre, en re menor (re · si bemol · sol · la).
  //    En los jefes se suma una batería hardcore punk con doble bombo.
  // ------------------------------------------------------------------
  // 14.2: la explosión de Deltarune (assets/drive/terceros), dibujada en el lienzo del juego
  const TIRA_EXPLOSION = Object.assign(new Image(), { src: "assets/drive/terceros/explosion-tira.webp" });
  const Sonido = (() => {
    let ctx = null, maestro = null, musica = null, reloj = 0, siguiente = 0, paso16 = 0, conBateria = false, sonando = false;
    let activado = true;
    try { activado = localStorage.getItem("bm-sonido") !== "no"; } catch {}
    const TEMPO = 74, SEMI = 60 / TEMPO / 4;
    const nota = n => 440 * Math.pow(2, (n - 69) / 12);
    // Acordes por compás (MIDI): re menor, si bemol, sol menor, la mayor; y una vuelta con fa y do
    const ACORDES = [[38, 50, 53, 57], [34, 50, 53, 58], [31, 50, 55, 58], [33, 49, 52, 57], [38, 50, 53, 57], [29, 48, 53, 57], [36, 48, 52, 55], [33, 49, 52, 57]];
    // Melodía: 8 compases × 16 semicorcheas; 0 es silencio, cada número es una nota que dura hasta la siguiente
    const MELODIA = [
      62, 0, 0, 0, 0, 0, 65, 0, 64, 0, 0, 0, 62, 0, 0, 0,
      58, 0, 0, 0, 0, 0, 0, 0, 62, 0, 61, 0, 62, 0, 0, 0,
      55, 0, 0, 0, 58, 0, 0, 0, 62, 0, 0, 0, 60, 0, 58, 0,
      57, 0, 0, 0, 0, 0, 0, 0, 61, 0, 0, 0, 64, 0, 0, 0,
      69, 0, 0, 0, 0, 0, 67, 0, 65, 0, 0, 0, 64, 0, 62, 0,
      65, 0, 0, 0, 0, 0, 64, 0, 60, 0, 0, 0, 0, 0, 0, 0,
      64, 0, 0, 0, 67, 0, 0, 0, 64, 0, 0, 0, 60, 0, 0, 0,
      61, 0, 0, 0, 0, 0, 0, 0, 57, 0, 0, 0, 0, 0, 0, 0
    ];
    function iniciar() {
      if (ctx || !activado) return !!ctx;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      ctx = new C();
      maestro = ctx.createGain();
      maestro.gain.value = .55;
      maestro.connect(ctx.destination);
      musica = ctx.createGain();
      musica.gain.value = .5;
      musica.connect(maestro);
      return true;
    }
    function tono(destino, tipo, frec, inicio, largo, volumen, filtro = 0, finFrec = 0) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(frec, inicio);
      if (finFrec) o.frequency.exponentialRampToValueAtTime(finFrec, inicio + largo);
      g.gain.setValueAtTime(.0001, inicio);
      g.gain.exponentialRampToValueAtTime(volumen, inicio + Math.min(.02, largo / 4));
      g.gain.exponentialRampToValueAtTime(.0001, inicio + largo);
      let salida = g;
      if (filtro) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtro; g.connect(f); salida = f; }
      o.connect(g); salida.connect(destino);
      o.start(inicio); o.stop(inicio + largo + .05);
    }
    let ruidoBuffer = null;
    function ruido(destino, inicio, largo, volumen, tipoFiltro, frec) {
      if (!ruidoBuffer) {
        ruidoBuffer = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate);
        const d = ruidoBuffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = ruidoBuffer;
      f.type = tipoFiltro; f.frequency.value = frec;
      g.gain.setValueAtTime(volumen, inicio);
      g.gain.exponentialRampToValueAtTime(.0001, inicio + largo);
      s.connect(f); f.connect(g); g.connect(destino);
      s.start(inicio); s.stop(inicio + largo + .02);
    }
    function programar() {
      while (siguiente < ctx.currentTime + .12) {
        const compas = Math.floor(paso16 / 16) % 8, enCompas = paso16 % 16, acorde = ACORDES[compas];
        // Bajo grave (diente de sierra filtrado) en el 1 y el 3, con la octava al final del compás
        if (enCompas === 0 || enCompas === 8) tono(musica, "sawtooth", nota(acorde[0]), siguiente, SEMI * 7, .16, 260);
        if (enCompas === 14) tono(musica, "sawtooth", nota(acorde[0] + 12), siguiente, SEMI * 2, .08, 320);
        // Colchón: el acorde entero, largo y bajito
        if (enCompas === 0) for (const n of acorde.slice(1)) tono(musica, "triangle", nota(n), siguiente, SEMI * 16, .035);
        // Melodía
        const m = MELODIA[compas * 16 + enCompas];
        if (m) {
          let largo = 1;
          while (largo < 8 && !MELODIA[(compas * 16 + enCompas + largo) % MELODIA.length]) largo++;
          tono(musica, "square", nota(m - 12), siguiente, SEMI * largo * .95, .028, 900);
        }
        // Batería hardcore punk de los jefes: doble bombo en semicorcheas, caja en 2 y 4, platillo en corcheas
        if (conBateria) {
          tono(musica, "sine", 120, siguiente, .09, .5, 0, 45);
          if (enCompas % 8 === 4) ruido(musica, siguiente, .14, .35, "bandpass", 1800);
          if (enCompas % 2 === 0) ruido(musica, siguiente, .04, .08, "highpass", 7000);
        }
        siguiente += SEMI;
        paso16++;
      }
    }
    return {
      get activado() { return activado; },
      alternar() {
        activado = !activado;
        try { localStorage.setItem("bm-sonido", activado ? "si" : "no"); } catch {}
        if (!activado) this.parar(); else this.musica(conBateria);
        return activado;
      },
      musica(bateria = false) {
        conBateria = bateria;
        if (!activado || !iniciar()) return;
        ctx.resume?.();
        if (sonando) return;
        sonando = true;
        siguiente = ctx.currentTime + .05;
        reloj = setInterval(programar, 30);
      },
      bateria(si) { conBateria = si; },
      parar() {
        clearInterval(reloj);
        sonando = false;
      },
      cerrar() { this.parar(); try { ctx?.close(); } catch {} ctx = null; },
      // Efectos cortos
      efecto(nombre) {
        if (!activado || !ctx) return;
        const t = ctx.currentTime;
        if (nombre === "disparo") tono(maestro, "square", 620, t, .06, .025, 0, 320);
        else if (nombre === "golpe") ruido(maestro, t, .05, .12, "bandpass", 1200);
        else if (nombre === "dano") { tono(maestro, "square", 180, t, .25, .12, 0, 70); ruido(maestro, t, .15, .1, "lowpass", 600); }
        else if (nombre === "explosion") { ruido(maestro, t, .6, .5, "lowpass", 700); tono(maestro, "sine", 90, t, .4, .4, 0, 30); }
        else if (nombre === "recoger") [0, .07, .14].forEach((d, i) => tono(maestro, "square", [660, 880, 1320][i], t + d, .08, .05));
        else if (nombre === "puerta") { tono(maestro, "triangle", 220, t, .12, .12); tono(maestro, "triangle", 330, t + .1, .16, .12); }
        else if (nombre === "jefe") [0, .12, .24, .36].forEach((d, i) => tono(maestro, "sawtooth", [110, 104, 98, 82][i], t + d, .2, .12, 900));
        else if (nombre === "muere") { ruido(maestro, t, .9, .4, "lowpass", 500); [0, .15, .3].forEach((d, i) => tono(maestro, "square", [330, 247, 165][i], t + d, .2, .08)); }
        else if (nombre === "glitch") for (let i = 0; i < 12; i++) tono(maestro, "square", azar(80, 2400), t + i * .04, .05, .06);
        else if (nombre === "bocina") { tono(maestro, "square", 392, t, .35, .07); tono(maestro, "square", 466, t, .35, .05); }
      }
    };
  })();

  // ------------------------------------------------------------------
  // 5. Datos
  // ------------------------------------------------------------------
  // Pisos: 10 piezas cada uno y un jefe al final. El orden se baraja en cada vuelta.
  const PISOS = [
    { id: "basural", nombre: "BASURAL", suelo: ["#4a4c3e", "#43453a", "#555848"], pared: "#26271f", borde: "#6d7058", enemigos: ["mosca", "raton", "bolsa"] },
    { id: "caneria", nombre: "CAÑERÍA", suelo: ["#2f5552", "#2a4d4a", "#38615d"], pared: "#152b29", borde: "#4f8c86", enemigos: ["cucaracha", "guaren", "mancha"] },
    { id: "cerro", nombre: "CERRO", suelo: ["#7a5031", "#6e482c", "#87593a"], pared: "#3c2414", borde: "#b07443", enemigos: ["paloma", "gaviota", "lata"] },
    { id: "ensayo", nombre: "SALA DE ENSAYO", suelo: ["#4a2f63", "#422a59", "#553770"], pared: "#21142e", borde: "#7d55a3", enemigos: ["parlantito", "cable", "raton"] },
    { id: "vagon", nombre: "EL VAGÓN", suelo: ["#6b2522", "#60211e", "#782a27"], pared: "#2e0f0d", borde: "#a83a33", enemigos: ["fantasma", "bolsa", "lata", "paloma"] },
    { id: "cabina", nombre: "LA CABINA", suelo: ["#16351c", "#133019", "#1b3f22"], pared: "#07160a", borde: "#3fa64f", enemigos: ["mosca", "raton", "bolsa", "lata", "cucaracha", "paloma", "gaviota", "parlantito", "cable", "fantasma", "guaren", "mancha"] }
  ];
  // Enemigos comunes: radio, vida y velocidad base
  const ENEMIGOS = {
    mosca: { r: 3, vida: 1.5, vel: .7, vuela: true },
    raton: { r: 5, vida: 3, vel: .75 },
    bolsa: { r: 5, vida: 4, vel: .8 },
    lata: { r: 4, vida: 3, vel: .3 },
    cucaracha: { r: 3, vida: 1, vel: 1.25 },
    paloma: { r: 4, vida: 3, vel: .45 },
    gaviota: { r: 5, vida: 3, vel: .9, vuela: true },
    parlantito: { r: 5, vida: 5, vel: 0, quieto: true },
    cable: { r: 4, vida: 4, vel: .35 },
    fantasma: { r: 4, vida: 3, vel: .5, vuela: true },
    guaren: { r: 7, vida: 10, vel: .32 },
    mancha: { r: 4, vida: 4, vel: 0, quieto: true }
  };
  const JEFES = {
    bolsamadre: "BOLSA MADRE", itamovil: "ITAMÓVIL", reyrata: "REY RATA", lardih: "LARDIH", buho: "BÚHO PARLANTE", djthc: "DJ TOLOZA",
    gaviotaplata: "GAVIOTA DE PLATA", supertoner: "SUPER TONER", hada: "HADA FANTASMA", portero: "EL PORTERO", micro: "LA 517", humedad: "LA MANCHA DE HUMEDAD"
  };
  // Jefes que no se pueden duplicar (élite gris): son de varias piezas
  const COMPUESTOS = new Set(["buho", "lardih", "humedad", "micro"]);
  const ELITES = [
    { id: "rojo", nombre: "ROJO", tinte: "#ff2a2a", peso: 1 },
    { id: "azul", nombre: "AZUL", tinte: "#2a6bff", peso: 1 },
    { id: "amarillo", nombre: "AMARILLO", tinte: "#ffd21a", peso: 1 },
    { id: "verde", nombre: "VERDE", tinte: "#25e05a", peso: 1 },
    { id: "morado", nombre: "MORADO", tinte: "#a133ff", peso: 1 },
    { id: "gris", nombre: "GRIS", tinte: "#9a9a9a", peso: 1 },
    { id: "naranjo", nombre: "NARANJO", tinte: "#ff7a1a", peso: 1 },
    { id: "negro", nombre: "NEGRO", tinte: "#000000", peso: .4 }
  ];
  const PASIVOS = {
    chela: ["CHELA", "más velocidad y cadencia, y a veces un disparo al azar"],
    faso: ["FASO", "disparo cargado: una nube que se queda en la sala"],
    marca: ["MARCA DEL DIABLO", "el doble de daño, la mitad de vida máxima"],
    microfono: ["MICRÓFONO", "tres disparos en arco"],
    pua: ["PÚA", "los disparos atraviesan"],
    tinnitus: ["TINNITUS", "una onda que daña alrededor"],
    cable: ["CABLE PELADO", "los disparos saltan a otro enemigo"],
    preventa: ["ENTRADA PREVENTA", "aturde a los enemigos al entrar"],
    completo: ["COMPLETO", "un corazón más de vida máxima"],
    vino: ["VINO EN CAJA", "disparos grandes, lentos y fuertes"],
    fotocopia: ["FOTOCOPIA", "a veces el disparo sale duplicado"],
    fanzine: ["FANZINE", "los disparos rebotan en las paredes"],
    cinta: ["CINTA DE OBRA", "una barrera al recibir daño"],
    audifonos: ["AUDÍFONOS", "las balas cerca de ti van lento"]
  };
  const ACTIVOS = {
    megafono: ["MEGÁFONO", "empuja a todos y borra balas", 3],
    encendedor: ["ENCENDEDOR", "una línea de fuego", 2],
    afiche: ["AFICHE", "atrae a los enemigos a la pared", 2],
    pedal: ["PEDAL DE DISTORSIÓN", "disparos dobles y rápidos por 5 s", 4],
    cassette: ["CASSETTE REBOBINADO", "vuelve 3 segundos atrás", 6],
    spray: ["LATA DE SPRAY", "un rayado que daña al pisarlo", 3]
  };

  // ------------------------------------------------------------------
  // 6. El juego
  // ------------------------------------------------------------------
  let ventana = null;
  function mejorGuardado() {
    try {
      const lista = JSON.parse(localStorage.getItem("bm-logros") || "{}").salasSinSenal;
      return Array.isArray(lista) ? Math.max(0, ...lista.map(Number).filter(Number.isFinite)) : 0;
    } catch { return 0; }
  }
  const anotar = (lista, valor) => document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista, valor } }));

  // Opciones (además de porCorte) sirven para probar: pieza, jefe, elite, items, activo.
  function abrir(opciones = {}) {
    if (ventana) return;
    const { porCorte = false, pagina = false } = opciones;
    const anterior = document.activeElement;
    const tactil = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

    // --- Ventana ---
    ventana = nodo("div", "ventana sin-senal noisac" + (pagina ? " en-pagina" : ""));
    ventana.setAttribute("role", "dialog");
    ventana.setAttribute("aria-label", "NOISAAC");
    ventana.setAttribute("aria-modal", "true");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "noisaac.exe"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    const aviso = nodo("p", "noisac-aviso", porCorte ? "Se cortó internet. Mientras vuelve la señal, limpia el basural." : "Limpia el basural, pieza por pieza.");
    aviso.setAttribute("aria-live", "polite");
    const lienzo = nodo("canvas");
    lienzo.width = W; lienzo.height = H;
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "NOISAAC: " + (tactil ? "palanca izquierda para moverse, derecha para disparar" : "WASD para moverse, flechas para disparar, E bomba, Q ítem activo, M sonido"));
    const pie = nodo("div", "sin-senal-pie");
    const marcador = nodo("span", "", "PIEZA 0 · PUNTOS 0");
    const botonSonido = nodo("button", "boton-sistema", Sonido.activado ? "Sonido: sí" : "Sonido: no");
    const cerrar = nodo("button", "boton-sistema", pagina ? "Volver al sitio" : "Cerrar");
    botonSonido.type = cerrar.type = "button";
    const botones = nodo("span", "noisac-botones");
    botones.append(botonSonido, cerrar);
    pie.append(marcador, botones);
    cuerpo.append(aviso, lienzo);
    // Controles táctiles: dos palancas y dos botones
    const mandos = nodo("div", "noisac-mandos");
    const palanca = clase => { const p = nodo("div", "noisac-palanca " + clase); p.append(nodo("span", "noisac-perilla")); return p; };
    const palancaMover = palanca("mover"), palancaDisparo = palanca("disparo");
    const botonBomba = nodo("button", "noisac-boton", "E"), botonActivo = nodo("button", "noisac-boton", "Q");
    botonBomba.type = botonActivo.type = "button";
    botonBomba.setAttribute("aria-label", "Bomba"); botonActivo.setAttribute("aria-label", "Ítem activo");
    const centroMandos = nodo("div", "noisac-centro");
    centroMandos.append(botonBomba, botonActivo);
    mandos.append(palancaMover, centroMandos, palancaDisparo);
    if (tactil) cuerpo.append(mandos);
    cuerpo.append(pie);
    ventana.append(barra, cuerpo);
    document.body.append(ventana);
    lienzo.focus();
    // En su página el juego ocupa toda la pantalla (css/componentes/dialogos.css). Si cabe sin
    // achicarse mucho, el lienzo usa una escala entera de píxeles del dispositivo, así cada píxel del
    // juego mide lo mismo; si no, usa todo el espacio.
    function ajustarLienzo() {
      if (!pagina) return;
      lienzo.style.width = "";
      const estilo = getComputedStyle(cuerpo);
      const ancho = cuerpo.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight) - 2;
      // Alto libre: la pantalla menos la barra de título, los márgenes y lo demás de la ventana
      const otros = [...cuerpo.children].filter(c => c !== lienzo);
      const separacion = parseFloat(estilo.rowGap) || 0;
      const alto = innerHeight - barra.offsetHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom)
        - otros.reduce((suma, c) => suma + c.offsetHeight, 0) - separacion * otros.length - 2;
      const maximo = Math.max(W, Math.min(ancho, alto * W / H));
      const dpr = devicePixelRatio || 1;
      const exacta = maximo * dpr / W, entera = Math.floor(exacta);
      lienzo.style.width = (entera >= 1 && (exacta - entera) / exacta <= .12 ? entera * W / dpr : maximo) + "px";
      ventana.style.setProperty("--ancho-lienzo", lienzo.offsetWidth + "px");  // el texto y el pie, alineados al lienzo
    }
    ajustarLienzo();
    addEventListener("resize", ajustarLienzo);
    const ctx = lienzo.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // --- Estado ---
    let fase = "titulo", reloj = 0, mejor = mejorGuardado();
    let J = null;           // la run
    const entrada = { teclas: new Set(), mover: null, apuntar: null, bomba: false, activo: false };

    function nuevoJugador() {
      return {
        x: CX, y: ABA - 16, r: 4, vel: 1.35, cadencia: 20, dano: 1, alcance: 44, velL: 2.6,
        vida: 6, vidaMax: 6, inv: 0, enfriar: 0, apunta: [0, -1], mira: [0, 1], paso: 0, items: {},
        carga: 0, chelaT: 0, tinnitusT: 0, cintaCd: 0, barrera: 0, pedal: 0, historial: []
      };
    }
    function empezar() {
      J = {
        pieza: 0, puntos: 0, j: nuevoJugador(), sala: null, guardada: null,
        orden: barajar(PISOS), vuelta: 0, jefesCola: barajar(Object.keys(JEFES)), jefesVencidos: 0,
        bombas: 1, activo: null, recientes: [], hackeado: false, glitch: 0,
        lagrimas: [], balas: [], peligros: [], part: [], bombasPuestas: [], rayos: [], ondas: [], caidas: [], explosiones: [],
        mensaje: null, vs: null, muerte: 0, nivel: 0
      };
      for (const id of opciones.items || []) tomarPasivo(id, true);
      if (opciones.activo) J.activo = { id: opciones.activo, carga: ACTIVOS[opciones.activo][2], max: ACTIVOS[opciones.activo][2] };
      if (opciones.pieza) J.pieza = opciones.pieza - 1;
      if (opciones.jefe) { J.pieza = 9; J.jefesCola = [opciones.jefe, ...J.jefesCola.filter(j => j !== opciones.jefe)]; if (opciones.elite) J.jefesCola = []; }
      fase = "jugando";
      if (J.pieza === 0) entrarSala(crearSala("tutorial", "abajo"));
      else siguientePieza("abajo");
      Sonido.musica(false);
    }
    const piso = () => J.orden[Math.floor(Math.max(0, J.pieza - 1) / 10) % J.orden.length];
    const nivel = () => J.nivel;

    // --- Salas ---
    function crearSala(tipo, entradaLado) {
      const sala = { tipo, entrada: entradaLado, salida: null, secreta: null, limpia: false, cerrada: false, rocas: [], pozos: [], enemigos: [], cosas: [], marcas: [] };
      const libres = LADOS.filter(l => l !== entradaLado);
      if (tipo === "tutorial") { sala.salida = "arriba"; sala.limpia = true; return sala; }
      if (tipo === "secreta") return sala;
      sala.salida = elegir(libres);
      // Piezas que terminan en 6: una pared esconde una sala secreta (se abre con bomba, con la sala limpia)
      if (tipo === "normal" && J.pieza % 10 === 6) sala.secreta = { lado: elegir(libres.filter(l => l !== sala.salida)), abierta: false };
      if (tipo === "normal") ponerRocas(sala);
      return sala;
    }
    // 14.2: salas de plantilla, como en The Binding of Isaac: un repertorio de formas (rocas «#», pozos «o»)
    // que se da vuelta al azar. Se prueba hasta que se pueda caminar de la puerta de entrada a la de salida
    // (y a la secreta) sin bombas; si ninguna sirve, la sala queda vacía. Los pozos no tienen fondo: nadie
    // camina por encima (Noise no se cae: son como paredes), pero las lágrimas, las balas y lo que vuela pasan.
    // A veces una roca va marcada con una X: con una bomba suelta algo (bomba, medio corazón o un ítem).
    const PLANTILLAS = [
      ["...............", "...............", "..#.........#..", "...............", "...............", "...............", "..#.........#..", "...............", "..............."],
      ["...............", "...............", "....ooo.ooo....", "....o.....o....", "...............", "....o.....o....", "....ooo.ooo....", "...............", "..............."],
      ["...............", ".......#.......", ".......#.......", "...............", ".###.......###.", "...............", ".......#.......", ".......#.......", "..............."],
      ["oo...........oo", "o.............o", "...............", "......###......", "......#.#......", "......###......", "...............", "o.............o", "oo...........oo"],
      ["...............", ".#...........#.", "..#.........#..", "...#.......#...", "...............", "...#.......#...", "..#.........#..", ".#...........#.", "..............."],
      ["...............", ".ooooo...ooooo.", "...............", "...............", "...............", "...............", "...............", ".ooooo...ooooo.", "..............."],
      ["...............", "...............", ".....#####.....", "....#.....#....", "...............", "....#.....#....", ".....#####.....", "...............", "..............."],
      ["...............", ".##.##...##.##.", "...............", ".#...........#.", ".#...........#.", ".#...........#.", "...............", ".##.##...##.##.", "..............."],
      ["...............", "...ooooooooo...", "...o.......o...", "...o.......o...", "...............", "...o.......o...", "...o.......o...", "...ooooooooo...", "..............."],
      ["...............", "...............", "..#..#...#..#..", "...............", "...............", "...............", "..#..#...#..#..", "...............", "..............."],
      ["...............", "..oo.......oo..", ".o...........o.", "...............", "...............", "...............", ".o...........o.", "..oo.......oo..", "..............."],
      ["...............", "..##.......##..", "..##.......##..", "...............", "......###......", "...............", "..##.......##..", "..##.......##..", "..............."],
      ["...............", "..###..........", "....###........", "......###......", "...............", "........###....", "..........###..", "...............", "..............."],
      ["...............", "...............", "...............", "ooooooo.ooooooo", "...............", "...............", "...............", "...............", "..............."],
      ["...............", ".#.#.#...#.#.#.", "...............", "..o.o.....o.o..", "...............", "..o.o.....o.o..", "...............", ".#.#.#...#.#.#.", "..............."],
      ["...............", "...............", "...............", "...............", "...............", "...............", "...............", "...............", "..............."]
    ];
    const CELDA_PUERTA = { arriba: [7, 0], abajo: [7, 8], izq: [0, 4], der: [14, 4] };
    function ponerRocas(sala) {
      const destinos = [sala.salida, sala.secreta?.lado].filter(Boolean);
      for (const plantilla of barajar(PLANTILLAS.slice(0, -1)).concat([PLANTILLAS[PLANTILLAS.length - 1]])) {
        const volteoX = Math.random() < .5, volteoY = Math.random() < .5;
        const grilla = (volteoY ? [...plantilla].reverse() : plantilla).map(f => [...(volteoX ? [...f].reverse().join("") : f)]);
        for (const [c, f] of Object.values(CELDA_PUERTA)) {  // frente a cada puerta, dos casillas libres
          grilla[f][c] = ".";
          grilla[f + (f === 0 ? 1 : f === 8 ? -1 : 0)][c + (c === 0 ? 1 : c === 14 ? -1 : 0)] = ".";
        }
        const alcanzable = caminable(grilla, CELDA_PUERTA[sala.entrada]);
        if (!destinos.every(l => alcanzable.has(CELDA_PUERTA[l].join(",")))) continue;
        sala.alcanzable = alcanzable;
        grilla.forEach((fila, f) => fila.forEach((letra, c) => {
          const celda = { x: IZQ + c * 16, y: ARR + f * 16, w: 16, h: 16 };
          if (letra === "#") sala.rocas.push(celda);
          else if (letra === "o") sala.pozos.push(celda);
        }));
        // una roca marcada a lo más por sala, y solo si se puede llegar a su lado
        const marcables = sala.rocas.filter(k => [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dc, df]) => alcanzable.has(((k.x - IZQ) / 16 + dc) + "," + ((k.y - ARR) / 16 + df))));
        if (marcables.length && Math.random() < .35) elegir(marcables).marca = true;
        return;
      }
    }
    // Casillas a las que se llega caminando desde «inicio» (sin pasar por rocas ni pozos)
    function caminable(grilla, inicio) {
      const vistas = new Set([inicio.join(",")]), cola = [inicio];
      while (cola.length) {
        const [c, f] = cola.shift();
        for (const [dc, df] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nf = f + df, k = nc + "," + nf;
          if (nc < 0 || nc > 14 || nf < 0 || nf > 8 || vistas.has(k) || grilla[nf][nc] !== ".") continue;
          vistas.add(k);
          cola.push([nc, nf]);
        }
      }
      return vistas;
    }
    // Un lugar sin rocas y lejos de Noisac (o de la puerta por donde va a entrar, si la sala es nueva)
    function puntoDeEntrada(lado) {
      const d = PUERTA[lado];
      return { x: d.x + (lado === "izq" ? 14 : lado === "der" ? -14 : 0), y: d.y + (lado === "arriba" ? 14 : lado === "abajo" ? -14 : 0) };
    }
    function lugarLibre(r, lejos = 70, sala = J.sala) {
      const desde = sala === J.sala ? J.j : puntoDeEntrada(sala.entrada);
      for (let i = 0; i < 60; i++) {
        const p = { x: azar(IZQ + 14, DER - 14), y: azar(ARR + 14, ABA - 14) };
        const celda = Math.floor((p.x - IZQ) / 16) + "," + Math.floor((p.y - ARR) / 16);
        if (!chocaRoca(p.x, p.y, r + 4, sala) && !chocaPozo(p.x, p.y, r + 2, sala) && (!sala.alcanzable || sala.alcanzable.has(celda)) && dist(p, desde) > lejos) return p;
      }
      return { x: CX, y: ARR + 24 };
    }
    function siguientePieza(entradaLado) {
      J.pieza++;
      J.nivel = Math.floor(J.jefesVencidos / 3);
      let sala;
      if (J.pieza === 666) { sala = crearSala("final", entradaLado); sala.enemigos.push(crearFinal()); }
      else if (J.pieza % 10 === 0) { sala = crearSala("jefe", entradaLado); sala.enemigos.push(...crearJefe()); }
      else {
        sala = crearSala("normal", entradaLado);
        const p = piso(), n = Math.min(8, 3 + J.nivel + Math.floor(azar(0, 2)) + (J.pieza % 10 > 5 ? 1 : 0));
        for (let i = 0; i < n; i++) {
          const tipo = elegir(p.enemigos);
          if (tipo === "cucaracha") { const base = lugarLibre(6, 70, sala); for (let k = 0; k < 3; k++) sala.enemigos.push(crearEnemigo(tipo, { x: base.x + azar(-8, 8), y: base.y + azar(-8, 8) }, sala)); i += 1; }
          else sala.enemigos.push(crearEnemigo(tipo, null, sala));
        }
      }
      entrarSala(sala);
      if (sala.tipo === "jefe" || sala.tipo === "final") {
        const jefe = sala.enemigos.find(e => e.jefe);
        fase = "vs";
        J.vs = { t: 0, nombre: jefe.nombre, sprite: jefe.sprite, elite: jefe.elite, final: sala.tipo === "final" };
        Sonido.efecto("jefe");
        Sonido.bateria(true);
      } else Sonido.bateria(false);
      if (J.pieza % 10 === 1 && J.pieza > 1) J.mensaje = { texto: piso().nombre, sub: "PISO " + (Math.floor((J.pieza - 1) / 10) + 1), t: 150 };
      if (J.pieza === 1) J.mensaje = { texto: piso().nombre, sub: "PISO 1", t: 150 };
      actualizarMarcador();
    }
    function entrarSala(sala) {
      J.sala = sala;
      J.lagrimas = []; J.balas = []; J.peligros = []; J.bombasPuestas = []; J.caidas = []; J.rayos = []; J.ondas = []; J.explosiones = [];
      const d = puntoDeEntrada(sala.entrada);
      J.j.x = d.x; J.j.y = d.y;
      J.j.historial = [];
      if (J.j.items.preventa) for (const e of sala.enemigos) e.aturdido = 60 + 30 * (J.j.items.preventa - 1);
      // Los enemigos no atacan apenas uno entra
      for (const e of sala.enemigos) e.espera = e.jefe ? 30 : 40;
    }

    // --- Colisiones ---
    function chocaRoca(x, y, r = 0, sala = J.sala) {
      return sala.rocas.some(k => x + r > k.x && x - r < k.x + k.w && y + r > k.y && y - r < k.y + k.h);
    }
    function chocaPozo(x, y, r = 0, sala = J.sala) {
      return (sala.pozos || []).some(k => x + r > k.x && x - r < k.x + k.w && y + r > k.y && y - r < k.y + k.h);
    }
    function puertaAbierta(lado) {
      const s = J.sala;
      if (lado === s.entrada && s.tipo === "secreta") return true;
      if (s.secreta && s.secreta.lado === lado && s.secreta.abierta) return true;
      return lado === s.salida && s.limpia && !s.cerrada;
    }
    // Mueve un círculo sin atravesar rocas ni paredes; devuelve qué paredes tocó
    function mover(o, dx, dy, r, { rocas = true, puertas = false } = {}) {
      let pared = "";
      o.x += dx;
      if (rocas && (chocaRoca(o.x, o.y, r) || chocaPozo(o.x, o.y, r))) { o.x -= dx; pared = "roca"; }
      o.y += dy;
      if (rocas && (chocaRoca(o.x, o.y, r) || chocaPozo(o.x, o.y, r))) { o.y -= dy; pared = "roca"; }
      const enPuertaH = Math.abs(o.x - CX) < 9, enPuertaV = Math.abs(o.y - CY) < 9;
      const minX = IZQ + r - (puertas && enPuertaV && puertaAbierta("izq") ? 14 : 0), maxX = DER - r + (puertas && enPuertaV && puertaAbierta("der") ? 14 : 0);
      const minY = ARR + r - (puertas && enPuertaH && puertaAbierta("arriba") ? 14 : 0), maxY = ABA - r + (puertas && enPuertaH && puertaAbierta("abajo") ? 14 : 0);
      if (o.x < minX) { o.x = minX; pared = "izq"; } else if (o.x > maxX) { o.x = maxX; pared = "der"; }
      if (o.y < minY) { o.y = minY; pared = "arriba"; } else if (o.y > maxY) { o.y = maxY; pared = "abajo"; }
      return pared;
    }
    const fueraDeSala = (o, margen = 0) => o.x < IZQ - margen || o.x > DER + margen || o.y < ARR - margen || o.y > ABA + margen;

    // --- Enemigos comunes ---
    function crearEnemigo(tipo, lugar, sala = J.sala) {
      const b = ENEMIGOS[tipo], m = 1 + J.nivel * .12, vida = b.vida * .7 * (1 + J.nivel * .2);  // 14.2: aguantan menos
      let p = lugar;
      if (!p && tipo === "mancha") {
        const lado = elegir(LADOS);
        p = lado === "arriba" || lado === "abajo" ? { x: azar(IZQ + 20, DER - 20), y: lado === "arriba" ? ARR + 6 : ABA - 6 } : { x: lado === "izq" ? IZQ + 6 : DER - 6, y: azar(ARR + 20, ABA - 20) };
        if (Math.abs(p.x - CX) < 20) p.x += 40;
        if (Math.abs(p.y - CY) < 16) p.y += 30;
      }
      if (!p) p = lugarLibre(b.r, 70, sala);
      return {
        tipo, x: p.x, y: p.y, r: b.r, vida, vidaMax: vida, vel: b.vel * m, vuela: !!b.vuela, quieto: !!b.quieto,
        t: Math.floor(azar(0, 120)), golpe: 0, aturdido: 0, espera: 0, vx: 0, vy: 0, estado: "", contacto: true, sprite: tipo
      };
    }
    function haciaJugador(e, vel, rocas = true) {
      const a = angulo(e, J.j);
      return mover(e, Math.cos(a) * vel, Math.sin(a) * vel, e.r, { rocas });
    }
    // 14.2: nadie empieza a disparar sin avisar. La primera bala de una ráfaga arma el aviso («!» y parpadeo,
    // medio segundo quieto); las de ese mismo cuadro se guardan y salen juntas al terminar, y las que se pidan
    // durante el aviso se pierden. Una ráfaga que sigue (balas a menos de 45 cuadros de la anterior) no vuelve a
    // avisar. Lo que no es un enemigo vivo (lo que cae del techo, una explosión al morir) dispara de una.
    function disparar(e, a, vel, extra = {}) {
      const avisa = !e.soltando && e.vida > 0 && reloj - (e.ultimaBala ?? -999) >= 45;
      if (avisa) {
        if (e.aviso > 0 && e.avisoDesde !== reloj) return;
        if (e.avisoDesde !== reloj) { e.aviso = e.jefe ? 34 : 26; e.avisoDesde = reloj; e.cola = []; }
        e.cola.push([a, vel, extra]);
        return;
      }
      if (e.vida > 0) e.ultimaBala = reloj;
      J.balas.push({ x: e.x, y: e.y, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, r: 2, vida: 360, color: PALETA.p, ...extra });
    }
    function soltarCola(e) {
      e.soltando = true;
      for (const [a, vel, extra] of e.cola || []) disparar(e, a, vel, extra);
      e.soltando = false;
      e.cola = [];
    }
    function anillo(e, n, vel, desfase = 0, extra = {}) { for (let i = 0; i < n; i++) disparar(e, desfase + i * Math.PI * 2 / n, vel, extra); }
    function abanico(e, n, vel, apertura, extra = {}) {
      const a = angulo(e, J.j);
      for (let i = 0; i < n; i++) disparar(e, a + (n === 1 ? 0 : (i / (n - 1) - .5) * apertura), vel, extra);
    }
    function pasoEnemigo(e) {
      const j = J.j;
      switch (e.tipo) {
        case "mosca":
          e.vx = e.vx * .9 + azar(-.3, .3); e.vy = e.vy * .9 + azar(-.3, .3);
          { const a = angulo(e, j); e.vx += Math.cos(a) * .05; e.vy += Math.sin(a) * .05; }
          mover(e, limitar(e.vx, -e.vel, e.vel), limitar(e.vy, -e.vel, e.vel), e.r, { rocas: false });
          break;
        case "raton": haciaJugador(e, e.vel); break;
        case "bolsa":
          if (!e.vx) { e.vx = (Math.random() < .5 ? -1 : 1) * e.vel; e.vy = (Math.random() < .5 ? -1 : 1) * e.vel; }
          { const x0 = e.x, y0 = e.y; const pared = mover(e, e.vx, e.vy, e.r);
            if (pared === "izq" || pared === "der" || (pared === "roca" && e.x === x0)) e.vx *= -1;
            if (pared === "arriba" || pared === "abajo" || (pared === "roca" && e.y === y0)) e.vy *= -1; }
          break;
        case "lata":
          haciaJugador(e, e.vel);
          if (dist(e, j) < e.r + j.r + 3) { e.vida = 0; }
          break;
        case "cucaracha": {
          const a = angulo(e, j) + Math.sin(e.t / 6) * 1.1;
          mover(e, Math.cos(a) * e.vel, Math.sin(a) * e.vel, e.r);
          break;
        }
        case "paloma":
          if (e.estado === "picada") {
            if (mover(e, e.vx, e.vy, e.r) || --e.cuenta <= 0) e.estado = "";
          } else if (e.estado === "apunta") {  // 14.2: medio segundo de aviso antes de lanzarse
            if (--e.cuenta <= 0) { const a = angulo(e, j); e.estado = "picada"; e.vx = Math.cos(a) * 2.4; e.vy = Math.sin(a) * 2.4; e.cuenta = 40; }
          } else {
            if (e.t % 90 === 0) { e.vx = azar(-.5, .5); e.vy = azar(-.5, .5); }
            mover(e, e.vx * e.vel, e.vy * e.vel, e.r);
            if (e.t % 200 === 199) { e.estado = "apunta"; e.cuenta = 26; }
          }
          break;
        case "gaviota":
          // Vuela alto (no se le puede dar) y baja a picotear donde estaba Noisac
          if (!e.estado) { e.estado = "alto"; e.cuenta = 150; }
          if (e.estado === "alto") {
            e.alto = true;
            const a = e.t / 40; mover(e, Math.cos(a) * e.vel, Math.sin(a * 1.3) * e.vel, e.r, { rocas: false });
            if (e.cuenta === 36) e.meta = { x: j.x, y: j.y };  // 14.2: marca el lugar antes de bajar
            if (--e.cuenta <= 0) { e.estado = "baja"; e.cuenta = 50; }
          } else if (e.estado === "baja") {
            const a = angulo(e, e.meta); mover(e, Math.cos(a) * 2.2, Math.sin(a) * 2.2, e.r, { rocas: false });
            if (dist(e, e.meta) < 3 || --e.cuenta <= 0) { e.estado = "suelo"; e.alto = false; e.cuenta = 70; }
          } else if (--e.cuenta <= 0) e.estado = "";
          e.contacto = !e.alto;
          break;
        case "parlantito":
          if (e.t % 120 === 0) for (let i = 0; i < 4; i++) disparar(e, i * Math.PI / 2, 1.2, { color: PALETA.v });
          break;
        case "cable":
          haciaJugador(e, e.vel);
          if (e.t % 16 === 0) J.peligros.push({ x: e.x, y: e.y, r: 4, t: 120, tipo: "chispa", jugador: true });
          break;
        case "fantasma":
          // Aparece y desaparece; invisible, ni golpea ni recibe golpes
          e.oculto = Math.floor(e.t / 100) % 3 === 2;
          haciaJugador(e, e.vel, false);
          e.contacto = !e.oculto;
          break;
        case "guaren":
          if (e.estado === "carga") {
            if (mover(e, e.vx, e.vy, e.r) || --e.cuenta <= 0) e.estado = "";
          } else {
            haciaJugador(e, e.vel);
            if ((Math.abs(e.x - j.x) < 6 || Math.abs(e.y - j.y) < 6) && e.t % 30 === 0) {
              const h = Math.abs(e.y - j.y) < 6;
              e.estado = "carga"; e.vx = h ? Math.sign(j.x - e.x) * 2.4 : 0; e.vy = h ? 0 : Math.sign(j.y - e.y) * 2.4; e.cuenta = 70;
            }
          }
          break;
        case "mancha":
          if (e.t % 150 === 0) abanico(e, 1, .9, 0, { r: 3, color: PALETA.n });
          break;
      }
    }

    // --- Jefes ---
    function elegirElite() {
      const total = ELITES.reduce((s, e) => s + e.peso, 0);
      let r = Math.random() * total;
      for (const e of ELITES) { r -= e.peso; if (r <= 0) return e; }
      return ELITES[0];
    }
    function crearJefe() {
      // Primero salen todos sin repetirse; después vuelven como élites
      let tipo, elite = null;
      if (J.jefesCola.length) tipo = J.jefesCola.shift();
      else {
        tipo = opciones.jefe && J.pieza === 10 ? opciones.jefe : elegir(Object.keys(JEFES));
        elite = opciones.elite && J.pieza === 10 ? ELITES.find(e => e.id === opciones.elite) : elegirElite();
        if (elite.id === "gris" && COMPUESTOS.has(tipo)) elite = ELITES[0];
      }
      const n = elite?.id === "gris" ? 2 : 1;
      const lista = [];
      for (let i = 0; i < n; i++) lista.push(...jefeBase(tipo, elite, n, i));
      return lista;
    }
    function jefeBase(tipo, elite, copias, indice) {
      const vidaBase = 42 * (1 + J.nivel * .35) * (elite?.id === "rojo" ? 1.5 : elite?.id === "negro" ? 1.3 : 1) / copias;
      const e = {
        tipo, jefe: true, nombre: JEFES[tipo], sprite: tipo, elite, x: CX + (copias > 1 ? (indice ? 40 : -40) : 0), y: ARR + 34,
        r: 10, vida: vidaBase, vidaMax: vidaBase, t: 0, golpe: 0, aturdido: 0, espera: 0, vx: 0, vy: 0, estado: "", cuenta: 0, contacto: true,
        vm: elite?.id === "azul" ? 1.4 : elite?.id === "negro" ? 1.2 : 1,
        cm: elite?.id === "amarillo" ? 1.5 : elite?.id === "negro" ? 1.25 : 1,
        escala: 2
      };
      const extras = [];
      switch (tipo) {
        case "bolsamadre": e.r = 15; e.vida = e.vidaMax = vidaBase * 1.1; e.grupos = 0; break;
        case "itamovil": e.r = 12; e.estado = "linea"; e.choques = 0; nuevaLinea(e); break;
        case "reyrata": e.r = 14; break;
        case "lardih": {
          e.r = 6; e.escala = 1.5; e.estado = "lardih"; e.y = CY; e.x = IZQ + 30; e.vx = 1.1; e.vy = 0; e.camino = []; e.largo = 8;
          e.vida = e.vidaMax = vidaBase * 1.2;
          break;
        }
        case "buho": {
          e.r = 10; e.vida = e.vidaMax = vidaBase * .8; e.vx = 1.6; e.vy = 1.1; e.x = CX - 50;
          extras.push({ tipo: "parlante", jefe: false, sprite: "parlante", escala: 1.5, x: CX, y: CY, r: 10, vida: 1, vidaMax: 1, t: 0, golpe: 0, aturdido: 0, espera: 30, invulnerable: true, contacto: true, duenio: e, cm: e.cm });
          break;
        }
        case "djthc": e.r = 13; e.vx = 1.3; e.vy = 1.3; break;
        case "gaviotaplata": e.r = 13; e.estado = "vuela"; e.cuenta = 200; break;
        case "supertoner": {
          e.r = 15; const esquinas = [[IZQ + 22, ARR + 16], [DER - 22, ARR + 16], [IZQ + 22, ABA - 16], [DER - 22, ABA - 16]];
          const [x, y] = esquinas[copias > 1 ? indice * 3 : Math.floor(azar(0, 2))]; e.x = x; e.y = y; break;
        }
        case "hada": e.r = 12; e.x = CX; e.y = CY - 10; break;
        case "portero": e.r = 11; e.x = CX + (copias > 1 ? (indice ? 30 : -30) : 0); e.y = ARR + 26; e.escudo = Math.PI / 2; e.casa = { x: e.x, y: e.y }; break;
        case "micro": e.r = 0; e.estado = "espera"; e.cuenta = 60; e.x = -60; e.y = CY; e.contacto = false; e.invisible = true; break;
        case "humedad": {
          e.r = 0; e.invisible = true; e.contacto = false; e.invulnerable = true; e.sprite = "mancha";
          const puntos = [[IZQ + 30, ARR + 4], [DER - 30, ARR + 4], [IZQ + 4, CY + 30], [DER - 4, CY - 30], [CX + 50, ABA - 4], [CX - 50, ABA - 4]];
          e.nucleos = puntos.map(([x, y], i) => ({ tipo: "nucleo", sprite: "nucleo", jefe: false, nucleo: true, escala: 1.5, x, y, r: 7, vida: vidaBase * 1.2 / 6, vidaMax: vidaBase * 1.2 / 6, t: i * 25, golpe: 0, aturdido: 0, espera: 30, contacto: true, duenio: e, cm: e.cm }));
          e.vida = e.vidaMax = vidaBase * 1.2;
          extras.push(...e.nucleos);
          break;
        }
      }
      return [e, ...extras];
    }
    function nuevaLinea(e) {
      const a = Math.floor(azar(0, 8)) * Math.PI / 4 + Math.PI / 8;
      e.vx = Math.cos(a) * 2.1 * e.vm; e.vy = Math.sin(a) * 2.1 * e.vm;
    }
    function crearFinal() {
      const vida = 170 * (1 + J.nivel * .2);
      return { tipo: "final", jefe: true, nombre: "???", sprite: "noisac", negativo: true, escala: 2, x: CX, y: ARR + 30, r: 8, vida, vidaMax: vida, t: 0, golpe: 0, aturdido: 0, espera: 0, vx: 0, vy: 0, contacto: true, vm: 1, cm: 1, giro: 0 };
    }
    const cada = (e, n) => e.t % Math.max(1, Math.round(n / (e.cm || 1))) === 0;
    function pasoJefe(e) {
      const j = J.j, vm = e.vm || 1;
      // Élites
      if (e.elite) {
        if (e.elite.id === "verde" && e.t % 14 === 0 && !e.invisible) J.peligros.push({ x: e.x, y: e.y, r: 7, t: 200, tipo: "toxico", jugador: true });
        if (e.elite.id === "morado" && e.t % 360 === 359 && J.sala.enemigos.length < 10) J.sala.enemigos.push(crearEnemigo(elegir(piso().enemigos)));
        if (e.elite.id === "naranjo") { e.aura = e.t % 300 > 240; if (e.aura) J.lagrimas = J.lagrimas.filter(l => dist(l, e) > 44 || (chispas(l.x, l.y, PALETA.o, 3), false)); }
      }
      switch (e.tipo) {
        case "bolsamadre": {
          const meta = e.meta || (e.meta = { x: azar(IZQ + 40, DER - 40), y: azar(ARR + 30, CY) });
          if (dist(e, meta) < 4) e.meta = null; else { const a = angulo(e, meta); mover(e, Math.cos(a) * .45 * vm, Math.sin(a) * .45 * vm, e.r, { rocas: false }); }
          if (cada(e, 150) && J.sala.enemigos.filter(x => x.tipo === "mosca").length < 12) {
            const n = 3 + Math.min(3, J.nivel);
            for (let i = 0; i < n; i++) J.sala.enemigos.push(crearEnemigo("mosca", { x: e.x + azar(-10, 10), y: e.y + azar(-6, 10) }));
            e.grupos++;
            if (e.grupos % 4 === 0) anillo(e, 16, 1.4);
          }
          break;
        }
        case "itamovil": {
          if (e.estado === "linea" || e.estado === "embiste") {
            const pared = mover(e, e.vx, e.vy, e.r, { rocas: false });
            if (pared) {
              anillo(e, 8, 1.5, Math.random());
              if (e.estado === "embiste") { e.estado = "linea"; e.choques = 0; nuevaLinea(e); break; }
              e.choques++;
              if (pared === "izq" || pared === "der") e.vx *= -1; else e.vy *= -1;
              if (e.choques >= 4) { e.estado = "persigue"; e.cuenta = 220; }
            }
          } else if (e.estado === "persigue") {
            haciaJugador(e, .95 * vm, false);
            if (--e.cuenta <= 0) { e.estado = "tintinea"; e.cuenta = 50; }
          } else if (e.estado === "tintinea") {
            if (--e.cuenta <= 0) { const a = angulo(e, j); e.estado = "embiste"; e.vx = Math.cos(a) * 3.3 * vm; e.vy = Math.sin(a) * 3.3 * vm; }
          }
          break;
        }
        case "reyrata": {
          e.x = CX + Math.sin(e.t / 90) * 70; e.y = ARR + 30 + Math.sin(e.t / 50) * 8;
          const fasePatron = Math.floor(e.t / 160) % 3;
          if (fasePatron === 0 && cada(e, 7)) disparar(e, e.t / 9, 1.3, { color: PALETA.y });
          if (fasePatron === 1 && cada(e, 50)) { anillo(e, 12, 1.2, e.t / 20); anillo(e, 12, .8, e.t / 20 + .26); }
          if (fasePatron === 2 && cada(e, 45)) abanico(e, 5, 1.7, 1.1);
          if (cada(e, 420) && e.t > 0) for (let i = 0; i < 3; i++) J.sala.enemigos.push(crearEnemigo("raton", { x: e.x + (i - 1) * 16, y: e.y + 14 }));
          break;
        }
        case "lardih": {
          // Ciempiés tipo Snake: avanza en línea recta y dobla en ángulo recto
          e.camino.unshift({ x: e.x, y: e.y });
          if (e.camino.length > e.largo * 9) e.camino.length = e.largo * 9;
          const vel = 1.15 * vm * (e.vida < e.vidaMax / 2 ? 1.3 : 1);
          const pared = mover(e, Math.sign(e.vx) * vel, Math.sign(e.vy) * vel, e.r, { rocas: false });
          if (pared || cada(e, 70) && Math.random() < .5) {
            const giros = e.vx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
            let [gx, gy] = elegir(giros);
            if (e.y + gy * 20 < ARR || e.y + gy * 20 > ABA) gy = -gy;
            if (e.x + gx * 20 < IZQ || e.x + gx * 20 > DER) gx = -gx;
            e.vx = gx; e.vy = gy;
          }
          if (e.vida < e.vidaMax / 2 && cada(e, 70)) abanico(e, 1, 1.6, 0, { color: PALETA.o });
          break;
        }
        case "buho": {
          e.vx += azar(-.25, .25); e.vy += azar(-.25, .25);
          const v = Math.hypot(e.vx, e.vy) || 1, vel = 1.7 * vm;
          e.vx = e.vx / v * vel; e.vy = e.vy / v * vel;
          const pared = mover(e, e.vx, e.vy, e.r, { rocas: false });
          if (pared === "izq" || pared === "der") e.vx *= -1;
          if (pared === "arriba" || pared === "abajo") e.vy *= -1;
          break;
        }
        case "parlante": {
          if (cada(e, 9) && Math.floor(e.t / 240) % 2 === 0) for (let i = 0; i < 4; i++) disparar(e, e.t / 30 + i * Math.PI / 2, 1.2, { color: PALETA.v });
          if (Math.floor(e.t / 240) % 2 === 1 && cada(e, 60)) anillo(e, 14, 1.1, Math.random());
          break;
        }
        case "djthc": {
          if (e.estado === "quieto") {
            if (cada(e, 20)) abanico(e, 5, 1.6, .9, { color: PALETA.n });
            if (--e.cuenta <= 0) e.estado = "";
          } else {
            const pared = mover(e, e.vx * vm, e.vy * vm, e.r, { rocas: false });
            if (pared === "izq" || pared === "der") e.vx *= -1;
            if (pared === "arriba" || pared === "abajo") e.vy *= -1;
            if (cada(e, 180)) { e.estado = "quieto"; e.cuenta = 60; }
          }
          break;
        }
        case "gaviotaplata": {
          if (e.estado === "vuela") {
            e.alto = true; e.contacto = false;
            e.x = CX + Math.cos(e.t / 45) * 80; e.y = CY - 10 + Math.sin(e.t / 45) * 40;
            if (cada(e, 36)) J.caidas.push({ x: azar(IZQ + 10, DER - 10), y: azar(ARR + 10, ABA - 10), t: 60 });
            if (--e.cuenta <= 0) { e.estado = "apunta"; e.meta = { x: j.x, y: j.y }; e.cuenta = 60; }
          } else if (e.estado === "apunta") {
            if (--e.cuenta <= 0) { e.estado = "cae"; e.cuenta = 30; }
          } else if (e.estado === "cae") {
            const a = angulo(e, e.meta); e.x += Math.cos(a) * Math.max(2, dist(e, e.meta) / 6); e.y += Math.sin(a) * Math.max(2, dist(e, e.meta) / 6);
            if (dist(e, e.meta) < 3) { e.estado = "suelo"; e.alto = false; e.contacto = true; e.cuenta = 100; anillo(e, 10, 1.3); Sonido.efecto("golpe"); }
          } else if (--e.cuenta <= 0) { e.estado = "vuela"; e.cuenta = 220; }
          break;
        }
        case "supertoner": {
          if (cada(e, 70)) abanico(e, 3, 1.5, .6, { r: 3, color: PALETA.w, rebota: 2, hoja: true });
          if (cada(e, 480) && e.t > 0 && J.sala.enemigos.filter(x => !x.jefe).length < 5) {
            J.sala.enemigos.push(crearEnemigo(elegir(piso().enemigos), { x: e.x + (e.x < CX ? 20 : -20), y: e.y + (e.y < CY ? 16 : -16) }));
            J.mensaje = { texto: "FOTOCOPIA!", t: 50 };
          }
          break;
        }
        case "hada": {
          e.x = CX + Math.sin(e.t / 70) * 30; e.y = CY - 10 + Math.cos(e.t / 55) * 12;
          const furiosa = e.vida < e.vidaMax / 2;
          if (cada(e, furiosa ? 90 : 110)) {
            const hueco = Math.floor(azar(0, 24));
            for (let i = 0; i < 24; i++) if ((i - hueco + 24) % 24 > 3) disparar(e, i * Math.PI / 12, .95, { color: PALETA.c });
            if (furiosa) { const h2 = (hueco + 12) % 24; for (let i = 0; i < 24; i++) if ((i - h2 + 24) % 24 > 3) disparar(e, i * Math.PI / 12 + .13, 1.25, { color: PALETA.m }); }
          }
          break;
        }
        case "portero": {
          // El escudo mira hacia Noisac, pero gira lento: hay que rodearlo
          const meta = angulo(e, j);
          let d = meta - e.escudo; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          e.escudo += limitar(d, -.022 * vm, .022 * vm);
          if (e.estado === "embiste") {
            if (mover(e, e.vx, e.vy, e.r, { rocas: false }) || --e.cuenta <= 0) { e.estado = "vuelve"; }
          } else if (e.estado === "vuelve") {
            const a = angulo(e, e.casa); mover(e, Math.cos(a) * .9 * vm, Math.sin(a) * .9 * vm, e.r, { rocas: false });
            if (dist(e, e.casa) < 3) e.estado = "";
          } else if (e.golpeado || cada(e, 260)) {
            e.golpeado = false; const a = angulo(e, j); e.estado = "embiste"; e.vx = Math.cos(a) * 2.7 * vm; e.vy = Math.sin(a) * 2.7 * vm; e.cuenta = 45;
          }
          break;
        }
        case "micro": {
          // La 517: avisa con la bocina, cruza por un carril y se bajan pasajeros
          if (e.estado === "espera") {
            if (--e.cuenta <= 0) { e.carril = elegir([ARR + 22, CY, ABA - 22]); e.lado = Math.random() < .5 ? 1 : -1; e.estado = "aviso"; e.cuenta = 70; Sonido.efecto("bocina"); }
          } else if (e.estado === "aviso") {
            if (--e.cuenta <= 0) { e.estado = "cruza"; e.y = e.carril; e.x = e.lado > 0 ? IZQ - 30 : DER + 30; e.invisible = false; e.contacto = true; e.bajados = 0; }
          } else if (e.estado === "cruza") {
            e.x += e.lado * 3 * vm;
            if (e.bajados < 2 && Math.abs(e.x - CX + (e.bajados ? 40 : -40) * e.lado) < 3 && J.sala.enemigos.filter(x => !x.jefe).length < 6) {
              J.sala.enemigos.push(crearEnemigo(elegir(piso().enemigos), { x: e.x, y: e.y + (e.y > CY ? -16 : 16) })); e.bajados++;
            }
            if (e.x < IZQ - 40 || e.x > DER + 40) { e.estado = "espera"; e.cuenta = 40; e.invisible = true; e.contacto = false; }
          }
          e.r = e.invisible ? 0 : 9;
          break;
        }
        case "nucleo": {
          if (cada(e, 130)) abanico(e, e.duenio.vida < e.duenio.vidaMax / 2 ? 3 : 1, 1, .5, { r: 3, color: PALETA.n });
          break;
        }
        case "humedad": {
          const vivos = e.nucleos.filter(n => n.vida > 0);
          e.vida = vivos.reduce((s, n) => s + n.vida, 0);
          if (!vivos.length) e.vida = 0;
          break;
        }
        case "final": {
          // [[???]]: un doble de Noisac que se mueve como él y dispara como él, pero peor
          const furioso = e.vida < e.vidaMax / 2;
          e.giro += .02 * (furioso ? 1.6 : 1);
          const meta = { x: j.x + Math.cos(e.giro) * 70, y: j.y + Math.sin(e.giro) * 50 };
          const a = angulo(e, meta); mover(e, Math.cos(a) * (furioso ? 1.6 : 1.2), Math.sin(a) * (furioso ? 1.6 : 1.2), e.r, { rocas: false });
          if (cada(e, furioso ? 22 : 30)) abanico(e, 3, 2, .5, { r: 3, color: PALETA.m });
          if (cada(e, 160)) for (let i = 0; i < 20; i++) disparar(e, i * Math.PI / 10 + e.t / 30, 1.1, { color: PALETA.r });
          if (furioso && cada(e, 90)) anillo(e, 10, 1.6, e.t / 13, { rebota: 1, color: PALETA.c });
          break;
        }
      }
    }

    // --- Ítems ---
    function tomarPasivo(id, silencioso = false) {
      const j = J.j, n = (j.items[id] || 0) + 1;
      j.items[id] = n;
      if (id === "marca") { j.vidaMax = Math.max(2, Math.floor(j.vidaMax / 4) * 2); j.vida = Math.min(j.vida, j.vidaMax); }
      if (id === "completo") j.vidaMax = Math.min(24, j.vidaMax + 2);
      recalcular();
      j.vida = Math.min(j.vidaMax, j.vida + 2);  // todos curan un corazón
      if (!silencioso) { J.mensaje = { texto: PASIVOS[id][0], sub: PASIVOS[id][1], t: 170 }; Sonido.efecto("recoger"); aviso.textContent = PASIVOS[id][0] + ": " + PASIVOS[id][1] + "."; }
    }
    function recalcular() {
      const j = J.j, it = id => Math.min(j.items[id] || 0, 3);
      j.vel = 1.35 + .14 * it("chela");
      j.cadencia = Math.max(6, (20 - 3 * it("chela")) * (j.items.microfono ? 1.15 : 1));
      j.dano = Math.pow(2, Math.min(j.items.marca || 0, 3)) * Math.pow(1.4, it("vino"));
      j.velL = 2.6 * Math.pow(.8, it("vino"));
    }
    function tomarActivo(id) {
      const max = ACTIVOS[id][2];
      J.activo = { id, carga: max, max };
      J.recientes = [id, ...J.recientes].slice(0, 2);
      J.mensaje = { texto: ACTIVOS[id][0], sub: ACTIVOS[id][1] + " · Q", t: 170 };
      aviso.textContent = ACTIVOS[id][0] + ": " + ACTIVOS[id][1] + ". Se usa con Q.";
      Sonido.efecto("recoger");
    }
    function usarActivo() {
      const a = J.activo, j = J.j;
      if (!a || a.carga < a.max) return;
      a.carga = 0;
      const [dx, dy] = j.apunta;
      if (a.id === "megafono") {
        for (const e of J.sala.enemigos) if (!e.jefe || !e.invulnerable) { const ang = angulo(j, e); mover(e, Math.cos(ang) * 40, Math.sin(ang) * 40, e.r || 1, { rocas: false }); e.aturdido = 40; }
        J.balas = J.balas.filter(b => dist(b, j) > 70);
        J.ondas.push({ x: j.x, y: j.y, r: 4, max: 70, color: PALETA.w });
      } else if (a.id === "encendedor") {
        for (let i = 1; i <= 8; i++) J.peligros.push({ x: j.x + dx * i * 10, y: j.y + dy * i * 10, r: 6, t: 150, tipo: "fuego", enemigo: true });
      } else if (a.id === "afiche") {
        const p = { x: j.x, y: j.y };
        while (!fueraDeSala(p, -6)) { p.x += dx * 4; p.y += dy * 4; }
        J.afiche = { x: limitar(p.x, IZQ + 4, DER - 4), y: limitar(p.y, ARR + 4, ABA - 4), t: 300 };
      } else if (a.id === "pedal") j.pedal = 300;
      else if (a.id === "cassette") {
        const antes = j.historial[j.historial.length - 1];
        if (antes) { j.x = antes.x; j.y = antes.y; j.vida = Math.max(j.vida, antes.vida); }
        J.ondas.push({ x: j.x, y: j.y, r: 4, max: 40, color: PALETA.c });
      } else if (a.id === "spray") J.peligros.push({ x: j.x, y: j.y, r: 20, t: 420, tipo: "spray", enemigo: true });
      Sonido.efecto("recoger");
    }

    // --- Disparos de Noisac ---
    function lagrima(a, extra = {}) {
      const j = J.j, it = j.items;
      J.lagrimas.push({
        x: j.x, y: j.y - 2, vx: Math.cos(a) * j.velL, vy: Math.sin(a) * j.velL, r: it.vino ? 3 : 2, dano: j.dano,
        vida: j.alcance * (it.vino ? 1.2 : 1), perfora: it.pua ? 1 + it.pua : 0, golpeados: new Set(), rebotes: it.fanzine || 0, ...extra
      });
    }
    function disparo(a, fuerza = 1) {
      const j = J.j, it = j.items;
      const n = it.microfono ? (it.microfono > 1 ? 5 : 3) : 1;
      const angulos = [];
      for (let i = 0; i < n; i++) angulos.push(a + (n === 1 ? 0 : (i / (n - 1) - .5) * .22 * (n - 1)));
      for (const b of angulos) {
        if (it.faso) {
          const tam = (4 + 1.5 * Math.min(it.faso - 1, 3)) * (it.vino ? 1.5 : 1);
          lagrima(b, { r: tam, dano: j.dano * 3 * fuerza, vel: .7, vx: Math.cos(b) * j.velL * .7, vy: Math.sin(b) * j.velL * .7, nube: true, perfora: 99 });
        } else lagrima(b);
        if (j.pedal) { const p = b + Math.PI / 2; lagrima(b, { x: j.x + Math.cos(p) * 4, y: j.y - 2 + Math.sin(p) * 4 }); }
        if (it.fotocopia && Math.random() < .2 + .12 * (it.fotocopia - 1)) lagrima(b + azar(-.15, .15));
      }
      Sonido.efecto("disparo");
    }

    // --- Daño ---
    function chispas(x, y, color, n = 5) {
      for (let i = 0; i < n; i++) J.part.push({ x, y, vx: azar(-1.2, 1.2), vy: azar(-1.2, 1.2), t: Math.floor(azar(12, 24)), color });
    }
    function herir(cuanto = 1) {
      const j = J.j;
      if (j.inv > 0 || fase !== "jugando") return;
      if (J.nivel >= 3) cuanto++;
      j.vida -= cuanto;
      j.inv = 70;
      Sonido.efecto("dano");
      chispas(j.x, j.y, PALETA.r, 8);
      if (j.items.cinta && j.cintaCd <= 0) { j.barrera = 180; j.cintaCd = 600; }
      if (j.vida <= 0) morir();
    }
    function danar(e, cuanto, l) {
      if (e.invulnerable || e.oculto || e.alto || e.vida <= 0) return false;
      // El Portero: el escudo frena los disparos de frente
      if (e.tipo === "portero" && l) {
        const desde = Math.atan2(l.y - e.y, l.x - e.x);
        let d = desde - e.escudo; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        if (Math.abs(d) < 1) { chispas(l.x, l.y, PALETA.y, 3); return "escudo"; }
        e.golpeado = true;
      }
      e.vida -= cuanto;
      e.golpe = 6;
      if (e.duenio && e.duenio.tipo === "humedad") e.duenio.golpe = 6;
      Sonido.efecto("golpe");
      return true;
    }
    function morir() {
      fase = "muerta";
      J.muerte = 0;
      Sonido.efecto("muere");
      Sonido.parar();
      guardarPuntaje();
      aviso.textContent = "Noisac cayó en la pieza " + J.pieza + ". " + J.puntos + " puntos.";
    }
    function guardarPuntaje() {
      if (J && J.puntos > mejor) { mejor = J.puntos; anotar("salasSinSenal", mejor); }
    }

    // --- Bombas ---
    function ponerBomba() {
      if (!J.bombas || J.bombasPuestas.length > 2) return;
      J.bombas--;
      J.bombasPuestas.push({ x: J.j.x, y: J.j.y, t: 90 });
    }
    function explotar(b) {
      const R = 32;
      Sonido.efecto("explosion");
      J.ondas.push({ x: b.x, y: b.y, r: 6, max: R, color: PALETA.o });
      chispas(b.x, b.y, PALETA.o, 16); chispas(b.x, b.y, PALETA.y, 10);
      for (const e of J.sala.enemigos) if (dist(e, b) < R + (e.r || 0)) danar(e, 8 + J.nivel * 2);
      if (dist(J.j, b) < R) herir(2);
      J.sala.rocas = J.sala.rocas.filter(k => {
        if (Math.hypot(k.x + 8 - b.x, k.y + 8 - b.y) > R) return true;
        if (k.marca) {  // 14.2: la roca marcada suelta algo
          const r = Math.random(), x = k.x + 8, y = k.y + 8;
          J.sala.cosas.push(r < .12 ? { tipo: "pasivo", id: elegir(Object.keys(PASIVOS)), x, y } : r < .56 ? { tipo: "bomba", x, y } : { tipo: "medio", x, y });
          J.mensaje = { texto: "¡ROCA MARCADA!", t: 70 };
        }
        return false;
      });
      J.explosiones.push({ x: b.x, y: b.y, t: 0 });  // 14.2: la explosión de Deltarune, también dentro del juego
      J.balas = J.balas.filter(x => dist(x, b) > R);
      const s = J.sala;
      if (s.secreta && !s.secreta.abierta && s.limpia && dist(b, PUERTA[s.secreta.lado]) < 38) {
        s.secreta.abierta = true;
        Sonido.efecto("puerta");
        J.mensaje = { texto: "¡UN PASADIZO!", t: 90 };
        aviso.textContent = "Se abrió un pasadizo secreto.";
      }
    }

    // --- Cambio de sala ---
    function cruzarPuerta(lado) {
      const s = J.sala;
      Sonido.efecto("puerta");
      if (s.tipo === "secreta") { const vuelta = J.guardada; J.guardada = null; J.sala = vuelta; entrarSalaGuardada(vuelta, OPUESTO[lado]); return; }
      if (s.secreta && s.secreta.lado === lado && s.secreta.abierta) {
        J.guardada = s;
        const sec = crearSala("secreta", OPUESTO[lado]);
        const opciones2 = Object.keys(ACTIVOS).filter(id => !J.recientes.includes(id) && id !== J.activo?.id);
        if (!s.secreta.tomado) sec.cosas.push({ tipo: "activo", id: elegir(opciones2), x: CX, y: CY });
        sec.limpia = true;
        sec.origen = s;
        entrarSala(sec);
        J.mensaje = { texto: "SALA SECRETA", t: 90 };
        return;
      }
      siguientePieza(OPUESTO[lado]);
    }
    function entrarSalaGuardada(sala, lado) {
      J.lagrimas = []; J.balas = []; J.peligros = []; J.bombasPuestas = [];
      const d = PUERTA[lado];
      J.j.x = d.x + (lado === "izq" ? 14 : lado === "der" ? -14 : 0);
      J.j.y = d.y + (lado === "arriba" ? 14 : lado === "abajo" ? -14 : 0);
    }
    function salaLimpia() {
      const s = J.sala;
      if (s.limpia) return;
      s.limpia = true;
      if (s.tipo === "normal" || s.tipo === "jefe") {
        J.puntos = Math.max(J.puntos, J.pieza);
        if (J.activo && J.activo.carga < J.activo.max) J.activo.carga++;
        actualizarMarcador();
      }
      if (s.tipo === "jefe") {
        J.jefesVencidos++;
        s.cerrada = true;  // hay que tomar el ítem para seguir
        s.cosas.push({ tipo: "pasivo", id: elegir(Object.keys(PASIVOS)), x: CX, y: CY });
        Sonido.bateria(false);
        aviso.textContent = "Jefe vencido. Toma el ítem para seguir.";
      } else if (s.tipo === "final") {
        s.cerrada = true;
        s.cosas.push({ tipo: "glitch", id: "glitch", x: CX, y: CY });
        Sonido.bateria(false);
      } else if (s.tipo === "normal") {
        // Botín raro: bomba (en promedio una cada 6 salas) y medio corazón (una cada 15, solo con media vida o menos)
        if (Math.random() < 1 / 6) s.cosas.push({ tipo: "bomba", x: CX, y: CY });
        else if (J.j.vida <= J.j.vidaMax / 2 && Math.random() < 1 / 15) s.cosas.push({ tipo: "medio", x: CX, y: CY });
      }
      Sonido.efecto("puerta");
    }
    function recoger(c) {
      const j = J.j;
      if (c.tipo === "bomba") { J.bombas = Math.min(99, J.bombas + 1); Sonido.efecto("recoger"); return true; }
      if (c.tipo === "medio") { if (j.vida >= j.vidaMax) return false; j.vida = Math.min(j.vidaMax, j.vida + 1); Sonido.efecto("recoger"); return true; }
      if (c.tipo === "pasivo") { tomarPasivo(c.id); J.sala.cerrada = false; return true; }
      if (c.tipo === "activo") { tomarActivo(c.id); if (J.sala.origen?.secreta) J.sala.origen.secreta.tomado = true; return true; }
      if (c.tipo === "glitch") { empezarGlitch(); return true; }
      return false;
    }
    function empezarGlitch() {
      fase = "glitch";
      J.glitch = 0;
      J.hackeado = true;
      Sonido.parar();
      Sonido.efecto("glitch");
      aviso.textContent = "PARTIDA CORRUPTA. Cierra el juego.";
      guardarPuntaje();
    }

    // --- Paso del juego (60 por segundo) ---
    const FLECHAS = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
    function paso() {
      reloj++;
      if (fase === "vs") { if (++J.vs.t > 150) fase = "jugando"; return; }
      if (fase === "muerta") { J.muerte++; actualizarParticulas(); return; }
      if (fase === "glitch") { J.glitch++; return; }
      if (fase !== "jugando") return;
      const j = J.j, s = J.sala, it = j.items;
      // Moverse
      let mx = 0, my = 0;
      if (entrada.mover) [mx, my] = entrada.mover;
      else {
        if (entrada.teclas.has("a")) mx--; if (entrada.teclas.has("d")) mx++;
        if (entrada.teclas.has("w")) my--; if (entrada.teclas.has("s")) my++;
        const d = Math.hypot(mx, my); if (d) { mx /= d; my /= d; }
      }
      if (mx || my) { j.paso++; j.mira = [mx, my]; }
      const antesX = j.x, antesY = j.y;
      mover(j, mx * j.vel, my * j.vel, j.r, { puertas: true });
      // ¿Cruzó una puerta?
      for (const lado of LADOS) {
        const d = PUERTA[lado];
        const pasado = lado === "arriba" ? j.y < ARR - 4 : lado === "abajo" ? j.y > ABA + 4 : lado === "izq" ? j.x < IZQ - 4 : j.x > DER + 4;
        if (pasado && puertaAbierta(lado) && dist(j, d) < 16) { cruzarPuerta(lado); return; }
      }
      if (j.x !== antesX || j.y !== antesY) j.historial.unshift({ x: antesX, y: antesY, vida: j.vida });
      else j.historial.unshift(j.historial[0] || { x: j.x, y: j.y, vida: j.vida });
      if (j.historial.length > 180) j.historial.length = 180;
      // Disparar
      let apunta = entrada.apuntar;
      if (!apunta) {
        const flecha = [...entrada.teclas].reverse().find(k => FLECHAS[k]);
        if (flecha) apunta = FLECHAS[flecha];
      }
      if (apunta) j.apunta = apunta;
      const ang = Math.atan2(j.apunta[1], j.apunta[0]);
      if (it.faso) {
        const max = j.cadencia * 3 * (j.pedal ? .6 : 1);
        if (apunta) j.carga = Math.min(max, j.carga + 1);
        else if (j.carga > 0) { if (j.carga > max * .25) disparo(ang, j.carga / max); j.carga = 0; }
      } else if (apunta && j.enfriar <= 0) {
        disparo(ang);
        j.enfriar = j.cadencia * (j.pedal ? .55 : 1);
      }
      if (it.chela && apunta && reloj % Math.round(110 / Math.min(it.chela, 3)) === 0) lagrima(azar(0, Math.PI * 2));
      if (entrada.bomba) { entrada.bomba = false; ponerBomba(); }
      if (entrada.activo) { entrada.activo = false; usarActivo(); }
      j.inv = Math.max(0, j.inv - 1); j.enfriar--; j.cintaCd--; j.barrera = Math.max(0, j.barrera - 1); j.pedal = Math.max(0, j.pedal - 1);
      if (it.tinnitus && reloj % Math.max(70, 190 - 40 * (it.tinnitus - 1)) === 0) {
        J.ondas.push({ x: j.x, y: j.y, r: 4, max: 32, color: PALETA.c });
        for (const e of s.enemigos) if (dist(e, j) < 34 + (e.r || 0)) danar(e, .9 * j.dano);
      }
      // Lágrimas
      for (const l of J.lagrimas) {
        l.x += l.vx; l.y += l.vy;
        if (l.nube) { l.vx *= .985; l.vy *= .985; }
        l.vida--;
        if (!l.nube && chocaRoca(l.x, l.y, 1)) { l.vida = 0; chispas(l.x, l.y, PALETA.g, 2); }
        if (l.x < IZQ + 2 || l.x > DER - 2) { if (l.rebotes > 0) { l.rebotes--; l.vx *= -1; l.x = limitar(l.x, IZQ + 2, DER - 2); } else l.vida = 0; }
        if (l.y < ARR + 2 || l.y > ABA - 2) { if (l.rebotes > 0) { l.rebotes--; l.vy *= -1; l.y = limitar(l.y, ARR + 2, ABA - 2); } else l.vida = 0; }
        for (const e of s.enemigos) {
          if (l.vida <= 0) break;
          if (l.golpeados.has(e)) continue;
          const partes = partesDe(e);
          if (!partes.some(p => dist(l, p) < l.r + (e.r || 0) + 1)) continue;
          const r = danar(e, l.dano, l);
          if (!r) continue;
          if (l.nube) { l.golpeados.add(e); continue; }
          if (r === "escudo") { l.vida = 0; continue; }
          l.golpeados.add(e);
          chispas(l.x, l.y, PALETA.w, 2);
          if (it.cable) {
            let saltos = it.cable, desde = e;
            const tocados = new Set([e]);
            while (saltos-- > 0) {
              const otro = s.enemigos.filter(x => !tocados.has(x) && x.vida > 0 && !x.invulnerable && dist(x, desde) < 60).sort((a, b) => dist(a, desde) - dist(b, desde))[0];
              if (!otro) break;
              danar(otro, l.dano * .5);
              J.rayos.push({ x1: desde.x, y1: desde.y, x2: otro.x, y2: otro.y, t: 8 });
              tocados.add(otro); desde = otro;
            }
          }
          if (l.perfora > 0) l.perfora--; else l.vida = 0;
        }
        if (l.vida <= 0 && l.nube) J.peligros.push({ x: l.x, y: l.y, r: l.r + 2, t: 120 + 50 * Math.min((it.faso || 1) - 1, 3), tipo: "nube", enemigo: true, dano: j.dano * .35 });
      }
      J.lagrimas = J.lagrimas.filter(l => l.vida > 0);
      // Enemigos
      for (const e of s.enemigos) {
        if (e.vida <= 0) continue;
        e.t++;
        if (e.golpe > 0) e.golpe--;
        if (e.espera > 0) { e.espera--; continue; }
        if (e.aturdido > 0) { e.aturdido--; e.t--; continue; }
        if (e.aviso > 0) { if (--e.aviso === 0) soltarCola(e); continue; }  // 14.2: quieto mientras avisa
        if (J.afiche && !e.jefe && !e.quieto && !e.nucleo && e.tipo !== "parlante") {
          const a = angulo(e, J.afiche); mover(e, Math.cos(a) * (e.vel || .5), Math.sin(a) * (e.vel || .5), e.r, { rocas: !e.vuela });
        } else if (e.jefe || e.nucleo || e.tipo === "parlante") pasoJefe(e);
        else pasoEnemigo(e);
        if (e.contacto && !e.oculto && !e.alto && !e.invisible && e.vida > 0) {
          const partes = partesDe(e);
          if (partes.some(p => dist(p, j) < (e.r || 0) + j.r)) herir(1);
        }
      }
      // Muertes
      for (const e of s.enemigos) {
        if (e.vida > 0 || e.muerto) continue;
        e.muerto = true;
        chispas(e.x, e.y, e.jefe ? PALETA.r : PALETA.g, e.jefe ? 30 : 8);
        if (e.tipo === "lata") { anillo(e, 6, 1.4, 0, { color: PALETA.o }); if (dist(e, j) < 18) herir(1); J.ondas.push({ x: e.x, y: e.y, r: 3, max: 18, color: PALETA.o }); J.explosiones.push({ x: e.x, y: e.y, t: 0 }); Sonido.efecto("explosion"); }
        if (e.jefe) J.explosiones.push({ x: e.x, y: e.y, t: 0, grande: true });
        if (e.tipo === "buho") for (const x of s.enemigos) if (x.duenio === e) { x.vida = 0; x.invulnerable = false; }
        if (e.jefe) Sonido.efecto("muere");
      }
      s.enemigos = s.enemigos.filter(e => !e.muerto);
      // Si cayeron todos los jefes, se van también sus esbirros
      if ((s.tipo === "jefe" || s.tipo === "final") && !s.limpia && !s.enemigos.some(e => e.jefe)) {
        for (const e of s.enemigos) chispas(e.x, e.y, PALETA.g, 6);
        s.enemigos = [];
      }
      if (!s.enemigos.length && !s.limpia && s.tipo !== "tutorial" && s.tipo !== "secreta") salaLimpia();
      // Balas enemigas
      for (const b of J.balas) {
        const lento = it.audifonos && dist(b, j) < 40 + 10 * (it.audifonos - 1) ? .45 : 1;
        b.x += b.vx * lento; b.y += b.vy * lento; b.vida--;
        if (b.rebota && (b.x < IZQ || b.x > DER)) { b.vx *= -1; b.rebota--; b.x = limitar(b.x, IZQ, DER); }
        if (b.rebota && (b.y < ARR || b.y > ABA)) { b.vy *= -1; b.rebota--; b.y = limitar(b.y, ARR, ABA); }
        if (fueraDeSala(b, 2) || chocaRoca(b.x, b.y, 0)) b.vida = 0;
        if (j.barrera && dist(b, j) < 18) { b.vida = 0; chispas(b.x, b.y, PALETA.y, 2); }
        if (b.vida > 0 && dist(b, j) < b.r + j.r - 1) { b.vida = 0; herir(1); }
      }
      J.balas = J.balas.filter(b => b.vida > 0);
      for (const c of J.caidas) if (--c.t <= 0) { anillo(c, 6, 1.1, Math.random(), { color: PALETA.g }); chispas(c.x, c.y, PALETA.g, 5); if (dist(c, j) < 8) herir(1); }
      J.caidas = J.caidas.filter(c => c.t > 0);
      // Peligros en el suelo
      for (const p of J.peligros) {
        p.t--;
        if (p.jugador && dist(p, j) < p.r + j.r - 1) herir(1);
        if (p.enemigo && reloj % 12 === 0) for (const e of s.enemigos) if (dist(p, e) < p.r + (e.r || 0)) danar(e, p.dano || (p.tipo === "fuego" ? 1 : .6));
      }
      J.peligros = J.peligros.filter(p => p.t > 0);
      for (const b of J.bombasPuestas) if (--b.t <= 0) explotar(b);
      J.bombasPuestas = J.bombasPuestas.filter(b => b.t > 0);
      if (J.afiche && --J.afiche.t <= 0) J.afiche = null;
      // Cosas del suelo
      if (s.limpia || s.tipo === "secreta") s.cosas = s.cosas.filter(c => !(dist(c, j) < 10 && recoger(c)));
      actualizarParticulas();
      if (J.mensaje && --J.mensaje.t <= 0) J.mensaje = null;
    }
    function actualizarParticulas() {
      for (const p of J.part) { p.x += p.vx; p.y += p.vy; p.vx *= .92; p.vy *= .92; p.t--; }
      J.part = J.part.filter(p => p.t > 0);
      for (const o of J.ondas) o.r += 2.2;
      J.ondas = J.ondas.filter(o => o.r < o.max);
      for (const x of J.explosiones) x.t++;
      J.explosiones = J.explosiones.filter(x => x.t < 17 * 3);
      for (const r of J.rayos) r.t--;
      J.rayos = J.rayos.filter(r => r.t > 0);
    }
    // Los jefes largos chocan por partes: el ciempiés por segmentos y la micro por su largo
    function partesDe(e) {
      if (e.estado === "lardih") return [e, ...cuerpoLardih(e)];
      if (e.tipo === "micro" && !e.invisible) return [-18, 0, 18].map(dx => ({ x: e.x + dx, y: e.y }));
      return [e];
    }
    function cuerpoLardih(e) {
      const partes = [];
      for (let i = 1; i < e.largo; i++) { const p = e.camino[i * 9]; if (p) partes.push(p); }
      return partes;
    }

    // --- Dibujo ---
    function ancho(texto, esc = 1) { return [...texto].length * 4 * esc - esc; }
    function letras(texto, x, y, color = PALETA.w, esc = 1, alin = "izq", sombra = PALETA.k) {
      const t = [...String(texto).toUpperCase()].map(c => SIN_TILDE[c] || c);
      let x0 = alin === "centro" ? Math.round(x - ancho(t.join(""), esc) / 2) : alin === "der" ? x - ancho(t.join(""), esc) : x;
      for (const capa of sombra ? [[sombra, esc], [color, 0]] : [[color, 0]]) {
        ctx.fillStyle = capa[0];
        let cx = x0 + (capa[1] ? Math.max(1, esc / 2) : 0);
        const cy = y + (capa[1] ? Math.max(1, esc / 2) : 0);
        for (const c of t) {
          const g = LETRA[c];
          if (g) for (let i = 0; i < 15; i++) if (g[i] === "1") ctx.fillRect(cx + (i % 3) * esc, cy + Math.floor(i / 3) * esc, esc, esc);
          cx += 4 * esc;
        }
      }
    }
    function sprite(nombre, x, y, { cuadro = 0, tinte = "", esc = 1, alfa = 1, negativo = false } = {}) {
      const l = lienzoDe(nombre, cuadro, tinte, negativo);
      ctx.globalAlpha = alfa;
      ctx.drawImage(l, Math.round(x - l.width * esc / 2), Math.round(y - l.height * esc / 2), l.width * esc, l.height * esc);
      ctx.globalAlpha = 1;
    }
    function ruidoFondo(n, color) {
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) ctx.fillRect(Math.floor(Math.random() * W), Math.floor(Math.random() * H), 1, 1);
    }
    function dibujarSala() {
      const s = J.sala, p = s.tipo === "tutorial" ? PISOS[0] : s.tipo === "secreta" ? { suelo: ["#202020", "#1b1b1b", "#262626"], pared: "#0b0b0b", borde: "#5a5a5a" } : s.tipo === "final" ? { suelo: ["#0f0f12", "#141419", "#0b0b0e"], pared: "#000", borde: "#ff3b30" } : piso();
      ctx.fillStyle = p.pared; ctx.fillRect(0, 0, W, H);
      // Ladrillos de la pared
      ctx.fillStyle = p.borde;
      for (let y = 2; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) if (y < ARR - 1 || y > ABA || x < IZQ - 2 || x > DER) ctx.fillRect(x, y, 9, 1);
      // Baldosas
      for (let r = 0; r < 9; r++) for (let c = 0; c < 15; c++) {
        const h = (c * 7 + r * 13 + J.pieza * 5) % 11;
        ctx.fillStyle = p.suelo[h % 3];
        ctx.fillRect(IZQ + c * 16, ARR + r * 16, 16, 16);
        if (h === 3) { ctx.fillStyle = p.pared; ctx.fillRect(IZQ + c * 16 + 4, ARR + r * 16 + 9, 3, 1); }
      }
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(IZQ, ARR, DER - IZQ, 3); ctx.fillRect(IZQ, ARR, 3, ABA - ARR);
      ctx.fillStyle = p.borde; ctx.fillRect(IZQ - 2, ARR - 2, DER - IZQ + 4, 2); ctx.fillRect(IZQ - 2, ABA, DER - IZQ + 4, 2); ctx.fillRect(IZQ - 2, ARR, 2, ABA - ARR); ctx.fillRect(DER, ARR, 2, ABA - ARR);
      // Puertas
      for (const lado of LADOS) {
        const esEntrada = lado === s.entrada && s.tipo !== "tutorial", esSalida = lado === s.salida, sec = s.secreta && s.secreta.lado === lado;
        if (!esEntrada && !(esSalida && s.limpia) && !(sec && (s.secreta.abierta || s.limpia))) continue;
        const d = PUERTA[lado], h = lado === "arriba" || lado === "abajo";
        const x = h ? d.x - 10 : (lado === "izq" ? 0 : DER), y = h ? (lado === "arriba" ? 0 : ABA) : d.y - 10, w = h ? 20 : P, al = h ? P : 20;
        if (sec && !s.secreta.abierta) {
          // Grietas: se abre con una bomba
          ctx.fillStyle = PALETA.k;
          const cx = h ? d.x : (lado === "izq" ? IZQ - 3 : DER + 2), cy = h ? (lado === "arriba" ? ARR - 3 : ABA + 2) : d.y;
          for (let i = -6; i <= 6; i += 2) ctx.fillRect(cx + (h ? i : (i % 4) / 2), cy + (h ? (i % 4) / 2 : i), 1, 1);
          continue;
        }
        const abierta = puertaAbierta(lado) || esEntrada;
        ctx.fillStyle = PALETA.k; ctx.fillRect(x, y, w, al);
        ctx.fillStyle = sec ? "#5a5a5a" : p.borde;
        if (h) { ctx.fillRect(x - 2, y, 2, al); ctx.fillRect(x + w, y, 2, al); } else { ctx.fillRect(x, y - 2, w, 2); ctx.fillRect(x, y + al, w, 2); }
        if (!abierta || (esEntrada && s.tipo !== "secreta")) {
          ctx.fillStyle = p.borde;
          for (let i = 3; i < (h ? w : al); i += 5) h ? ctx.fillRect(x + i, y, 2, al) : ctx.fillRect(x, y + i, w, 2);
        }
      }
      // Suelo tallado de la primera sala
      if (s.tipo === "tutorial") {
        const tallado = "rgba(0,0,0,.45)";
        letras("NOISAAC", CX, ARR + 12, tallado, 1, "centro", "");
        if (tactil) {
          letras("PALANCA IZQ: MOVERSE", CX, CY - 22, tallado, 1, "centro", "");
          letras("PALANCA DER: DISPARAR", CX, CY - 12, tallado, 1, "centro", "");
          letras("E: BOMBA   Q: ITEM", CX, CY - 2, tallado, 1, "centro", "");
        } else {
          letras("WASD: MOVERSE", CX, CY - 22, tallado, 1, "centro", "");
          letras("FLECHAS: DISPARAR", CX, CY - 12, tallado, 1, "centro", "");
          letras("E: BOMBA   Q: ITEM   M: SONIDO", CX, CY - 2, tallado, 1, "centro", "");
        }
        letras("^ SALIDA ^", CX, ARR + 24, tallado, 1, "centro", "");
      }
      // 14.2: los pozos sin fondo (negro con borde de tierra y un brillo de estática al fondo) y la roca marcada
      for (const k of s.pozos || []) {
        ctx.fillStyle = "#050406"; ctx.fillRect(k.x, k.y, 16, 16);
        ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(k.x, k.y, 16, 3);
        ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(k.x + 4 + (k.x * 7 + reloj / 9 | 0) % 8, k.y + 6 + (k.y * 3) % 7, 1, 1);
        const vecino = (dx, dy) => (s.pozos || []).some(o => o.x === k.x + dx && o.y === k.y + dy);
        ctx.fillStyle = "#6d5a44";
        if (!vecino(0, -16)) ctx.fillRect(k.x, k.y, 16, 1);
        if (!vecino(0, 16)) ctx.fillRect(k.x, k.y + 15, 16, 1);
        if (!vecino(-16, 0)) ctx.fillRect(k.x, k.y, 1, 16);
        if (!vecino(16, 0)) ctx.fillRect(k.x + 15, k.y, 1, 16);
      }
      for (const k of s.rocas) {
        sprite("roca", k.x + 8, k.y + 8);
        if (k.marca) {  // la X de las rocas que sueltan algo
          ctx.strokeStyle = PALETA.y; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(k.x + 9, k.y + 8); ctx.lineTo(k.x + 14, k.y + 13); ctx.moveTo(k.x + 14, k.y + 8); ctx.lineTo(k.x + 9, k.y + 13); ctx.stroke();
        }
      }
    }
    function dibujarEnemigo(e) {
      if (e.invisible && e.tipo !== "micro") return;
      const tinte = e.golpe > 0 && e.golpe % 2 ? "#ffffff" : e.elite ? e.elite.tinte : "";
      const cuadro = Math.floor(e.t / 10) % 2;
      if (e.tipo === "micro") {
        if (e.estado === "aviso" && Math.floor(e.t / 6) % 2) { ctx.fillStyle = "rgba(255,59,48,.35)"; ctx.fillRect(IZQ, e.carril - 9, DER - IZQ, 18); letras("<< 517 >>", CX, e.carril - 2, PALETA.y, 1, "centro"); }
        if (e.estado === "cruza") { sprite("micro", e.x, e.y, { tinte, esc: 2 }); letras("517", e.x, e.y + 2, PALETA.k, 1, "centro", ""); }
        return;
      }
      if (e.tipo === "humedad") return;
      if (e.estado === "lardih") {
        const partes = cuerpoLardih(e);
        for (let i = partes.length - 1; i >= 0; i--) sprite("lardihcuerpo", partes[i].x, partes[i].y, { tinte, esc: 1.5 });
        sprite("lardih", e.x, e.y, { tinte, esc: 1.5 });
        return;
      }
      if (e.nucleo) {
        // Mancha que se extiende alrededor de cada núcleo
        ctx.fillStyle = "rgba(22,112,58,.45)";
        const r = 10 + Math.sin(e.t / 20) * 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, r * 1.6, r, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (e.alto) {
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 8, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
        sprite(e.sprite, e.x, e.y - 10, { cuadro, tinte, esc: e.escala || 1 });
      } else {
        const blink = (e.tipo === "itamovil" && e.estado === "tintinea" && Math.floor(e.t / 4) % 2);
        sprite(e.sprite, e.x, e.y, { cuadro, tinte: blink ? "#ff3b30" : tinte, esc: e.escala || 1, alfa: e.oculto ? .2 : 1, negativo: !!e.negativo });
      }
      if (e.tipo === "gaviotaplata" && e.estado === "apunta") {
        ctx.strokeStyle = PALETA.r; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.meta.x, e.meta.y, 8 + Math.sin(e.t / 3) * 2, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.tipo === "portero") {
        ctx.strokeStyle = PALETA.y; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, 10, e.escudo - .9, e.escudo + .9); ctx.stroke();
        ctx.strokeStyle = PALETA.k; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, 12, e.escudo - .9, e.escudo + .9); ctx.stroke();
      }
      if (e.aura) { ctx.strokeStyle = PALETA.o; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, 44, 0, Math.PI * 2); ctx.stroke(); }
      if (e.aturdido > 0 && !e.jefe) letras("*", e.x, e.y - e.r - 8, PALETA.y, 1, "centro");
      // 14.2: el aviso antes de cada ataque: «!» sobre la cabeza (como el que ve a Snake) y un anillo que se cierra
      const avisando = e.aviso > 0 || (e.tipo === "paloma" && e.estado === "apunta");
      if (avisando) {
        const t = e.aviso > 0 ? e.aviso / (e.jefe ? 34 : 26) : e.cuenta / 26;
        letras("!", e.x, e.y - (e.r || 6) - 12 - (e.alto ? 10 : 0), Math.floor(reloj / 4) % 2 ? PALETA.r : PALETA.y, e.jefe ? 2 : 1, "centro");
        ctx.strokeStyle = PALETA.r; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, (e.r || 6) + 2 + t * 10, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.tipo === "gaviota" && e.estado === "alto" && e.meta && e.cuenta <= 36) {  // dónde va a bajar
        ctx.strokeStyle = PALETA.r; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(e.meta.x, e.meta.y, 4 + e.cuenta / 6, 0, Math.PI * 2); ctx.stroke();
      }
    }
    function dibujarNoisac() {
      const j = J.j;
      if (j.inv > 0 && Math.floor(j.inv / 4) % 2) return;
      sprite("noisac", j.x, j.y - 3, { cuadro: Math.floor(j.paso / 8) % 2 });
      // Pelo de estática
      for (let i = 0; i < 7; i++) { ctx.fillStyle = Math.random() < .5 ? PALETA.w : PALETA.G; ctx.fillRect(Math.round(j.x - 4 + Math.random() * 8), Math.round(j.y - 11 + Math.random() * 2), 1, 1); }
      if (j.barrera) { ctx.strokeStyle = Math.floor(reloj / 4) % 2 ? PALETA.y : PALETA.k; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.x, j.y - 2, 13, 0, Math.PI * 2); ctx.stroke(); }
      if (j.items.faso && j.carga > 0) {
        const max = j.cadencia * 3;
        ctx.fillStyle = PALETA.k; ctx.fillRect(j.x - 7, j.y - 15, 14, 3);
        ctx.fillStyle = j.carga >= max ? PALETA.v : PALETA.g; ctx.fillRect(j.x - 6, j.y - 14, Math.round(12 * j.carga / max), 1);
      }
    }
    function corazones() {
      const j = J.j;
      for (let i = 0; i < j.vidaMax / 2; i++) {
        const x = 4 + (i % 6) * 8, y = 2 + Math.floor(i / 6) * 7, v = j.vida - i * 2;
        if (v >= 2) sprite("corazon", x + 3, y + 3);
        else if (v === 1) { sprite("corazon", x + 3, y + 3, { alfa: .25 }); sprite("mediocorazon", x + 3, y + 3); }
        else sprite("corazon", x + 3, y + 3, { alfa: .25 });
      }
    }
    function dibujarHud() {
      corazones();
      sprite("bomba", 60, 7);
      letras("×" + J.bombas, 65, 5, PALETA.w);
      letras("PIEZA " + J.pieza, CX, 3, PALETA.w, 1, "centro");
      if (J.pieza > 0) letras(J.sala.tipo === "secreta" || J.sala.tipo === "final" ? "???" : piso().nombre, CX, 10, PALETA.g, 1, "centro");
      if (J.activo) {
        sprite(J.activo.id, DER - 6, 7);
        for (let i = 0; i < J.activo.max; i++) { ctx.fillStyle = i < J.activo.carga ? PALETA.v : PALETA.G; ctx.fillRect(DER + 4, 12 - i * 3, 3, 2); }
      }
      const jefes = J.sala.enemigos.filter(e => e.jefe);
      if (jefes.length && fase === "jugando") {
        const vida = jefes.reduce((s, e) => s + Math.max(0, e.vida), 0), max = jefes.reduce((s, e) => s + e.vidaMax, 0);
        ctx.fillStyle = PALETA.k; ctx.fillRect(CX - 61, ABA + 6, 122, 6);
        ctx.fillStyle = PALETA.R; ctx.fillRect(CX - 60, ABA + 7, 120, 4);
        ctx.fillStyle = jefes[0].elite ? jefes[0].elite.tinte === "#000000" ? "#777" : jefes[0].elite.tinte : PALETA.r;
        ctx.fillRect(CX - 60, ABA + 7, Math.ceil(120 * vida / max), 4);
      }
    }
    function dibujarCosas() {
      for (const c of J.sala.cosas) {
        const flota = Math.sin(reloj / 12) * 2;
        if (c.tipo === "bomba") sprite("bomba", c.x, c.y);
        else if (c.tipo === "medio") sprite("mediocorazon", c.x + 2, c.y);
        else {
          sprite("pedestal", c.x, c.y + 6);
          sprite(c.id, c.x, c.y - 4 + flota);
          if (dist(c, J.j) < 34) {
            const [nombre, desc] = c.tipo === "pasivo" ? PASIVOS[c.id] : c.tipo === "activo" ? ACTIVOS[c.id] : ["???", "."];
            letras(nombre, c.x, c.y - 20, PALETA.y, 1, "centro");
            letras(desc, c.x, c.y - 13, PALETA.w, 1, "centro");
          }
        }
      }
    }
    function dibujarEscena() {
      dibujarSala();
      for (const p of J.peligros) {
        const colores = { fuego: [PALETA.o, PALETA.r], nube: ["rgba(200,200,190,.5)", "rgba(240,240,230,.35)"], chispa: [PALETA.y, PALETA.w], toxico: ["rgba(56,209,106,.5)", "rgba(22,112,58,.5)"], spray: ["rgba(255,63,207,.35)", "rgba(255,63,207,.2)"] }[p.tipo];
        ctx.fillStyle = colores[Math.floor((reloj + p.x) / 6) % 2];
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      for (const c of J.caidas) { ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(c.x, c.y, 6 - c.t / 15, 2, 0, 0, Math.PI * 2); ctx.fill(); }
      if (J.afiche) sprite("afiche", J.afiche.x, J.afiche.y);
      dibujarCosas();
      for (const b of J.bombasPuestas) sprite("bomba", b.x, b.y, { tinte: Math.floor(b.t / (b.t < 30 ? 3 : 8)) % 2 ? "#ff3b30" : "" });
      const orden = [...J.sala.enemigos].sort((a, b) => a.y - b.y);
      for (const e of orden) dibujarEnemigo(e);
      if (fase !== "glitch" || J.glitch < 30) dibujarNoisac();
      for (const l of J.lagrimas) {
        if (l.nube) { ctx.fillStyle = "rgba(225,225,215,.75)"; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill(); continue; }
        ctx.fillStyle = PALETA.k; ctx.fillRect(Math.round(l.x - l.r) - 1, Math.round(l.y - l.r) - 1, l.r * 2 + 2, l.r * 2 + 2);
        ctx.fillStyle = J.j.items.pua ? PALETA.y : PALETA.c; ctx.fillRect(Math.round(l.x - l.r), Math.round(l.y - l.r), l.r * 2, l.r * 2);
      }
      for (const b of J.balas) {
        ctx.fillStyle = PALETA.k; ctx.fillRect(Math.round(b.x - b.r) - 1, Math.round(b.y - b.r) - 1, b.r * 2 + 2, b.r * 2 + 2);
        ctx.fillStyle = b.color; ctx.fillRect(Math.round(b.x - b.r), Math.round(b.y - b.r), b.r * 2, b.r * 2);
      }
      for (const p of J.part) { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      for (const o of J.ondas) { ctx.strokeStyle = o.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.stroke(); }
      // 14.2: la explosión de la carpeta del colectivo (17 cuadros de 79 × 119), en chico
      if (TIRA_EXPLOSION.complete && TIRA_EXPLOSION.naturalWidth) for (const x of J.explosiones) {
        const k = Math.min(16, Math.floor(x.t / 3)), esc = x.grande ? .5 : .32;
        ctx.drawImage(TIRA_EXPLOSION, k * 79, 0, 79, 119, Math.round(x.x - 39.5 * esc), Math.round(x.y - 100 * esc), Math.round(79 * esc), Math.round(119 * esc));
      }
      for (const r of J.rayos) {
        ctx.strokeStyle = PALETA.y; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.x1, r.y1);
        ctx.lineTo((r.x1 + r.x2) / 2 + azar(-4, 4), (r.y1 + r.y2) / 2 + azar(-4, 4)); ctx.lineTo(r.x2, r.y2); ctx.stroke();
      }
      dibujarHud();
      if (J.mensaje) {
        letras(J.mensaje.texto, CX, CY - 40, PALETA.y, 2, "centro");
        if (J.mensaje.sub) letras(J.mensaje.sub, CX, CY - 26, PALETA.w, 1, "centro");
      }
    }
    function dibujarTitulo() {
      ctx.fillStyle = "#121014"; ctx.fillRect(0, 0, W, H);
      ruidoFondo(500, "#2a272c"); ruidoFondo(200, "#3c3940");
      // 14.2: NOISAAC, con las letras que tiemblan un poco, como escritas a mano
      [..."NOISAAC"].forEach((letra, i) => {
        const x = CX - 6 * 16 / 2 * 1.05 + i * 17, y = 30 + Math.round(Math.sin(i * 1.7 + reloj / 40) * 2);
        letras(letra, x + 1, y + 1, "#5a0d08", 4, "centro");
        letras(letra, x, y, i % 3 === 1 ? PALETA.y : PALETA.w, 4, "centro");
      });
      letras("LIMPIA EL BASURAL", CX, 56, PALETA.g, 1, "centro");
      sprite("noisac", CX, 98, { esc: 3, cuadro: Math.floor(reloj / 20) % 2 });
      for (let i = 0; i < 20; i++) { ctx.fillStyle = Math.random() < .5 ? PALETA.w : PALETA.G; ctx.fillRect(Math.round(CX - 12 + Math.random() * 24), Math.round(98 - 24 + Math.random() * 6), 3, 3); }
      sprite("bolsa", CX - 50, 106, { esc: 2 }); sprite("raton", CX + 50, 108, { esc: 2, cuadro: Math.floor(reloj / 15) % 2 });
      if (Math.floor(reloj / 30) % 2) letras(tactil ? "[[TOCA PARA COMENZAR]]" : "[[PRESIONA CUALQUIER TECLA PARA COMENZAR]]", CX, 142, PALETA.v, 1, "centro");
      letras("MEJOR: " + mejor + " PIEZAS", CX, 160, PALETA.g, 1, "centro");
    }
    function dibujarVs() {
      const v = J.vs, entra = Math.min(1, v.t / 30);
      ctx.fillStyle = "#0b090d"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = v.final ? "#3a0a0a" : "#24112e";
      for (let i = -H; i < W; i += 14) { ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H, 0); ctx.lineTo(i + H + 6, 0); ctx.lineTo(i + 6, H); ctx.fill(); }
      sprite("noisac", 60 - (1 - entra) * 80, 80, { esc: 4 });
      const jefe = J.sala.enemigos.find(e => e.jefe);
      const l = lienzoDe(jefe.sprite, 0, v.elite ? v.elite.tinte : "", !!jefe.negativo);
      const esc = Math.max(1, Math.floor(48 / Math.max(l.width, l.height)));
      sprite(jefe.sprite, W - 64 + (1 - entra) * 80, 80, { esc, tinte: v.elite ? v.elite.tinte : "", negativo: !!jefe.negativo });
      letras("[[NOISAC]]", 60, 124, PALETA.w, 1, "centro");
      letras("VS", CX, 72, PALETA.r, 3, "centro");
      letras("[[" + v.nombre + "]]", W - 64, 124, PALETA.y, 1, "centro");
      if (v.elite) letras("ÉLITE " + v.elite.nombre, W - 64, 132, v.elite.tinte === "#000000" ? PALETA.g : v.elite.tinte, 1, "centro");
      letras("PIEZA " + J.pieza, CX, 150, PALETA.g, 1, "centro");
    }
    function dibujarGlitch() {
      dibujarEscena();
      const g = J.glitch;
      for (let i = 0; i < Math.min(40, 4 + g / 3); i++) {
        const y = Math.floor(azar(0, H)), h = Math.floor(azar(1, 10)), dx = Math.floor(azar(-30, 30));
        ctx.drawImage(lienzo, 0, y, W, h, dx, y, W, h);
      }
      for (let i = 0; i < Math.min(60, g / 2); i++) { ctx.fillStyle = elegir([PALETA.m, PALETA.c, PALETA.v, PALETA.r, PALETA.k]); ctx.fillRect(azar(0, W), azar(0, H), azar(2, 30), azar(1, 4)); }
      if (g > 90) letras("PARTIDA CORRUPTA", CX + azar(-2, 2), CY - 10, elegir([PALETA.r, PALETA.w, PALETA.c]), 2, "centro");
      if (g > 150) letras("01000011 01001000 01010101 01010000 01000001 01001100 01001111".slice(0, Math.floor((g - 150) / 2)), CX, CY + 10, PALETA.v, 1, "centro");
      if (g > 260) letras("CIERRA EL JUEGO", CX, CY + 24, PALETA.w, 1, "centro");
    }
    function dibujar() {
      ctx.imageSmoothingEnabled = false;
      if (fase === "titulo" || !J) return dibujarTitulo();
      if (fase === "vs") return dibujarVs();
      if (fase === "glitch") return dibujarGlitch();
      dibujarEscena();
      if (fase === "muerta") {
        ctx.fillStyle = "rgba(0,0,0,.7)"; ctx.fillRect(0, 0, W, H);
        letras("FIN DE LA RUN", CX, 50, PALETA.r, 2, "centro");
        letras("PIEZA " + J.pieza + " · " + J.puntos + " PUNTOS", CX, 78, PALETA.w, 1, "centro");
        letras("MEJOR: " + mejor, CX, 90, PALETA.g, 1, "centro");
        if (J.muerte > 60 && Math.floor(reloj / 30) % 2) letras(tactil ? "[[TOCA PARA OTRA RUN]]" : "[[UNA TECLA PARA OTRA RUN]]", CX, 120, PALETA.v, 1, "centro");
      }
    }
    function actualizarMarcador() {
      marcador.textContent = J ? "PIEZA " + J.pieza + " · PUNTOS " + J.puntos + " · MEJOR " + Math.max(mejor, J.puntos) : "MEJOR " + mejor;
    }

    // --- Bucle ---
    let pedido = 0, ultimo = 0, acumulado = 0;
    const cuadro = t => {
      pedido = requestAnimationFrame(cuadro);
      if (document.hidden) { ultimo = 0; return; }
      if (!ultimo) ultimo = t;
      acumulado += Math.min(100, t - ultimo);
      ultimo = t;
      while (acumulado >= PASO) { paso(); acumulado -= PASO; if (fase === "titulo") reloj++; }
      dibujar();
    };
    actualizarMarcador();
    pedido = requestAnimationFrame(cuadro);
    // Solo para probar el juego desde la consola: BM_NOISAC.abrir({ prueba: true, jefe: "hada" })
    if (opciones.prueba) window.BM_NOISAC.prueba = { estado: () => J, fase: () => fase, empezar };

    // --- Controles ---
    function accion() {
      if (fase === "titulo") { empezar(); return true; }
      if (fase === "muerta" && J.muerte > 60) { empezar(); return true; }
      return fase === "muerta" || fase === "glitch";
    }
    const JUEGO = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "e", "q", " ", "enter", "m"]);
    const bajar = e => {
      // En su página, Escape no hace nada: así no se pierde una run por un dedazo
      if (e.key === "Escape") { e.preventDefault(); if (!pagina) salir(); return; }
      if (e.target === cerrar || e.target === botonSonido) return;
      if (e.key === "Tab") { e.preventDefault(); (document.activeElement === lienzo ? cerrar : lienzo).focus(); return; }
      const k = e.key.toLowerCase();
      if (fase === "titulo" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); accion(); return; }
      if (!JUEGO.has(k)) return;
      e.preventDefault();
      if (k === "m") { alternarSonido(); return; }
      if (accion()) return;
      if (e.repeat) return;
      if (k === "e") entrada.bomba = true;
      else if (k === "q") entrada.activo = true;
      else { entrada.teclas.delete(k); entrada.teclas.add(k); }
    };
    const soltar = e => entrada.teclas.delete(e.key.toLowerCase());
    const limpiarTeclas = () => { entrada.teclas.clear(); entrada.mover = entrada.apuntar = null; };
    function alternarSonido() {
      const si = Sonido.alternar();
      botonSonido.textContent = si ? "Sonido: sí" : "Sonido: no";
      if (si && fase === "jugando") Sonido.musica(J?.sala?.tipo === "jefe");
    }
    botonSonido.addEventListener("click", alternarSonido);
    lienzo.addEventListener("pointerdown", e => { e.preventDefault(); lienzo.focus(); accion(); });
    // Palancas táctiles: el vector desde el centro de la palanca, como una palanca de verdad
    function conectarPalanca(elemento, destino) {
      const perilla = elemento.querySelector(".noisac-perilla");
      let id = null;
      const leer = e => {
        const caja = elemento.getBoundingClientRect();
        const dx = e.clientX - (caja.left + caja.width / 2), dy = e.clientY - (caja.top + caja.height / 2);
        const max = caja.width / 2 - 12, d = Math.hypot(dx, dy), k = d > max ? max / d : 1;
        perilla.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        entrada[destino] = d > 8 ? [dx / d * Math.min(1, d / max), dy / d * Math.min(1, d / max)] : null;
        if (destino === "apuntar" && entrada.apuntar) { const n = Math.hypot(...entrada.apuntar); entrada.apuntar = [entrada.apuntar[0] / n, entrada.apuntar[1] / n]; }
      };
      elemento.addEventListener("pointerdown", e => { e.preventDefault(); if (accion()) return; id = e.pointerId; elemento.setPointerCapture?.(id); leer(e); });
      elemento.addEventListener("pointermove", e => { if (e.pointerId === id) leer(e); });
      const soltarP = e => { if (e.pointerId !== id) return; id = null; perilla.style.transform = ""; entrada[destino] = null; };
      elemento.addEventListener("pointerup", soltarP);
      elemento.addEventListener("pointercancel", soltarP);
    }
    conectarPalanca(palancaMover, "mover");
    conectarPalanca(palancaDisparo, "apuntar");
    botonBomba.addEventListener("pointerdown", e => { e.preventDefault(); if (!accion()) entrada.bomba = true; });
    botonActivo.addEventListener("pointerdown", e => { e.preventDefault(); if (!accion()) entrada.activo = true; });
    ventana.addEventListener("keydown", bajar);
    ventana.addEventListener("keyup", soltar);
    addEventListener("blur", limpiarTeclas);

    function salir() {
      cancelAnimationFrame(pedido);
      Sonido.parar();
      if (J) {
        if (fase !== "titulo") guardarPuntaje();
        // HACKER: salir del juego con la partida corrupta
        if (J.hackeado) anotar("noisac", "hackeado");
      }
      ventana.remove();
      ventana = null;
      removeEventListener("resize", ajustarLienzo);
      removeEventListener("pagehide", alIrse);
      removeEventListener("online", volvio);
      removeEventListener("blur", limpiarTeclas);
      anterior?.focus?.({ preventScroll: true });
      // En su página: si la abrió el sitio en una pestaña nueva, se cierra y queda la del sitio; si no, va al inicio.
      if (pagina) {
        try { window.close(); } catch {}
        setTimeout(() => { location.href = "./"; }, 200);
      }
    }
    cerrar.addEventListener("click", salir);
    // Si se cierra la pestaña sin pulsar el botón, igual se guardan el puntaje y HACKER.
    function alIrse() {
      if (!J) return;
      if (fase !== "titulo") guardarPuntaje();
      if (J.hackeado) anotar("noisac", "hackeado");
    }
    addEventListener("pagehide", alIrse);
    function volvio() { aviso.textContent = "Volvió la señal. Puedes cerrar la ventana o seguir jugando."; }
    addEventListener("online", volvio);
  }

  window.BM_NOISAC = { abrir, abierto: () => !!ventana };
  document.dispatchEvent(new CustomEvent("bm:noisac-listo"));
})();
