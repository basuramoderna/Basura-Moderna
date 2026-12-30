// ==========================================================================
// UTILIDADES COMPARTIDAS — versión 8.1
// Las usan todas las páginas. Los textos editables se insertan como texto, nunca como HTML.
//
// Índice
//   1. Nodos, enlaces e imágenes (y los avisos: «no se puede encontrar», zapping a otra página,
//      cintas de «PRÓXIMAMENTE» y texto en 0 y 1)
//   2. Fechas en hora de Chile
//   3. Movimiento (sí / no) y sonido
//   4. Pantalla de tele: estática y zapping de los banners
//   5. Marquesina
//   6. Compartir y calendario
//   7. Letras recortadas, carrusel y estrellas
//   8. Frecuencias impresas (códigos «BM#…»)
// ==========================================================================

// ---- 1. Nodos, enlaces e imágenes ----
function nodo(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Párrafo donde «[[texto]]» sale en la letra pixelada verde, igual que en los banners.
function parrafoConCorchetes(texto, clase) {
  const p = nodo("p", clase);
  for (const parte of String(texto || "").split(/(\[\[[^\]]+\]\])/)) {
    if (/^\[\[[^\]]+\]\]$/.test(parte)) p.append(nodo("span", "corchetes", parte));
    else if (parte) p.append(document.createTextNode(parte));
  }
  return p;
}

// Qué página es, según la clase del <body>: inicio, tocatas, ficha, artista, editorial, radio u otra.
function paginaActual() {
  const c = document.body.classList;
  if (c.contains("pagina-inicio")) return "inicio";
  if (c.contains("pagina-ficha")) return "ficha";
  if (c.contains("pagina-ficha-artista")) return "artista";
  if (c.contains("pagina-colectivo")) return "tocatas";
  if (c.contains("pagina-editorial")) return "editorial";
  if (c.contains("pagina-radio")) return "radio";
  if (c.contains("pagina-entradas")) return "entradas";  // antes que «ticketera»: es una copia de esa página
  if (c.contains("pagina-ticketera")) return "ticketera";
  if (c.contains("pagina-artistas")) return "artistas";
  return "otra";
}

function enlace(texto, destino, clase) {
  const a = nodo("a", clase, texto);
  a.href = destino;
  return a;
}

function urlExterna(valor) {
  if (!valor) return "";
  try {
    const url = new URL(valor);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function externo(texto, destino, clase) {
  const a = enlace(texto, urlExterna(destino), clase);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

// El panel puede guardar rutas con "/" inicial; el sitio las usa siempre relativas.
function ruta(valor) {
  if (!valor) return "";
  if (/^https?:\/\//.test(valor)) return valor;
  return String(valor).replace(/^\/+/, "");
}

const plural = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);

// Copias locales de imágenes externas (portadas de Spotify, imágenes de YouTube) que la
// construcción automática deja en assets/espejo/ (herramientas/imagenes.py). Si todavía no
// hay copia, se usa la original.
function copiaLocal(clave, original = clave) {
  return (window.datosEspejo || {})[clave] || original;
}

function imagen(origen, alternativo, clase) {
  const img = nodo("img", clase);
  img.src = ruta(copiaLocal(origen));
  img.alt = alternativo || "";
  img.decoding = "async";
  return img;
}

// 18.13: en celular el afiche es «celu» (720 px, la mitad de peso que «medio»), el mismo de fondo de la cabecera:
// se baja una sola vez. Sin srcset a propósito: con pantallas de 2,6× el navegador elegía «medio» y bajaba los dos.
// 18.16: con «ancho» (el que mide en computador), el computador elige entre mini, celu y medio según la pantalla:
// las tarjetas de la Ticketera (278 px) bajaban la mediana de 1040 px, unos 720 KB entre las tres.
function afichePorTamano(img, evento, ancho) {
  if (evento?.celu && matchMedia("(max-width: 760px)").matches) img.src = ruta(copiaLocal(evento.celu));
  else if (ancho && evento?.celu) {
    img.srcset = [[evento.mini, 360], [evento.celu, 720], [evento.medio, 1040]].filter(([u]) => u).map(([u, w]) => ruta(copiaLocal(u)) + " " + w + "w").join(", ");
    img.sizes = ancho + "px";
  }
  return img;
}
// 18.14: la versión del afiche para fondos (la cabecera de las fichas): la misma que la imagen, para bajarla una sola vez
const aficheDeFondo = evento => (matchMedia("(max-width: 760px)").matches && evento.celu) || evento.medio || evento.mini || evento.afiche;

// ---- Íconos de cromo para redes (9.1) ----
// Pictogramas propios (no los logos de las marcas): cámara, tele, disco, nube, casete, sobre y globo,
// pintados con el mismo cromo líquido del contador de logros.
const PICTOGRAMAS_RED = {
  camara: '<path d="M2.5 8.5h4.5l1.8-3h6.4l1.8 3h4.5v11h-19z"/><circle class="hueco" cx="12" cy="13.6" r="4.3"/><circle cx="12" cy="13.6" r="2.3"/><rect class="hueco" x="17.2" y="10" width="1.8" height="1.4"/>',
  tele: '<path fill="none" d="M8.5 2.5 12 6l3.5-3.5"/><rect x="2.5" y="6" width="19" height="14" rx="2"/><rect class="hueco" x="4.8" y="8.2" width="14.4" height="9.6" rx="1"/><path d="M10 10.3v5.4l4.6-2.7z"/>',
  disco: '<circle cx="12" cy="12" r="9.5"/><circle fill="none" cx="12" cy="12" r="6.6"/><circle class="hueco" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="1"/>',
  nube: '<path d="M6.6 18.5a4.2 4.2 0 0 1-.7-8.36 5.7 5.7 0 0 1 10.9-1.7 4.9 4.9 0 1 1 .9 10.06z"/><path fill="none" d="M9 16v-3M12 16v-4.5M15 16v-3"/>',
  casete: '<rect x="2.5" y="5.5" width="19" height="13" rx="1.5"/><rect class="hueco" x="5.8" y="8.3" width="12.4" height="4.6" rx="2"/><circle cx="9" cy="10.6" r="1.5"/><circle cx="15" cy="10.6" r="1.5"/><path d="M7 18.5l1.5-3h7l1.5 3"/>',
  sobre: '<rect x="2.5" y="5.5" width="19" height="13" rx="1"/><path fill="none" d="M3 6.2l9 7 9-7"/>',
  // Para los datos de la ficha de tocata (11.2)
  calendario: '<rect x="2.5" y="4.5" width="19" height="16.5" rx="1.5"/><rect class="hueco" x="4.7" y="9.4" width="14.6" height="9.4"/><rect x="6.4" y="1.8" width="2.6" height="5" rx="1"/><rect x="15" y="1.8" width="2.6" height="5" rx="1"/><rect x="6.6" y="11.2" width="3" height="2.6"/><rect x="10.5" y="11.2" width="3" height="2.6"/><rect x="14.4" y="11.2" width="3" height="2.6"/><rect x="6.6" y="15" width="3" height="2.6"/><rect x="10.5" y="15" width="3" height="2.6"/>',
  reloj: '<circle cx="12" cy="12" r="10"/><circle class="hueco" cx="12" cy="12" r="7.3"/><path d="M10.9 6.4h2.2v5.1l3.6 2.3-1.2 1.8-4.6-3z"/>',
  pin: '<path d="M12 22.5S4.5 14.8 4.5 9.3a7.5 7.5 0 0 1 15 0c0 5.5-7.5 13.2-7.5 13.2z"/><circle class="hueco" cx="12" cy="9.3" r="3"/>',
  megafono: '<path d="M2.5 9h4.2l9.8-5.5v17L6.7 15H2.5z"/><path d="M5.6 15.2h3.3l1.6 6H7.2z"/><rect x="18.2" y="10.2" width="3.6" height="3.6" rx="1"/>',
  estrella: '<path d="M12 1.8l3.1 6.4 7 .9-5.1 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.9 9.1l7-.9z"/>',
  boleto: '<path d="M2 6.5h20v3.3a2.2 2.2 0 0 0 0 4.4v3.3H2v-3.3a2.2 2.2 0 0 0 0-4.4z"/><path fill="none" stroke-dasharray="1.6 1.6" d="M15.5 7.5v9"/>',
  globo: '<circle cx="12" cy="12" r="9.5"/><path fill="none" d="M2.8 12h18.4M12 2.5c3.6 3.4 3.6 15.6 0 19M12 2.5c-3.6 3.4-3.6 15.6 0 19M4.5 7h15M4.5 17h15"/>'
};
// Qué red es, según el nombre que trae el dato o su dirección: [pictograma, nombre a mostrar].
function tipoDeRed(nombre = "", url = "") {
  const t = (nombre + " " + url).toLowerCase();
  if (t.includes("instagram")) return ["camara", "Instagram"];
  if (t.includes("youtu")) return ["tele", "YouTube"];
  if (t.includes("spotify")) return ["disco", "Spotify"];
  if (t.includes("soundcloud")) return ["nube", "SoundCloud"];
  if (t.includes("bandcamp")) return ["casete", "Bandcamp"];
  if (t.includes("mailto:") || t.includes("correo")) return ["sobre", "Correo"];
  return ["globo", nombre || "Enlace"];
}
let cuentaCromo = 0;
function iconoCromo(tipo) {
  const id = "cromo-" + (++cuentaCromo);
  return `<svg class="icono-cromo" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".36" stop-color="#c9d4df"/><stop offset=".5" stop-color="#6f7a88"/><stop offset=".58" stop-color="#f1f5f9"/><stop offset="1" stop-color="#8b95a1"/></linearGradient></defs><g fill="url(#${id})" stroke="#0b0b0b" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">${PICTOGRAMAS_RED[tipo] || PICTOGRAMAS_RED.globo}</g></svg>`;
}

// 13.9: en los enlaces a Instagram, YouTube y Spotify va el logo de la marca, y en el correo el sobre animado (decisión del colectivo; las
// imágenes están en assets/drive/terceros); las demás redes siguen con su ícono de cromo.
// (La rotación semanal de la radio no lo usa: esa sección queda igual.)
const LOGOS_RED = { camara: "terceros/logo-instagram", tele: "terceros/logo-youtube", disco: "terceros/logo-spotify", sobre: "email" };
function iconoRed(tipo) {
  const logo = LOGOS_RED[tipo];
  return logo ? `<img class="icono-cromo icono-marca" src="assets/drive/${logo}.webp" alt="" aria-hidden="true" width="32" height="32">` : iconoCromo(tipo);
}

// Diálogo «no se puede encontrar», con la gramática de los errores de Windows: el título nombra
// la función (no el problema), una frase simple, la causa y la salida. Sin «Aceptar» ni exclamaciones.
// acciones: [[texto, destino, "principal" | "secundario"], ...]
function dialogoNoEncontrado({ archivo, titulo, texto, acciones }) {
  const ventana = nodo("div", "ventana ventana-aviso");
  ventana.setAttribute("role", "alert");
  const barra = nodo("div", "ventana-barra");
  barra.append(nodo("span", "", archivo));
  const cuerpo = nodo("div", "ventana-cuerpo");
  const icono = nodo("span", "aviso-icono", "?");
  icono.setAttribute("aria-hidden", "true");
  const textos = nodo("div", "aviso-textos");
  textos.append(nodo("h1", "", titulo), nodo("p", "", texto));
  const botones = nodo("p", "aviso-acciones");
  for (const [rotulo, destino, nivel] of acciones) botones.append(enlace(rotulo, destino, nivel === "principal" ? "boton rojo" : "boton boton-secundario"), " ");
  textos.append(botones);
  cuerpo.append(icono, textos);
  ventana.append(barra, cuerpo);
  return ventana;
}

// Cambio de canal a otra página: golpe de nieve en pantalla completa con el número de canal
// (tocata aleatoria y artista aleatorio). Con movimiento apagado, va directo.
// 18.1: con «dentro», la nieve tapa esa caja (una ventanita de ficha) y al final llama a «alTerminar» en vez de irse
function zappingA(destino, rotulo, { dentro = null, alTerminar = null } = {}) {
  if (movimientoReducido.matches) { if (alTerminar) alTerminar(); else location.href = destino; return; }
  const nieve = nodo("div", "nieve-zapping" + (dentro ? " en-caja" : ""));
  nieve.setAttribute("aria-hidden", "true");
  const lienzo = nodo("canvas");
  lienzo.width = 240; lienzo.height = 160;
  nieve.append(lienzo, nodo("span", "", rotulo));
  (dentro || document.body).append(nieve);
  window.sonidoEfecto?.("conexion", { largo: .45, volumen: .3 });  // sintonizar otro canal (sin ruido blanco)
  const ctx = lienzo.getContext("2d", { alpha: false });
  const texturas = texturasDeRuido(4, 105, 52, 128).map(t => ctx.createPattern(t, "repeat"));
  let cuadro = 0;
  const reloj = setInterval(() => {
    ctx.setTransform(1, 0, 0, 1, -Math.random() * 128, -Math.random() * 128);
    ctx.fillStyle = texturas[cuadro++ % texturas.length];
    ctx.fillRect(0, 0, 400, 300);
  }, 50);
  setTimeout(() => { clearInterval(reloj); if (alTerminar) { nieve.remove(); alTerminar(); } else location.href = destino; }, 520);
}
addEventListener("pageshow", () => document.querySelectorAll(".nieve-zapping").forEach(n => n.remove()));

// Cintas de escena del crimen (9.6): marcan una sección que todavía no abre. El contenido queda
// detrás, sin poder tocarse, y quien usa lector de pantalla oye solo «Próximamente».
function clausurar(caja, texto = "PRÓXIMAMENTE") {
  if (!caja || caja.classList.contains("clausurada")) return;
  caja.classList.add("clausurada");
  for (const hijo of caja.children) {
    hijo.inert = true;
    hijo.setAttribute("aria-hidden", "true");
  }
  const cintas = nodo("div", "cintas-policiales");
  cintas.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 3; i++) {
    const cinta = nodo("div", "cinta-policial cinta-" + (i + 1));
    cinta.append(nodo("span", "", Array(14).fill(texto).join("   ✕   ")));
    cintas.append(cinta);
  }
  caja.append(cintas, nodo("p", "solo-lector", texto.charAt(0) + texto.slice(1).toLowerCase() + "."));
}

// Texto «encriptado»: cada letra pasa a ser un 0 o un 1 (los espacios y saltos se mantienen).
function aBinario(raiz) {
  const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  let semilla = 7;
  for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
    n.textContent = n.textContent.replace(/\S/g, () => ((semilla = (semilla * 16807) % 2147483647) & 1) ? "1" : "0");
  }
}

// ---- 2. Fechas en hora de Chile ----
// 17.3: los formateadores se arman una vez (armarlos es lo caro; usarlos, no)
const FORMATO_CHILE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});
function partesChile() {
  const partes = FORMATO_CHILE.formatToParts(new Date());
  const valor = tipo => partes.find(p => p.type === tipo).value;
  return { fecha: [valor("year"), valor("month"), valor("day")].join("-"), segundos: (+valor("hour")) * 3600 + (+valor("minute")) * 60 + (+valor("second")) };
}

