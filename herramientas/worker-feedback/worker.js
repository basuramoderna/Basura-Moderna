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
//   Venta de entradas (13.0, ver la sección «Venta» más abajo):
//   FLOW_API_KEY, FLOW_SECRET_KEY  (secretos) claves de la cuenta de Flow
//   FLOW_API        opcional: https://sandbox.flow.cl/api para probar; por defecto la de verdad
//   BM1_PRIVADA     (secreto) llave privada de las entradas, el JSON que da herramientas/llave-entradas.html
//   VENTAS          (enlace a una base D1) pedidos y aforo
//   PUERTA_CLAVE    (secreto) la contraseña de /portero: sin ella la puerta no puede marcar en el servidor
//   CLAVE_PRUEBA    (secreto, opcional) permite comprar la tocata simulada con ?prueba=<clave> en la Ticketera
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
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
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

// ==========================================================================
// Venta de entradas (13.0)
// /compra (desde la Ticketera) aparta las entradas en D1 y crea el pago en Flow; Flow avisa a
// /flow/confirmacion (servidor a servidor) y devuelve a la persona a /flow/retorno; /entradas
// entrega los códigos firmados de un pedido pagado a quien tenga su enlace (orden + acceso).
// Precios, aforo y fecha se leen del sitio publicado, nunca de lo que manda el navegador.
// ==========================================================================
const SITIO = "https://basuramoderna.cl";
// Lo que se aparta mientras la persona paga; Flow cierra el pago en el mismo plazo (timeout).
// shortcut: si Flow igual confirmara un pago pasado el plazo, se acepta y puede pasarse del aforo por esas pocas entradas.
const RESERVA_MIN = 20;
const MAX_ENTRADAS = 10;
// 18.12: las condiciones que se aceptan en la página de entradas (js/ticketera.js); el correo las repite (art. 12 A).
// Texto para revisar con el abogado.
export const CONDICIONES = "Condiciones: vende Basura Moderna (contacto@basuramoderna.cl). Esta entrada no tiene derecho a retracto " +
  "(art. 3 bis, Ley 19.496). Si la tocata se cancela, devolvemos el 100 % de lo pagado. Si cambia la fecha o el lugar, " +
  "devolvemos lo pagado a quien lo pida. Siempre puedes reclamar ante el SERNAC o los tribunales.";
const AFORO = 150;                 // si data/sitio.json no trae aforoPorTocata
const REMITENTE_ENTRADAS = "Entradas Basura Moderna <entradas@basuramoderna.cl>";
const json = (datos, estado, origen) => new Response(JSON.stringify(datos), { status: estado, headers: { ...cors(origen), "Content-Type": "application/json" } });
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
const base64url = buffer => base64(buffer).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const azar = n => base64url(crypto.getRandomValues(new Uint8Array(n)));

