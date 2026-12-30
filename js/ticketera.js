// Ticketera (12.3, rehecha en 12.5): las próximas tocatas como afiches grandes. 13.9: cada afiche abre en otra
// pestaña la página de entradas de su tocata (entradas/<id>), con su ficha de venta (lineup, descripción,
// fecha, mapa, precios y la compra). Si vende en otra
// boletería (ventaEntradas + entrada en data/tocatas.json) el botón lleva allá; si no, va el formulario.
// 13.0: con «ventas» en data/sitio.json (el Worker) y la tocata marcada «ventaPropia», el formulario
// cobra de verdad con Flow (herramientas/worker-feedback). Sin eso, arma la entrada de muestra.
// La tocata simulada solo se cobra con ?prueba=<clave> en la dirección (la clave vive en el Worker).
// Las tocatas «simuladas» no salen en el inicio ni en el archivo, pero sí aquí, de relleno.
// 18.8: para leerse bien: los afiches enteros con su talón, y la página de entradas en dos columnas (el afiche y los
// datos; la compra), sin scroll adentro. «Cómo funciona» y «Preguntas» van en ventanitas (js/totem.js).

const pesos = n => "$" + Number(n).toLocaleString("es-CL");
const tonosDe = evento => (window.datosTonos || {})[evento.afiche] || {};
function pintarTonos(elemento, evento) {
  const tonos = tonosDe(evento);
  for (const [variable, valor] of [["--acento", tonos.acento], ["--tinta-acento", tonos.tinta], ["--otro", tonos.otro], ["--tinta-otro", tonos.tintaOtro]]) {
    if (valor) elemento.style.setProperty(variable, valor);  // los tonos del afiche, como en su ficha
  }
}

// ---- Código de la entrada ----
// Lo que lleva el QR: «BM1.BMT069.0007.2.<firma>» = versión, tocata, número de entrada, tipo de entrada
// y una firma Ed25519 de todo lo anterior. Solo quien tiene la llave privada puede firmar; la puerta
// (el lector de la puerta) comprueba con la llave pública, sin internet. No lleva nombre ni correo.
// «BM0» es la llave de MUESTRA: su parte privada está aquí a la vista a propósito, para que esta página
// pueda armar entradas de prueba. La puerta las reconoce como muestra y nunca como entradas reales.
// La llave real (BM1) vivirá solo en el servidor de venta, nunca en este repositorio.
const LLAVE_MUESTRA = { kty: "OKP", crv: "Ed25519", x: "N7H20RniJZ1mDOzvi2U4BKSl4O27RXgqp5gWrMMc3uo", d: "VcjgvoBEy3cetCVmC7UzqETcKMsvVcJYruv85RDo0Rc" };
const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function firmarMuestra(texto) {
  const llave = await crypto.subtle.importKey("jwk", LLAVE_MUESTRA, { name: "Ed25519" }, false, ["sign"]);
  return texto + "." + base64url(await crypto.subtle.sign("Ed25519", llave, new TextEncoder().encode(texto)));
}