// Rotación semanal: la semana al aire (la usan Warén FM y el buscador). si hay fecha de la semana 1, se cuenta sola de lunes a lunes; si no, la que diga el panel.
function semanaAlAire(radio, total) {
  // 18.11: ?debug_semana=N (desde debugeardo) muestra esa semana sin esperar; no cambia nada guardado.
  const pedida = Number(new URLSearchParams(location.search).get("debug_semana"));
  if (pedida > 0) return Math.min(pedida, total);
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(radio.rotacionInicio || "") ? radio.rotacionInicio : "";
  const n = inicio ? Math.floor((new Date(hoyEnChile() + "T12:00") - new Date(inicio + "T12:00")) / 6048e5) + 1 : Number(radio.rotacionSemana) || 1;
  return Math.min(Math.max(n, 1), total);
}
function hoyEnChile() {
  return partesChile().fecha;
}

// Llama a la función cuando cambia el día en Chile continental, sin revisar cada segundo.
function alCambiarElDia(accion) {
  let dia = hoyEnChile();
  let reloj;
  function revisar() {
    const hoy = hoyEnChile();
    if (hoy !== dia) { dia = hoy; accion(); }
    programar();
  }
  function programar() {
    clearTimeout(reloj);
    const faltan = 86400 - partesChile().segundos + 2;
    reloj = setTimeout(revisar, Math.min(faltan, 3600) * 1000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) revisar(); });
  addEventListener("pageshow", revisar);
  programar();
}

// Una foto que se amplía en un visor (archivo e inicio). «pie» va solo en la foto ampliada.
function visorDeImagen(origen, alt, rotulo, pie = "", miniatura = "") {
  const boton = nodo("button", "ampliar");
  boton.type = "button";
  boton.setAttribute("aria-label", rotulo);
  const vista = imagen(miniatura || origen, alt);
  vista.loading = "lazy";
  boton.append(vista);
  if (!pie) boton.append(nodo("span", "", rotulo));
  boton.addEventListener("click", () => {
    const visor = nodo("dialog", "visor");
    visor.setAttribute("aria-label", rotulo);
    const cerrar = nodo("button", "boton", "Cerrar");
    const foto = imagen(origen, alt);
    cerrar.type = "button";
    visor.append(cerrar);
    if (pie) {
      const figura = nodo("figure", "foto-ampliada");
      const leyenda = nodo("figcaption");
      leyenda.append(pie);  // texto o nodos (el inicio pasa el crédito con su enlace)
      figura.append(foto, leyenda);
      visor.append(figura);
    } else visor.append(foto);
    document.body.append(visor);
    cerrar.addEventListener("click", () => visor.close());
    visor.addEventListener("click", e => { if (e.target === visor) visor.close(); });
    visor.addEventListener("close", () => { visor.remove(); boton.focus({ preventScroll: true }); }, { once: true });
    visor.showModal();
    cerrar.focus();
  });
  return boton;
}

const formatosFecha = new Map();
function fechaCL(fecha, opciones = { day: "numeric", month: "long", year: "numeric" }) {
  const clave = JSON.stringify(opciones);
  if (!formatosFecha.has(clave)) formatosFecha.set(clave, new Intl.DateTimeFormat("es-CL", { ...opciones, timeZone: "UTC" }));
  return formatosFecha.get(clave).format(new Date(fecha + "T12:00:00Z"));
}

// Direcciones de las fichas (10.3): basuramoderna.cl/tocatas/BMT001/titulo y basuramoderna.cl/BMA001/nombre,
// sacadas de data/codigos.json. Si una ficha todavía no tiene código (recién agregada, antes de la
// construcción automática), queda la dirección de siempre con «?id=».
function fichaURL(id) {
  return window.datosCodigos?.tocatas?.[id]?.ruta || "tocata?id=" + encodeURIComponent(id);
}
function fichaArtistaURL(id) {
  return window.datosCodigos?.artistas?.[id]?.ruta || "artista?id=" + encodeURIComponent(id);
}
// «BMT#001» o «BMA#012» para mostrar (en la dirección va sin #, porque el # la cortaría)
function codigoFicha(tipo, id) {
  const c = window.datosCodigos?.[tipo]?.[id]?.codigo;
  return c ? c.slice(0, 3) + "#" + c.slice(3) : "";
}
// Qué ficha muestra esta página: la de su dirección propia (data-ficha) o la de «?id=»
function idDeFicha() {
  return document.documentElement.dataset.ficha || new URLSearchParams(location.search).get("id");
}
// Las direcciones viejas (tocata?id=…, artista?id=…) pasan a la nueva sin dejar rastro en «Atrás»
function aDireccionPropia(tipo, id) {
  if (document.documentElement.dataset.ficha || !id) return false;
  const ruta = window.datosCodigos?.[tipo]?.[id]?.ruta;
  if (!ruta) return false;
  const resto = new URLSearchParams(location.search);
  resto.delete("id");
  location.replace(new URL(ruta + (resto.size ? "?" + resto : "") + location.hash, document.baseURI).href);
  return true;
}
// En las fichas con dirección propia hay un <base> que apunta a la raíz: un enlace «#algo» llevaría al
// inicio. Se queda en la misma página.
if (document.querySelector("base")) {
  document.addEventListener("click", e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const hash = a.getAttribute("href");
    history.pushState(null, "", location.pathname + location.search + hash);
    const destino = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (destino) { destino.scrollIntoView(); if (!destino.hasAttribute("tabindex") && !/^(a|button|input|select|textarea)$/i.test(destino.tagName)) destino.setAttribute("tabindex", "-1"); destino.focus({ preventScroll: true }); }
  });
}

// Las comunas de Santiago se agrupan como «Santiago» en el buscador del archivo y en el mapa.
const COMUNAS_DE_SANTIAGO = ["La Florida", "Quinta Normal", "San Miguel"];
function zonaDeCiudad(ciudad) {
  return COMUNAS_DE_SANTIAGO.includes(ciudad) ? "Santiago" : ciudad;
}

