// Worker de Cloudflare para el formulario de basuramoderna.cl/feedback (12.6).
// Recibe el formulario (multipart) y lo manda como correo a contacto@ con Resend, con los
// pantallazos adjuntos. No guarda nada. Cómo publicarlo: README.md de esta carpeta.
//
// Variables del Worker:
//   RESEND_API_KEY  (secreto) llave de Resend con permiso «Sending access» para basuramoderna.cl
//   DESTINO         a quién llega (por defecto contacto@basuramoderna.cl)
//   REMITENTE       desde dónde sale (por defecto «Feedback BM <feedback@basuramoderna.cl>»)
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

export default {
  async fetch(request, env) {
    const origen = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return respuesta(null, 204, origen);
    if (request.method !== "POST") return respuesta("Solo POST", 405, origen);
    if (!ORIGENES.includes(origen)) return respuesta("Origen no permitido", 403, origen);
    if (Number(request.headers.get("Content-Length") || 0) > MAX_TOTAL + 200000) return respuesta("Demasiado grande", 413, origen);
    let datos;
    try { datos = await request.formData(); } catch { return respuesta("Formulario ilegible", 400, origen); }
    const { error, correo, robot } = await armarCorreo(datos, env);
    if (robot) return respuesta("ok", 200, origen);
    if (error) return respuesta(error, 400, origen);
    const envio = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(correo)
    });
    return envio.ok ? respuesta("ok", 200, origen) : respuesta("No se pudo enviar", 502, origen);
  }
};
