// Puerta (12.4): lector de entradas para la entrada de una tocata. Funciona sin internet una vez abierta.
// 1. Pide la contraseña. Aquí solo está su huella (PBKDF2), nunca la contraseña: es una cortina, no
//    una cerradura. La seguridad real es la firma de cada entrada (ver js/ticketera.js).
// 2. Lee el QR con la cámara (jsQR, que se carga recién al abrir) y revisa la firma Ed25519 aquí mismo.
// 3. (13.1) La marca en el Worker (/puerta), que es uno solo para todos los celulares: así una entrada
//    entra una vez aunque haya varios en la puerta, y una devuelta o anulada no pasa. Sin internet, la
//    firma igual se revisa, se marca en este celular y se sube sola cuando vuelve la conexión.

const CLAVE = { sal: "39bYHuKaFh_xpLgbLNbGCQ", huella: "dv5tSxn4h8dDkMk-rBNH8A8O6teu_UouAmA-UnNZChI", vueltas: 310000 };
// Llaves públicas por versión del código. BM1 = venta real (13.0; la privada vive solo en el Worker).
// BM0, la de muestra de la Ticketera, se sacó: su privada es pública y cualquiera podría fabricar entradas.
const LLAVES = {
  BM1: { x: "OBZYJqd8pd947KpTsHbyXuDCvLAGAF7VuhY4oS08AM8" }
};
const REGISTRO = "bm-portero-usadas";
const COLA = "bm-portero-cola";        // marcadas sin internet, por subir
const PRUEBA = "BMT000";              // la tocata simulada: sirve para probar la puerta, nunca para entrar
const celular = (() => {
  try {
    let id = localStorage.getItem("bm-portero-celular");
    if (!id) localStorage.setItem("bm-portero-celular", id = Math.random().toString(36).slice(2, 10));
    return id;
  } catch { return "sin-id"; }
})();
let clavePuerta = "";
const servidor = () => (window.datosSitio?.ventas || "").replace(/\/$/, "") + "/puerta";
const hora = ms => new Date(ms).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// Habla con el Worker; si no contesta en 4 s, cuenta como sin conexión (null).
// 18.11: si el Worker rechaza la clave (401) no es «sin conexión»: devuelve { claveMala: true }.
const CLAVE_MALA = { claveMala: true };
async function aServidor(metodo, cuerpo, codigo) {
  if (!window.datosSitio?.ventas) return null;
  try {
    const r = await fetch(servidor() + (codigo ? "?codigo=" + codigo : ""), {
      method: metodo, signal: AbortSignal.timeout(4000),
      headers: { "Authorization": "Puerta " + clavePuerta, ...(cuerpo ? { "Content-Type": "application/json" } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
    if (r.status === 401) return CLAVE_MALA;
    return r.ok ? r.json() : null;
  } catch { return null; }
}
const leerCola = () => { try { return JSON.parse(localStorage.getItem(COLA) || "[]"); } catch { return []; } };
const guardarCola = cola => { try { localStorage.setItem(COLA, JSON.stringify(cola)); } catch {} };
let choques = 0;   // entradas marcadas sin internet que resultaron ya usadas en otro celular
async function subirCola() {
  const cola = leerCola();
  if (!cola.length) return;
  const quedan = [];
  for (const item of cola) {
    const r = await aServidor("POST", { codigo: item.texto, celular, hora: item.hora });
    if (!r || r.claveMala) quedan.push(item);
    else if (r.estado === "usada" && r.otroCelular) choques++;
  }
  guardarCola(quedan);
}
const FORMATO = /^(BM\d)\.(BMT\d{3})\.(\d{4})\.(\d{1,2})\.([\w-]{86})$/;

const bytes = texto => Uint8Array.from(atob(texto.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const iguales = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

async function claveCorrecta(clave) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(CLAVE.sal), iterations: CLAVE.vueltas }, base, 256);
  return iguales(new Uint8Array(bits), bytes(CLAVE.huella));
}

function leerRegistro() {
  try { return JSON.parse(localStorage.getItem(REGISTRO) || "{}"); } catch { return {}; }
}
function guardarRegistro(registro) {
  try { localStorage.setItem(REGISTRO, JSON.stringify(registro)); } catch {}
}

// Revisa un código leído. Devuelve { estado: "valida" | "usada" | "falsa" | "otro-dia" | "revisar", ... }.
async function revisar(texto, tocatas) {
  const partes = FORMATO.exec(texto.trim());
  if (!partes) return { estado: "falsa", motivo: "No es una entrada de Basura Moderna." };
  const [, version, codigo, serie, tipo, firma] = partes;
  const datos = LLAVES[version];
  if (!datos) return { estado: "falsa", motivo: "Versión de entrada desconocida." };
  let buena = false;
  try {
    const llave = await crypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x: datos.x }, { name: "Ed25519" }, false, ["verify"]);
    buena = await crypto.subtle.verify("Ed25519", llave, bytes(firma), new TextEncoder().encode(texto.trim().slice(0, -firma.length - 1)));
  } catch {}
  if (!buena) return { estado: "falsa", motivo: "La firma no calza: entrada falsa o alterada." };
  const prueba = codigo === PRUEBA;
  const evento = prueba ? tocatas.find(t => t.simulada) : tocatas.find(t => window.datosCodigos?.tocatas?.[t.id]?.codigo === codigo);
  const tramo = evento?.tramos?.[Number(tipo)];
  const base = { codigo, serie, muestra: prueba, titulo: evento?.titulo || codigo, tramo: tramo?.nombre || "" };
  // Firma buena pero tocata que no está en el archivo: nunca pasa sola, la revisa una persona.
  if (!evento) return { ...base, estado: "revisar", motivo: "Firma buena, pero no encontramos esta tocata. Revisa a mano." };
  // La simulada no revisa la fecha, para poder probar la puerta cualquier día.
  // Hasta las 6 de la mañana cuenta como la noche anterior: una tocata de las 21:00 sigue pasada la medianoche.
  const { fecha: hoy, segundos } = partesChile();
  const noche = segundos < 6 * 3600 ? new Date(Date.parse(hoy) - 86400000).toISOString().slice(0, 10) : hoy;
  if (!prueba && evento.fecha !== noche && evento.fecha !== hoy) return { ...base, estado: "otro-dia", motivo: "Es para el " + fechaCL(evento.fecha) + "." };
  const registro = leerRegistro();
  const llave = version + "." + codigo + "." + serie;
  const r = await aServidor("POST", { codigo: texto.trim(), celular });
  // No se marca ni va a la cola: con dos celulares, una entrada podría entrar dos veces.
  if (r?.claveMala) return { ...base, estado: "revisar", motivo: "La clave del servidor no calza: revisa la clave de la puerta. Esta entrada no se marcó." };
  if (r) {
    if (r.estado === "valida" || r.estado === "usada") registro[llave] ??= r.hora || Date.now();
    guardarRegistro(registro);
    if (r.estado === "usada") return { ...base, estado: "usada", motivo: "Ya entró a las " + hora(r.hora) + (r.otroCelular ? ", por otro celular." : ".") };
    if (r.estado !== "valida") return { ...base, estado: "falsa", motivo: r.motivo || r.error || "El servidor la rechazó." };
    return { ...base, estado: "valida", cuenta: r };
  }
  // Sin conexión: lo que sabe este celular, y a la cola para subirla después.
  if (registro[llave]) return { ...base, estado: "usada", motivo: "Ya entró a las " + hora(registro[llave]) + " (sin conexión: solo se revisó este celular)." };
  registro[llave] = Date.now();
  guardarRegistro(registro);
  guardarCola([...leerCola(), { texto: texto.trim(), hora: registro[llave] }]);
  return { ...base, estado: "valida", motivo: "Sin conexión: revisada en este celular, se sube cuando vuelva internet." };
}

function mostrar(caja, r) {
  const titulos = { valida: "PASA", usada: "YA USADA", falsa: "NO PASA", "otro-dia": "OTRO DÍA", revisar: "REVISAR" };
  caja.className = "portero-resultado es-" + (r.estado === "revisar" ? "otro-dia" : r.estado) + (r.muestra ? " es-muestra" : "");
  caja.replaceChildren(nodo("strong", "", titulos[r.estado] + (r.muestra ? " · PRUEBA" : "")));
  if (r.titulo) caja.append(nodo("span", "", [r.titulo, r.tramo, r.serie && "Nº " + r.serie].filter(Boolean).join(" · ")));
  if (r.motivo) caja.append(nodo("span", "", r.motivo));
  if (navigator.vibrate) navigator.vibrate(r.estado === "valida" ? 80 : [200, 80, 200]);
}

function cargarScript(src) {
  return new Promise((listo, falla) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = listo;
    s.onerror = falla;
    document.head.append(s);
  });
}