function normalizar(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function aficheTipografico(evento) {
  const lamina = nodo("div", "afiche-tipo");
  lamina.append(nodo("span", "meta", "Basura Moderna presenta"), nodo("strong", "", evento.titulo), nodo("small", "", evento.ciudad + " / " + fechaCL(evento.fecha)));
  return lamina;
}

// ---- 3. Movimiento y sonido ----
// Movimiento: se detiene si la persona aprieta «Movimiento: no» en el pie (7.1) y, mientras no haya
// elegido nada, si el sistema pide «reducir movimiento» (técnica SCR40 de la W3C). La elección se
// guarda solo en este navegador. Se usa igual que un matchMedia:
// movimientoReducido.matches y movimientoReducido.addEventListener("change", ...).
const movimientoReducido = (() => {
  const sistema = matchMedia("(prefers-reduced-motion: reduce)");
  const oyentes = new Set();
  let eleccion = null;
  try { eleccion = localStorage.getItem("bm-movimiento"); } catch {}
  const quieto = () => (eleccion ? eleccion === "no" : sistema.matches);
  document.documentElement.classList.toggle("quieto", eleccion === "no");
  const avisar = () => oyentes.forEach(f => f());
  sistema.addEventListener("change", avisar);
  return {
    get matches() { return quieto(); },
    get quieto() { return quieto(); },
    poner(valor) {
      eleccion = valor ? "no" : "si";
      try { localStorage.setItem("bm-movimiento", eleccion); } catch {}
      document.documentElement.classList.toggle("quieto", !!valor);
      document.documentElement.classList.toggle("movimiento-elegido", !valor);
      avisar();
      document.dispatchEvent(new CustomEvent("bm:quieto", { detail: { quieto: !!valor } }));
    },
    addEventListener(tipo, f) { if (tipo === "change") oyentes.add(f); }
  };
})();

// ---- 3b. Pantallas táctiles y lo que no se ve (10.1) ----
// Celulares y tablets sin mouse reciben una versión más liviana de la decoración (menos trabajo
// para el procesador y la batería). El diseño por ancho de pantalla sigue en los cortes del CSS.
const TACTIL = "(hover: none) and (pointer: coarse)";
const esTactil = () => matchMedia(TACTIL).matches;

// Escena: las animaciones sin fin del CSS se pausan cuando salen de la pantalla y todas se detienen
// mientras está abierto el juego Sin señal (js/juegos.js). Quien mira no nota nada: vuelven a moverse al aparecer.
const escena = (() => {
  const raiz = document.documentElement;
  const oyentes = new Set();
  const vigilados = new WeakSet();
  const observador = new IntersectionObserver(entradas => {
    for (const e of entradas) e.target.classList.toggle("fuera-de-vista", !e.isIntersecting);
  }, { rootMargin: "64px" });
  function revisar() {
    for (const animacion of document.getAnimations()) {
      const efecto = animacion.effect;
      const blanco = efecto && efecto.target;
      if (!blanco || vigilados.has(blanco) || efecto.getTiming().iterations !== Infinity) continue;
      vigilados.add(blanco);
      observador.observe(blanco);
    }
  }
  let espera = 0;
  const pedirRevision = () => { clearTimeout(espera); espera = setTimeout(revisar, 400); };
  // 17.3: solo cuando entra un elemento nuevo (un reloj o un contador que cambia su texto no trae animaciones)
  new MutationObserver(cambios => { if (cambios.some(c => [...c.addedNodes].some(n => n.nodeType === 1))) pedirRevision(); })
    .observe(document.body, { childList: true, subtree: true });
  addEventListener("load", pedirRevision);
  pedirRevision();
  return {
    get detenida() { return raiz.classList.contains("jugando"); },
    detener(si) {
      if (si === this.detenida) return;
      raiz.classList.toggle("jugando", Boolean(si));
      oyentes.forEach(f => f());
    },
    alCambiar(f) { oyentes.add(f); },
    olvidar(f) { oyentes.delete(f); }
  };
})();

// 17.3: «se ve» = al menos un poco de su área en pantalla. El navegador también cuenta como «intersectando»
// lo que solo toca el borde (el banner del inicio queda justo bajo la pantalla y la tele corría sin verse).
// El umbral chico hace que avise apenas asoma el primer píxel.
const SE_VE = { threshold: [0, .001] };
const seVe = e => e.isIntersecting && e.intersectionRatio > 0;

// Bucle para lienzos decorativos: dibuja unos N cuadros por segundo y solo pide cuadros cuando va a
// dibujar (antes se pedían 60 por segundo y se descartaban casi todos). Se detiene con el lienzo fuera
// de la pantalla, la pestaña escondida, el movimiento apagado o el juego abierto.
function bucleVisible(elemento, cuadrosPorSegundo, dibujar) {
  const paso = 1000 / cuadrosPorSegundo;
  let visible = true, andando = false, reloj = 0, pedido = 0, soltado = false;
  const pedir = () => { reloj = 0; pedido = requestAnimationFrame(cuadro); };
  function cuadro(t) {
    pedido = 0;
    if (!andando) return;
    dibujar(t);
    reloj = setTimeout(pedir, Math.max(0, paso - 12));
  }
  function encender() {
    const debe = !soltado && visible && !document.hidden && !movimientoReducido.matches && !escena.detenida;
    if (debe === andando) return;
    andando = debe;
    clearTimeout(reloj); cancelAnimationFrame(pedido); reloj = pedido = 0;
    if (debe) pedir();
  }
  const mirador = new IntersectionObserver(([e]) => { visible = seVe(e); encender(); }, SE_VE);
  mirador.observe(elemento);
  document.addEventListener("visibilitychange", encender);
  movimientoReducido.addEventListener("change", encender);
  escena.alCambiar(encender);
  encender();
  // Para lienzos que se van (tele que cambia de canal, códec que cuelga): deja de dibujar y de mirar.
  return {
    soltar() {
      soltado = true;
      encender();
      mirador.disconnect();
      document.removeEventListener("visibilitychange", encender);
      escena.olvidar(encender);
    }
  };
}

// Botones del pie dibujados en 88 × 31, como los demás de la fila (se ven a 1,5 veces).
// Relieve de botón de los 2000: luz arriba a la izquierda, sombra abajo a la derecha.
function boton88(fondo, contenido) {
  return `<svg viewBox="0 0 88 31" width="88" height="31" shape-rendering="crispEdges" aria-hidden="true">
    <rect width="88" height="31" fill="#050505"/><rect x="1" y="1" width="86" height="29" fill="${fondo}"/>
    <rect x="1" y="1" width="86" height="2" fill="#fff" opacity=".45"/><rect x="1" y="1" width="2" height="29" fill="#fff" opacity=".45"/>
    <rect x="1" y="28" width="86" height="2" fill="#000" opacity=".45"/><rect x="85" y="1" width="2" height="29" fill="#000" opacity=".45"/>
    ${contenido}</svg>`;
}
// Sonido: una nota gris; silenciado, la nota queda dentro de un círculo tachado.
const SVG_NOTA = '<g fill="#050505"><rect x="45" y="6" width="3" height="16"/><rect x="48" y="6" width="5" height="3"/><rect x="51" y="9" width="3" height="3"/><rect x="39" y="19" width="7" height="5"/><rect x="40" y="18" width="5" height="7"/></g>';
const SVG_TACHADO = '<g fill="none" stroke="#e01b1b" stroke-width="3" shape-rendering="geometricPrecision"><circle cx="45" cy="15.5" r="11"/><path d="M37 7.5 53 23.5"/></g>';
// Movimiento: un semáforo peatonal. Sí: el monito verde camina (dos cuadros). No: el monito rojo quieto.
const MONITO_QUIETO = '<g fill="#ff3b30"><rect x="42" y="5" width="4" height="4"/><rect x="41" y="10" width="6" height="8"/><rect x="39" y="10" width="2" height="7"/><rect x="47" y="10" width="2" height="7"/><rect x="41" y="18" width="2" height="8"/><rect x="45" y="18" width="2" height="8"/></g>';
const MONITO_CAMINA = '<g fill="#3dff6e"><g class="paso-a"><rect x="43" y="5" width="4" height="4"/><rect x="42" y="10" width="5" height="8"/><rect x="47" y="11" width="3" height="2"/><rect x="49" y="13" width="2" height="3"/><rect x="39" y="12" width="3" height="2"/><rect x="38" y="14" width="2" height="3"/><rect x="45" y="18" width="2" height="4"/><rect x="47" y="21" width="2" height="5"/><rect x="42" y="18" width="2" height="4"/><rect x="40" y="21" width="2" height="5"/></g><g class="paso-b"><rect x="43" y="5" width="4" height="4"/><rect x="42" y="10" width="5" height="8"/><rect x="46" y="11" width="2" height="6"/><rect x="41" y="11" width="2" height="6"/><rect x="43" y="18" width="2" height="8"/><rect x="45" y="18" width="2" height="4"/><rect x="46" y="21" width="2" height="5"/></g></g>';
const svgSemaforo = quieto => boton88(quieto ? "#c4161c" : "#1f9d3a",
  '<rect x="31" y="3" width="26" height="25" fill="#111" stroke="#050505"/><rect x="33" y="4" width="22" height="2" fill="#2a2a2a"/>' + (quieto ? MONITO_QUIETO : MONITO_CAMINA));

// 13.9: en el banner, los interruptores son una cápsula de cromo con pantallita verde (como la piel «Metrix»
// de la carpeta del colectivo): luz, ícono, rótulo y ON/OFF. En el pie siguen siendo botones de 88 × 31.
// 18.5: sonido y movimiento tienen un lugar propio en cada página (no van en el menú rojo): el banner, la consola de
// Tocatas sobre el plano o, en computador, la barra de abajo de cada programa ([data-ranura=controles]). Ahí son de
// cápsula; en una página sin ninguno de esos, van al pie como botones 88×31.
const ARRIBA = matchMedia("(min-width: 1000px)");
const lugarControles = () => document.querySelector(".cab-seccion, .portada, .poste-mandos") || (ARRIBA.matches ? document.querySelector('[data-ranura="controles"]') : null);
const hayBanner = () => !!lugarControles();
const interruptorLCD = (rotulo, si, icono) =>
  '<span class="lcd-led" aria-hidden="true"></span><svg viewBox="34 3 23 25" aria-hidden="true">' + icono + '</svg><span class="lcd-texto" aria-hidden="true">' + rotulo + " <b>" + (si ? "ON" : "OFF") + "</b></span>";

// Interruptores de sonido y movimiento (13.7): van en el banner de la página, arriba a la izquierda. En las
// páginas sin banner (fichas, privacidad…) quedan donde estaban, al principio de la fila de botones del pie.
let cajaControles = null;
function controles() {
  if (cajaControles) return cajaControles;
  const lugar = lugarControles();
  if (lugar) {
    cajaControles = nodo("div", "controles-banner");
    cajaControles.setAttribute("role", "group");
    cajaControles.setAttribute("aria-label", "Sonido y movimiento de la página");
    lugar.append(cajaControles);
  } else {
    cajaControles = nodo("div", "controles-pie");
    document.querySelector(".botones-88")?.prepend(cajaControles);
  }
  return cajaControles;
}

// Botón de movimiento junto al de sonido.
function iniciarBotonMovimiento() {
  const boton = nodo("button", "boton-88 boton-icono boton-sonido boton-movimiento");
  boton.type = "button";
  const pintar = () => {
    const quieto = movimientoReducido.quieto;
    boton.innerHTML = hayBanner() ? interruptorLCD("MOVIMIENTO", !quieto, quieto ? MONITO_QUIETO : MONITO_CAMINA) : svgSemaforo(quieto);
    boton.title = quieto ? "Movimiento: no" : "Movimiento: sí";
    boton.setAttribute("aria-pressed", String(!quieto));
    boton.setAttribute("aria-label", hayBanner() ? (quieto ? "Movimiento OFF: volver a activar el movimiento de la página" : "Movimiento ON: detener carruseles y animaciones de la página")
      : (quieto ? "Volver a activar el movimiento de la página" : "Detener carruseles y animaciones de la página"));  // 18.11: con el texto que se ve (2.5.3)
  };
  boton.addEventListener("click", () => { movimientoReducido.poner(!movimientoReducido.quieto); pintar(); });
  pintar();
  controles().append(boton);
}

// Los dos botones nuevos de la fila del pie (13.7), donde antes iban sonido y movimiento:
// «RANDOM» (14.2; antes «AL AZAR») abre la tragamonedas, que lleva a cualquier página pública, y
// «BASURAWARE» (antes «NANOJUEGO») abre en una ventana aparte los microjuegos de 4 segundos (basuraware.html).
// 14.2: «RANDOM», cada letra de otro color (los mismos seis de la tragamonedas), sobre negro
const SVG_RANDOM = '<rect x="3" y="3" width="82" height="25" fill="#0f0f20"/>' + [..."RANDOM"].map((letra, i) =>
  `<text x="${12 + i * 13}" y="22" text-anchor="middle" font-family="monospace" font-weight="900" font-size="15" fill="${["#ff3b30", "#ffb020", "#ffe14a", "#3dff6e", "#2ff3ff", "#ff5ec4"][i]}" stroke="#000" stroke-width=".8" paint-order="stroke">${letra}</text>`).join("");
// 14.2: BASURAWARE con letras de microjuego (como las de WarioWare): gordas, en cursiva, una más arriba que
// otra, amarillas y blancas con un contorno negro grueso sobre un fondo de rayos
const SVG_BASURAWARE = '<rect x="3" y="3" width="82" height="25" fill="#ff3b30"/><path d="M44 15.5 L0 0 H18 Z M44 15.5 L40 0 H58 Z M44 15.5 L88 4 V18 Z M44 15.5 L70 31 H52 Z M44 15.5 L20 31 H2 Z" fill="#ffb020"/>' +
  [..."BASURAWARE"].map((l, i) => `<text x="${8.5 + i * 7.9}" y="${21 + [0, -2, 1, -1, 2, -2, 0, 2, -1, 1][i]}" text-anchor="middle" font-family="'Arial Black', Arial, sans-serif" font-style="italic" font-weight="900" font-size="${i < 6 ? 12 : 11}" fill="${i < 6 ? "#ffe14a" : "#ffffff"}" stroke="#000" stroke-width="2.2" paint-order="stroke">${l}</text>`).join("");
function iniciarBotonesPie() {
  const fila = document.querySelector(".botones-88");
  if (!fila) return;
  const azar = nodo("button", "boton-88 boton-icono boton-azar");
  azar.type = "button";
  azar.innerHTML = boton88("#ff5ec4", SVG_RANDOM);
  azar.title = "RANDOM: la tragamonedas te lleva a cualquier página";
  azar.setAttribute("aria-label", "RANDOM: abrir la tragamonedas que lleva a una página al azar");
  azar.addEventListener("click", async () => {
    const grupos = destinosAlAzar(await (window.datosListos || Promise.resolve({})));
    const clave = sacarDelMazo("random", Object.keys(grupos), "");  // sin repetir hasta pasar por todas
    const grupo = grupos[clave] || [];
    const url = grupo.length > 1 ? sacarDelMazo("random:" + clave, grupo.map(d => d.url), "") : grupo[0]?.url;
    const destino = grupo.find(d => d.url === url);
    if (!destino) return;
    const destinos = Object.values(grupos).map(g => g[Math.floor(Math.random() * g.length)]);  // casillas de los rodillos
    cargarScript("js/tragamonedas.js").then(() => window.tragamonedas({ destinos, destino }), () => zappingA(destino.url, "CH ?"));
  });
  // 14.2: BASURAWARE (antes «NANOJUEGO») tiene su propia página y se abre en una ventana aparte, como NOISAAC (15.3)
  const nano = nodo("button", "boton-88 boton-icono boton-nano");
  nano.type = "button";
  nano.innerHTML = boton88("#000", SVG_BASURAWARE);
  nano.title = "BASURAWARE: microjuegos de 4 segundos";
  nano.setAttribute("aria-label", "Jugar BASURAWARE en una ventana aparte");
  nano.addEventListener("click", () => abrirJuego("basuraware"));
  fila.prepend(azar, nano);
}
// 14.2: RANDOM puede llevar a cualquier página pública: las del menú y el pie, cada ficha, las entradas a la
// venta, los juegos, privacidad y hasta el 404. Cada una lleva su casilla en la tragamonedas (íconos de la
// carpeta del colectivo; las tocatas, su afiche).
const PAGINAS_AZAR = [
  ["./", "el inicio", "globo-web"], ["tocatas/", "el archivo de tocatas", "escritorio-carpeta"], ["artistas/", "el cartel de artistas", "cabeza-alien"],
  ["editorial.html", "Publicaciones", "inicio-ayuda"], ["radio.html", "Warén FM", "escritorio-disco"], ["ticketera.html", "la Ticketera", "win-check-grande"],
  ["feedback.html", "Feedback", "email"], ["registro.html", "Manda tu registro", "escritorio-pintura"], ["privacidad.html", "Privacidad", "win-llave"],
  ["404.html", "la página 404", "win-x-grande"], ["noisaac.html", "NOISAAC", "icono-biopeligro"], ["basuraware.html", "BASURAWARE", "icono-espiral"]
];
function destinosAlAzar({ tocatas = [], artistas = [], cartelera = [] }) {
  const icono = nombre => "assets/drive/" + nombre + ".webp";
  const hoy = hoyEnChile();
  // 15.1: cada página es una casilla, pero «una tocata», «un artista» y «unas entradas» son una casilla cada
  // grupo (antes cada ficha contaba aparte y 9 de cada 10 tiradas caían en un artista)
  const grupos = Object.fromEntries(PAGINAS_AZAR.map(([url, nombre, i]) => [url, [{ url, nombre, icono: icono(i), tipo: "pagina" }]]));
  grupos.tocata = tocatas.map(t => ({ url: fichaURL(t.id), nombre: t.titulo, icono: t.mini || t.afiche || icono("escritorio-carpeta"), tipo: t.mini || t.afiche ? "afiche" : "pagina" }));
  grupos.artista = artistas.map(a => ({ url: fichaArtistaURL(a.id), nombre: a.nombre, icono: icono("icono-avatar"), tipo: "pagina" }));
  grupos.entradas = cartelera.filter(t => t.fecha >= hoy && !t.simulada && !t.entradaLiberada).map(t => ({ url: "entradas/" + t.id + ".html", nombre: "las entradas de " + t.titulo, icono: icono("win-check"), tipo: "pagina" }));
  for (const clave in grupos) if (!grupos[clave].length) delete grupos[clave];
  return grupos;
}
// Carga un script del sitio una sola vez, cuando hace falta (los juegos y extras pesados)
const scriptsCargados = {};
function cargarScript(ruta) {
  return scriptsCargados[ruta] ||= new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = new URL(ruta + "?v=" + (document.documentElement.dataset.version || ""), document.baseURI);  // la versión del sitio: cambia en cada entrega
    s.onload = ok; s.onerror = mal;
    document.head.append(s);
  });
}