// Firma de Flow: los parámetros ordenados por nombre, «nombre+valor» pegados, HMAC-SHA256 en hex.
export async function firmaFlow(parametros, secreto) {
  const texto = Object.keys(parametros).sort().map(k => k + parametros[k]).join("");
  const llave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", llave, new TextEncoder().encode(texto)));
}
async function flow(env, ruta, parametros, metodo = "POST") {
  const p = { apiKey: env.FLOW_API_KEY, ...parametros };
  p.s = await firmaFlow(p, env.FLOW_SECRET_KEY);
  const cuerpo = new URLSearchParams(p).toString();
  const base = env.FLOW_API || "https://www.flow.cl/api";
  const r = metodo === "GET" ? await fetch(`${base}/${ruta}?${cuerpo}`)
    : await fetch(`${base}/${ruta}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: cuerpo });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Flow " + ruta + ": " + (datos.message || r.status));
  return datos;
}

// El código del QR: «BM1.BMT069.0007.2.<firma>» (igual que la muestra de js/ticketera.js).
export async function firmarEntrada(privadaJson, codigo, serie, tipo) {
  const texto = `BM1.${codigo}.${String(serie).padStart(4, "0")}.${tipo}`;
  const llave = await crypto.subtle.importKey("jwk", JSON.parse(privadaJson), { name: "Ed25519" }, false, ["sign"]);
  return texto + "." + base64url(await crypto.subtle.sign("Ed25519", llave, new TextEncoder().encode(texto)));
}

export const ESQUEMA = `CREATE TABLE IF NOT EXISTS pedidos (
  orden TEXT PRIMARY KEY, acceso TEXT NOT NULL, tocata TEXT NOT NULL, titulo TEXT, codigo TEXT NOT NULL, fecha TEXT NOT NULL,
  tipo INTEGER NOT NULL, cantidad INTEGER NOT NULL, monto INTEGER NOT NULL, nombre TEXT, correo TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente', token TEXT, serie INTEGER, enviado INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL)`;
// La puerta (13.1): una fila por entrada que ya entró. La clave primaria impide marcarla dos veces,
// aunque dos celulares la escaneen al mismo tiempo.
export const ESQUEMA_PUERTA = `CREATE TABLE IF NOT EXISTS usadas (
  entrada TEXT PRIMARY KEY, codigo TEXT NOT NULL, hora INTEGER NOT NULL, celular TEXT)`;
let esquemaListo = false;
async function base(env) {
  if (!env.VENTAS) throw new Error("Falta la base de ventas (VENTAS)");
  if (!esquemaListo) {
    await env.VENTAS.prepare(ESQUEMA).run();
    await env.VENTAS.prepare(ESQUEMA_PUERTA).run();
    esquemaListo = true;
  }
  return env.VENTAS;
}
// Entradas que ocupan aforo: pagadas, o apartadas hace menos de RESERVA_MIN.
const OCUPADAS = `(SELECT COALESCE(SUM(cantidad), 0) FROM pedidos WHERE tocata = ?1 AND (estado = 'pagado' OR (estado = 'pendiente' AND creado > ?2))`;

// Revisa el pedido contra los datos publicados. Devuelve { error } o { pedido }.
// Solo se vende lo marcado «ventaPropia»; la tocata simulada, solo con la clave de prueba (CLAVE_PRUEBA).
export function armarPedido(entrada, tocatas, sitio, codigos, hoy, clavePrueba) {
  const evento = tocatas.find(t => t.id === entrada.tocata);
  if (!evento) return { error: "Esa tocata no existe." };
  const prueba = evento.simulada && clavePrueba && entrada.prueba === clavePrueba;
  if (!evento.ventaPropia && !prueba) return { error: "Esta tocata no tiene venta propia." };
  if (evento.fecha < hoy) return { error: "Esa tocata ya pasó." };
  if (evento.entrada || evento.ventaEntradas) return { error: "Las entradas de esta tocata se venden en otra boletería." };
  const tipo = Number(entrada.tipo);
  const tramo = evento.tramos?.[tipo];
  if (!Number.isInteger(tipo) || !tramo || !(tramo.precio > 0)) return { error: "Ese tipo de entrada no existe." };
  if (tramo.agotado) return { error: "Ese tipo de entrada está agotado." };
  const cantidad = Number(entrada.cantidad);
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_ENTRADAS) return { error: `Entre 1 y ${MAX_ENTRADAS} entradas.` };
  const nombre = corto(entrada.nombre, 40);
  const correo = corto(entrada.correo, 80);
  if (!nombre) return { error: "Falta el nombre." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { error: "Revisa el correo." };
  // 18.12: las condiciones (sin retracto, devolución si se cancela) se aceptan antes de pagar (Ley 21.398)
  if (entrada.acepta !== true) return { error: "Falta aceptar las condiciones de compra." };
  return {
    pedido: {
      tocata: evento.id, titulo: evento.titulo, fecha: evento.fecha, tipo, cantidad, nombre, correo,
      monto: tramo.precio * cantidad, tramo: tramo.nombre, codigo: codigos?.tocatas?.[evento.id]?.codigo || "BMT000",
      aforo: Number(evento.aforo) > 0 ? Number(evento.aforo) : Number(sitio.aforoPorTocata) > 0 ? Number(sitio.aforoPorTocata) : AFORO,
      tope: Number(tramo.cantidad) > 0 ? Number(tramo.cantidad) : null
    }
  };
}

// Aparta las entradas en una sola sentencia, así dos compras a la vez no pasan el aforo. true si cupo.
export async function apartar(db, p, orden, acceso, ahora) {
  const desde = ahora - RESERVA_MIN * 60000;
  const r = await db.prepare(`INSERT INTO pedidos (orden, acceso, tocata, titulo, codigo, fecha, tipo, cantidad, monto, nombre, correo, creado)
    SELECT ?3, ?4, ?1, ?15, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12
    WHERE ${OCUPADAS}) + ?8 <= ?13
      AND (?14 IS NULL OR ${OCUPADAS} AND tipo = ?7) + ?8 <= ?14)`)
    .bind(p.tocata, desde, orden, acceso, p.codigo, p.fecha, p.tipo, p.cantidad, p.monto, p.nombre, p.correo, ahora, p.aforo, p.tope, p.titulo).run();
  return r.meta.changes === 1;
}

// Marca pagado y numera las entradas seguidas por tocata (una sentencia: sin números repetidos).
export async function marcarPagado(db, orden) {
  await db.prepare(`UPDATE pedidos SET estado = 'pagado',
      serie = (SELECT COALESCE(MAX(serie + cantidad), 1) FROM pedidos AS o WHERE o.tocata = pedidos.tocata AND o.estado = 'pagado')
    WHERE orden = ?1 AND estado <> 'pagado'`).bind(orden).run();
  return db.prepare("SELECT * FROM pedidos WHERE orden = ?1").bind(orden).first();
}

async function codigosDe(env, p) {
  const lista = [];
  for (let i = 0; i < p.cantidad; i++) lista.push(await firmarEntrada(env.BM1_PRIVADA, p.codigo, p.serie + i, p.tipo));
  return lista;
}

// El correo con las entradas: fecha legible, hora, lugar, tipo y números (13.1).
export function correoEntradas(p, evento, responder) {
  const titulo = p.titulo || p.tocata;
  const enlace = `${SITIO}/ticketera?entradas=${p.orden}.${p.acceso}`;
  const n = p.cantidad === 1 ? "tu entrada" : `tus ${p.cantidad} entradas`;
  const fecha = new Date(p.fecha + "T12:00:00Z").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const lugar = [evento?.sala, evento?.direccion, evento?.ciudad].filter(Boolean).join(", ");
  const tramo = evento?.tramos?.[p.tipo]?.nombre || "Entrada";
  const numeros = Array.from({ length: p.cantidad }, (_, i) => "Nº " + String(p.serie + i).padStart(4, "0")).join(", ");
  const fila = (k, v) => v ? `<tr><td style="padding:2px 12px 2px 0;color:#666">${k}</td><td><b>${escapar(v)}</b></td></tr>` : "";
  return {
    from: REMITENTE_ENTRADAS,
    to: [p.correo],
    subject: `Tus entradas · ${titulo}`,
    html: `<p>Hola ${escapar(p.nombre)}:</p><p>Pago recibido. Aquí ${p.cantidad === 1 ? "está" : "están"} ${n} para <b>${escapar(titulo)}</b>.</p>` +
      `<table style="border-collapse:collapse">${fila("Fecha", fecha)}${fila("Hora", evento?.hora ? evento.hora + " h" : "")}${fila("Lugar", lugar)}` +
      `${fila("Entrada", `${p.cantidad} × ${tramo}`)}${fila(p.cantidad === 1 ? "Número" : "Números", numeros)}</table>` +
      `<p><a href="${enlace}">Ver ${n} con su código QR</a></p>` +
      `<p>Muestra el QR en la puerta, desde el celular o impreso. Cada código entra una sola vez: no lo compartas.</p>` +
      `<p style="font-size:13px">${CONDICIONES}</p>` +
      `<p style="color:#666;font-size:12px">Pedido ${escapar(p.orden)}. Si algo falla, responde este correo.</p>`,
    reply_to: responder
  };
}

const leerSitio = n => fetch(`${SITIO}/data/${n}.json`, { cf: { cacheTtl: 60 } }).then(r => r.json());

// 17.3: el aviso de Flow y el regreso de la persona llegan casi juntos; los dos veían «no enviado» y salían
// dos correos. Ahora el envío se reserva en la base (enviado = 2) y solo manda quien logra reservarlo.
// shortcut: si el Worker se cae justo entre reservar y enviar, ese pedido no reintenta el correo (las entradas
// igual se ven en el enlace al que vuelve la persona); revisar a mano si alguna vez queda un enviado = 2.
async function enviarEntradas(env, p) {
  const reserva = await env.VENTAS.prepare("UPDATE pedidos SET enviado = 2 WHERE orden = ?1 AND enviado = 0").bind(p.orden).run();
  if (!reserva.meta?.changes) return false;
  const evento = await leerSitio("tocatas").then(d => (d.tocatas || []).find(t => t.id === p.tocata)).catch(() => null);
  const ok = await avisar(correoEntradas(p, evento, env.DESTINO || "contacto@basuramoderna.cl"), env).then(r => r.ok, () => false);
  await env.VENTAS.prepare("UPDATE pedidos SET enviado = ?2 WHERE orden = ?1").bind(p.orden, ok ? 1 : 0).run();
  return ok;
}

async function venta(request, env, ruta, origen) {
  const db = await base(env);
  if (ruta === "/compra") {
    if (!ORIGENES.includes(origen)) return respuesta("Origen no permitido", 403, origen);
    let entrada;
    try { entrada = await request.json(); } catch { return json({ error: "Pedido ilegible." }, 400, origen); }
    const [tocatas, sitio, codigos] = await Promise.all(["tocatas", "sitio", "codigos"].map(leerSitio));
    const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Santiago" });
    const { error, pedido } = armarPedido(entrada, tocatas.tocatas || [], sitio, codigos, hoy, env.CLAVE_PRUEBA);
    if (error) return json({ error }, 400, origen);
    const orden = "BM" + Date.now().toString(36).toUpperCase() + azar(3).replace(/[-_]/g, "X").toUpperCase();
    const acceso = azar(18);
    if (!(await apartar(db, pedido, orden, acceso, Date.now()))) return json({ error: "No quedan entradas suficientes de ese tipo." }, 409, origen);
    const yo = new URL(request.url).origin;
    try {
      const pago = await flow(env, "payment/create", {
        commerceOrder: orden, subject: `${pedido.cantidad} × ${pedido.tramo} · ${pedido.titulo}`.slice(0, 100),
        currency: "CLP", amount: String(pedido.monto), email: pedido.correo, paymentMethod: "9",
        urlConfirmation: `${yo}/flow/confirmacion`, urlReturn: `${yo}/flow/retorno`, timeout: String(RESERVA_MIN * 60)
      });
      await db.prepare("UPDATE pedidos SET token = ?2 WHERE orden = ?1").bind(orden, pago.token).run();
      return json({ url: `${pago.url}?token=${pago.token}` }, 200, origen);
    } catch (e) {
      await db.prepare("UPDATE pedidos SET estado = 'rechazado' WHERE orden = ?1").bind(orden).run();
      return json({ error: "No se pudo abrir el pago. Intenta de nuevo en un rato." }, 502, origen);
    }
  }
  if (ruta === "/flow/confirmacion" || ruta === "/flow/retorno") {
    const token = corto((await request.formData().catch(() => new FormData())).get("token"), 200);
    let estado = null;
    if (token) {
      const pago = await flow(env, "payment/getStatus", { token }, "GET").catch(() => null);
      // 17.3: si Flow no contesta, el aviso no se da por recibido: con un error, Flow lo vuelve a mandar
      if (!pago && ruta === "/flow/confirmacion") return new Response("reintentar", { status: 500 });
      const fila = pago && await db.prepare("SELECT * FROM pedidos WHERE orden = ?1").bind(String(pago.commerceOrder)).first();
      if (fila) {
        if (pago.status === 2 && Number(pago.amount) === fila.monto) {
          await enviarEntradas(env, await marcarPagado(db, fila.orden));
        } else if (pago.status === 3 || pago.status === 4) {
          await db.prepare("UPDATE pedidos SET estado = 'rechazado' WHERE orden = ?1 AND estado = 'pendiente'").bind(fila.orden).run();
        }
        estado = fila;
      }
    }
    if (ruta === "/flow/confirmacion") return new Response("ok");
    const destino = estado ? `${SITIO}/ticketera?entradas=${estado.orden}.${estado.acceso}` : `${SITIO}/ticketera?compra=error`;
    return Response.redirect(destino, 303);
  }
  if (ruta === "/entradas") {
    const [orden, acceso] = (new URL(request.url).searchParams.get("id") || "").split(".");
    const p = orden && await db.prepare("SELECT * FROM pedidos WHERE orden = ?1").bind(orden).first();
    if (!p || p.acceso !== acceso) return json({ error: "No encontramos ese pedido." }, 404, origen);
    const base = { estado: p.estado, tocata: p.tocata, tipo: p.tipo, cantidad: p.cantidad, nombre: p.nombre, serie: p.serie };
    return json(p.estado === "pagado" ? { ...base, entradas: await codigosDe(env, p) } : base, 200, origen);
  }
  if (ruta === "/puerta") return puerta(request, env, db, origen);
  return respuesta("No existe", 404, origen);
}

const FORMATO = /^(BM1)\.(BMT\d{3})\.(\d{4})\.(\d{1,2})\.([\w-]{86})$/;
const huella = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))));