// La entrada impresa, a la antigua: papel con esquinas recortadas, doble filete, número de serie en rojo,
// la tira con el color del afiche y los datos de archivo (como el boleto de la ficha) y el talón
// perforado con el QR. Es la misma que llegaría por correo.
function entradaAntigua({ evento, tramo, serie, nombre, qr, muestra }) {
  const codigo = codigoFicha("tocatas", evento.id) || "BM";
  const tonos = (window.datosTonos || {})[evento.afiche] || {};
  const entrada = nodo("article", "entrada-antigua" + (muestra ? " es-muestra" : ""));
  entrada.setAttribute("aria-label", "Entrada para " + evento.titulo + ", número " + serie);
  for (const [variable, valor] of [["--acento", tonos.acento], ["--tinta-acento", tonos.tinta]]) {
    if (valor) entrada.style.setProperty(variable, valor);
  }
  const cuerpo = nodo("div", "ea-cuerpo");
  const cabeza = nodo("div", "ea-cabeza");
  cabeza.append(nodo("span", "", "Basura Moderna presenta"), nodo("span", "ea-serie", "Nº " + serie));
  const nombres = lista => (lista || []).map(o => o?.nombre).filter(Boolean).join(", ");
  const tira = nodo("dl", "ea-tira");
  for (const [clave, icono, valor] of [
    ["Fecha", "calendario", fechaCL(evento.fecha)],
    ["Hora", "reloj", evento.hora ? evento.hora + " h" : "Por anunciar"],
    ["Lugar", "pin", [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(" · ")],
    ["Organiza", "megafono", nombres(evento.organiza) || "Basura Moderna"],
    ["Colabora", "estrella", nombres(evento.colabora)]
  ]) {
    if (!valor) continue;
    const fila = nodo("div", "ea-dato");
    const dt = nodo("dt");
    dt.innerHTML = iconoCromo(icono);
    dt.append(nodo("span", "", clave));
    fila.append(dt, nodo("dd", "", valor));
    tira.append(fila);
  }
  cuerpo.append(cabeza, nodo("h3", "ea-titulo", evento.titulo), nodo("p", "ea-admite", "Admite uno"),
    nodo("p", "ea-tramo", tramo ? tramo.nombre + " · " + pesos(tramo.precio) : "Tipo de entrada por anunciar"),
    nodo("p", "ea-nombre", "A nombre de: " + (nombre || "—")), tira);
  const talon = nodo("div", "ea-talon");
  const cuadro = nodo("div", "ea-qr");
  if (qr && window.qrcode) {
    const q = qrcode(0, "M");
    q.addData(qr);
    q.make();
    cuadro.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    cuadro.firstElementChild.setAttribute("role", "img");
    cuadro.firstElementChild.setAttribute("aria-label", "Código QR de la entrada" + (muestra ? " (muestra)" : ""));
  }
  talon.append(cuadro, nodo("p", "ea-codigo", codigo), nodo("p", "ea-conserve", "Conserva este talón"));
  entrada.append(cuerpo, talon);
  if (muestra) entrada.append(nodo("p", "ea-sello", "Muestra · no válida"));
  return entrada;
}

let salas = null;
async function mapaDelLocal(marco, evento) {
  salas ??= fetch("data/salas.json").then(r => (r.ok ? r.json() : {})).then(d => d.salas || []).catch(() => []);
  const sala = (await salas).find(x => x.nombre === evento.sala && Number.isFinite(x.lat));
  if (!sala || !(await cargarLeaflet()) || !marco.isConnected) {
    marco.remove();
    return;
  }
  const contenedor = nodo("div", "mapa-circuito mapa-local");
  contenedor.setAttribute("role", "region");
  contenedor.setAttribute("aria-label", "Mapa: " + sala.nombre);
  marco.append(contenedor);
  const { mapa } = mapaToner(contenedor, (sala.sigla || "BM") + ".MAP", evento.ciudad || "");
  L.marker([sala.lat, sala.lng], { icon: iconoDelLocal(sala, "ne"), title: sala.nombre, alt: sala.nombre, keyboard: false }).addTo(mapa);
  mapa.setView([sala.lat, sala.lng], 16);
}

const parametros = new URLSearchParams(location.search);
const ventas = () => (window.datosSitio?.ventas || "").replace(/\/$/, "");
const vendeDeVerdad = evento => !!ventas() && (evento.ventaPropia || (evento.simulada && parametros.get("prueba")));

function formularioDeCompra(evento, resultado) {
  const form = nodo("form", "form-compra");
  form.noValidate = false;
  const campo = (rotulo, control) => {
    const label = nodo("label", "", rotulo);
    control.required = true;
    label.append(control);
    return label;
  };
  const tipo = document.createElement("select");
  tipo.name = "tipo";
  for (const [i, tramo] of (evento.tramos || []).entries()) {
    const opcion = new Option(tramo.nombre + " · " + pesos(tramo.precio) + (tramo.agotado ? " · agotada" : ""), i);
    opcion.disabled = !!tramo.agotado;
    tipo.add(opcion);
  }
  tipo.selectedIndex = [...tipo.options].findIndex(o => !o.disabled);
  const cantidad = Object.assign(document.createElement("input"), { type: "number", name: "cantidad", min: 1, max: 10, value: 1, inputMode: "numeric" });
  const nombre = Object.assign(document.createElement("input"), { type: "text", name: "nombre", maxLength: 40, autocomplete: "name" });
  const correo = Object.assign(document.createElement("input"), { type: "email", name: "correo", maxLength: 80, autocomplete: "email", placeholder: "tu@correo.cl" });
  const total = nodo("p", "total-compra");
  const actualizar = () => {
    const tramo = evento.tramos?.[tipo.value];
    const n = Math.min(10, Math.max(1, parseInt(cantidad.value, 10) || 1));
    total.replaceChildren(nodo("span", "", "Total"), nodo("b", "", tramo ? pesos(tramo.precio * n) : "—"));
  };
  tipo.addEventListener("change", actualizar);
  cantidad.addEventListener("input", actualizar);
  actualizar();
  // 18.12: las condiciones se aceptan antes de pagar; el Worker no vende sin esta marca
  const acepta = Object.assign(document.createElement("input"), { type: "checkbox", name: "acepta", required: true });
  const aceptar = nodo("label", "acepta-condiciones");
  aceptar.append(acepta, " Leí las condiciones de compra: sin retracto, y devolución si la tocata se cancela o cambia.");
  const privacidad = nodo("p", "caja-privacidad");
  privacidad.append("Si tienes dudas respecto al uso de datos, consulta nuestra ", enlace("política de privacidad", "privacidad", ""), ".");
  const pagar = nodo("button", "boton rojo boton-pagar", "Ir a pagar");
  pagar.type = "submit";
  // 18.8: el total y el botón de pagar en una fila (así el botón queda a la vista); la nota de privacidad, debajo
  const filaPagar = nodo("div", "fila-pagar");
  filaPagar.append(total, pagar);
  form.append(campo("Entrada", tipo), campo("Cantidad", cantidad), campo("Nombre", nombre), campo("Correo", correo), aceptar, filaPagar, privacidad);
  form.addEventListener("submit", async e => {
    e.preventDefault();
    // 15.4: VERDADERO BASURA y BASURA MÁXIMA SUPREMA cuentan solo aquí, en la Ticketera de la casa (no en
    // otras boleterías) y no con las tocatas de prueba
    if (!evento.simulada) contarHecho("compras", evento.id);
    if (vendeDeVerdad(evento)) {
      pagar.disabled = true;
      pagar.textContent = "Abriendo el pago…";
      try {
        const r = await fetch(ventas() + "/compra", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tocata: evento.id, tipo: Number(tipo.value), cantidad: Number(cantidad.value), nombre: nombre.value, correo: correo.value, acepta: acepta.checked, prueba: parametros.get("prueba") || "" })
        });
        const datos = await r.json().catch(() => ({}));
        if (datos.url) { location.href = datos.url; return; }
        resultado.replaceChildren(nodo("p", "aviso-prueba", datos.error || "No se pudo abrir el pago. Intenta de nuevo en un rato."));
      } catch {
        resultado.replaceChildren(nodo("p", "aviso-prueba", "Sin conexión con la venta. Intenta de nuevo en un rato."));
      }
      pagar.disabled = false;
      pagar.textContent = "Ir a pagar";
      return;
    }
    // Sin venta propia: no se envía ni se guarda nada, solo se arma la muestra.
    const tramo = evento.tramos?.[tipo.value];
    const serie = String(Math.abs([...(correo.value + nombre.value + evento.id)].reduce((s, c) => (s * 33 + c.charCodeAt(0)) | 0, 5381)) % 9999 + 1).padStart(4, "0");
    const crudo = (window.datosCodigos?.tocatas?.[evento.id]?.codigo || "BMT000") + "." + serie + "." + tipo.value;
    const qr = await firmarMuestra("BM0." + crudo).catch(() => "");
    resultado.replaceChildren(nodo("p", "aviso-prueba", "Modo prueba: no se cobró nada. Esta es la entrada que te llegaría."),
      entradaAntigua({ evento, tramo, serie, nombre: nombre.value.trim(), qr, muestra: true }));
    resultado.scrollIntoView({ behavior: movimientoReducido.matches ? "auto" : "smooth", block: "nearest" });
  });
  return form;
}