// Sonidos de interfaz sintetizados en el navegador, más los seis cortos del kit «meow mix» (13.6).
// Suenan desde el primer clic o toque (antes, el navegador no lo permite) y se pueden silenciar.
const sonido = (() => {
  const clave = "bm-sonido";
  let silenciado = false;
  try { silenciado = localStorage.getItem(clave) === "no"; } catch {}
  let contexto = null;
  let ultimoRoce = 0;
  function ctx() {
    if (silenciado) return null;
    if (!contexto) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return null;
      contexto = new Contexto();
    }
    if (contexto.state === "suspended") contexto.resume();
    return contexto;
  }
  function estatica(duracion = .05, volumen = .035) {
    const c = ctx(); if (!c || c.state !== "running") return;
    const largo = Math.floor(c.sampleRate * duracion);
    const buffer = c.createBuffer(1, largo, c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < largo; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / largo);
    const fuente = c.createBufferSource();
    fuente.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = "bandpass"; filtro.frequency.value = 2400 + Math.random() * 2400; filtro.Q.value = .8;
    const ganancia = c.createGain(); ganancia.gain.value = volumen;
    fuente.connect(filtro).connect(ganancia).connect(c.destination);
    fuente.start();
  }
  function blip() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const ganancia = c.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.setValueAtTime(1320, t + .045);
    ganancia.gain.setValueAtTime(.133, t);
    ganancia.gain.exponentialRampToValueAtTime(.0001, t + .11);
    osc.connect(ganancia).connect(c.destination);
    osc.start(t); osc.stop(t + .12);
  }
  // Scratch de disco: ruido filtrado con un barrido rápido de ida y vuelta.
  function scratch() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime, dur = .22;
    const largo = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, largo, c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < largo; i++) datos[i] = Math.random() * 2 - 1;
    const fuente = c.createBufferSource(); fuente.buffer = buffer;
    const filtro = c.createBiquadFilter(); filtro.type = "bandpass"; filtro.Q.value = 6;
    filtro.frequency.setValueAtTime(500, t);
    filtro.frequency.exponentialRampToValueAtTime(3200, t + .07);
    filtro.frequency.exponentialRampToValueAtTime(380, t + .2);
    const ganancia = c.createGain();
    ganancia.gain.setValueAtTime(.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(.587, t + .02);
    ganancia.gain.exponentialRampToValueAtTime(.18, t + .09);
    ganancia.gain.exponentialRampToValueAtTime(.44, t + .12);
    ganancia.gain.exponentialRampToValueAtTime(.0001, t + dur);
    fuente.connect(filtro).connect(ganancia).connect(c.destination);
    fuente.start(t); fuente.stop(t + dur);
  }
  // Bajo digital: golpe grave que cae de tono, saturado.
  function bajo() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator(); osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + .25);
    const filtro = c.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 420;
    const saturacion = c.createWaveShaper();
    const curva = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curva[i] = Math.tanh(x * 3.5); }
    saturacion.curve = curva;
    const ganancia = c.createGain();
    ganancia.gain.setValueAtTime(.121, t);
    ganancia.gain.exponentialRampToValueAtTime(.0001, t + .3);
    osc.connect(saturacion).connect(filtro).connect(ganancia).connect(c.destination);
    osc.start(t); osc.stop(t + .32);
  }
  // 12.6: más sonidos dosmileros. Un tono con su eco, para armar los de menú de consola.
  function tono(tipo, notas, volumen = .05, largo = .12, eco = 0) {
    const c = ctx(); if (!c) return;
    const t0 = c.currentTime;
    const salida = c.createGain(); salida.gain.value = 1;
    salida.connect(c.destination);
    if (eco) {  // eco corto, como el reverb de los menús de la PS2
      const retardo = c.createDelay(); retardo.delayTime.value = eco;
      const vuelta = c.createGain(); vuelta.gain.value = .35;
      salida.connect(retardo).connect(vuelta).connect(c.destination);
      vuelta.connect(retardo);
    }
    notas.forEach(([frecuencia, desde], i) => {
      const t = t0 + desde;
      const osc = c.createOscillator(); osc.type = tipo;
      osc.frequency.setValueAtTime(frecuencia, t);
      const g = c.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(volumen, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + largo);
      osc.connect(g).connect(salida);
      osc.start(t); osc.stop(t + largo + .02);
    });
    setTimeout(() => salida.disconnect(), 1500);
  }
  const confirmar = () => tono("sine", [[1046, 0], [1568, .06]], .072, .22, .09);   // «aceptar» de menú
  const moneda = () => tono("square", [[988, 0], [1319, .07]], .072, .16);         // moneda de 8 bits
  const cristal = () => tono("triangle", [[2093, 0], [2637, .04], [3136, .08]], .063, .18, .07);
  function laser() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator(); osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + .18);
    const g = c.createGain();
    g.gain.setValueAtTime(.145, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + .2);
    osc.connect(g).connect(c.destination);
    osc.start(t); osc.stop(t + .21);
  }

  // 13.6, capa webcore: los sonidos del kit «meow mix» (assets/sonidos, ~30 KB en total, hechos
  // por nosotros). Se bajan con el primer toque o tecla, así el corte entre páginas ya los tiene listos.
  const ARCHIVOS = ["tartamudeo", "cinta_frena", "conexion", "blip", "error"];  // la estática del kit se sacó en 13.7: molestaba
  const RUTAS = { explosion: "assets/drive/terceros/explosion.mp3" };  // 14.1: el de terceros vive aparte
  const buffers = {};
  let bajando = false;
  function bajar() {
    if (bajando) return;
    const c = ctx(); if (!c) return;
    bajando = true;
    // 18.0: cada programa suma los suyos (body data-sonidos="pegar,grapa"; los hechos para cada interfaz)
    const propios = (document.body.dataset.sonidos || "").split(",").filter(Boolean);
    [...ARCHIVOS, ...propios, ...Object.keys(RUTAS)].forEach(n => fetch(new URL(RUTAS[n] || "assets/sonidos/" + n + ".mp3", document.baseURI))
      .then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(a => { buffers[n] = a; }).catch(() => {}));
  }
  // largo: corta el sonido antes, con una caída corta (así el corte entre páginas no lo deja a medias)
  function efecto(nombre, { volumen = .45, largo = 0, desde = 0, velocidad = 1 } = {}) {
    const c = ctx(); if (!c) return;
    if (!buffers[nombre]) { bajar(); return; }
    const t = c.currentTime, fuente = c.createBufferSource(), g = c.createGain();
    fuente.buffer = buffers[nombre];
    fuente.playbackRate.value = velocidad;
    g.gain.setValueAtTime(volumen, t);
    if (largo) { g.gain.setValueAtTime(volumen, t + largo - .03); g.gain.linearRampToValueAtTime(0, t + largo); }
    fuente.connect(g).connect(c.destination);
    fuente.start(t, desde, largo || undefined);
  }
  window.sonidoEfecto = efecto;

  // Cada clic elige un sonido: 8-bit, scratch, bajo, menú de consola, moneda, cristal o láser.
  // 18.8: todos suenan igual de fuerte (unos -35 LUFS de sonoridad, medida con la norma BS.1770): antes iban de
  // -46 (scratch, láser) a -25 (los grabados), y unos clics casi no se oían mientras otros sonaban diez veces más.
  const repertorio = [blip, blip, scratch, bajo, confirmar, confirmar, moneda, cristal, laser,
    () => efecto("blip", { volumen: .114 }), () => efecto("tartamudeo", { largo: .22, volumen: .114 }), () => efecto("blip", { volumen: .126, velocidad: 1.5 })];
  let anterior = -1;
  function clic() {
    let i;
    do { i = Math.floor(Math.random() * repertorio.length); } while (i === anterior && repertorio.length > 1);
    anterior = i;
    repertorio[i]();
  }

  function iniciar() {
    const boton = nodo("button", "boton-88 boton-icono boton-sonido");
    boton.type = "button";
    const pintar = () => {
      boton.innerHTML = hayBanner() ? interruptorLCD("SONIDO", !silenciado, SVG_NOTA + (silenciado ? SVG_TACHADO : "")) : boton88("#9a9a9a", SVG_NOTA + (silenciado ? SVG_TACHADO : ""));
      boton.title = silenciado ? "Sonido: no" : "Sonido: sí";
      boton.setAttribute("aria-pressed", String(!silenciado));
      boton.setAttribute("aria-label", hayBanner() ? (silenciado ? "Sonido OFF: activar sonidos de la página" : "Sonido ON: silenciar sonidos de la página")
        : (silenciado ? "Activar sonidos de la página" : "Silenciar sonidos de la página"));  // 18.11: con el texto que se ve (2.5.3)
    };
    boton.addEventListener("click", () => {
      silenciado = !silenciado;
      try { localStorage.setItem(clave, silenciado ? "no" : "si"); } catch {}
      pintar();
      if (!silenciado) blip();
    });
    pintar();
    controles().prepend(boton);
    document.addEventListener("pointerdown", e => {
      // 14.2: lo que trae su propio sonido (data-sonido-propio) no suma el clic general: sonaban dos
      if (e.target.closest("a,button,summary,select,label,.ampliar,.leaflet-marker-icon") && !e.target.closest(".boton-sonido, [data-sonido-propio]")) clic();  // también los locales del mapa (9.6)
      else ctx();
      bajar();
    }, { passive: true });
    document.addEventListener("keydown", e => { if (e.key !== "Escape") bajar(); });  // Esc no cuenta como gesto para el audio
    document.addEventListener("pointerover", e => {
      if (e.pointerType !== "mouse") return;
      const blanco = e.target.closest("a,button,summary");
      if (!blanco || blanco.contains(e.relatedTarget)) return;
      const ahora = performance.now();
      if (ahora - ultimoRoce < 70) return;
      ultimoRoce = ahora;
      estatica();
    });
  }
  return { iniciar };
})();

