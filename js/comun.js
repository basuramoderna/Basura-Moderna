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

// Escribe ~~así~~ en una frase para que salga tachada.
function conTachados(frase) {
  const span = nodo("span");
  for (const parte of String(frase).split(/(~~[^~]+~~)/)) {
    if (/^~~[^~]+~~$/.test(parte)) span.append(nodo("s", "", parte.slice(2, -2)));
    else if (parte) span.append(document.createTextNode(parte));
  }
  return span;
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
      grupo.append(conTachados(frase), nodo("b", "", "★"));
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
    ganancia.gain.exponentialRampToValueAtTime(.16, t + .02);
    ganancia.gain.exponentialRampToValueAtTime(.05, t + .09);
    ganancia.gain.exponentialRampToValueAtTime(.12, t + .12);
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
    ganancia.gain.setValueAtTime(.22, t);
    ganancia.gain.exponentialRampToValueAtTime(.0001, t + .3);
    osc.connect(saturacion).connect(filtro).connect(ganancia).connect(c.destination);
    osc.start(t); osc.stop(t + .32);
  }
  // Cada clic elige un sonido: 8-bit, scratch o bajo.
  const repertorio = [blip, blip, scratch, bajo];
  let anterior = -1;
  function clic() {
    let i;
    do { i = Math.floor(Math.random() * repertorio.length); } while (i === anterior && repertorio.length > 1);
    anterior = i;
    repertorio[i]();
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
      if (e.target.closest("a,button,summary,select,label,.ampliar") && !e.target.closest(".boton-sonido")) clic();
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
  for (const palabra of texto.split(/\s+/)) {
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
  }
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

document.querySelectorAll(".caja-titulo, .recortes-banner").forEach(recortar);
iniciarFondo();
iniciarLaterales();
sonido.iniciar();
window.datosListos.then(datos => {
  if (!document.body.classList.contains("pagina-inicio")) iniciarMarquesina(datos.sitio);
}).catch(() => {});