// /puerta (13.1): POST marca una entrada (revisa firma, que el pedido esté pagado y que no haya entrado);
// GET ?codigo=BMT069 da cuántos entraron de cuántas vendidas. Pide la contraseña de la puerta.
export async function marcarEntrada(db, privadaJson, texto, celular, hora) {
  const partes = FORMATO.exec(String(texto || "").trim());
  if (!partes) return { estado: "falsa", motivo: "No es una entrada de Basura Moderna." };
  const [, , codigo, serie, tipo, firma] = partes;
  const { x } = JSON.parse(privadaJson);
  const llave = await crypto.subtle.importKey("jwk", { kty: "OKP", crv: "Ed25519", x }, { name: "Ed25519" }, false, ["verify"]);
  const datos = new TextEncoder().encode(texto.trim().slice(0, -firma.length - 1));
  const bytesFirma = Uint8Array.from(atob(firma.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  if (!(await crypto.subtle.verify("Ed25519", llave, bytesFirma, datos))) return { estado: "falsa", motivo: "La firma no calza." };
  const n = Number(serie);
  const pagada = await db.prepare(`SELECT 1 AS si FROM pedidos WHERE codigo = ?1 AND tipo = ?2 AND estado = 'pagado'
    AND serie <= ?3 AND serie + cantidad > ?3`).bind(codigo, Number(tipo), n).first();
  if (!pagada) return { estado: "anulada", motivo: "No figura como pagada (devuelta o anulada)." };
  const entrada = `${codigo}.${serie}`;
  const r = await db.prepare("INSERT OR IGNORE INTO usadas (entrada, codigo, hora, celular) VALUES (?1, ?2, ?3, ?4)")
    .bind(entrada, codigo, hora, celular).run();
  if (r.meta.changes === 1) return { estado: "valida", codigo };
  const antes = await db.prepare("SELECT hora, celular FROM usadas WHERE entrada = ?1").bind(entrada).first();
  return { estado: "usada", codigo, hora: antes.hora, otroCelular: antes.celular !== celular };
}

export async function cuentaPuerta(db, codigo) {
  const dentro = await db.prepare("SELECT COUNT(*) AS n FROM usadas WHERE codigo = ?1").bind(codigo).first();
  const vendidas = await db.prepare("SELECT COALESCE(SUM(cantidad), 0) AS n FROM pedidos WHERE codigo = ?1 AND estado = 'pagado'").bind(codigo).first();
  return { dentro: dentro.n, vendidas: vendidas.n };
}

// shortcut: no limita intentos de contraseña; la clave es larga. Si aparecen intentos, sumar Rate limiting de Cloudflare.
async function puerta(request, env, db, origen) {
  if (!ORIGENES.includes(origen)) return respuesta("Origen no permitido", 403, origen);
  const dada = (request.headers.get("Authorization") || "").replace(/^Puerta /, "");
  if (!env.PUERTA_CLAVE || await huella(dada) !== await huella(env.PUERTA_CLAVE)) return json({ error: "Contraseña de puerta incorrecta." }, 401, origen);
  if (request.method === "GET") {
    const codigo = new URL(request.url).searchParams.get("codigo") || "";
    if (!/^BMT\d{3}$/.test(codigo)) return json({ error: "Falta el código." }, 400, origen);
    return json(await cuentaPuerta(db, codigo), 200, origen);
  }
  const datos = await request.json().catch(() => ({}));
  const ahora = Date.now();
  // Lo marcado sin internet llega después con su hora; nunca se acepta una hora del futuro.
  const hora = Number.isFinite(datos.hora) && datos.hora < ahora ? datos.hora : ahora;
  const r = await marcarEntrada(db, env.BM1_PRIVADA, datos.codigo, corto(datos.celular, 20), hora);
  return json(r.codigo ? { ...r, ...(await cuentaPuerta(db, r.codigo)) } : r, 200, origen);
}

// Una vez al día (Settings › Triggers › Cron): 30 días después de cada tocata se borran nombre y
// correo de sus pedidos, como promete /privacidad. Quedan orden, monto y números de entrada.
export async function olvidar(db, hoy) {
  const limite = new Date(Date.parse(hoy) - 30 * 86400000).toISOString().slice(0, 10);
  await db.prepare("UPDATE pedidos SET nombre = NULL, correo = NULL WHERE fecha < ?1 AND (nombre IS NOT NULL OR correo IS NOT NULL)").bind(limite).run();
  await db.prepare("DELETE FROM pedidos WHERE estado <> 'pagado' AND creado < ?1").bind(Date.parse(limite)).run();
  await db.prepare("DELETE FROM usadas WHERE hora < ?1").bind(Date.parse(limite)).run();
}

export default {
  async scheduled(evento, env) {
    if (env.VENTAS) await olvidar(await base(env), new Date().toISOString().slice(0, 10));
  },
  async fetch(request, env) {
    const origen = request.headers.get("Origin") || "";
    const ruta = new URL(request.url).pathname.replace(/\/$/, "");
    if (request.method === "OPTIONS") return respuesta(null, 204, origen);
    if (ruta === "/compra" || ruta === "/entradas" || ruta === "/puerta" || ruta.startsWith("/flow/")) {
      try { return await venta(request, env, ruta, origen); }
      catch (e) { console.error(e); return json({ error: "Algo falló de nuestro lado." }, 500, origen); }
    }
    if (request.method !== "POST") return respuesta("Solo POST", 405, origen);
    if (!ORIGENES.includes(origen)) return respuesta("Origen no permitido", 403, origen);
    const esRegistro = ruta === "/registro";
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