// ---- 4. Pantalla de tele ----
// Estática de tele vieja hecha con código (no descarga ningún video) y zapping entre canales.
// Sin canales: estática oscura continua. Con canales (Panel → Ajustes del sitio → Canales del banner):
// cada video se ve completo, en orden, y entre uno y otro hay nieve de duración al azar, como haciendo zapping.
const ZAPPING = { nieveMinima: 1600, nieveMaxima: 2500 };

function texturasDeRuido(cantidad, media, desvio, lado = 256) {
  return Array.from({ length: cantidad }, () => {
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = lado;
    const contexto = lienzo.getContext("2d");
    const imagenRuido = contexto.createImageData(lado, lado);
    const p = imagenRuido.data;
    for (let i = 0; i < p.length; i += 4) {
      // Dos valores al azar sumados dan un grano parejo, como la señal perdida de una tele.
      const valor = media + (Math.random() + Math.random() - 1) * desvio * 2.45;
      p[i] = p[i + 1] = p[i + 2] = valor;
      p[i + 3] = 255;
    }
    contexto.putImageData(imagenRuido, 0, 0);
    return lienzo;
  });
}

function iniciarPantalla(pantalla, canales) {
  const lienzo = pantalla.querySelector("canvas");
  const ctx = lienzo.getContext("2d", { alpha: false });
  const oscura = texturasDeRuido(6, 28, 10).map(t => ctx.createPattern(t, "repeat"));
  let nieve = null;
  const texturasNieve = () => nieve ||= texturasDeRuido(6, 105, 52).map(t => ctx.createPattern(t, "repeat"));
  let modo = "estatica";
  let visible = true;
  let cuadro = 0;

  // 12.10: el lienzo va a media resolución y el CSS lo estira: cuatro veces menos píxeles por cuadro
  // (con CPU lenta la radio se trababa al hacer scroll). La nieve queda un poco más gruesa.
  function medir() {
    lienzo.width = Math.max(1, Math.round(pantalla.clientWidth / 2));
    lienzo.height = Math.max(1, Math.round(pantalla.clientHeight / 2));
  }
  // Sobre el video, la estática sube y baja de intensidad y a veces la imagen «salta», como una tele vieja.
  let intensidad = .25;
  let salto = 0;
  function variarEstatica() {
    if (!pantalla.classList.contains("en-video")) { lienzo.style.opacity = ""; return; }
    intensidad += (Math.random() - .5) * .07;
    intensidad = Math.min(.42, Math.max(.14, intensidad));
    if (salto > 0) salto--;
    else if (Math.random() < .03) salto = 2 + Math.floor(Math.random() * 3);
    lienzo.style.opacity = (salto ? Math.min(.62, intensidad + .25) : intensidad).toFixed(2);
  }
  function dibujar(ahora) {
    const patrones = modo === "nieve" ? texturasNieve() : oscura;
    variarEstatica();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.translate(-x, -y);
    ctx.fillStyle = patrones[cuadro++ % patrones.length];
    ctx.fillRect(x, y, lienzo.width, lienzo.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (modo === "nieve") {
      // Franja que baja y líneas sueltas: la imagen intenta engancharse.
      const alto = lienzo.height;
      const franja = ((ahora / 4) % (alto * 1.6)) - alto * .3;
      const brillo = ctx.createLinearGradient(0, franja, 0, franja + alto * .25);
      brillo.addColorStop(0, "rgba(255,255,255,0)");
      brillo.addColorStop(.5, "rgba(255,255,255,.13)");
      brillo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = brillo;
      ctx.fillRect(0, franja, lienzo.width, alto * .25);
      ctx.fillStyle = "rgba(255,255,255,.18)";
      for (let i = 0; i < 4; i++) ctx.fillRect(0, Math.random() * alto, lienzo.width, 1 + Math.random() * 2);
    } else if (salto) {
      // Durante un salto: líneas sueltas y una franja que se corre.
      const alto = lienzo.height;
      ctx.fillStyle = "rgba(255,255,255,.35)";
      for (let i = 0; i < 3; i++) ctx.fillRect(0, Math.random() * alto, lienzo.width, 1 + Math.random() * 3);
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.fillRect(0, Math.random() * alto, lienzo.width, alto * (.04 + Math.random() * .08));
    }
  }
  medir();
  dibujar(0);
  addEventListener("resize", () => { medir(); dibujar(0); });
  // Unos 20 cuadros por segundo, como la estática de antes (10.1: con bucleVisible).
  bucleVisible(pantalla, 20, dibujar);
  movimientoReducido.addEventListener("change", () => { if (movimientoReducido.matches) dibujar(0); });
  new IntersectionObserver(([e]) => { visible = seVe(e); controlarZapping(); }, SE_VE).observe(pantalla);
  document.addEventListener("visibilitychange", controlarZapping);
  movimientoReducido.addEventListener("change", controlarZapping);
  escena.alCambiar(controlarZapping);

  // Zapping: dos reproductores que se turnan, para que el siguiente canal cargue durante la nieve.
  // Sin videos con «ahorro de datos» activado o con conexión lenta (2G/3G): queda solo la estática dibujada.
  // Safari y Firefox no dicen cómo es la conexión: ahí los videos esperan unos segundos con la
  // pestaña abierta y el banner a la vista, así quien solo pasa no descarga nada.
  const conexion = navigator.connection;
  // 18.11: en celular tampoco (es lo más pesado de arriba): los videos de los canales quedan para computador
  const ahorro = Boolean(conexion && (conexion.saveData || /(^|-)2g|3g/.test(conexion.effectiveType || ""))) || matchMedia("(max-width: 760px)").matches;
  let espera = conexion ? 0 : 4000;
  const lista = (canales || []).filter(c => c && c.video);
  let reproductores = [];
  let turno = 0;
  let indice = -1;
  let reloj = 0;
  if (lista.length && !ahorro) {
    (window.requestIdleCallback || setTimeout)(texturasNieve, { timeout: 3000 });  // 17.3: en un rato libre, no en la carga
    pantalla.classList.add("con-canales");
    reproductores = [0, 1].map(() => {
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "none";  // ninguno descarga hasta que le toca
      v.setAttribute("aria-hidden", "true");
      v.className = "canal";
      pantalla.prepend(v);
      return v;
    });
  }
  function preparar(v, canal) {
    if (v.dataset.src !== canal.video) {
      v.dataset.src = canal.video;
      v.preload = "auto";
      v.src = ruta(canal.video);
    }
    const inicio = Number(canal.desde) || 0;
    if (v.readyState >= 1) v.currentTime = inicio;
    else v.addEventListener("loadedmetadata", () => { v.currentTime = inicio; }, { once: true });
  }
  let sesion = 0;
  function hacerNieve() {
    sesion++;
    modo = "nieve";
    pantalla.classList.remove("en-video");
    reproductores.forEach(v => v.pause());
    indice = (indice + 1) % lista.length;
    const siguiente = reproductores[turno];
    preparar(siguiente, lista[indice]);
    const duracion = ZAPPING.nieveMinima + Math.random() * (ZAPPING.nieveMaxima - ZAPPING.nieveMinima);
    reloj = setTimeout(() => mostrarCanal(siguiente), duracion);
  }
  function mostrarCanal(v, intentos = 0) {
    if (v.readyState < 3 && intentos < 4) {  // si aún no carga, un poco más de nieve
      reloj = setTimeout(() => mostrarCanal(v, intentos + 1), 600);
      return;
    }
    if (v.readyState < 2) { hacerNieve(); return; }  // canal que no carga: se salta
    v.play().catch(() => {});
    reproductores.forEach(r => r.classList.toggle("al-aire", r === v));
    modo = "estatica";
    pantalla.classList.add("en-video");
    turno = 1 - turno;
    preparar(reproductores[turno], lista[(indice + 1) % lista.length]);
    // El canal se ve completo: pasa a la nieve cuando el video termina (con un plazo de seguridad por si no avisa).
    const estaSesion = sesion;
    const terminar = () => { if (estaSesion === sesion) { clearTimeout(reloj); hacerNieve(); } };
    v.addEventListener("ended", terminar, { once: true });
    const largo = isFinite(v.duration) ? v.duration - (v.currentTime || 0) : 4;
    reloj = setTimeout(terminar, (largo + 1) * 1000);
  }
  function controlarZapping() {
    if (!reproductores.length) return;
    clearTimeout(reloj);
    sesion++;
    if (movimientoReducido.matches || !visible || document.hidden || escena.detenida) {
      reproductores.forEach(v => v.pause());
      pantalla.classList.remove("en-video");
      modo = "estatica";
      return;
    }
    if (espera) {
      const estaSesion = sesion;
      reloj = setTimeout(() => { if (estaSesion === sesion) { espera = 0; hacerNieve(); } }, espera);
      return;
    }
    hacerNieve();
  }
}

function iniciarFondo(canales) {
  document.querySelectorAll(".pantalla-fondo").forEach(p => iniciarPantalla(p, canales));
}


// ---- 5. Marquesina ----
// Escribe ~~así~~ en una frase para que salga tachada.
function conTachados(frase) {
  const span = nodo("span");
  for (const parte of String(frase).split(/(~~[^~]+~~)/)) {
    if (/^~~[^~]+~~$/.test(parte)) span.append(nodo("s", "", parte.slice(2, -2)));
    else if (parte) span.append(document.createTextNode(parte));
  }
  return span;
}

// Frases de data/sitio.json y, en el inicio, la próxima fecha, corriendo como marquesina. Desde la 11.4
// van en una cajita ácida dentro del banner, arriba del título (antes, en una cinta bajo el banner).
// Las frases salen en orden al azar en cada visita, sin repetir la misma dos veces seguidas.
// La próxima fecha (en el inicio) abre cada vuelta de frases.
function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Azar sin repeticiones (13.7): cada botón «al azar» saca de un mazo barajado que se guarda en este
// navegador, y no repite nada hasta haber mostrado todo (como el mazo de 7 piezas del Tetris). Al
// rebarajar, lo último que salió no puede volver a salir primero.
// 13.9: arrastrar una ventana por su barra, como en Poolsuite (mouse, dedo o flechas del teclado), sin que
// se salga de la pantalla. Sirve para las fijas (la del video de la radio) y para las que van en
// coordenadas de la página (las ventanitas). Devuelve mover(x, y), con la esquina en la pantalla.
// Avisos para la memory card (js/logros.js): un logro directo, o algo hecho que se cuenta (13.9)
// 14.1: textos editables desde la planilla (pestañas «Textos» y «Logros», ver herramientas/importar_textos.py).
// Si la planilla no trae una clave, queda el texto escrito en el código. {nombre} se cambia por datos.nombre.
// Ojo: la planilla manda. Si cambias aquí un texto que también está en la planilla, cámbialo allá y vuelve a
// correr el importador, o seguirá saliendo el de la planilla.
const texto = (clave, porDefecto, datos = {}) => (window.BM_TEXTOS?.textos?.[clave] || porDefecto).replace(/\{(\w+)\}/g, (todo, k) => datos[k] ?? todo);
const pedirLogro = id => document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id } }));
const contarHecho = (que, valor, total) => document.dispatchEvent(new CustomEvent("bm:hecho", { detail: { que, valor, total } }));

