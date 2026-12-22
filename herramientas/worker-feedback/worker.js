// Worker de Cloudflare para los formularios del sitio. Cómo publicarlo: README.md de esta carpeta.
//   /feedback (12.6): manda el reporte como correo a contacto@ con Resend, con los pantallazos
//                     adjuntos. No guarda nada.
//   /registro (12.8): guarda el .zip de fotos de una tocata en R2 (almacenamiento de Cloudflare) y
//                     avisa por correo. Lo que no se elija para el archivo se borra a mano después.
//
// Variables del Worker:
//   RESEND_API_KEY  (secreto) llave de Resend con permiso «Sending access» para basuramoderna.cl
//   DESTINO         a quién llega (por defecto contacto@basuramoderna.cl)
//   REMITENTE       desde dónde sale (por defecto «Feedback BM <feedback@basuramoderna.cl>»)
//   REGISTROS       (enlace a un bucket de R2) dónde quedan los .zip de /registro
//
// shortcut: no limita cuántos envíos hace una misma IP; si llega spam, sumar una regla de
// «Rate limiting» de Cloudflare para esta ruta (o Turnstile en el formulario).

const ORIGENES = ["https://basuramoderna.cl", "https://www.basuramoderna.cl"];
const TIPOS = ["Error", "Dato malo", "Sugerencia", "Otro"];
const MAX_FOTOS = 3;
const MAX_PESO = 5 * 1024 * 1024;
const MAX_TOTAL = 12 * 1024 * 1024;
const IMAGENES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const cors = origen => ({
  "Access-Control-Allow-Origin": ORIGENES.includes(origen) ? origen : ORIGENES[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const respuesta = (texto, estado, origen) => new Response(texto, { status: estado, headers: cors(origen) });
const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const corto = (valor, max) => String(valor || "").trim().slice(0, max);

function base64(buffer) {
  let binario = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

// Revisa el formulario y arma el correo. Devuelve { error } o { correo }.
export async function armarCorreo(datos, env) {
  if (datos.get("sitio_web")) return { robot: true };
  const tipo = TIPOS.includes(datos.get("tipo")) ? datos.get("tipo") : "Otro";
  const titulo = corto(datos.get("titulo"), 120);
  const descripcion = corto(datos.get("descripcion"), 5000);
  const correo = corto(datos.get("correo"), 120);
  const tecnico = corto(datos.get("tecnico"), 600);
  if (!titulo || !descripcion) return { error: "Faltan el título o la descripción." };
  const fotos = datos.getAll("pantallazos").filter(f => f && typeof f === "object" && f.size > 0);
  if (fotos.length > MAX_FOTOS) return { error: "Máximo " + MAX_FOTOS + " pantallazos." };
  let total = 0;
  const adjuntos = [];
  for (const f of fotos) {
    if (!IMAGENES.includes(f.type) || f.size > MAX_PESO) return { error: "Pantallazo no válido: " + f.name };
    total += f.size;
    if (total > MAX_TOTAL) return { error: "Los pantallazos pesan demasiado." };
    adjuntos.push({ filename: corto(f.name, 80) || "pantallazo", content: base64(await f.arrayBuffer()) });
  }
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  return {
    correo: {
      from: env.REMITENTE || "Feedback BM <feedback@basuramoderna.cl>",
      to: [env.DESTINO || "contacto@basuramoderna.cl"],
      ...(correoValido ? { reply_to: correo } : {}),
      subject: `[Feedback · ${tipo}] ${titulo}`,
      html: `<h2>${escapar(titulo)}</h2><p><b>Tipo:</b> ${escapar(tipo)}</p><p style="white-space:pre-wrap">${escapar(descripcion)}</p>` +
        `<p><b>Correo:</b> ${correoValido ? escapar(correo) : "no dejó"}</p>` +
        (tecnico ? `<p style="color:#666;font-size:12px"><b>Datos técnicos:</b> ${escapar(tecnico)}</p>` : ""),
      attachments: adjuntos
    }
  };
}

const MAX_ZIP = 100 * 1024 * 1024;

// /registro: revisa el formulario y arma el aviso. Devuelve { error }, { robot } o { zip, clave, correo }.
export function armarRegistro(datos, env, ahora = new Date()) {
  if (datos.get("sitio_web")) return { robot: true };
  const tocata = corto(datos.get("tocata"), 80);
  const nombre = corto(datos.get("nombre"), 100);
  const alias = corto(datos.get("alias"), 60);
  const correo = corto(datos.get("correo"), 120);
  const enlace = corto(datos.get("enlace"), 400);
  if (!tocata || !/^[\w-]+$/.test(tocata)) return { error: "Falta la tocata." };
  if (!nombre) return { error: "Falta el nombre." };
  if (datos.get("acepto") !== "on") return { error: "Faltan aceptar las condiciones." };
  const archivo = datos.get("fotos");
  const zip = archivo && typeof archivo === "object" && archivo.size > 0 ? archivo : null;
  if (zip && (!/\.zip$/i.test(zip.name) || zip.size > MAX_ZIP)) return { error: "El archivo tiene que ser un .zip de hasta 100 MB." };
  if (enlace && !/^https:\/\//.test(enlace)) return { error: "El enlace tiene que empezar con https://" };
  if (!zip && !enlace) return { error: "Falta el .zip o un enlace." };
  const clave = `${tocata}/${ahora.toISOString().replace(/[:.]/g, "-")}-${nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 40)}.zip`;
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  return {
    zip,
    clave,
    correo: {
      from: env.REMITENTE || "Feedback BM <feedback@basuramoderna.cl>",
      to: [env.DESTINO || "contacto@basuramoderna.cl"],
      ...(correoValido ? { reply_to: correo } : {}),
      subject: `[Registro] ${tocata} · ${nombre}`,
      html: `<p><b>Tocata:</b> ${escapar(tocata)}</p><p><b>Nombre:</b> ${escapar(nombre)}${alias ? ` (alias: ${escapar(alias)})` : ""}</p>` +
        `<p><b>Correo:</b> ${correoValido ? escapar(correo) : "no dejó"}</p>` +
        (zip ? `<p><b>.zip en R2:</b> ${escapar(clave)} (${(zip.size / 1048576).toFixed(1)} MB)</p>` : "") +
        (enlace ? `<p><b>Enlace:</b> <a href="${escapar(enlace)}">${escapar(enlace)}</a></p>` : "") +
        "<p>Aceptó las condiciones: crédito, sin pago y curatoría de Basura Moderna.</p>"
    }
  };
}

async function avisar(correo, env) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(correo)
  });
}

export default {
  async fetch(request, env) {
    const origen = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return respuesta(null, 204, origen);
    if (request.method !== "POST") return respuesta("Solo POST", 405, origen);
    if (!ORIGENES.includes(origen)) return respuesta("Origen no permitido", 403, origen);
    const esRegistro = new URL(request.url).pathname.replace(/\/$/, "") === "/registro";
    const limite = esRegistro ? MAX_ZIP + 1000000 : MAX_TOTAL + 200000;
    if (Number(request.headers.get("Content-Length") || 0) > limite) return respuesta("Demasiado grande", 413, origen);
    let datos;
    try { datos = await request.formData(); } catch { return respuesta("Formulario ilegible", 400, origen); }
    if (esRegistro) {
      const { error, robot, zip, clave, correo } = armarRegistro(datos, env);
      if (robot) return respuesta("ok", 200, origen);
      if (error) return respuesta(error, 400, origen);
      if (zip) {
        if (!env.REGISTROS) return respuesta("Falta el almacenamiento", 500, origen);
        await env.REGISTROS.put(clave, zip.stream(), { httpMetadata: { contentType: "application/zip" } });
      }
      const envio = await avisar(correo, env);
      // Si el .zip ya quedó guardado, el aviso que falla no pierde las fotos: se ven igual en R2.
      return envio.ok || zip ? respuesta("ok", 200, origen) : respuesta("No se pudo enviar", 502, origen);
    }
    const { error, correo, robot } = await armarCorreo(datos, env);
    if (robot) return respuesta("ok", 200, origen);
    if (error) return respuesta(error, 400, origen);
    const envio = await avisar(correo, env);
    return envio.ok ? respuesta("ok", 200, origen) : respuesta("No se pudo enviar", 502, origen);
  }
};