// 18.12: lo que hay que saber antes de pagar (Ley 21.398: el retracto se excluye solo si se avisa antes).
// En la venta propia lo repite el correo de las entradas (herramientas/worker-feedback/worker.js, CONDICIONES).
// Texto para revisar con el abogado.
function condicionesDeCompra(evento) {
  const caja = nodo("div", "condiciones-compra");
  caja.append(nodo("h5", "", "Antes de comprar"));
  const lista = nodo("ul");
  const fila = (rotulo, ...texto) => { const li = nodo("li"); li.append(nodo("b", "", rotulo + ": "), ...texto); lista.append(li); };
  const correo = () => enlace("contacto@basuramoderna.cl", "mailto:contacto@basuramoderna.cl", "copiar-correo");
  const desde = evento.tramos?.length ? Math.min(...evento.tramos.filter(t => !t.agotado).map(t => t.precio)) : 0;
  const organiza = (evento.organiza || []).map(o => o.nombre).join(", ");
  if (evento.ventaEntradas || urlExterna(evento.entrada)) {
    const boleteria = evento.ventaEntradas || "la boletería";
    fila("Vende", boleteria + ", con sus condiciones" + (organiza ? ". Organiza " + organiza : "") + ".");
    if (Number.isFinite(desde) && desde > 0) fila("Precio", "desde " + pesos(desde) + ", más el cargo que cobre " + boleteria + ", si lo hay.");
    fila("Si se cancela o cambia", "la devolución se pide en " + boleteria + ". Si no te responden, escríbenos a ", correo(), ".");
  } else {
    fila("Vende", "Basura Moderna, colectivo artístico. Contacto: ", correo(), ".");
    fila("Precio", "el total que ves al elegir, sin cargos aparte.");
    fila("Retracto", "esta entrada no tiene derecho a retracto (art. 3 bis, Ley 19.496).");
    fila("Si se cancela", "devolvemos el 100 % de lo pagado.");
    fila("Si cambia la fecha o el lugar", "devolvemos lo pagado a quien lo pida.");
  }
  fila("Tus derechos", "siempre puedes reclamar ante el SERNAC o los tribunales.");
  caja.append(lista);
  return caja;
}