// 13.9: la explosión de la carpeta del colectivo (assets/drive/terceros/explosion-tira.webp, 13 cuadros de
// pixel art) como efecto al hacer clic en algunas cosas: la ratita, formatear la memory card, el premio…
// Es un adorno: no tapa clics y no sale con «Movimiento: no».
function explotar(x, y) {
  window.sonidoEfecto?.("explosion", { volumen: .5 });  // 14.1: su sonido, del mismo video
  if (movimientoReducido.matches) return;
  const boom = nodo("span", "explosion-deltarune");  // 14.2: nombre propio; «explosion» es la estrella del banner
  boom.setAttribute("aria-hidden", "true");
  Object.assign(boom.style, { left: x + "px", top: y + "px" });
  document.body.append(boom);
  boom.addEventListener("animationend", () => boom.remove(), { once: true });
  setTimeout(() => boom.remove(), 2200);
}

function arrastrable(caja, barra, alSoltar) {
  barra.tabIndex = 0;
  barra.classList.add("se-arrastra");
  const mover = (cx, cy) => {
    const fija = getComputedStyle(caja).position === "fixed";
    const x = Math.max(4, Math.min(innerWidth - caja.offsetWidth - 4, cx)), y = Math.max(4, Math.min(innerHeight - caja.offsetHeight - 4, cy));
    // 16.0: dentro de un contenedor con posición (las ventanas del inicio), se mide desde ese contenedor
    const padre = !fija && caja.offsetParent && caja.offsetParent !== document.body ? caja.offsetParent.getBoundingClientRect() : null;
    const [dx, dy] = fija ? [0, 0] : padre ? [-padre.left, -padre.top] : [scrollX, scrollY];
    Object.assign(caja.style, { left: x + dx + "px", top: y + dy + "px", right: "auto", bottom: "auto" });
  };
  barra.addEventListener("pointerdown", e => {
    if (e.button || e.target.closest("button")) return;  // el ✕ sigue siendo un botón
    const r = caja.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    barra.setPointerCapture(e.pointerId);
    const seguir = ev => mover(ev.clientX - dx, ev.clientY - dy);
    let movio = false;
    const seguir2 = ev => { movio = true; seguir(ev); };
    const soltar = () => {
      barra.removeEventListener("pointermove", seguir2); barra.removeEventListener("pointerup", soltar); barra.removeEventListener("pointercancel", soltar);
      if (movio) alSoltar?.();
    };
    barra.addEventListener("pointermove", seguir2);
    barra.addEventListener("pointerup", soltar);
    barra.addEventListener("pointercancel", soltar);
  });
  barra.addEventListener("keydown", e => {
    const paso = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (!paso) return;
    e.preventDefault();
    const r = caja.getBoundingClientRect();
    mover(r.left + paso[0], r.top + paso[1]);
  });
  return mover;
}

function sacarDelMazo(clave, ids, evitar) {
  let mazos = {};
  try { mazos = JSON.parse(localStorage.getItem("bm-mazos") || "{}"); } catch {}
  const validos = new Set(ids);
  let mazo = (mazos[clave] || []).filter(id => validos.has(id) && id !== evitar);
  if (!mazo.length) mazo = barajar(ids.filter(id => id !== evitar && (ids.length < 3 || id !== mazos[clave + ":ultimo"])));
  const elegido = mazo.pop();
  mazos[clave] = mazo;
  mazos[clave + ":ultimo"] = elegido;
  try { localStorage.setItem("bm-mazos", JSON.stringify(mazos)); } catch {}
  return elegido;
}
function ordenDeFrases(frases, extra) {
  const orden = [];
  // En pantallas táctiles una sola vuelta (10.1): la cinta pesa un tercio y se ve igual.
  const vueltas = frases.length > 1 && !esTactil() ? 3 : 1;
  for (let v = 0; v < vueltas; v++) {
    const vuelta = barajar(frases);
    // Que la vuelta no empiece con la misma frase con que terminó la anterior.
    if (!extra.length && orden.length && vuelta.length > 1 && vuelta[0] === orden[orden.length - 1]) {
      [vuelta[0], vuelta[1]] = [vuelta[1], vuelta[0]];
    }
    orden.push(...extra, ...vuelta);
  }
  // La marquesina da la vuelta completa: la última frase tampoco puede ser igual a la primera.
  if (orden.length > 2 && orden[orden.length - 1] === orden[0]) {
    [orden[orden.length - 1], orden[orden.length - 2]] = [orden[orden.length - 2], orden[orden.length - 1]];
  }
  return orden;
}
function iniciarMarquesina(sitio, extra = []) {
  const caja = document.querySelector(".caja-frases");
  if (!caja) return;
  const frases = (sitio.marquesina || []).filter(Boolean);
  extra = extra.filter(Boolean);
  if (!frases.length && !extra.length) { caja.hidden = true; return; }
  const orden = ordenDeFrases(frases, extra);
  const pista = nodo("div", "marquesina-pista");
  for (let copia = 0; copia < 2; copia++) {
    const grupo = nodo("div", "marquesina-grupo");
    for (const frase of orden) {
      grupo.append(conTachados(frase), nodo("b", "", "★"));
    }
    pista.append(grupo);
  }
  // 12.2: un rótulo negro a la izquierda y la marquesina en su propia ventanita
  const rotulo = nodo("span", "frases-rotulo");
  rotulo.append(nodo("i"), "BM");
  const ventana = nodo("div", "frases-ventana");
  ventana.append(pista);
  caja.replaceChildren(rotulo, ventana);
  // Velocidad pareja aunque cambie el largo del texto: unos 50 píxeles por segundo (la caja es chica)
  const ancho = pista.firstElementChild.getBoundingClientRect().width;
  if (ancho) pista.style.animationDuration = Math.round(ancho / 50) + "s";
}

// ---- 6. Compartir y calendario ----
// Compartir una ficha: su dirección propia (10.3) ya trae la vista previa con el afiche
// (WhatsApp e Instagram la leen de ahí; ver herramientas/compartir.py).
function enlaceParaCompartir(evento) {
  return new URL(fichaURL(evento.id), document.baseURI).href;
}
// 14.2: compartir copia el enlace al portapapeles (antes abría el menú del celular o WhatsApp)
function botonCompartir(evento, { url = enlaceParaCompartir(evento) } = {}) {
  const boton = nodo("button", "boton boton-secundario boton-compartir", "Compartir");
  boton.type = "button";
  boton.setAttribute("aria-label", "Compartir: copiar el enlace de " + (evento.titulo || evento.nombre));
  boton.addEventListener("click", () => copiar(url, boton, "¡Enlace copiado!"));
  return boton;
}
// Copia un texto y avisa con un globito junto a lo que se apretó (también para lectores de pantalla).
// Sin permiso del portapapeles (páginas viejas, http), usa el método antiguo con un campo invisible.
async function copiar(texto, junto, aviso) {
  try { await navigator.clipboard.writeText(texto); }
  catch {
    const campo = Object.assign(nodo("textarea"), { value: texto, readOnly: true });
    campo.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(campo);
    campo.select();
    try { document.execCommand("copy"); } finally { campo.remove(); }
  }
  const caja = junto.getBoundingClientRect();
  const globo = nodo("span", "globo-copiado", aviso);
  globo.setAttribute("role", "status");
  Object.assign(globo.style, { left: Math.max(8, caja.left) + "px", top: Math.max(8, caja.top - 34) + "px" });
  document.body.append(globo);
  setTimeout(() => globo.remove(), 1800);
}

