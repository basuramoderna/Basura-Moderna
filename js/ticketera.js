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

// Un «QR» de muestra: tres esquinas de QR y cuadritos sacados del código. No se puede escanear.
function qrDeMuestra(lienzo, texto) {
  const n = 25, px = lienzo.width / n, g = lienzo.getContext("2d");
  let semilla = [...texto].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const azar = () => ((semilla = (semilla * 1103515245 + 12345) >>> 0) >>> 16) & 1;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, lienzo.width, lienzo.height);
  g.fillStyle = "#111";
  const esquina = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!esquina(x, y) && azar()) g.fillRect(x * px, y * px, px, px);
  for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.fillRect(ox * px, oy * px, 7 * px, 7 * px);
    g.fillStyle = "#fff"; g.fillRect((ox + 1) * px, (oy + 1) * px, 5 * px, 5 * px);
    g.fillStyle = "#111"; g.fillRect((ox + 2) * px, (oy + 2) * px, 3 * px, 3 * px);
  }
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
  const pintar = () => {
    const t = proximas.find(x => x.id === selector.value) || proximas[0];
    const n = Math.min(6, Math.max(1, parseInt(cantidad.value, 10) || 1));
    const tramo = t.tramos?.[tipo.value];
    total.textContent = tramo && !tramo.agotado ? "Total: " + pesos(tramo.precio * n) : "Total: precio por anunciar";
    const codigo = (codigoFicha("tocatas", t.id) || "BM").replace("#", "") + "-0001-" +
      Math.abs([...(correo.value + nombre.value + t.id)].reduce((s, c) => (s * 33 + c.charCodeAt(0)) | 0, 5381)).toString(36).slice(0, 4).toUpperCase().padStart(4, "0");
    const entrada = nodo("article", "entrada-papel");
    const cabeza = nodo("div", "entrada-cabeza");
    cabeza.append(nodo("span", "", "BASURA MODERNA"), nodo("span", "", "ENTRADA" + (n > 1 ? " 1 DE " + n : "")));
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = 200;
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", "Código QR de muestra, no válido");
    qrDeMuestra(lienzo, codigo);
    const datos = nodo("div", "entrada-datos");
    datos.append(
      nodo("h3", "", t.titulo),
      nodo("p", "", fechaCL(t.fecha) + (t.hora ? " · " + t.hora + " h" : "")),
      nodo("p", "", [t.sala, t.direccion, t.ciudad].filter(Boolean).join(" · ")),
      nodo("p", "", tramo ? tramo.nombre + " · " + pesos(tramo.precio) : "Tipo de entrada por anunciar"),
      nodo("p", "entrada-nombre", "A nombre de: " + (nombre.value.trim() || "—")),
      nodo("p", "entrada-codigo", codigo)
    );
    entrada.append(cabeza, lienzo, datos, nodo("p", "entrada-sello", "MUESTRA · NO VÁLIDA"));
    muestra.replaceChildren(nodo("p", "entrada-rotulo", "Así se verá tu entrada:"), entrada);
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