async function abrirLector(tocatas) {
  const caja = document.getElementById("resultado");
  const cuenta = document.getElementById("cuenta");
  let codigoActual = "";
  // «Adentro: 37 de 120 vendidas» cuando hay internet; si no, lo de este celular y lo que falta subir.
  const contar = async datos => {
    if (!datos && codigoActual) datos = await aServidor("GET", null, codigoActual);
    const pendientes = leerCola().length;
    cuenta.textContent = [
      datos?.claveMala ? "La clave del servidor no calza" : datos?.vendidas !== undefined ? `Adentro: ${datos.dentro} de ${datos.vendidas} vendidas` : "Marcadas en este celular: " + Object.keys(leerRegistro()).length,
      pendientes ? `${pendientes} por subir (sin conexión)` : "",
      choques ? `${choques} ya habían entrado por otro celular` : ""
    ].filter(Boolean).join(" · ");
  };
  const atender = async texto => {
    if (!texto) return;
    const r = await revisar(texto, tocatas);
    mostrar(caja, r);
    if (r.codigo) codigoActual = r.codigo;
    contar(r.cuenta);
  };
  contar();
  const sincronizar = () => subirCola().then(() => contar());
  addEventListener("online", sincronizar);
  setInterval(sincronizar, 20000);

  document.getElementById("portero-manual").addEventListener("submit", e => {
    e.preventDefault();
    const campo = document.getElementById("codigo-manual");
    atender(campo.value);
    campo.value = "";
  });
  const borrar = document.getElementById("borrar-registro");
  borrar.addEventListener("click", () => {
    if (borrar.dataset.seguro) {
      // Solo borra la memoria de este celular; lo que ya subió al servidor queda (es el registro de la noche).
      try { localStorage.removeItem(REGISTRO); } catch {}
      delete borrar.dataset.seguro;
      borrar.textContent = "Memoria borrada";
      contar();
    } else {
      borrar.dataset.seguro = "si";
      borrar.textContent = "¿Seguro? Aprieta otra vez para borrar";
    }
  });

  const video = document.getElementById("camara");
  try {
    await cargarScript("vendor/qr/jsqr.min.js");
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    await video.play();
  } catch {
    caja.textContent = "No se pudo abrir la cámara. Dale permiso en el navegador o usa el código manual.";
    return;
  }
  const lienzo = document.createElement("canvas");
  const pintor = lienzo.getContext("2d", { willReadFrequently: true });
  // Mientras la misma entrada siga frente a la cámara no se vuelve a contar; si se vuelve a mostrar
  // después de 10 s sin verla, sí: así se nota una entrada que pasa dos veces.
  let antes = 0, visto = "", vistoEn = 0;
  const mirar = momento => {
    requestAnimationFrame(mirar);
    if (momento - antes < 200 || video.readyState < 2) return;  // unas 5 lecturas por segundo bastan
    antes = momento;
    const ancho = Math.min(640, video.videoWidth), alto = Math.round(video.videoHeight * ancho / video.videoWidth);
    lienzo.width = ancho;
    lienzo.height = alto;
    pintor.drawImage(video, 0, 0, ancho, alto);
    const leido = jsQR(pintor.getImageData(0, 0, ancho, alto).data, ancho, alto, { inversionAttempts: "dontInvert" });
    if (!leido) return;
    const repetido = leido.data === visto && momento - vistoEn < 10000;
    visto = leido.data;
    vistoEn = momento;
    if (!repetido) atender(leido.data);
  };
  requestAnimationFrame(mirar);
}

window.datosListos.then(({ cartelera: tocatas, sitio }) => {  // cartelera = archivo + la simulada
  window.datosSitio = sitio || {};
  const form = document.getElementById("portero-clave");
  const aviso = document.getElementById("clave-aviso");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    aviso.textContent = "Revisando…";
    if (!(await claveCorrecta(document.getElementById("clave").value))) {
      aviso.textContent = "Contraseña incorrecta.";
      return;
    }
    // Sin Ed25519 (navegadores de antes de 2024) toda entrada saldría falsa: mejor avisar ahora
    try {
      await crypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x: LLAVES.BM1.x }, { name: "Ed25519" }, false, ["verify"]);
    } catch {
      aviso.textContent = "Este navegador no puede revisar las entradas. Actualiza Chrome o Safari, o usa otro celular.";
      return;
    }
    clavePuerta = document.getElementById("clave").value;
    form.hidden = true;
    document.getElementById("portero-lector").hidden = false;
    abrirLector(tocatas || []);
  });
});
