// Utilidades compartidas. Los textos editables se insertan como texto, nunca como HTML.
function nodo(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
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

function imagen(origen, alternativo, clase) {
  const img = nodo("img", clase);
  img.src = ruta(origen);
  img.alt = alternativo || "";
  img.decoding = "async";
  return img;
}

function partesChile() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  const valor = tipo => partes.find(p => p.type === tipo).value;
  return { fecha: [valor("year"), valor("month"), valor("day")].join("-"), segundos: (+valor("hour")) * 3600 + (+valor("minute")) * 60 + (+valor("second")) };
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

function fechaCL(fecha, opciones = { day: "numeric", month: "long", year: "numeric" }) {
  return new Intl.DateTimeFormat("es-CL", { ...opciones, timeZone: "UTC" }).format(new Date(fecha + "T12:00:00Z"));
}

function fichaURL(id) {
  return "tocata.html?id=" + encodeURIComponent(id);
}

function normalizar(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function aficheTipografico(evento) {
  const lamina = nodo("div", "afiche-tipo");
  lamina.append(nodo("span", "meta", "Basura Moderna presenta"), nodo("strong", "", evento.titulo), nodo("small", "", evento.ciudad + " / " + fechaCL(evento.fecha)));
  return lamina;
}

const movimientoReducido = matchMedia("(prefers-reduced-motion: reduce)");

// Estática de los banners. Si el navegador no lee WebM (iPhone antiguos), usa el MP4 de respaldo.
function iniciarFondo() {
  const video = document.querySelector(".video-fondo");
  if (!video) return;
  const respaldo = video.dataset.respaldo;
  if (respaldo && !video.canPlayType('video/webm; codecs="vp9"')) video.src = respaldo;
  const clips = [video.getAttribute("src"), ...(video.dataset.videos || "").split("|").filter(Boolean)];
  let indice = 0;
  video.loop = clips.length === 1;
  function reproducir() {
    if (movimientoReducido.matches) video.pause();
    else video.play().catch(() => {});
  }
  video.addEventListener("ended", () => {
    indice = (indice + 1) % clips.length;
    video.src = clips[indice];
    reproducir();
  });
  movimientoReducido.addEventListener("change", reproducir);
  reproducir();
}

// Flechas laterales: no se cruzan con la barra de navegación pegada arriba.
function iniciarLaterales() {
  const franja = document.querySelector(".franja-localidades");
  if (!franja) return;
  const separar = () => document.documentElement.style.setProperty("--borde-nav", (franja.getBoundingClientRect().bottom + 64) + "px");
  separar();
  addEventListener("scroll", separar, { passive: true });
  addEventListener("resize", separar);
}

// Marquesina con las frases de data/sitio.json y, en el inicio, la próxima fecha.
function iniciarMarquesina(sitio, extra = []) {
  const caja = document.querySelector(".marquesina");
  if (!caja) return;
  const frases = [...extra, ...(sitio.marquesina || [])].filter(Boolean);
  if (!frases.length) { caja.hidden = true; return; }
  const pista = nodo("div", "marquesina-pista");
  for (let copia = 0; copia < 2; copia++) {
    const grupo = nodo("div", "marquesina-grupo");
    for (const frase of frases) {
      grupo.append(nodo("span", "", frase), nodo("b", "", "★"));
    }
    pista.append(grupo);
  }
  caja.replaceChildren(pista);
}

// Sonidos de interfaz sintetizados en el navegador: no hay archivos de audio que descargar.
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
    ganancia.gain.setValueAtTime(.045, t);
    ganancia.gain.exponentialRampToValueAtTime(.0001, t + .11);
    osc.connect(ganancia).connect(c.destination);
    osc.start(t); osc.stop(t + .12);
  }
  function iniciar() {
    const boton = nodo("button", "boton-sonido");
    boton.type = "button";
    const pintar = () => {
      boton.textContent = silenciado ? "♪ Sonido: no" : "♪ Sonido: sí";
      boton.setAttribute("aria-pressed", String(!silenciado));
      boton.setAttribute("aria-label", silenciado ? "Activar sonidos de la página" : "Silenciar sonidos de la página");
    };
    boton.addEventListener("click", () => {
      silenciado = !silenciado;
      try { localStorage.setItem(clave, silenciado ? "no" : "si"); } catch {}
      pintar();
      if (!silenciado) blip();
    });
    pintar();
    document.body.append(boton);
    document.addEventListener("pointerdown", e => {
      if (e.target.closest("a,button,summary,select,label,.ampliar") && !e.target.closest(".boton-sonido")) blip();
      else ctx();
    }, { passive: true });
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

iniciarFondo();
iniciarLaterales();
sonido.iniciar();
window.datosListos.then(datos => {
  if (!document.body.classList.contains("pagina-inicio")) iniciarMarquesina(datos.sitio);
}).catch(() => {});
