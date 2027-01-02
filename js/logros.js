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
  const formatoFecha = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" });
  const fechaChile = () => formatoFecha.format(new Date());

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
    { id: "bienvenida", nivel: 1, imagen: true, forma: "hex", color: "rojo", icono: "BM" },
    { id: "turista", nivel: 1, imagen: true, forma: "escudo", color: "acido", icono: "V" },
    { id: "archivista", nivel: 1, imagen: true, forma: "ticket", color: "cromo", icono: "01" },
    { id: "ojo", nivel: 1, imagen: true, forma: "ojo", color: "magenta", icono: "IA" },
    { id: "detective", nivel: 1, imagen: true, forma: "lupa", color: "cian", icono: "?!" },
    { id: "primera", nivel: 1, imagen: true, forma: "estrella5", color: "cromo", icono: "22" },
    { id: "fomo", nivel: 1, imagen: true, forma: "circulo", color: "magenta", icono: "<<" },
    { id: "calendario", nivel: 1, forma: "escudo", color: "acido", icono: "RE" },
    { id: "pirata", nivel: 1, imagen: true, proximamente: true, forma: "pantalla", color: "rojo", icono: "XM" },
    { id: "sigilo", nivel: 1, imagen: true, forma: "parlante", color: "cromo", icono: "♪" },
    { id: "rastreame", nivel: 1, imagen: true, forma: "escudo", color: "acido", icono: "!" },
    { id: "contacto", nivel: 1, forma: "globo", color: "cian", icono: "@" },
    { id: "logro", nivel: 1, imagen: true, forma: "rombo", color: "acido", icono: "OK" },
    { id: "recarga", nivel: 1, forma: "circulo", color: "cian", icono: "F5" },
    { id: "fanzine", nivel: 1, forma: "copia", color: "magenta", icono: "DIY" },
    { id: "pin", nivel: 1, forma: "globo", color: "rojo", icono: "M1" },
    { id: "groupie", nivel: 1, forma: "estrella5", color: "cian", icono: "FAN" },
    { id: "bibliofilx", nivel: 1, forma: "afiche", color: "cromo", icono: "LAU" },
    { id: "habla", nivel: 1, proximamente: true, forma: "globo", color: "cromo", icono: "..." },
    { id: "quietos", nivel: 1, forma: "ojo", color: "cromo", icono: "||" },
    { id: "aplastar", nivel: 1, forma: "rata", color: "rojo", icono: "x1" },
    { id: "dj", nivel: 1, forma: "casete", color: "cian", icono: "DJ" },
    { id: "zapping", nivel: 1, forma: "pantalla", color: "cian", icono: "CH" },
    { id: "gamer", nivel: 1, forma: "escudo", color: "acido", icono: "GA" },
    { id: "arrastre", nivel: 1, forma: "globo", color: "cian", icono: "<>" },
    { id: "cerrar3", nivel: 1, forma: "pantalla", color: "rojo", icono: "X" },
    { id: "estilo", nivel: 1, forma: "pantalla", color: "acido", icono: "OS" },
    { id: "mouse", nivel: 1, forma: "rata", color: "cromo", icono: "M" },
    { id: "visual", nivel: 1, forma: "ojo", color: "acido", icono: "~" },
    { id: "sintonia", nivel: 1, forma: "parlante", color: "rojo", icono: "66" },
    { id: "tragamonedas", nivel: 1, forma: "ticket", color: "oro", icono: "7" },
    { id: "camaleon1", nivel: 1, forma: "escudo", color: "acido", icono: "LA" },
    { id: "semanal", nivel: 1, forma: "escudo", color: "acido", icono: "DI" },
    { id: "tipografia", nivel: 1, forma: "copia", color: "acido", icono: "Aa" },
    { id: "avatar", nivel: 1, forma: "escudo", color: "acido", icono: "☺" },
    { id: "etica", nivel: 1, forma: "escudo", color: "acido", icono: "CL" },
    { id: "coleccionista", nivel: 2, imagen: true, forma: "afiche", color: "cian", icono: "10" },
    { id: "fichas20", nivel: 2, imagen: true, forma: "afiche", color: "magenta", icono: "20" },
    { id: "sintonizadx", nivel: 2, imagen: true, forma: "casete", color: "acido", icono: "FM" },
    { id: "escenero", nivel: 2, imagen: true, forma: "pantalla", color: "magenta", icono: "x3" },
    { id: "roguelike", nivel: 2, imagen: true, forma: "puerta", color: "oro", icono: "x3" },
    { id: "huevo", nivel: 2, imagen: true, forma: "huevo", color: "cromo", icono: "0" },
    { id: "noctambulx", nivel: 2, forma: "luna", color: "cian", icono: "Zz" },
    { id: "habitue", nivel: 2, forma: "corazon", color: "oro", icono: "♥" },
    { id: "obediencia", nivel: 2, forma: "triangulo", color: "cian", icono: "OK?" },
    { id: "vroppet", nivel: 2, forma: "rombo", color: "cian", icono: "EL" },
    { id: "camaleon2", nivel: 2, forma: "rombo", color: "cian", icono: "LA" },
    { id: "gira", nivel: 2, forma: "estrella", color: "acido", icono: "M7" },
    { id: "porteno", nivel: 2, forma: "escudo", color: "acido", icono: "V" },
    { id: "pregunton", nivel: 2, forma: "rombo", color: "cian", icono: "PR" },
    { id: "sacrilegio", nivel: 2, forma: "afiche", color: "cian", icono: "1/8" },
    { id: "campeones", nivel: 2, forma: "corazon", color: "rojo", icono: "LC" },
    { id: "guardar", nivel: 2, forma: "copia", color: "cromo", icono: "S" },
    { id: "bestia", nivel: 2, forma: "diablo", color: "rojo", icono: "6" },
    { id: "offline", nivel: 2, forma: "pantalla", color: "acido", icono: "30" },
    { id: "magia", nivel: 2, forma: "rombo", color: "cian", icono: "SH" },
    { id: "error", nivel: 2, forma: "hex", color: "cromo", icono: "404" },
    { id: "pedido", nivel: 2, forma: "globo", color: "oro", icono: "?" },
    { id: "accidental", nivel: 2, forma: "estrella", color: "oro", icono: "13" },
    { id: "plagas", nivel: 2, forma: "rata", color: "rojo", icono: "x16" },
    { id: "visuales7", nivel: 2, forma: "pantalla", color: "acido", icono: "VJ" },
    { id: "reactivo", nivel: 2, forma: "parlante", color: "cian", icono: "RL" },
    { id: "popups10", nivel: 2, forma: "pantalla", color: "cromo", icono: "10" },
    { id: "fichas30", nivel: 2, imagen: true, forma: "afiche", color: "oro", icono: "30" },
    { id: "milcaras", nivel: 2, forma: "corazon", color: "magenta", icono: "20" },
    { id: "nano5", nivel: 2, forma: "rayo", color: "acido", icono: "5" },
    { id: "colegas", nivel: 2, forma: "rombo", color: "cian", icono: "RE" },
    { id: "photomosh", nivel: 2, forma: "copia", color: "magenta", icono: "7" },
    { id: "impaciente", nivel: 2, forma: "rayo", color: "acido", icono: ">>" },
    { id: "compartir", nivel: 2, forma: "globo", color: "acido", icono: "↗" },
    { id: "manager", nivel: 2, forma: "afiche", color: "oro", icono: "30" },
    { id: "locales", nivel: 2, forma: "puerta", color: "cromo", icono: "✓" },
    { id: "konami", nivel: 3, forma: "estrella", color: "magenta", icono: "BM" },
    { id: "fichas40", nivel: 3, imagen: true, forma: "afiche", color: "rojo", icono: "40" },
    { id: "copion", nivel: 3, forma: "copia", color: "cromo", icono: "C+V" },
    { id: "calera", nivel: 3, forma: "estrella", color: "rojo", icono: "SE" },
    { id: "huevos", nivel: 3, imagen: true, forma: "huevo", color: "cromo", icono: "00" },
    { id: "tas", nivel: 3, forma: "rayo", color: "oro", icono: "5s" },
    { id: "newgrounds", nivel: 3, forma: "hex", color: "oro", icono: "NG" },
    { id: "diablo", nivel: 3, forma: "diablo", color: "rojo", icono: "666" },
    { id: "marisenal", nivel: 3, forma: "estrella", color: "magenta", icono: "!!" },
    { id: "profesional", nivel: 3, forma: "estrella", color: "rojo", icono: "TH" },
    { id: "fichas50", nivel: 3, imagen: true, forma: "afiche", color: "acido", icono: "50" },
    { id: "offline2", nivel: 3, forma: "pantalla", color: "oro", icono: "60" },
    { id: "dj2", nivel: 3, forma: "casete", color: "magenta", icono: "x16" },
    { id: "jackpot", nivel: 3, forma: "ticket", color: "oro", icono: "777" },
    { id: "mitad", nivel: 3, forma: "estrella", color: "rojo", icono: "TO" },
    { id: "popups50", nivel: 3, forma: "pantalla", color: "rojo", icono: "50" },
    { id: "yuri", nivel: 3, forma: "estrella", color: "rojo", icono: "YU" },
    { id: "harshnoise", nivel: 3, forma: "estrella", color: "rojo", icono: "HA" },
    { id: "nano20", nivel: 3, forma: "rayo", color: "oro", icono: "20" },
    { id: "dias7", nivel: 3, forma: "puerta", color: "cian", icono: "7" },
    { id: "warenfmfull", nivel: 3, proximamente: true, forma: "estrella", color: "rojo", icono: "AB" },
    { id: "enciclopedia", nivel: 3, forma: "afiche", color: "oro", icono: "ALL" },
    { id: "seisseis", nivel: 3, forma: "diablo", color: "rojo", icono: "606" },
    { id: "feedback", nivel: 3, forma: "estrella", color: "rojo", icono: "CR" },
    { id: "oyente30", nivel: 3, forma: "parlante", color: "cian", icono: "30'" },
    { id: "imprenta5", nivel: 3, forma: "copia", color: "acido", icono: "x5" },
    { id: "fundidora", nivel: 3, forma: "afiche", color: "magenta", icono: "Aa" },
    { id: "entrada", nivel: 3, imagen: true, proximamente: true, forma: "ticket", color: "rojo", icono: "$" },
    { id: "plaga50", nivel: 3, forma: "rata", color: "rojo", icono: "50" },
    { id: "maraton", nivel: 3, forma: "pantalla", color: "rojo", icono: "VHS" },
    { id: "dias30", nivel: 3, forma: "puerta", color: "oro", icono: "30" },
    { id: "consumidor", nivel: 3, forma: "estrella", color: "rojo", icono: "DI" },
    { id: "fichastodas", nivel: 3, imagen: true, forma: "rata", color: "oro", icono: "★" },
    { id: "feriado", nivel: 3, forma: "estrella", color: "oro", icono: "*" },
    { id: "aniversario", nivel: 3, forma: "corona", color: "rojo", icono: "10.2" },
    { id: "maximo", nivel: 3, proximamente: true, forma: "estrella", color: "rojo", icono: "BA" },
    { id: "secreto1", nivel: 5, forma: "casete", color: "magenta", icono: "#" },
    { id: "secreto2", nivel: 5, forma: "ojo", color: "cromo", icono: "x6" },
    { id: "secreto3", nivel: 5, forma: "corona", color: "platino", icono: "+" },
    { id: "secreto4", nivel: 5, forma: "huevo", color: "magenta", icono: "?" },
    { id: "secreto5", nivel: 5, forma: "copia", color: "cromo", icono: "P" },
    { id: "secreto6", nivel: 5, forma: "pantalla", color: "rojo", icono: "666" },
    { id: "secreto7", nivel: 5, forma: "rata", color: "magenta", icono: "666" },
    { id: "secreto8", nivel: 5, forma: "estrella", color: "cian", icono: "?" },
    { id: "secreto9", nivel: 5, forma: "corona", color: "magenta", icono: "66" },
    { id: "secreto11", nivel: 5, forma: "globo", color: "oro", icono: "$" },
    { id: "secreto13", nivel: 5, forma: "corona", color: "magenta", icono: "DA" },
    { id: "secreto14", nivel: 5, forma: "corona", color: "magenta", icono: "HO" },
    { id: "secreto15", nivel: 5, forma: "corona", color: "magenta", icono: "LA" },
    { id: "secreto16", nivel: 5, forma: "corona", color: "magenta", icono: "PA" },
    { id: "platino", nivel: 4, forma: "corona", color: "platino", icono: "P" }
  ];
  const porId = id => LOGROS.find(l => l.id === id);
  // 13.9: imágenes de perfil de la memory card, como las de Windows XP (assets/drive/perfil, de la carpeta del colectivo)
  const PERFILES = ["rata", "gatos-espacio", "gatito", "uwu", "calavera", "alien", "gato-boca", "trollface", "epic-face", "dientes",
    "hipnosis", "tails", "gato-glitter", "pez", "dragon", "globo", "biopeligro", "sonrisa", "sin-gatos", "avatar-verde",
    "pinguino", "gato-flechas", "planta-pucho", "blingee", "rockero", "mundo-audifonos", "gato-v", "gato-amor"];  // 16.5: filas de 7
  // 14.1: nombre, cómo, frase y pista editables desde la pestaña «Logros» de la planilla (js/textos.js)
  // 17.3: nombre, cómo, texto y pista vienen solo de js/textos.js (la planilla); antes estaban repetidos aquí (24 KB)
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
    const tarjetasPropias = estado.tarjetas, equipadasPropias = estado.equipadas;
    estado = mezclar(estado, datos.memoria);
    tarjetasAlCargar(tarjetasPropias, datos.memoria, equipadasPropias);  // 18.9: la experiencia mayor de cada tarjeta y las ranuras del archivo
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
    const ARO = ["#484843", "#35e05a", "#3a7bff", "#ff2b2b", "#e3e9f4", "#a944ff"];  // 20.0: el platino, plateado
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
    // 17.3: antes del primer toque el navegador no deja sonar nada: no se arma el motor de audio (caro y despierto)
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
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

  // 18.8: los avisos (logros y cookies) van justo bajo las barras de arriba que se vean (la negra, la roja y la blanca),
  // para no tapar el menú; los de logro, además, bajo el de cookies si está abierto. En celular manda movil.css.
  function bajoLasBarras(conGalletas) {
    const tope = Math.max(8, ...[".barra-sistema", ".franja-localidades", ".barra-anclas.visible", conGalletas && ".galletas"]
      .filter(Boolean).map(s => document.querySelector(s)?.getBoundingClientRect())
      .filter(r => r && r.height && r.bottom > 0 && r.top < innerHeight / 3).map(r => r.bottom + 8));
    document.documentElement.style.setProperty("--tope-avisos", Math.round(tope) + "px");
  }
  // Avisos «LOGRO DESBLOQUEADO», uno tras otro. Se anuncian sin robar el foco.
  const avisos = nodo("div", "avisos-logro");
  avisos.setAttribute("role", "status");
  avisos.setAttribute("aria-live", "polite");
  document.body.append(avisos);
  const cola = [];
  let mostrando = false;
  // 18.12: el primer aviso espera el primer gesto o 5 s, para no sumarse al arranque y a la carga
  let avisosListos = false, huboGesto = false;
  const soltarAvisos = e => { if (e) huboGesto = true; if (avisosListos) return; avisosListos = true; siguienteAviso(); };
  for (const tipo of ["pointerdown", "keydown", "scroll"]) addEventListener(tipo, soltarAvisos, { once: true, passive: true });
  setTimeout(() => soltarAvisos(), 5000);
  function siguienteAviso() {
    if (!avisosListos || mostrando || !cola.length) return;
    mostrando = true;
    bajoLasBarras(true);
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
    // 19.3: la campanita de la barra negra (los últimos conseguidos, el más nuevo primero) y el buscador (los que no
    // son secretos, más los secretos ya conseguidos)
    recientes: n => LOGROS.filter(l => estado.logros[l.id]).map(l => ({ id: l.id, nombre: l.nombre, nivel: l.nivel, fecha: String(estado.logros[l.id]) }))
      .sort((a, b) => (b.id === estado.ultimo) - (a.id === estado.ultimo) || b.fecha.localeCompare(a.fecha)).slice(0, n),
    publicos: () => LOGROS.filter(l => !l.proximamente && (!secreto(l) || estado.logros[l.id])).map(l => ({ id: l.id, nombre: l.nombre, como: l.como, hecho: !!estado.logros[l.id] })),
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
        : { titulo: "¿Un logro? Claro, aquí tienes.", detalle: "Tócalo para recibirlo", accion: () => desbloquear("pedido") });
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
      if (secretos) {  // 18.5: el + con su propio aire antes del número
        const extra = nodo("span", "contador-secretos");
        extra.append(nodo("span", "contador-mas", "+"), String(secretos));
        numero.append(extra);
      }
      numero.append(" / " + total);
      numero.setAttribute("aria-label", hechos + " de " + total + " logros" + (secretos ? ", más " + secretos + (secretos === 1 ? " secreto" : " secretos") : ""));
      contador.querySelector(".contador-barra i").style.width = Math.round(hechos / total * 100) + "%";
      contador.querySelector(".contador-barra").dataset.porcentaje = Math.floor(hechos / total * 100) + " %";  // 16.3: progreso general
    }
    pintarUltimo();
    pintarFrecuencia();
    // 13.9: una «ventana» por color (verdes, azules, rojos y, si ya hay alguno, secretos), de 36 medallas
    // en 3 filas de 12, que se pasan con flechas.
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
    // 19.4: vuelven los slides de la 15.4: una ventana por color (verdes, azules, rojos y, si ya hay alguno, secretos)
    // que se pasan con flechas; desde la 20.0 el platino va en su ventana. (De la 16.0 a la 19.3 era una tarjeta SD con nodos.)
    const hayPorVer = LOGROS.some(l => secreto(l) && estado.logros[l.id]);
    const tandas = NIVELES_PANEL.filter(([nivel]) => nivel !== 5 || hayPorVer);
    if (slidePanel >= tandas.length) slidePanel = 0;
    const pista = nodo("div", "logros-pista");
    tandas.forEach(([nivel, color, nombre, dificultad]) => {
      const propios = LOGROS.filter(l => l.nivel === nivel);
      const hechos = propios.filter(l => estado.logros[l.id]).length;
      const cuentan = propios.filter(l => !l.proximamente).length;
      const ventana = nodo("section", "logros-slide slide-" + color);
      const barra = nodo("div", "logros-slide-barra");
      barra.append(nodo("span", "", "logros_" + nombre + ".sav"));
      const grilla = nodo("ul", "logros-grilla");
      // 14.1: los secretos no dicen cuántos son: solo se ven los conseguidos, sin conteo ni siluetas
      if (nivel === 5) {
        ventana.setAttribute("aria-label", "Logros de " + dificultad);
        propios.filter(l => estado.logros[l.id]).forEach(l => grilla.append(item(l)));
      } else {
        ventana.setAttribute("aria-label", "Logros de " + dificultad + ": " + hechos + " de " + cuentan);
        barra.append(nodo("span", "logros-slide-cuenta", hechos + " / " + cuentan));
        propios.forEach(l => grilla.append(item(l)));
      }
      ventana.append(barra, grilla);
      pista.append(ventana);
    });
    const mostrar = () => {
      pista.style.setProperty("--slide", slidePanel);
      [...pista.children].forEach((v, n) => { v.inert = n !== slidePanel; });  // las de los lados no se tabulan
    };
    mostrar();
    const flecha = (dir, etiqueta) => {
      const b = Object.assign(nodo("button", "logros-flecha logros-flecha-" + (dir < 0 ? "izq" : "der"), dir < 0 ? "◀" : "▶"), { type: "button" });
      b.setAttribute("aria-label", etiqueta);
      b.dataset.sonidoPropio = "";
      b.addEventListener("click", () => {
        slidePanel = (slidePanel + dir + tandas.length) % tandas.length;
        mostrar();
        window.sonidoEfecto?.("blip", { volumen: .3, velocidad: dir < 0 ? .9 : 1.2 });
      });
      return b;
    };
    const vista = nodo("div", "logros-vista");
    vista.append(pista);
    lista.replaceChildren(flecha(-1, "Ver los logros del color anterior"), vista, flecha(1, "Ver los logros del color siguiente"));
  }
  // 1 verde · 2 azul · 3 rojo · 5 morado (secretos); el slide que se ve sobrevive a los repintados.
  // 14.1: en pantalla, rótulos crípticos (DF, DM, DD, DS); el lector de pantalla oye la dificultad.
  // 20.0: el platino tiene su propia ventana, entre los rojos y los secretos
  const NIVELES_PANEL = [[1, "verde", "DF", "dificultad fácil"], [2, "azul", "DM", "dificultad media"], [3, "rojo", "DD", "dificultad difícil"], [4, "platino", "PT", "platino"], [5, "morado", "DS", "dificultad secreta"]];
  let slidePanel = 0;

  // 16.5: la pista sale flotando sobre todo, sin quedar cortada por su ventana (19.4: la de los slides, que recortan).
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
  const pistaPara = e => { const li = e.target.closest?.("#lista-logros .logro"); if (li) mostrarPista(li); else soltarPista(); };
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

  // 20.0: la frecuencia más escuchada (minutos por frecuencia de 66.6 en vivo y de la ventanita del iPod)
  function pintarFrecuencia() {
    const cuerpo = document.querySelector(".frecuencia-favorita-cuerpo");
    if (!cuerpo) return;
    const minutos = Object.entries(estado.frecuencias || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    if (!minutos.length) {
      const vacio = nodo("p", "ultimo-logro-vacio", "Todavía no escuchas la radio. ");
      vacio.append(Object.assign(nodo("a", "", "Sintoniza la 66.6"), { href: "radio.html" }), ".");
      cuerpo.replaceChildren(vacio);
      return;
    }
    const [letra, n] = minutos[0], total = minutos.reduce((a, [, m]) => a + m, 0);
    const horas = m => m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min";
    const dial = nodo("div", "frecuencia-dial", "66.6" + letra);
    const info = nodo("div", "ultimo-logro-info");
    info.append(nodo("small", "", "Frecuencia más escuchada"), nodo("strong", "", window.BM_TEXTOS?.textos?.["radio.frecuencia." + letra] || "66.6" + letra),
      nodo("span", "", horas(n) + " escuchados" + (minutos.length > 1 ? " de " + horas(total) + " en total" : "")));
    const barras = nodo("ol", "frecuencia-barras");
    barras.setAttribute("aria-label", "Minutos por frecuencia");
    for (const [l, m] of minutos) {
      const li = nodo("li", l === letra ? "esta" : "", l);
      li.style.setProperty("--parte", (m / n).toFixed(3));
      li.setAttribute("aria-label", "66.6" + l + ": " + horas(m));
      barras.append(li);
    }
    info.append(barras);
    cuerpo.replaceChildren(dial, info);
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

    // 19.4: la tarjeta «HOLA, MI NOMBRE ES» lleva el nombre y el dibujo. Un toque (o Enter en el nombre) lo escribe:
    // queda en Shoguns Clan, en mayúsculas. Arrastrando se raya encima; con dibujo, el nombre queda en Comic Sans muy
    // suave debajo. El nombre es el que usan la cabina y el .sav; el dibujo viaja en el .sav.
    const etiqueta = panel.querySelector(".etiqueta-nombre"), lienzoDibujo = panel.querySelector(".etiqueta-dibujo");
    const borrarDibujo = panel.querySelector(".etiqueta-borrar"), escrito = panel.querySelector(".etiqueta-escrito");
    const pintarNombre = () => {
      if (!escrito) return;
      escrito.textContent = estado.nombre || "";
      escrito.style.setProperty("--largo", Math.max(5, (estado.nombre || "").length));
      etiqueta.classList.toggle("sin-nombre", !estado.nombre);
      escrito.setAttribute("aria-label", estado.nombre ? "Tu nombre: " + estado.nombre + ". Cambiarlo" : "Escribir tu nombre en la tarjeta");
    };
    const escribirNombre = () => {
      if (!escrito || etiqueta.querySelector(".campo-nombre-partida")) return;
      const campo = nodo("input", "campo-nombre-partida");
      Object.assign(campo, { type: "text", maxLength: 32, value: estado.nombre || "", placeholder: "Tu nombre", autocomplete: "off" });
      campo.setAttribute("aria-label", "Tu nombre");
      escrito.hidden = true;
      escrito.after(campo);
      campo.focus();
      campo.select();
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
        escrito.hidden = false;
        pintarNombre();
        escrito.focus({ preventScroll: true });
      };
      campo.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); terminar(true); }
        else if (e.key === "Escape") { e.preventDefault(); terminar(false); }
      });
      campo.addEventListener("blur", () => terminar(true));
    };
    escrito?.addEventListener("click", escribirNombre);
    pintarNombre();
    const pintarDibujo = () => {
      if (!lienzoDibujo) return;
      const ctx = lienzoDibujo.getContext("2d");
      ctx.clearRect(0, 0, lienzoDibujo.width, lienzoDibujo.height);
      etiqueta.classList.toggle("con-dibujo", !!estado.dibujo);
      if (borrarDibujo) borrarDibujo.hidden = !estado.dibujo;
      if (!estado.dibujo) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, lienzoDibujo.width, lienzoDibujo.height);
      img.src = estado.dibujo;
    };
    if (etiqueta && lienzoDibujo) {
      const ctx = lienzoDibujo.getContext("2d");
      const punto = e => [e.offsetX / lienzoDibujo.clientWidth * lienzoDibujo.width, e.offsetY / lienzoDibujo.clientHeight * lienzoDibujo.height];
      let previo = null, inicio = null, rayo = false;
      lienzoDibujo.addEventListener("pointerdown", e => {
        if (e.button) return;
        lienzoDibujo.setPointerCapture(e.pointerId);
        previo = punto(e); inicio = [e.clientX, e.clientY]; rayo = false;
      });
      lienzoDibujo.addEventListener("pointermove", e => {
        if (!previo) return;
        if (!rayo && Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) < 4) return;  // un toque con temblor no raya
        if (!rayo) { rayo = true; etiqueta.classList.add("con-dibujo"); }
        const ahora = punto(e);
        Object.assign(ctx, { strokeStyle: "#111", lineWidth: 7, lineCap: "round", lineJoin: "round" });
        ctx.beginPath(); ctx.moveTo(...previo); ctx.lineTo(...ahora); ctx.stroke();
        previo = ahora;
      });
      const soltar = () => {
        if (!previo) return;
        previo = null;
        if (!rayo) { escribirNombre(); return; }  // un toque sin arrastrar escribe el nombre
        estado.dibujo = lienzoDibujo.toDataURL("image/png");
        guardar();
        if (borrarDibujo) borrarDibujo.hidden = false;
      };
      lienzoDibujo.addEventListener("pointerup", soltar);
      lienzoDibujo.addEventListener("pointercancel", () => { if (previo && rayo) soltar(); previo = null; });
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
      grilla.append(nodo("p", "perfil-grilla-titulo", "Elige una imagen. Se verá en tu perfil y cuando llames a la cabina."));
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
      const zona = panel.querySelector(".ventanas-logros") || panel;
      const caja = zona.getBoundingClientRect(), foto = botonPerfil.getBoundingClientRect();
      const ancho = Math.min(480, caja.width);
      const x = foto.left - caja.left - ancho - 16 >= 0 ? foto.left - caja.left - ancho - 16 : Math.max(0, Math.min(foto.left - caja.left, caja.width - ancho));
      const y = foto.left - caja.left - ancho - 16 >= 0 ? foto.top - caja.top : foto.bottom - caja.top + 12;
      // 18.5: en el body, como las demás ventanitas
      ventanaPerfil = ventanaMovil({ titulo: "cambiar_imagen.exe", clase: "ventana-perfiles", contenido: [grilla], x: Math.round(caja.left + scrollX + x), y: Math.round(caja.top + scrollY + y), alCerrar: cerrarPerfil });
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
      try { await importarSav(archivo); pintarNombre(); pintarPerfil(); pintarDibujo(); pintarTarjetas(); avisar("Memoria cargada. Se sumó a lo que ya tenías en este navegador."); }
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
      guardar(); pintarPanel(); pintarNombre(); pintarPerfil(); pintarDibujo(); pintarTarjetas();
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
  // 18.11: TURISTA DE LA V pide las seis páginas del menú, igual que TAS ANY% (18.7).
  const MENU = ["inicio", "tocatas", "artistas", "editorial", "radio", "ticketera"];
  const MENU_TAS = MENU;
  const seccion = pagina === "ficha" ? "tocatas" : pagina === "artista" ? "artistas" : pagina;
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
  // 18.1: también imprimiendo Tocatas con una ficha abierta en su ventanita (sale la ficha: js/ventana-ficha.js)
  addEventListener("beforeprint", () => { if (pagina === "ficha" || document.querySelector(".ventanita-ficha:not([hidden])")) desbloquear("secreto5"); });
  // CÓDIGO RATAMI: con el teclado en la página de inicio, o pegando las flechas en el buscador (celular).
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "m"];  // 18.7: B M (Basura Moderna), como dice la planilla
  let konami = 0;
  if (pagina === "inicio") addEventListener("keydown", e => {
    if (e.target.closest?.("input, textarea, select")) return;
    const tecla = e.key.toLowerCase();
    konami = tecla === KONAMI[konami] ? konami + 1 : tecla === KONAMI[0] ? (konami === 2 ? 2 : 1) : 0;
    if (konami === KONAMI.length) { konami = 0; desbloquear("konami"); }
  });
  document.addEventListener("input", e => {
    if (e.target.id !== "buscador-sitio-campo") return;
    if (e.target.value.replace(/\s+/g, "").toLowerCase() === "↑↑↓↓←→←→bm") desbloquear("konami");
  });

  // Una ficha de tocata vista: en su página propia o (18.1) en una ventanita de Tocatas, que avisa con bm:ficha
  function fichaVista(datos, id) {
    if (!datos.tocatas.some(t => t.id === id)) return;
    desbloquear("archivista");
    agregarA("fichas", id);
    const vistas = estado.fichas.filter(f => datos.tocatas.some(t => t.id === f)).length;
    [[10, "coleccionista"], [20, "fichas20"], [30, "fichas30"], [40, "fichas40"], [50, "fichas50"]].forEach(([n, logro]) => { if (vistas >= n) desbloquear(logro); });
    if (vistas >= datos.tocatas.length) desbloquear("fichastodas");
    const primera = [...datos.tocatas].sort((x, y) => x.fecha.localeCompare(y.fecha))[0];
    if (primera?.id === id) desbloquear("primera");
  }
  // Una ficha de artista vista: en su página propia o (18.8) en una ventanita de Artistas o Tocatas (bm:artista)
  function artistaVisto(datos, id) {
    if (!(datos.artistas || []).some(a => a.id === id)) return;
    desbloquear("groupie");
    const porRegion = new Map((datos.artistas || []).map(a => [a.id, a.region]));
    if (agregarA("artistas", id) >= 30) desbloquear("manager");
    if (id === "vicente-vroppet-bravo") desbloquear("vroppet");  // EL CHACAL DE RODELILLO (15.4)
    // BASURICAN PSYCHO: todas las fichas de artistas
    if (estado.artistas.filter(a => porRegion.has(a)).length >= (datos.artistas || []).length) desbloquear("enciclopedia");
    // ESTE PUERTO ESCURRE CULTURA: 15 fichas distintas de artistas de la región de Valparaíso
    if (estado.artistas.filter(a => porRegion.get(a) === "Región de Valparaíso").length >= 15) desbloquear("porteno");
  }
  window.datosListos?.then(datos => {
    const id = idDeFicha();
    if (pagina === "ficha") fichaVista(datos, id);
    document.addEventListener("bm:ficha", e => fichaVista(datos, e.detail.id));
    if (pagina === "artista") artistaVisto(datos, id);
    document.addEventListener("bm:artista", e => artistaVisto(datos, e.detail.id));
  }).catch(() => {});

  // 13.9: lo que hacen las otras partes del sitio, con una sola señal:
  //   document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que, valor, total } }))
  // Con «valor» se cuentan valores distintos (estilos probados); sin él, veces (ventanitas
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
  // 20.0: los minutos de cada frecuencia, para «frecuencia más escuchada» del perfil
  const sumarFrecuencia = (letra, minutos) => {
    if (!/^[A-Z]$/.test(letra) || !(minutos > 0)) return;
    estado.frecuencias = estado.frecuencias || {};
    estado.frecuencias[letra] = (estado.frecuencias[letra] || 0) + minutos;
  };
  document.addEventListener("bm:minuto-en-vivo", e => {
    sumarFrecuencia(e.detail?.frecuencia, 1);
    estado.minutosEnVivo = (estado.minutosEnVivo || 0) + 1;
    pintarFrecuencia();
    guardar();
    if (estado.minutosEnVivo >= 66 * 60) desbloquear("secreto13");
  });
  // 18.11: lo que se escuchó en la ventanita de la señal (senal.html) se suma aquí, al cargar y mientras está abierta
  function sumarSenal() {
    let minutos = 0, media = false;
    try {
      minutos = Number(localStorage.getItem("bm-senal-minutos")) || 0;
      media = localStorage.getItem("bm-senal-oyente30") === "1";
      localStorage.removeItem("bm-senal-minutos");
      localStorage.removeItem("bm-senal-oyente30");
      for (const [letra, n] of Object.entries(JSON.parse(localStorage.getItem("bm-senal-frecuencias") || "{}"))) sumarFrecuencia(letra, Number(n));
      localStorage.removeItem("bm-senal-frecuencias");
    } catch {}
    if (minutos > 0) {
      estado.minutosEnVivo = (estado.minutosEnVivo || 0) + minutos;
      guardar();
      pintarFrecuencia();
      if (estado.minutosEnVivo >= 66 * 60) desbloquear("secreto13");
    }
    if (media) desbloquear("oyente30");
  }
  setTimeout(sumarSenal, 1200);  // como los otros de la carga: después de que se arma la página
  addEventListener("storage", e => { if (["bm-senal-minutos", "bm-senal-oyente30", "bm-senal-frecuencias"].includes(e.key)) sumarSenal(); });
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
    // 20.1: la política ahora es una ventanita (js/privacidad.js): al abrirla, el logro y su huevo de cromo
    if (document.body.classList.contains("pagina-juego")) desbloquear("gamer");  // GAMER (15.4)
  }, 900);
  // SEIS SEIS: se mira al entrar y luego cada 20 segundos (6:06 o 18:06, hora de Chile)
  const formatoMinuto = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const minutoChile = () => formatoMinuto.format(new Date());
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

  // TAS ANY%: las seis páginas del menú en menos de 5 segundos (18.7; antes eran cuatro).
  if (MENU_TAS.includes(pagina)) {
    const ahora = Date.now();
    const visitas = { ...sesion.leer("speedrun", {}), [pagina]: ahora };
    sesion.escribir("speedrun", visitas);
    const tiempos = MENU_TAS.filter(p => visitas[p]).map(p => visitas[p]);
    if (tiempos.length === MENU_TAS.length && ahora - Math.min(...tiempos) <= 5000) setTimeout(() => desbloquear("tas"), 600);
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
    "artista:vicente-vroppet-bravo": [".ficha-artista", "right:4px;top:4px;--giro:8deg"],  // 18.8: la página o la ventanita
    "artista:flores": [".ficha-artista", "left:4px;bottom:4px;--giro:-120deg"],
    "ficha:2022-11-19-festival-no-somos-indies": [".figura-afiche", "right:-10px;bottom:22%;--giro:30deg"],
    "ficha:2024-11-01-festival-rizoma": [".desc-evento", "right:0;top:0;--giro:20deg"],
    "ficha:2025-04-12-antropofagia-en-valparaiso": [".figura-afiche", "left:-8px;top:-8px;--giro:-150deg"],
    "ficha:2026-09-05-festival-basura": [".figura-afiche", "left:-8px;top:10px;--giro:-35deg"]
  };
  const TOTAL_HUEVOS = Object.keys(NIDOS).length;
  document.addEventListener("bm:privacidad", e => { desbloquear("etica"); esconderHuevo(0, "otra:pagina-privacidad", e.detail.raiz); });
  // 18.1: «raiz» es dónde buscar el nido: la página, o la ventanita de una ficha abierta en Tocatas (bm:ficha)
  function esconderHuevo(intento = 0, clave = pagina === "ficha" || pagina === "artista" ? pagina + ":" + idDeFicha()
    : pagina === "otra" ? "otra:" + (document.body.className.match(/pagina-[\w-]+/)?.[0] || "") : pagina, raiz = document) {
    if (!NIDOS[clave] || (estado.huevos || []).includes(clave)) return;
    const [selector, lugarHuevo] = NIDOS[clave];
    const nido = raiz.querySelector(selector);
    if (!nido) { if (intento < 6) setTimeout(() => esconderHuevo(intento + 1, clave, raiz), 800); return; }  // lo que arma el JS puede tardar
    if (nido.querySelector(".huevo-cromo")) return;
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
  document.addEventListener("bm:ficha", e => setTimeout(() => esconderHuevo(0, "ficha:" + e.detail.id, e.detail.raiz), 600));
  document.addEventListener("bm:artista", e => setTimeout(() => esconderHuevo(0, "artista:" + e.detail.id, e.detail.raiz), 600));

  // ------------------------------------------------------------------
  // 8. Tarjetas de artista (18.9). Se reclaman en la ficha de cada artista, se equipan hasta 4 (19.4; antes 5) en el perfil basura
  //    y cada una sube de rareza con el tiempo que lleva equipada (corre aunque no se entre; 18.10: de a poco, no
  //    por día). La experiencia es de cada tarjeta y no se pierde al desequiparla. En la memoria: «tarjetas» ({id:
  //    {dias, desde}}: días juntados, con decimales, y desde cuándo está equipada, en ms) y «equipadas» (5
  //    ranuras); viajan en el .sav.
  //    Dibujos: assets/tarjetas/<id>.webp (herramientas/tarjetas.py); sin dibujo, la de relleno.
  // ------------------------------------------------------------------
  const RAREZAS = [["base", "Base", 0], ["laminada", "Laminada", 6], ["holografica", "Holográfica", 12], ["policroma", "Policroma", 30], ["negativa", "Negativa", 66]];
  const RANURAS = 4;
  const conDibujo = fetch("data/tarjetas.json").then(r => (r.ok ? r.json() : [])).then(l => new Set(l)).catch(() => new Set());
  const nombres = (window.datosListos || Promise.resolve({})).then(d => new Map((d.artistas || []).map(a => [a.id, a.nombre]))).catch(() => new Map());
  const desdeMs = d => (typeof d === "number" ? d : Date.parse(d + "T00:00:00-03:00")) || Date.now();  // la 18.9 guardaba el día («2026-12-28»)
  const juntados = (t, ahora = Date.now()) => (t ? (Number(t.dias) || 0) + (t.desde ? Math.max(0, (ahora - desdeMs(t.desde)) / 864e5) : 0) : 0);
  const tarjetas = () => (estado.tarjetas && typeof estado.tarjetas === "object" ? estado.tarjetas : (estado.tarjetas = {}));
  const equipadas = () => {
    const l = Array.isArray(estado.equipadas) ? estado.equipadas : [];
    // 19.4: de 5 ranuras a 4: la que sobra se desequipa guardando lo que juntó
    for (const id of l.slice(RANURAS)) { const t = id && tarjetas()[id]; if (t?.desde) { t.dias = juntados(t); delete t.desde; } }
    return estado.equipadas = Array.from({ length: RANURAS }, (_, i) => (l[i] && tarjetas()[l[i]] ? l[i] : null));
  };
  const diasDe = id => juntados(tarjetas()[id]);
  const rarezaDe = id => { const d = diasDe(id); let i = 0; while (i + 1 < RAREZAS.length && d >= RAREZAS[i + 1][2]) i++; return i; };
  const avanceDe = id => {  // cuánto lleva hacia la siguiente rareza, de 0 a 1 (1 en la última)
    const i = rarezaDe(id);
    if (i + 1 >= RAREZAS.length) return 1;
    return Math.min(1, (diasDe(id) - RAREZAS[i][2]) / (RAREZAS[i + 1][2] - RAREZAS[i][2]));
  };
  function equipar(id, ranura) {
    const l = equipadas();
    const t = tarjetas()[id];
    if (!t) return;
    const antes = l[ranura];
    if (antes && antes !== id) quitar(antes, false);
    const donde = l.indexOf(id);
    if (donde >= 0) l[donde] = null;
    l[ranura] = id;
    if (!t.desde) t.desde = Date.now();
    guardar();
    pintarTarjetas();
  }
  function quitar(id, pintar = true) {
    const t = tarjetas()[id], l = equipadas();
    if (t?.desde) { t.dias = diasDe(id); delete t.desde; }  // lo juntado queda en la tarjeta
    const donde = l.indexOf(id);
    if (donde >= 0) l[donde] = null;
    guardar();
    if (pintar) pintarTarjetas();
  }
  // Al cargar un .sav: cada tarjeta queda con la experiencia mayor y las 5 equipadas son las del archivo
  function tarjetasAlCargar(propia, cargada, equipadasPropias) {
    const ahora = Date.now(), dias = t => juntados(t, ahora);
    const juntas = {};
    for (const fuente of [propia, cargada?.tarjetas]) {
      for (const [id, t] of Object.entries(fuente && typeof fuente === "object" ? fuente : {})) {
        if (!/^[a-z0-9-]{1,80}$/.test(id) || !t || typeof t !== "object") continue;
        juntas[id] = { dias: Math.max(juntas[id]?.dias || 0, dias(t)) };
      }
    }
    estado.tarjetas = juntas;
    const l = Array.isArray(cargada?.equipadas) ? cargada.equipadas : Array.isArray(equipadasPropias) ? equipadasPropias : [];  // un .sav de antes de la 18.9 no trae ranuras: quedan las tuyas
    estado.equipadas = Array.from({ length: RANURAS }, (_, i) => (typeof l[i] === "string" && juntas[l[i]] ? l[i] : null));
    for (const id of estado.equipadas) if (id) juntas[id].desde = ahora;
  }

  // Una tarjeta dibujada, con el brillo de su rareza (js/ediciones.js; sin WebGL, css/componentes/tarjetas.css). Sigue al mouse.
  function tarjetaVisual(id, { chica = false, rareza = rarezaDe(id), zona = null } = {}) {
    const caja = nodo("span", "tarjeta-bm");
    caja.dataset.rareza = RAREZAS[rareza][0];
    const img = Object.assign(nodo("img"), { alt: "", width: chica ? 448 : 1120, height: chica ? 320 : 800, decoding: "async", loading: "lazy" });
    caja.append(img, decorativo(nodo("span", "tarjeta-brillo")));
    conDibujo.then(hay => {
      const src = "assets/tarjetas/" + (hay.has(id) ? id : "placeholder") + (chica ? "-chica" : "") + ".webp";
      img.src = src;
      caja.style.setProperty("--dibujo", `url("${new URL(src, document.baseURI).href}")`);  // el brillo se recorta con la forma del dibujo
    });
    (zona || caja).addEventListener("pointermove", e => {  // en la ficha, el texto va encima: sigue al mouse en toda la cabecera
      const r = caja.getBoundingClientRect();
      caja.style.setProperty("--x", ((e.clientX - r.left) / r.width).toFixed(3));
      caja.style.setProperty("--y", ((e.clientY - r.top) / r.height).toFixed(3));
    });
    (zona || caja).addEventListener("pointerleave", () => { caja.style.removeProperty("--x"); caja.style.removeProperty("--y"); });
    // la edición en WebGL y el vuelo de carta (js/ediciones.js, 19.10); si no carga, queda el brillo de CSS
    cargarScript("js/ediciones.js").then(() => { window.BM_EDICION.aplicar(caja); window.BM_EDICION.vuelo(caja, { zona, inclina: !zona }); }, () => {});
    return caja;
  }
  const describir = (id, nombre) => { const d = Math.floor(diasDe(id)); return "Tarjeta de " + (nombre || id) + ", " + RAREZAS[rarezaDe(id)][1].toLowerCase() + ", " + d + (d === 1 ? " día" : " días") + " equipada"; };

  // Avisos: una ventanita chica con su OK, junto a lo que se apretó
  function aviso(titulo, texto, junto) {
    const ok = Object.assign(nodo("button", "boton-sistema", "OK"), { type: "button" });
    const r = junto.getBoundingClientRect();
    const v = ventanaMovil({ titulo, clase: "ventana-tarjeta-aviso", contenido: [nodo("p", "", texto), ok],
      x: Math.round(Math.max(8, Math.min(innerWidth - 300, r.right - 280)) + scrollX), y: Math.round(r.bottom + 8 + scrollY), alCerrar: () => junto.focus({ preventScroll: true }) });
    const ficha = junto.closest(".ventanita-ficha");
    if (ficha) v.style.zIndex = String((Number(getComputedStyle(ficha).zIndex) || 800) + 1);  // encima de la ventanita de la ficha
    ok.addEventListener("click", () => { v.remove(); junto.focus({ preventScroll: true }); });
    v.addEventListener("keydown", e => { if (e.key === "Escape") ok.click(); });
    ok.focus();
  }

  // En la ficha del artista: su tarjeta, en la rareza que tú tienes, y el botón Reclamar arriba a la derecha
  async function tarjetaEnFicha(figura) {
    if (figura.dataset.lista) return;
    figura.dataset.lista = "1";
    const id = figura.dataset.artista, nombre = figura.dataset.nombre || (await nombres).get(id) || id;
    const boton = Object.assign(nodo("button", "boton-sistema tarjeta-reclamar"), { type: "button" });
    const pintar = () => {
      const tiene = !!tarjetas()[id];
      figura.replaceChildren(tarjetaVisual(id, { rareza: tiene ? rarezaDe(id) : 0, zona: figura.closest(".hero-artista") }), boton);
      figura.firstChild.setAttribute("role", "img");
      figura.firstChild.setAttribute("aria-label", tiene ? describir(id, nombre) : "Tarjeta de " + nombre);
      boton.textContent = tiene ? "En tu inventario" : "Reclamar";
      boton.disabled = tiene;
      boton.setAttribute("aria-label", tiene ? "La tarjeta de " + nombre + " ya está en tu inventario" : "Reclamar la tarjeta de " + nombre);
    };
    boton.addEventListener("click", () => {
      if (tarjetas()[id]) return;
      tarjetas()[id] = { dias: 0 };
      guardar();
      window.sonidoEfecto?.("grapa", { volumen: .16 });
      pintar();
      aviso("tarjeta.exe", "Tarjeta añadida a tu inventario", boton);
      pintarTarjetas();
    });
    boton.dataset.sonidoPropio = "";
    pintar();
  }
  window.BM_TARJETAS = { ficha: f => tarjetaEnFicha(f) };
  const llenarFichas = (raiz = document) => raiz.querySelectorAll(".tarjeta-ficha[data-artista]").forEach(f => tarjetaEnFicha(f));
  llenarFichas();
  document.addEventListener("bm:artista", e => llenarFichas(e.detail.raiz || document));

  // Perfil basura (19.4): 4 ranuras abajo de todo. Una vacía abre la ventana para elegir qué tarjeta poner; una con
  // tarjeta pregunta «Ver» (la tarjeta en grande, como una foto, con el artista arriba entre [[ ]]) o «Reemplazar».
  const zonaEquipadas = document.querySelector("#logros .tarjetas-equipadas");
  let ventanaElegir = null, ventanaOpciones = null;
  function ranuraVacia(clase) { const s = nodo("span", clase + " vacia"); s.append(decorativo(nodo("span", "", "VACÍA"))); return s; }
  const junto = (desde, ancho) => { const r = desde.getBoundingClientRect(); return { x: Math.round(Math.max(8, Math.min(innerWidth - ancho - 8, r.left)) + scrollX), y: Math.round(r.bottom + 10 + scrollY) }; };
  async function pintarTarjetas() {
    const n = await nombres;
    if (zonaEquipadas) {
      const fila = zonaEquipadas.querySelector(".fila-equipadas");
      fila.replaceChildren(...equipadas().map((id, i) => {
        const celda = nodo("li", "ranura-tarjeta");
        const b = Object.assign(nodo("button", "ranura-boton"), { type: "button" });
        if (!id) {
          b.classList.add("ranura-libre");
          b.setAttribute("aria-label", "Ranura " + (i + 1) + ": vacía. Poner una tarjeta");
          b.append(ranuraVacia("ranura-hueco"));
          b.addEventListener("click", () => abrirElegir(i, b));
          celda.append(b);
          return celda;
        }
        b.setAttribute("aria-label", "Ranura " + (i + 1) + ": " + describir(id, n.get(id)) + ". Ver o reemplazar");
        b.append(tarjetaVisual(id));
        b.addEventListener("click", () => abrirOpciones(id, i, b));
        const barra = decorativo(nodo("span", "tarjeta-avance"));
        Object.assign(barra.dataset, { tarjeta: id, rareza: RAREZAS[rarezaDe(id)][0] });
        barra.style.setProperty("--avance", avanceDe(id).toFixed(5));
        celda.append(b, barra, nodo("span", "tarjeta-rareza", RAREZAS[rarezaDe(id)][1]));
        return celda;
      }));
    }
    if (ventanaElegir?.isConnected) ventanaElegir.repintar?.();
  }
  // Elegir qué tarjeta va en una ranura: las del inventario, por nombre (la que ya está en otra ranura se cambia aquí)
  function abrirElegir(ranura, desde) {
    ventanaOpciones?.remove();
    ventanaElegir?.remove();
    const grilla = nodo("div", "inventario-grilla");
    const { x, y } = junto(desde, Math.min(900, innerWidth - 16));
    ventanaElegir = ventanaMovil({ titulo: "elegir_tarjeta.exe", clase: "ventana-inventario", contenido: [grilla], x, y,
      alCerrar: () => { ventanaElegir = null; if (desde.isConnected) desde.focus({ preventScroll: true }); } });
    ventanaElegir.addEventListener("keydown", e => { if (e.key === "Escape") ventanaElegir.querySelector(".ventanita-cerrar").click(); });
    const cerrar = () => ventanaElegir?.querySelector(".ventanita-cerrar").click();
    ventanaElegir.repintar = async () => {
      const n = await nombres, ids = Object.keys(tarjetas()), puesta = equipadas()[ranura];
      if (!ids.length) { grilla.replaceChildren(nodo("p", "inventario-vacio", "Todavía no tienes tarjetas. Reclámalas en la ficha de cada artista.")); return; }
      ids.sort((a, b) => (n.get(a) || a).localeCompare(n.get(b) || b, "es"));
      const botones = ids.map(id => {
        const b = Object.assign(nodo("button", "inventario-tarjeta"), { type: "button" });
        const donde = equipadas().indexOf(id);
        b.setAttribute("aria-label", describir(id, n.get(id)) + (donde === ranura ? ", ya está en esta ranura" : donde >= 0 ? ", en la ranura " + (donde + 1) + ": cambiarla a la " + (ranura + 1) : ": ponerla en la ranura " + (ranura + 1)));
        b.classList.toggle("equipada", donde >= 0);
        b.append(tarjetaVisual(id, { chica: true }));
        b.addEventListener("click", () => { if (donde !== ranura) { equipar(id, ranura); window.sonidoEfecto?.("blip", { volumen: .114 }); } cerrar(); });
        return b;
      });
      // al reemplazar también se puede dejar la ranura vacía (lo que antes hacía «Desequipar»)
      if (puesta) {
        const vaciar = Object.assign(nodo("button", "boton-sistema inventario-vaciar", "Dejar la ranura vacía"), { type: "button" });
        vaciar.addEventListener("click", () => { quitar(puesta); cerrar(); });
        botones.push(vaciar);
      }
      grilla.replaceChildren(...botones);
    };
    ventanaElegir.repintar().then(() => grilla.querySelector("button")?.focus());
  }
  // Una tarjeta equipada: «Ver» o «Reemplazar»
  async function abrirOpciones(id, ranura, desde) {
    ventanaOpciones?.remove();
    const nombre = (await nombres).get(id) || id;
    const ver = Object.assign(nodo("button", "boton-sistema", "Ver"), { type: "button" });
    const cambiar = Object.assign(nodo("button", "boton-sistema", "Reemplazar"), { type: "button" });
    const botones = nodo("div", "tarjeta-opciones-botones");
    botones.append(ver, cambiar);
    const { x, y } = junto(desde, 300);
    ventanaOpciones = ventanaMovil({ titulo: "tarjeta.exe", clase: "ventana-tarjeta-aviso", contenido: [nodo("p", "", nombre + " · " + RAREZAS[rarezaDe(id)][1]), botones], x, y,
      alCerrar: () => { ventanaOpciones = null; if (desde.isConnected) desde.focus({ preventScroll: true }); } });
    ventanaOpciones.addEventListener("keydown", e => { if (e.key === "Escape") ventanaOpciones.querySelector(".ventanita-cerrar").click(); });
    ver.addEventListener("click", () => { ventanaOpciones.remove(); ventanaOpciones = null; verTarjeta(id, nombre, desde); });
    cambiar.addEventListener("click", () => { ventanaOpciones.remove(); ventanaOpciones = null; abrirElegir(ranura, desde); });
    ver.focus();
  }
  // «Ver»: la tarjeta en primer plano, como al tocar una foto (el mismo visor), con el artista arriba entre [[ ]]
  function verTarjeta(id, nombre, desde) {
    const visor = nodo("dialog", "visor visor-tarjeta");
    visor.setAttribute("aria-label", "Tarjeta de " + nombre);
    const cerrar = Object.assign(nodo("button", "boton", "Cerrar"), { type: "button" });
    const figura = nodo("figure", "tarjeta-grande");
    const titulo = nodo("figcaption", "tarjeta-grande-nombre");
    titulo.append(nodo("span", "corchetes", "[[" + nombre + "]]"));
    figura.append(titulo, tarjetaVisual(id));
    figura.lastChild.setAttribute("role", "img");
    figura.lastChild.setAttribute("aria-label", describir(id, nombre));
    visor.append(cerrar, figura);
    document.body.append(visor);
    cerrar.addEventListener("click", () => visor.close());
    visor.addEventListener("click", e => { if (e.target === visor) visor.close(); });
    visor.addEventListener("close", () => { visor.remove(); if (desde.isConnected) desde.focus({ preventScroll: true }); }, { once: true });
    visor.showModal();
  }
  pintarTarjetas();
  alCambiarEnOtraPestana.add(pintarTarjetas);
  // La barra de cada equipada sube sola, de a poco; al llegar a la siguiente rareza se repinta la tarjeta
  if (zonaEquipadas) setInterval(() => {
    if (document.hidden) return;
    for (const b of zonaEquipadas.querySelectorAll(".tarjeta-avance[data-tarjeta]")) {
      if (RAREZAS[rarezaDe(b.dataset.tarjeta)][0] !== b.dataset.rareza) { pintarTarjetas(); return; }
      b.style.setProperty("--avance", avanceDe(b.dataset.tarjeta).toFixed(5));
    }
  }, 60000);

  // ------------------------------------------------------------------
  // 7. Galletas de verdad: un aviso de cookies que no pide nada, una sola vez por navegador.
  // ------------------------------------------------------------------
  // 18.12: no en Radio, Ticketera ni Entradas (tapaba el panel y la compra); en el resto, después del primer gesto
  function galletas() {
    if (estado.galletas || ["otra", "radio", "ticketera", "entradas"].includes(pagina) || document.querySelector(".galletas")) return;
    // 18.14: sin gesto todavía, espera uno (antes revisaba cada 1,5 s para siempre, también en reposo)
    if (!huboGesto) { for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => setTimeout(galletas, 1500), { once: true }); return; }
    if (mostrando || cola.length) { setTimeout(galletas, 1500); return; }  // 18.8: después del aviso de logro, no encima
    bajoLasBarras(false);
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