// Agregar al calendario: descarga un .ics que abren Google Calendar, Apple, Outlook y los celulares.
// No pasa por ningún servicio externo. La hora es la de Chile continental.
function fechaHoraICS(fecha, hora, horasExtra = 0) {
  const [a, m, d] = fecha.split("-").map(Number);
  const [h, min] = (hora || "20:00").split(":").map(Number);
  // Date.UTC corre los desbordes (31 de febrero, 29:00) al día que corresponde.
  const f = new Date(Date.UTC(a, m - 1, d, h + horasExtra, min || 0));
  const dos = n => String(n).padStart(2, "0");
  return f.getUTCFullYear() + dos(f.getUTCMonth() + 1) + dos(f.getUTCDate()) + "T" + dos(f.getUTCHours()) + dos(f.getUTCMinutes()) + "00";
}
function textoICS(texto) {
  return String(texto || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}
// 18.12: navegador interno de Instagram o Facebook (ahí fallan las descargas y el pago queda encerrado)
const EN_APP_SOCIAL = /Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent);
// Franja solo ahí: «ábrelo en Chrome». En Android, intent:// abre Chrome de verdad; en iPhone se explica el menú.
function franjaAppSocial() {
  if (!EN_APP_SOCIAL || document.querySelector(".franja-app-social")) return;
  const franja = nodo("div", "franja-app-social");
  franja.setAttribute("role", "note");
  const texto = nodo("p", "", "Para comprar entradas o guardar tu memory card, abre esta página en tu navegador. ");
  if (/Android/i.test(navigator.userAgent)) {
    const destino = location.host + location.pathname + location.search + location.hash;
    texto.append(enlace("Abrir en Chrome", "intent://" + destino + "#Intent;scheme=https;package=com.android.chrome;end", "boton rojo"));
  } else texto.append(nodo("b", "", "Toca ··· arriba y elige «Abrir en el navegador»."));
  const cerrar = nodo("button", "franja-app-cerrar", "×");
  cerrar.type = "button";
  cerrar.setAttribute("aria-label", "Cerrar el aviso");
  cerrar.addEventListener("click", () => franja.remove());
  franja.append(texto, cerrar);
  const saltar = document.querySelector(".saltar");
  if (saltar) saltar.after(franja); else document.body.prepend(franja);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", franjaAppSocial); else franjaAppSocial();

function descargarCalendario(evento) {
  const lugar = [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(", ");
  const detalle = [evento.bandas?.length && "Cartel: " + evento.bandas.join(", "), urlExterna(evento.entrada) && "Entradas: " + evento.entrada].filter(Boolean).join("\n");
  const lineas = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Basura Moderna//Cartelera//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:" + evento.id + "@basuramoderna",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""),
    "DTSTART;TZID=America/Santiago:" + fechaHoraICS(evento.fecha, evento.hora),
    "DTEND;TZID=America/Santiago:" + fechaHoraICS(evento.fecha, evento.hora, 4),
    "SUMMARY:" + textoICS(evento.titulo),
    lugar && "LOCATION:" + textoICS(lugar),
    detalle && "DESCRIPTION:" + textoICS(detalle),
    urlExterna(evento.entrada) && "URL:" + evento.entrada,
    "END:VEVENT", "END:VCALENDAR"
  ].filter(Boolean);
  // 18.12: dentro de Instagram o Facebook la descarga del .ics falla: va a Google Calendar con los mismos datos
  if (EN_APP_SOCIAL) {
    const q = new URLSearchParams({ action: "TEMPLATE", text: evento.titulo, ctz: "America/Santiago",
      dates: fechaHoraICS(evento.fecha, evento.hora) + "/" + fechaHoraICS(evento.fecha, evento.hora, 4), location: lugar, details: detalle });
    open("https://calendar.google.com/calendar/render?" + q, "_blank", "noopener");
    return;
  }
  const archivo = new Blob([lineas.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo);
  a.download = evento.id + ".ics";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function botonCalendario(evento, clase = "boton boton-secundario boton-calendario") {
  const boton = nodo("button", clase, "Agregar al calendario");
  boton.type = "button";
  boton.addEventListener("click", e => { e.stopPropagation(); descargarCalendario(evento); });
  return boton;
}

// 15.3: los juegos se abren en su propia ventana, como 66.6 EN VIVO (si el navegador la bloquea, en esta misma)
const VENTANAS_JUEGO = { noisaac: [1140, 820], basuraware: [760, 700] };
function abrirJuego(pagina) {
  const [ancho, alto] = VENTANAS_JUEGO[pagina];
  if (!open(pagina, "juego-" + pagina, `popup,width=${ancho},height=${alto}`)) location.href = pagina;
}

// ---- 7. Letras recortadas, carrusel y estrellas ----
// Carrusel que pasa solo y en loop: el grupo original se copia hasta cubrir el ancho.
// 15.3: vive aquí (antes en artistas.js) porque también lo usa «Colegas» del inicio. Con un solo elemento no se mueve. Se detiene al pasar el mouse o al tocarlo.
function carruselInfinito(elementos, clase = "") {
  const carrusel = nodo("div", "carrusel-artista " + clase);
  const pista = nodo("div", "carrusel-artista-pista");
  const grupo = nodo("ul", "carrusel-artista-grupo");
  elementos.forEach(el => { const li = nodo("li"); li.append(el); grupo.append(li); });
  pista.append(grupo);
  carrusel.append(pista);
  const llenar = () => {
    pista.querySelectorAll(".copia").forEach(c => c.remove());
    carrusel.classList.remove("en-loop");
    if (movimientoReducido.matches || elementos.length < 2) return;
    const ancho = grupo.getBoundingClientRect().width;
    if (!ancho) return;
    const copias = Math.ceil(carrusel.clientWidth / ancho) + 1;
    for (let i = 0; i < copias; i++) {
      const copia = grupo.cloneNode(true);
      copia.classList.add("copia");
      copia.setAttribute("aria-hidden", "true");
      copia.querySelectorAll("a, button").forEach(x => { x.tabIndex = -1; });
      pista.append(copia);
    }
    pista.style.setProperty("--desplazar", (-ancho) + "px");
    pista.style.setProperty("--duracion", Math.max(8, ancho / 40).toFixed(1) + "s");
    carrusel.classList.add("en-loop");
  };
  carrusel.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") carrusel.classList.toggle("en-pausa"); });
  let espera;
  addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(llenar, 200); });
  movimientoReducido.addEventListener("change", llenar);
  requestAnimationFrame(() => requestAnimationFrame(llenar));
  return carrusel;
}

// 13.9: ventanita flotante de solo lectura (la sala de chat; 15.3: también la ficha de un colega). Desde la
// 15.3 lleva el marco de las ventanas del sitio (cambia con el estilo de BM//OS) y adentro el gris de Windows 98.
// Se arrastra por la barra y se cierra con ✕ o Esc. Hay una sola a la vez.
function ventanaFlotante(etiqueta, titulo, ...contenido) {
  document.querySelector(".sala")?.remove();
  const sala = nodo("section", "ventana sala");
  sala.setAttribute("role", "dialog");
  sala.setAttribute("aria-label", etiqueta);
  const barra = nodo("div", "ventana-barra sala-barra");
  const cerrar = Object.assign(nodo("button", "tema-cerrar", "✕"), { type: "button" });
  cerrar.setAttribute("aria-label", "Cerrar");
  barra.append(nodo("span", "", titulo), cerrar);
  sala.append(barra, ...contenido);
  document.body.append(sala);
  arrastrable(sala, barra);
  const quitar = () => { sala.remove(); removeEventListener("keydown", tecla, true); };
  const tecla = e => { if (e.key === "Escape" && sala.isConnected) { e.preventDefault(); quitar(); } };
  cerrar.addEventListener("click", quitar);
  addEventListener("keydown", tecla, true);
  barra.focus();
  return sala;
}

// 16.0: ventana que se mueve dentro de su contenedor (o del body): barra con el título, «_» para minimizar y
// «✕» para cerrar. Los arrastres cuentan para los logros, como los de las ventanitas. La última que se toca
// queda encima.
let capaVentanaMovil = 80;
function ventanaMovil({ titulo, clase = "", contenido = [], padre = document.body, x = 0, y = 0, alCerrar, arrastrar = true }) {
  const caja = nodo("section", "ventanita ventana-movil " + clase);
  caja.setAttribute("role", "group");
  caja.setAttribute("aria-label", titulo);
  const barra = nodo("div", "ventanita-barra");
  const minimizar = Object.assign(nodo("button", "ventanita-minimizar", "_"), { type: "button" });
  const cerrar = Object.assign(nodo("button", "ventanita-cerrar", "✕"), { type: "button" });
  cerrar.setAttribute("aria-label", "Cerrar «" + titulo + "»");
  const botones = nodo("span", "ventanita-botones-barra");
  botones.append(minimizar, cerrar);
  barra.append(nodo("span", "", titulo), botones);
  const cuerpo = nodo("div", "ventana-movil-cuerpo");
  cuerpo.append(...contenido);
  caja.append(barra, cuerpo);
  Object.assign(caja.style, { left: x + "px", top: y + "px", zIndex: ++capaVentanaMovil });
  const poner = chica => {
    caja.classList.toggle("minimizada", chica);
    cuerpo.hidden = chica;
    minimizar.setAttribute("aria-expanded", String(!chica));
    minimizar.setAttribute("aria-label", (chica ? "Restaurar «" : "Minimizar «") + titulo + "»");
  };
  poner(false);
  minimizar.addEventListener("click", () => poner(!caja.classList.contains("minimizada")));
  // Cerrarlas no cuenta para NO GRACIAS ni ADBLOCKER: se pueden abrir de nuevo cuantas veces se quiera
  cerrar.addEventListener("click", () => { caja.remove(); alCerrar?.(); });
  caja.addEventListener("pointerdown", () => { caja.style.zIndex = ++capaVentanaMovil; });
  padre.append(caja);
  if (arrastrar) arrastrable(caja, barra, () => contarHecho("arrastres"));
  caja.restaurar = () => { poner(false); caja.style.zIndex = ++capaVentanaMovil; };
  return caja;
}

// Letras recortadas tipo carta de rescate. Quien usa lector de pantalla oye la palabra completa.
function recortar(elemento) {
  const texto = elemento.textContent.trim();
  if (!texto || elemento.dataset.recortado) return;
  elemento.dataset.recortado = "si";
  const lector = nodo("span", "solo-lector", texto);
  const letras = nodo("span", "recortes");
  letras.setAttribute("aria-hidden", "true");
  let semilla = [...texto].reduce((suma, c) => suma + c.charCodeAt(0), 7);
  let anteriorEstilo = 0;
  // 16.2: data-corte="N" corta la línea después de la palabra N (en el inicio: «OYE PERO…» arriba)
  texto.split(/\s+/).forEach((palabra, i) => {
    if (i && i === +elemento.dataset.corte) letras.append(nodo("span", "corte-recorte"));
    const grupo = nodo("span", "palabra-recorte");
    for (const letra of palabra) {
      semilla = (semilla * 9301 + 49297) % 233280;
      const azar = semilla / 233280;
      let estilo = Math.floor(azar * 7) + 1;
      if (estilo === anteriorEstilo) estilo = estilo % 7 + 1;
      anteriorEstilo = estilo;
      const pieza = nodo("span", "recorte r" + estilo, letra);
      pieza.style.setProperty("--giro", (azar * 14 - 7).toFixed(1) + "deg");
      pieza.style.setProperty("--alto", (azar * 6 - 3).toFixed(1) + "px");
      grupo.append(pieza);
    }
    letras.append(grupo);
  });
  elemento.replaceChildren(lector, letras);
}

// Carrusel en loop infinito: repite las fotos las veces necesarias para cubrir todo el ancho.
// Se detiene con el mouse encima; en el celular, se pausa y reanuda al tocarlo.
function iniciarCarrusel(marco) {
  const pista = marco.querySelector(".pista-fotos");
  const original = pista?.querySelector(".grupo-fotos");
  if (!original) return;
  function llenar() {
    pista.querySelectorAll(".grupo-fotos.copia").forEach(copia => copia.remove());
    marco.classList.remove("en-loop");
    if (movimientoReducido.matches) return;
    const ancho = original.getBoundingClientRect().width;
    if (!ancho) return;
    const copias = Math.ceil(marco.clientWidth / ancho) + 1;
    for (let i = 0; i < copias; i++) {
      const copia = original.cloneNode(true);
      copia.classList.add("copia");
      copia.setAttribute("aria-hidden", "true");
      copia.querySelectorAll("button,a,[tabindex]").forEach(e => { e.tabIndex = -1; });
      pista.append(copia);
    }
    pista.style.setProperty("--desplazar", (-ancho) + "px");
    pista.style.setProperty("--duracion", Math.max(14, ancho / 40).toFixed(1) + "s");
    marco.classList.add("en-loop");
  }
  marco.addEventListener("click", e => {
    const copia = e.target.closest(".copia .ampliar");
    if (copia) original.children[[...copia.parentNode.children].indexOf(copia)]?.click();
  });
  marco.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" && !e.target.closest(".ampliar")) marco.classList.toggle("en-pausa");
  });
  let espera;
  addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(llenar, 200); });
  movimientoReducido.addEventListener("change", llenar);
  addEventListener("load", llenar);
  llenar();
}

