// Puerta (12.4): lector de entradas para la entrada de una tocata. Funciona sin internet una vez abierta.
// 1. Pide la contraseña. Aquí solo está su huella (PBKDF2), nunca la contraseña: es una cortina, no
//    una cerradura. La seguridad real es la firma de cada entrada (ver js/ticketera.js).
// 2. Lee el QR con la cámara (jsQR, que se carga recién al abrir), revisa la firma Ed25519 y anota la
//    entrada como usada en este celular.
// shortcut: el registro de usadas vive en cada celular; con dos celulares en la puerta una misma
// entrada podría pasar una vez por cada uno. Cuando haya venta propia, el registro va al servidor.

const CLAVE = { sal: "39bYHuKaFh_xpLgbLNbGCQ", huella: "dv5tSxn4h8dDkMk-rBNH8A8O6teu_UouAmA-UnNZChI", vueltas: 310000 };
// Llaves públicas por versión del código. BM0 = muestra (la de la Ticketera); BM1 llega con la venta real.
// shortcut: cualquiera puede fabricar entradas BM0 (su llave privada es pública); al abrir la venta real, sacar BM0 de aquí.
const LLAVES = {
  BM0: { x: "N7H20RniJZ1mDOzvi2U4BKSl4O27RXgqp5gWrMMc3uo", muestra: true }
};
const REGISTRO = "bm-portero-usadas";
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

// Revisa un código leído. Devuelve { estado: "valida" | "usada" | "falsa" | "otro-dia", ... }.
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
  const evento = tocatas.find(t => window.datosCodigos?.tocatas?.[t.id]?.codigo === codigo);
  const tramo = evento?.tramos?.[Number(tipo)];
  const base = { codigo, serie, muestra: !!datos.muestra, titulo: evento?.titulo || codigo, tramo: tramo?.nombre || "" };
  // Las de muestra no revisan la fecha, para poder probar la puerta cualquier día
  if (evento && !datos.muestra && evento.fecha !== hoyEnChile()) return { ...base, estado: "otro-dia", motivo: "Es para el " + fechaCL(evento.fecha) + "." };
  const registro = leerRegistro();
  const llave = version + "." + codigo + "." + serie;
  if (registro[llave]) return { ...base, estado: "usada", motivo: "Ya entró a las " + new Date(registro[llave]).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + "." };
  registro[llave] = Date.now();
  guardarRegistro(registro);
  return { ...base, estado: "valida" };
}

function mostrar(caja, r) {
  const titulos = { valida: "PASA", usada: "YA USADA", falsa: "NO PASA", "otro-dia": "OTRO DÍA" };
  caja.className = "portero-resultado es-" + r.estado + (r.muestra ? " es-muestra" : "");
  caja.replaceChildren(nodo("strong", "", titulos[r.estado] + (r.muestra ? " · MUESTRA" : "")));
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
  const contar = () => { cuenta.textContent = "Entradas marcadas en este celular: " + Object.keys(leerRegistro()).length; };
  const atender = async texto => {
    if (!texto) return;
    mostrar(caja, await revisar(texto, tocatas));
    contar();
  };
  contar();

  document.getElementById("portero-manual").addEventListener("submit", e => {
    e.preventDefault();
    const campo = document.getElementById("codigo-manual");
    atender(campo.value);
    campo.value = "";
  });
  const borrar = document.getElementById("borrar-registro");
  borrar.addEventListener("click", () => {
    if (borrar.dataset.seguro) {
      try { localStorage.removeItem(REGISTRO); } catch {}
      delete borrar.dataset.seguro;
      borrar.textContent = "Registro borrado";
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

window.datosListos.then(({ tocatas }) => {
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
      await crypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x: LLAVES.BM0.x }, { name: "Ed25519" }, false, ["verify"]);
    } catch {
      aviso.textContent = "Este navegador no puede revisar las entradas. Actualiza Chrome o Safari, o usa otro celular.";
      return;
    }
    form.hidden = true;
    document.getElementById("portero-lector").hidden = false;
    abrirLector(tocatas || []);
  });
});