function fichaDeVenta(evento) {
  const ficha = nodo("article", "ficha-venta");
  pintarTonos(ficha, evento);
  // 18.8: piezas sueltas para la grilla (css/paginas/ticketera.css): en computador, el afiche y los datos a la izquierda
  // y la compra a la derecha; en celular, en este orden: afiche, cuándo y dónde, la compra, el lineup y el mapa.
  const figura = nodo("figure", "venta-afiche");
  // 18.11: alto y ancho del afiche típico (1040×1300): reserva su lugar mientras carga; al llegar manda el real
  if (evento.afiche) figura.append(afichePorTamano(Object.assign(imagen(evento.medio || evento.afiche, evento.alt || "Afiche de " + evento.titulo), { width: 1040, height: 1300 }), evento, 460));
  else figura.append(aficheTipografico(evento));
  const cabeza = nodo("div", "venta-cabeza");
  const codigo = codigoFicha("tocatas", evento.id);
  if (codigo) cabeza.append(nodo("p", "codigo-ficha", codigo));
  const titulo = nodo("h3", "venta-titulo", evento.titulo);
  titulo.tabIndex = -1;
  cabeza.append(titulo, nodo("p", "venta-cuando", fechaCL(evento.fecha) + (evento.hora ? " · " + evento.hora + " h" : "")),
    nodo("p", "venta-lugar", [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(" · ")));
  // 18.12: de vuelta a la ficha del archivo (cartel completo, notas, cuadernillo)
  if (document.documentElement.dataset.ficha) cabeza.append(enlace("Ver la ficha de la tocata →", fichaURL(evento.id), "enlace-linea ver-ficha"));
  const mas = nodo("div", "venta-mas");
  if (evento.bandas?.length) {
    const lineup = nodo("ul", "venta-lineup");
    lineup.setAttribute("aria-label", "Lineup");
    for (const banda of evento.bandas) lineup.append(nodo("li", "", banda));
    mas.append(lineup);
  }
  if (evento.descripcion) mas.append(parrafoConCorchetes(evento.descripcion, "venta-descripcion"));
  // 18.11: el aviso de fotos, también antes de comprar
  const fotos = nodo("p", "aviso-fotos", "En esta tocata se sacan fotos para el archivo. Si no quieres salir, avisa en la puerta o escríbenos: ");
  fotos.append(enlace("cómo pedir que saquemos una foto", "privacidad#fotos", ""), ".");
  mas.append(fotos);
  const marco = nodo("div", "marco-mapa marco-mapa-local");

  const compra = nodo("div", "venta-compra");
  compra.append(nodo("h4", "venta-compra-titulo", "Entradas"));
  if (evento.tramos?.length) {
    const tramos = nodo("ul", "tramos-venta");
    for (const t of evento.tramos) {
      const li = nodo("li", t.agotado ? "agotado" : "");
      li.append(nodo("span", "", t.nombre), nodo("b", "", pesos(t.precio)));
      if (t.agotado) li.append(nodo("em", "", "Agotada"));
      tramos.append(li);
    }
    compra.append(tramos);
  }
  if (urlExterna(evento.entrada)) compra.append(externo("Comprar en " + (evento.ventaEntradas || "la boletería"), evento.entrada, "boton rojo boton-pagar"));
  else if (evento.ventaEntradas) compra.append(nodo("p", "boton rojo deshabilitado boton-pagar", "Venta vía " + evento.ventaEntradas + ", pronto"));
  if (evento.tramos?.length || evento.ventaEntradas || urlExterna(evento.entrada)) compra.append(condicionesDeCompra(evento));
  const resultado = nodo("div", "resultado-compra");
  if (!evento.ventaEntradas && !urlExterna(evento.entrada)) {
    compra.append(evento.tramos?.length ? formularioDeCompra(evento, resultado) : nodo("p", "ticket-vacio", "Entradas por anunciar."));
    // 18.11: la simulada es para que el colectivo pruebe la compra entera (pago, correo, QR y puerta)
    if (evento.simulada) compra.append(nodo("p", "aviso-prueba", vendeDeVerdad(evento)
      ? "Compra de prueba del colectivo: Flow cobra de verdad, llega el correo con el QR y la puerta la deja pasar cualquier día."
      : "Tocata de prueba: aquí se arma una entrada de muestra y no se cobra nada. Para probar el pago de verdad, abre esta página con la clave de prueba del colectivo (?prueba=…)."));
  }
  ficha.append(figura, cabeza, compra);
  if (mas.childElementCount) ficha.append(mas);
  ficha.append(marco, resultado);
  mapaDelLocal(marco, evento);  // si el local no tiene mapa, el marco se va
  return ficha;
}

// Vuelta desde Flow o enlace del correo: ticketera?entradas=<orden>.<acceso> muestra las entradas del pedido.
async function mostrarPedido(id, cartelera, detalle, intento = 0) {
  detalle.hidden = false;
  let datos;
  try {
    const r = await fetch(ventas() + "/entradas?id=" + encodeURIComponent(id));
    datos = await r.json();
  } catch {
    datos = { error: "Sin conexión con la venta. Recarga la página en un rato." };
  }
  const caja = nodo("div", "resultado-compra");
  const evento = (cartelera || []).find(t => t.id === datos.tocata);
  if (datos.error || !evento) caja.append(nodo("p", "aviso-prueba", datos.error || "No encontramos la tocata de este pedido."));
  else if (datos.estado === "pagado") {
    caja.append(nodo("p", "aviso-prueba", datos.cantidad === 1 ? "Pago recibido. Esta es tu entrada; también te llegó por correo."
      : "Pago recibido. Estas son tus " + datos.cantidad + " entradas; también te llegaron por correo."));
    datos.entradas.forEach((qr, i) => caja.append(entradaAntigua({ evento, tramo: evento.tramos?.[datos.tipo], serie: String(datos.serie + i).padStart(4, "0"), nombre: datos.nombre, qr })));
  } else if (datos.estado === "pendiente" && intento < 20) {
    caja.append(nodo("p", "aviso-prueba", "Estamos confirmando tu pago con Flow…"));
    setTimeout(() => mostrarPedido(id, cartelera, detalle, intento + 1), 3000);
  } else caja.append(nodo("p", "aviso-prueba", datos.estado === "pendiente"
    ? "Flow todavía no confirma el pago. Si se cobró, la entrada te llegará por correo; si no, escríbenos."
    : "El pago no se completó y no se cobró nada. Puedes intentarlo de nuevo."));
  detalle.replaceChildren(caja);
}

window.datosListos.then(({ cartelera, sitio }) => {
  window.datosSitio = sitio || {};
  const detalleInicial = document.getElementById("detalle-venta");
  // 18.8: al volver de Flow, las entradas (o el aviso) van primero, antes que los afiches
  if ((parametros.get("entradas") && ventas()) || parametros.get("compra") === "error") document.getElementById("afiches-venta").before(detalleInicial);
  if (parametros.get("entradas") && ventas()) mostrarPedido(parametros.get("entradas"), cartelera, detalleInicial);
  else if (parametros.get("compra") === "error") {
    detalleInicial.hidden = false;
    detalleInicial.replaceChildren(nodo("p", "aviso-prueba", "No pudimos leer la respuesta de Flow. Si se cobró, la entrada te llegará por correo; si no, escríbenos."));
  }
  const hoy = hoyEnChile();
  const proximas = (cartelera || []).filter(t => t.fecha >= hoy && (t.visibleCartelera !== false || t.simulada))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const fila = document.getElementById("afiches-venta");
  const detalle = document.getElementById("detalle-venta");
  // 13.9: la página propia de una tocata (entradas/<id>.html, la arma herramientas/compartir.py): solo su venta
  const propia = document.documentElement.dataset.ficha;
  // 14.2: en la página de entradas de una tocata no va la nota para quien organiza. 18.8: «Cómo funciona» y «Preguntas»
  // se quedan: ya no ocupan lugar (son ventanitas que se abren desde la franja) y ayudan justo al comprar
  if (propia) document.querySelectorAll(".seccion-organiza, .totem-ayuda-venta").forEach(s => s.remove());
  if (propia) {
    const evento = (cartelera || []).find(t => t.id === propia);
    document.getElementById("titulo-venta").textContent = "ENTRADAS";
    // 18.8: la vuelta va junto al título, a la izquierda (antes iba al centro, en el lugar de los afiches)
    document.querySelector(".totem-cabeza")?.append(enlace("← Todas las tocatas a la venta", "ticketera", "enlace-linea volver-ticketera"));
    fila.hidden = true;
    if (!evento || (evento.fecha < hoy && !evento.simulada)) {
      detalle.hidden = false;
      detalle.replaceChildren(nodo("p", "ticket-vacio", "Esta tocata ya pasó. "), enlace("Ver su ficha en el archivo", evento ? fichaURL(evento.id) : "tocatas/", "boton boton-secundario"));
      return;
    }
    detalle.replaceChildren(fichaDeVenta(evento));
    detalle.hidden = false;
    return;
  }
  // 15.3: siempre 4 afiches: si hay menos tocatas a la venta, se completan con las últimas que ya pasaron,
  // en blanco y negro y con una cinta «REALIZADA» (llevan a su ficha en el archivo, no a comprar)
  if (!proximas.length) fila.append(nodo("p", "ticket-vacio", "Próxima fecha por anunciar."));
  const pasadas = (cartelera || []).filter(t => t.fecha < hoy && !t.simulada && t.visibleCartelera !== false)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const muestra = [...proximas, ...pasadas].slice(0, Math.max(4, proximas.length));
  fila.classList.toggle("es-una", muestra.length === 1);
  // 13.9: cada afiche abre la página de entradas de su tocata en otra pestaña. 14.2: bajo el afiche, un talón
  // con lo que hay que saber antes de abrirla: título, cuándo, dónde, desde cuánto y el botón
  muestra.forEach(evento => {
    const realizada = evento.fecha < hoy && !evento.simulada, liberada = !realizada && evento.entradaLiberada;
    // 18.3: con entrada liberada no hay página de entradas: el afiche lleva a la ficha
    // 18.11: la clave de prueba (?prueba=…) viaja a la página de entradas de la simulada, para comprar de verdad
    const prueba = evento.simulada && parametros.get("prueba") ? "?prueba=" + encodeURIComponent(parametros.get("prueba")) : "";
    const boton = enlace("", realizada || liberada ? fichaURL(evento.id) : "entradas/" + evento.id + prueba, realizada ? "afiche-venta realizada" : "afiche-venta");
    if (!realizada && !liberada) {
      boton.target = "_blank";
      boton.rel = "noopener";
    }
    pintarTonos(boton, evento);
    // 18.11 (2.5.3): el nombre del enlace es lo que se lee en el talón; el afiche va sin texto alternativo aquí
    if (evento.afiche) {
      const img = afichePorTamano(Object.assign(imagen(evento.medio || evento.afiche, ""), { width: 1040, height: 1300 }), evento, 280);  // 18.11: lugar reservado
      img.loading = "lazy";
      boton.append(img);
    } else boton.append(aficheTipografico(evento));
    boton.append(nodo("span", "afiche-venta-fecha", fechaCL(evento.fecha, { day: "numeric", month: "short" }).toUpperCase()));
    if (evento.simulada) boton.append(nodo("span", "afiche-venta-prueba", "De prueba"));
    const cuando = fechaCL(evento.fecha, { weekday: "short", day: "numeric", month: "short" }) + (evento.hora ? " · " + evento.hora + " h" : "");
    const donde = [evento.sala, evento.ciudad].filter(Boolean).join(" · ");
    if (realizada) {
      const cinta = nodo("span", "afiche-venta-cinta", "REALIZADA ★ REALIZADA ★ REALIZADA");
      cinta.setAttribute("aria-hidden", "true");
      const talon = nodo("span", "afiche-venta-talon");
      talon.append(nodo("b", "afiche-venta-titulo", evento.titulo), nodo("span", "", cuando), nodo("span", "", donde),
        nodo("span", "afiche-venta-precio", "Realizada"), nodo("span", "afiche-venta-boton", "Ver la ficha →"));
      boton.append(cinta, talon);
      fila.append(boton);
      return;
    }
    const disponibles = (evento.tramos || []).filter(t => !t.agotado).map(t => t.precio);
    const precio = liberada ? "Entrada liberada" : urlExterna(evento.entrada) || evento.ventaEntradas ? "Venta vía " + (evento.ventaEntradas || "otra boletería")
      : disponibles.length ? "Desde " + pesos(Math.min(...disponibles)) : evento.tramos?.length ? "Agotada" : "Entradas por anunciar";
    const talon = nodo("span", "afiche-venta-talon");
    talon.append(nodo("b", "afiche-venta-titulo", evento.titulo),
      nodo("span", "", cuando), nodo("span", "", donde),
      nodo("span", "afiche-venta-precio", precio), nodo("span", "afiche-venta-boton", liberada ? "Ver la ficha →" : "Comprar entradas ↗"));
    if (!liberada) talon.append(nodo("span", "solo-lector", "(se abre en otra pestaña)"));
    boton.append(talon);
    fila.append(boton);
  });
});