// Estrellas giratorias repartidas por los banners (más hacia los bordes) y por los costados de la página.
// La posición sale de un azar fijo por página, así que cada página se ve siempre igual.
const GIFS_ESTRELLA = ["estrella-gira.gif", "estrella-gira-roja.gif", "estrella-gira-cian.gif"];
function azarFijo(texto) {
  let semilla = [...texto].reduce((suma, c) => suma + c.charCodeAt(0), 31);
  return () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
}
function estrellaEn(capa, azar, x, y, tamano) {
  const img = imagen("assets/decoracion/" + GIFS_ESTRELLA[Math.floor(azar() * GIFS_ESTRELLA.length)], "", "gif-estrella estrella-sembrada");
  img.style.cssText = `left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${tamano}px;height:${tamano}px`;
  capa.append(img);
}
function sembrarEstrellasEnBanners() {
  const azar = azarFijo(location.pathname + "banner");
  document.querySelectorAll(".portada, .cab-seccion").forEach(banner => {
    const capa = nodo("div", "capa-estrellas");
    capa.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 4; i++) {
      const izquierda = i % 2 === 0;
      const enBorde = i < 3;  // tres pegadas a los bordes, una suelta arriba o abajo
      const x = enBorde ? (izquierda ? .6 + azar() * 3 : 96.4 + azar() * 3) : 40 + azar() * 20;
      const y = enBorde ? 3 + azar() * 88 : (azar() < .5 ? 2 + azar() * 7 : 88 + azar() * 7);
      estrellaEn(capa, azar, x, y, 14 + Math.round(azar() * 46));
    }
    banner.append(capa);
    // Barrido de señal rota: va en el banner mismo para cruzarlo de borde a borde.
    const barrido = nodo("div", "barrido-senal");
    barrido.setAttribute("aria-hidden", "true");
    banner.append(barrido);
  });
}
function sembrarEstrellasEnCostados() {
  document.querySelector(".estrellas-costados")?.remove();
  const azar = azarFijo(location.pathname + "costados");
  const capa = nodo("div", "estrellas-costados");
  capa.setAttribute("aria-hidden", "true");
  const cantidad = Math.max(2, Math.min(14, Math.round(document.body.scrollHeight / 1200)));
  for (let i = 0; i < cantidad; i++) {
    const izquierda = i % 2 === 0;
    const x = izquierda ? .3 + azar() * 2.6 : 96.8 + azar() * 2.6;
    const y = (i + azar()) / cantidad * 96 + 1;
    estrellaEn(capa, azar, x, y, 12 + Math.round(azar() * 26));
  }
  document.body.append(capa);
}

// Celular: botón para volver arriba, que aparece después de bajar dos pantallas.
function iniciarVolverArriba() {
  const celular = matchMedia("(max-width: 760px)");
  const boton = nodo("button", "volver-arriba", "▲");
  boton.type = "button";
  boton.hidden = true;
  boton.setAttribute("aria-label", "Volver arriba");
  boton.addEventListener("click", () => scrollTo({ top: 0, behavior: movimientoReducido.matches ? "auto" : "smooth" }));
  document.body.append(boton);
  let pendiente = false;
  const revisar = () => {
    pendiente = false;
    boton.hidden = !(celular.matches && scrollY > innerHeight * 2);
  };
  addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } }, { passive: true });
  celular.addEventListener("change", revisar);
}
iniciarVolverArriba();

// 14.2: el correo de la Ticketera (dudas y nota para quien organiza) también se copia
document.querySelectorAll(".copiar-correo").forEach(a => a.addEventListener("click", e => { e.preventDefault(); copiar(a.pathname, a, "¡Correo copiado!"); }));

// Contacto del inicio: cada enlace lleva el ícono de cromo de su red (9.1). 14.2: las redes se abren en
// otra pestaña (en el HTML) y el correo se copia al portapapeles en vez de abrir el programa de correo.
document.querySelectorAll(".contacto-enlace").forEach(enlaceRed => {
  const [tipo] = tipoDeRed(enlaceRed.querySelector("span")?.textContent, enlaceRed.href);
  enlaceRed.insertAdjacentHTML("afterbegin", iconoRed(tipo));
  enlaceRed.classList.add("con-cromo");
  if (enlaceRed.protocol === "mailto:") {
    enlaceRed.setAttribute("aria-label", "Copiar el correo " + enlaceRed.pathname);
    enlaceRed.addEventListener("click", e => { e.preventDefault(); copiar(enlaceRed.pathname, enlaceRed, "¡Correo copiado!"); });
  }
});

// 13.9: la barra de cada ventana fija lleva el ícono de Windows de su tipo de archivo (.exe, .txt…).
const ICONO_ARCHIVO = { exe: "computador", txt: "documentos", zip: "carpeta", wav: "cd", sav: "llave", dat: "cd" };
document.querySelectorAll(".ventana-barra > span:first-child").forEach(rotulo => {
  const icono = ICONO_ARCHIVO[rotulo.textContent.trim().split(".").pop()];
  if (!icono) return;
  rotulo.classList.add("con-icono-archivo");
  rotulo.style.setProperty("--icono-archivo", `url("${new URL("assets/drive/win-" + icono + ".webp", document.baseURI)}")`);
});

// ---- 7b. Textos de los botones del pie (12.6) ----
// D.I.Y. y Valparaíso antifascista abren una ventana de texto. 18.3: es una ventanita más del sitio (se arrastra, se
// minimiza y se cierra con ✕ o Esc), sin oscurecer el fondo.
const TEXTOS_PIE = {
  antifascista: {
    titulo: "perder_el_miedo_a_odiar.txt",
    texto: "Comprender que si el pasado, desde lo más profundo de nuestra historia, ha sido una lucha enconada para vencer la resistencia a los cambios, esto seguirá siendo así. Acción y reacción, principio del desarrollo de la materia viva. Debemos prepararnos para ello. La reacción, el capitalismo, está desde siempre preparada psicológica y materialmente para la represión más salvaje y terrorista contra los empobrecidos, para mantener este sistema inhumano.",
    firma: "Raúl Pellegrín Arias"
  },
  diy: {
    titulo: "no_repliques_la_lógica_empresarial.txt",
    texto: "[texto en camino]"
  }
};
function abrirTextoPie(clave, origen) {
  const datos = TEXTOS_PIE[clave];
  if (!datos) return;
  document.querySelector(".visor-texto[data-clave=\"" + clave + "\"] .ventanita-cerrar")?.click();  // cerrarla bien suelta su Esc
  const contenido = [nodo("p", "", datos.texto)];
  if (datos.firma) contenido.push(nodo("p", "visor-texto-firma", "— " + datos.firma));
  const ancho = Math.min(560, innerWidth - 24);
  const ventana = ventanaMovil({
    titulo: datos.titulo, clase: "visor-texto", contenido,
    x: scrollX + Math.max(12, (innerWidth - ancho) / 2), y: scrollY + Math.max(70, innerHeight * .18),
    alCerrar: () => { removeEventListener("keydown", tecla, true); origen?.focus({ preventScroll: true }); }
  });
  ventana.dataset.clave = clave;
  ventana.style.width = ancho + "px";
  const tecla = e => { if (e.key === "Escape" && ventana.isConnected) { e.preventDefault(); ventana.querySelector(".ventanita-cerrar").click(); } };
  addEventListener("keydown", tecla, true);
  ventana.querySelector(".ventanita-cerrar").focus();
}
document.querySelectorAll(".boton-texto[data-texto]").forEach(boton => boton.addEventListener("click", () => abrirTextoPie(boton.dataset.texto, boton)));

// ---- 8. Frecuencias impresas ----
// Códigos «BM#…» que solo aparecen en papel (afiches, fanzines). En el sitio no están escritos:
// data/frecuencias.json guarda una huella de cada código y su transmisión cifrada con el mismo
// código, así que solo quien lo tiene en la mano puede leerla. Se generan con
// herramientas/frecuencias.mjs a partir de un archivo privado que no se sube al repositorio.
const FRECUENCIA = { vueltas: 150000, salId: "bm:frecuencia:id", salClave: "bm:frecuencia:clave" };
const normalizarFrecuencia = texto => String(texto || "").toUpperCase().replace(/\s+/g, "");
async function derivarFrecuencia(codigo, sal, uso) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(codigo), "PBKDF2", false, ["deriveBits", "deriveKey"]);
  const parametros = { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sal), iterations: FRECUENCIA.vueltas };
  return uso === "clave"
    ? crypto.subtle.deriveKey(parametros, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"])
    : crypto.subtle.deriveBits(parametros, base, 256);
}
// Devuelve { id, titulo, lineas } si el código es una frecuencia real; si no, null.
async function abrirFrecuencia(texto) {
  const codigo = normalizarFrecuencia(texto);
  if (!/^BM#[A-Z0-9]{4,}$/.test(codigo) || !window.crypto?.subtle) return null;
  const lista = (await (await fetch("data/frecuencias.json")).json()).frecuencias || [];
  const huella = [...new Uint8Array(await derivarFrecuencia(codigo, FRECUENCIA.salId))].map(b => b.toString(16).padStart(2, "0")).join("");
  const entrada = lista.find(f => f.id === huella);
  if (!entrada) return null;
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const clave = await derivarFrecuencia(codigo, FRECUENCIA.salClave, "clave");
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(entrada.iv) }, clave, bytes(entrada.datos));
  return { id: huella.slice(0, 12), ...JSON.parse(new TextDecoder().decode(claro)) };
}

document.querySelectorAll(".caja-titulo:not(.dymo, .consola), .recortes-banner").forEach(recortar);  // 16.7: los .dymo y .consola del inicio no van recortados
sembrarEstrellasEnBanners();
iniciarBotonesPie();
sonido.iniciar();
iniciarBotonMovimiento();
// (la página de NOISAAC no carga js/datos.js: ahí no hay banner ni frases)
window.datosListos?.then(datos => {
  iniciarFondo(datos.sitio.canales);
  setTimeout(sembrarEstrellasEnCostados, 300);  // cuando ya cargó el contenido y se sabe el largo de la página
  if (!document.body.classList.contains("pagina-inicio")) iniciarMarquesina(datos.sitio);
}).catch(() => iniciarFondo([]));

// ---- 17.3: carga más liviana en las visitas siguientes ----
// Guardián de caché (sw.js): copias de los archivos públicos del sitio para que las visitas repetidas no vuelvan a
// preguntar por todo y para que se vea sin conexión (en /privacidad). Se registra después de cargar la página.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  addEventListener("load", () => navigator.serviceWorker.register(new URL("sw.js", document.baseURI)).catch(() => {}), { once: true });
}
// Al pasar el mouse por un enlace del sitio (o apretarlo), Chrome ya pide esa página: al soltar, abre al tiro.
// Solo trae el HTML, no lo ejecuta (no suma logros ni suena nada). Los navegadores que no lo entienden lo ignoran.
if (HTMLScriptElement.supports?.("speculationrules")) {
  const reglas = nodo("script");
  reglas.type = "speculationrules";
  reglas.textContent = JSON.stringify({ prefetch: [{ eagerness: "moderate", where: { and: [{ href_matches: "/*" },
    { not: { selector_matches: "[target=_blank], [download], [href^='#'], [href*='/data/'], [href$='.ics'], [href$='.zip']" } }] } }] });
  document.head.append(reglas);
}

// ---- 18.0: cada página es un programa (o un aparato) de BM//OS ----
// En computador (1000 px o más), una página con main[data-programa] ocupa la pantalla entre la barra de sistema y el
// pie (html.en-programa; css/componentes/programa.css hace el resto). El menú rojo queda arriba, igual en todas las
// páginas (18.3). Sonido y movimiento, en computador, bajan a la barra del programa ([data-ranura=controles]); en
// celular vuelven al banner. En Tocatas su consola va arriba de la columna del plano (19.1).
(() => {
  const programa = document.querySelector("main[data-programa]");
  const ranura = document.querySelector('[data-ranura="controles"]'), mandos = document.querySelector(".poste-mandos");
  function ajustar() {
    const si = ARRIBA.matches;
    if (programa) document.documentElement.classList.toggle("en-programa", si);
    const caja = document.querySelector(".controles-banner"), banner = document.querySelector(".cab-seccion");
    if (caja && ranura && banner) si ? ranura.append(caja) : banner.append(caja);
    // 19.1: en computador, arriba de la columna del plano (antes en el menú rojo); en celular, arriba del muro
    const plano = document.querySelector(".poste-plano");
    if (mandos) si && plano ? plano.prepend(mandos) : programa?.prepend(mandos);
    document.dispatchEvent(new CustomEvent("bm:programa", { detail: { grande: si } }));
  }
  ARRIBA.addEventListener("change", ajustar);
  ajustar();
  setTimeout(ajustar);  // sonido y movimiento se arman al cargar
})();
