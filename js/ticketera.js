// Ticketera (12.3): construcción inicial, sin cobro todavía.
// - A la venta: las próximas tocatas, cada una en un boleto como el de su ficha. Si vende en otra
//   boletería (ventaEntradas en data/tocatas.json, p. ej. «Portaltickets»), el botón lleva allá.
// - Comprar: formulario de muestra. No envía, no guarda y no cobra nada: solo arma la entrada de
//   muestra al lado, para ver cómo se verá. El pago con Flow y el envío del correo vienen después.

const pesos = n => "$" + Number(n).toLocaleString("es-CL");

function boletoDeVenta(evento) {
  const tonos = (window.datosTonos || {})[evento.afiche] || {};
  const tarjeta = nodo("article", "venta-tocata");
  for (const [variable, valor] of [["--acento", tonos.acento], ["--tinta-acento", tonos.tinta], ["--otro", tonos.otro], ["--tinta-otro", tonos.tintaOtro]]) {
    if (valor) tarjeta.style.setProperty(variable, valor);  // los tonos del afiche, como en su ficha
  }
  const miniatura = nodo("div", "venta-afiche");
  if (evento.afiche) {
    const img = imagen(evento.mini || evento.afiche, evento.alt || "");
    img.loading = "lazy";
    miniatura.append(img);
  } else miniatura.append(aficheTipografico(evento));
  const cuerpo = nodo("div", "venta-cuerpo");
  const codigo = codigoFicha("tocatas", evento.id);
  if (codigo) cuerpo.append(nodo("p", "codigo-ficha", codigo));
  cuerpo.append(enlace(evento.titulo, fichaURL(evento.id), "venta-titulo"));
  if (evento.bandas?.length) cuerpo.append(nodo("p", "venta-bandas", evento.bandas.join(" ✶ ")));
  const boleto = nodo("div", "boleto-tocata");
  const datos = nodo("dl", "datos");
  for (const [clave, icono, valor] of [
    ["Fecha", "calendario", fechaCL(evento.fecha)],
    ["Hora", "reloj", evento.hora ? evento.hora + " h" : "Por anunciar"],
    ["Lugar", "pin", [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(" · ")],
    ["Venta", "boleto", evento.ventaEntradas || "Basura Moderna (pronto)"]
  ]) {
    const fila = nodo("div", "dato-boleto");
    const dt = nodo("dt");
    dt.innerHTML = iconoCromo(icono);
    dt.append(nodo("span", "", clave));
    fila.append(dt, nodo("dd", "", valor));
    datos.append(fila);
  }
  const talon = nodo("div", "talon-boleto");
  talon.setAttribute("aria-hidden", "true");
  talon.append(nodo("span", "", "ENTRADA"), nodo("span", "talon-codigo", codigo || "BM"), nodo("span", "", evento.fecha.split("-").reverse().join("·")));
  boleto.append(datos, talon);
  const acciones = nodo("div", "venta-acciones");
  if (urlExterna(evento.entrada)) {
    const ir = externo("Comprar" + (evento.ventaEntradas ? " en " + evento.ventaEntradas : ""), evento.entrada, "boton rojo");
    ir.setAttribute("aria-label", "Comprar entradas para " + evento.titulo + (evento.ventaEntradas ? " en " + evento.ventaEntradas : "") + " (se abre en otra pestaña)");
    acciones.append(ir);
  } else {
    const espera = nodo("span", "boton rojo deshabilitado", evento.ventaEntradas ? "Entradas vía " + evento.ventaEntradas : "Entradas por anunciar");
    espera.setAttribute("aria-disabled", "true");
    acciones.append(espera);
  }
  const probar = nodo("a", "boton boton-secundario", "Probar la compra");
  probar.href = "#comprar";
  probar.addEventListener("click", () => {
    const selector = document.getElementById("compra-tocata");
    selector.value = evento.id;
    selector.dispatchEvent(new Event("change"));
  });
  acciones.append(probar);
  cuerpo.append(boleto);
  if (evento.tramos?.length) {
    const tramos = nodo("ul", "tramos-venta");
    for (const t of evento.tramos) {
      const li = nodo("li", t.agotado ? "agotado" : "");
      li.append(nodo("span", "", t.nombre), nodo("b", "", pesos(t.precio)));
      if (t.agotado) li.append(nodo("em", "", "Agotada"));
      tramos.append(li);
    }
    cuerpo.append(tramos);
  }
  cuerpo.append(acciones);
  tarjeta.append(miniatura, cuerpo);
  return tarjeta;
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

function montarCompra(proximas) {
  const form = document.getElementById("form-compra");
  const selector = document.getElementById("compra-tocata");
  const tipo = document.getElementById("compra-tipo");
  const cantidad = document.getElementById("compra-cantidad");
  const nombre = document.getElementById("compra-nombre");
  const correo = document.getElementById("compra-correo");
  const total = document.getElementById("compra-total");
  const muestra = document.getElementById("entrada-muestra");
  if (!form) return;
  if (!proximas.length) {
    form.replaceChildren(nodo("p", "ticket-vacio", "No hay tocatas a la venta por ahora."));
    return;
  }
  for (const t of proximas) selector.add(new Option(t.titulo + " · " + fechaCL(t.fecha), t.id));
  form.addEventListener("submit", e => e.preventDefault());  // modo prueba: nunca se envía
  // Los tipos de entrada de la tocata elegida; las agotadas se ven pero no se pueden elegir
  const llenarTipos = () => {
    const t = proximas.find(x => x.id === selector.value) || proximas[0];
    tipo.replaceChildren();
    for (const [i, tramo] of (t.tramos || []).entries()) {
      const opcion = new Option(tramo.nombre + " · " + pesos(tramo.precio) + (tramo.agotado ? " (agotada)" : ""), i);
      opcion.disabled = !!tramo.agotado;
      tipo.add(opcion);
    }
    if (!tipo.options.length) tipo.add(new Option("Por anunciar", ""));
    tipo.selectedIndex = Math.max(0, [...tipo.options].findIndex(o => !o.disabled));
  };
  let pintadas = 0;
  const pintar = () => {
    const t = proximas.find(x => x.id === selector.value) || proximas[0];
    const n = Math.min(6, Math.max(1, parseInt(cantidad.value, 10) || 1));
    const tramo = t.tramos?.[tipo.value];
    total.textContent = tramo && !tramo.agotado ? "Total: " + pesos(tramo.precio * n) : "Total: precio por anunciar";
    const serie = String(Math.abs([...(correo.value + nombre.value + t.id)].reduce((s, c) => (s * 33 + c.charCodeAt(0)) | 0, 5381)) % 9999 + 1).padStart(4, "0");
    const crudo = (window.datosCodigos?.tocatas?.[t.id]?.codigo || "BMT000") + "." + serie + "." + (tramo ? tipo.value : 0);
    const turno = ++pintadas;  // si se escribe rápido, solo dibuja la última
    firmarMuestra("BM0." + crudo).catch(() => "").then(qr => {
      if (turno !== pintadas) return;
      const entrada = entradaAntigua({ evento: t, tramo, serie, nombre: nombre.value.trim(), qr, muestra: true });
      muestra.replaceChildren(nodo("p", "entrada-rotulo", "Así se verá tu entrada" + (n > 1 ? " (y " + (n - 1) + " más, cada una con su número)" : "") + ":"), entrada);
    });
  };
  for (const campo of [cantidad, nombre, correo]) campo.addEventListener("input", pintar);
  tipo.addEventListener("change", pintar);
  selector.addEventListener("change", () => { llenarTipos(); pintar(); });
  llenarTipos();
  pintar();
}

window.datosListos.then(({ tocatas }) => {
  const hoy = hoyEnChile();
  const proximas = (tocatas || []).filter(t => t.fecha >= hoy && t.visibleCartelera !== false).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const lista = document.getElementById("lista-venta");
  if (proximas.length) proximas.forEach(t => lista.append(boletoDeVenta(t)));
  else lista.append(nodo("p", "ticket-vacio", "Próxima fecha por anunciar."));
  montarCompra(proximas);
});
