// Editorial Laucha: sobre Laucha, fanzine de ejemplo, Habla Basura y (en js/fanzine.js) Haz tu fanzine.
// El catálogo de publicaciones reales aparece cuando data/editorial.json tenga "mostrar": true.
function montarPublicacion(obra) {
  const item = nodo("article", "publicacion");
  const lector = nodo("div", "lector");
  lector.setAttribute("role", "region");
  lector.setAttribute("aria-label", "Hojear " + obra.titulo);
  const atril = nodo("div", "atril");
  const folio = nodo("div", "folio");
  const mandos = nodo("div", "mandos-folio");
  const pie = nodo("p", "folio-pie");
  const anterior = nodo("button", "accion-peq", "Anterior");
  const siguiente = nodo("button", "accion-peq", "Siguiente");
  anterior.type = siguiente.type = "button";
  const contador = nodo("span", "pagina-contador");
  contador.setAttribute("role", "status");
  const paginas = obra.paginas || [];
  let numero = 0;
  const vistas = new Set();  // logro SACRILEGIO (js/ps2.js): hojear todas las páginas
  function pagina(indice) {
    numero = Math.max(0, Math.min(paginas.length - 1, indice));
    vistas.add(numero);
    if (paginas.length > 1 && vistas.size === paginas.length) document.dispatchEvent(new CustomEvent("bm:hojeado"));
    const contenido = paginas[numero];
    folio.className = "folio " + (contenido.contraportada ? "cubierta contraportada" : contenido.portada ? "cubierta" : "lamina");
    folio.replaceChildren();
    if (contenido.contraportada) {
      folio.append(nodo("span", "folio-info", "Editorial Laucha"), imagen(contenido.imagen, contenido.alt), nodo("span", "folio-info", "Hecho en la V Región · Hazlo tú mismx"));
    } else {
      if (contenido.portada) folio.append(nodo("span", "folio-info", "Editorial Laucha"), nodo("strong", "", contenido.titulo));
      folio.append(imagen(contenido.imagen, contenido.alt));
      if (contenido.portada) folio.append(nodo("span", "folio-info", "Fanzine"));
    }
    pie.textContent = contenido.pie || "";
    contador.textContent = (numero + 1) + " / " + paginas.length;
    contador.setAttribute("aria-label", "Página " + (numero + 1) + " de " + paginas.length + ". " + contenido.titulo);
    anterior.disabled = numero === 0;
    siguiente.disabled = numero === paginas.length - 1;
  }
  if (paginas.length) {
    anterior.addEventListener("click", () => pagina(numero - 1));
    siguiente.addEventListener("click", () => pagina(numero + 1));
    lector.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      pagina(numero + (e.key === "ArrowRight" ? 1 : -1));
    });
    atril.append(folio);
    mandos.append(anterior, contador, siguiente);
    lector.append(atril, mandos, pie);
    item.append(lector);
    pagina(0);
  }
  const detalle = nodo("div", "publicacion-info");
  detalle.append(nodo("p", "sello-info", obra.tipo || ""), nodo("h3", "", obra.titulo), nodo("p", "", obra.nota || ""), nodo("p", "", obra.disponibilidad || ""));
  if (obra.video) {
    const video = nodo("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.src = ruta(obra.video);
    video.setAttribute("aria-label", "Video de " + obra.titulo);
    detalle.append(video);
  }
  item.append(detalle);
  return item;
}

// Sobre Laucha: la imagen grande va cambiando sola cada pocos segundos (se detiene con movimiento reducido).
function montarSobre(sobre) {
  const marco = document.getElementById("sobre-imagenes");
  const texto = document.getElementById("sobre-texto");
  if (!marco || !sobre) return;
  if (sobre.titulo) texto.append(nodo("h3", "", sobre.titulo));
  (sobre.parrafos || []).forEach(p => texto.append(parrafoConCorchetes(p)));
  const imagenes = (sobre.imagenes || []).filter(i => i && i.src);
  imagenes.forEach((img, i) => {
    const el = imagen(img.src, img.alt || "", i ? "" : "activa");
    if (i) el.loading = "lazy";
    marco.append(el);
  });
  if (imagenes.length < 2) return;
  let actual = 0;
  setInterval(() => {
    if (document.hidden || movimientoReducido.matches) return;
    const todas = marco.querySelectorAll("img");
    todas[actual].classList.remove("activa");
    actual = (actual + 1) % todas.length;
    todas[actual].classList.add("activa");
  }, 3200);
}

// Habla Basura: escritos de amigxs. Cada texto se despliega completo en la misma página.
function montarHablaBasura(habla) {
  const caja = document.getElementById("habla-contenido");
  if (!caja || !habla) return;
  const intro = nodo("div", "habla-intro");
  (habla.intro || []).forEach(p => intro.append(parrafoConCorchetes(p)));
  if (urlExterna(habla.formulario)) intro.append(externo("Manda tu texto", habla.formulario, "boton boton-secundario"));
  caja.append(intro);
  const textos = (habla.textos || []).filter(t => t && t.titulo);
  const lista = nodo("div", "habla-textos");
  if (!textos.length) {
    lista.append(nodo("p", "habla-vacio", "Todavía no llega ningún texto. El tuyo puede ser el primero."));
  }
  for (const escrito of textos) {
    const articulo = nodo("details", "escrito");
    const resumen = nodo("summary");
    resumen.append(nodo("strong", "", escrito.titulo),
      nodo("span", "firma-escrito", ["por " + (escrito.autor || "anónimx"), escrito.fecha && fechaCL(escrito.fecha)].filter(Boolean).join(" · ")));
    articulo.append(resumen);
    const cuerpo = nodo("div", "cuerpo-escrito");
    String(escrito.cuerpo || "").split(/\n\s*\n/).filter(Boolean).forEach(p => cuerpo.append(parrafoConCorchetes(p.trim())));
    articulo.append(cuerpo);
    lista.append(articulo);
  }
  caja.append(lista);
  // Mientras no abre (9.6): la caja se ve igual, pero sus textos salen en 0 y 1 y la cruzan las cintas
  if (habla.proximamente) {
    aBinario(caja);
    clausurar(caja.closest(".ventana"));
  }
}

window.datosListos.then(({ editorial }) => {
  montarSobre(editorial.sobre);
  const muestra = document.getElementById("fanzine-ejemplo");
  if (muestra && editorial.ejemplo) muestra.append(montarPublicacion(editorial.ejemplo));
  montarHablaBasura(editorial.hablaBasura);
  // Muestrario virtual (7.4): fanzines y libros. Mientras no haya publicaciones reales
  // (data/editorial.json → "mostrar": true y "publicaciones"), se ve el fanzine de ejemplo.
  const estante = document.getElementById("publicaciones");
  if (estante) {
    const obras = editorial.mostrar && editorial.publicaciones?.length ? editorial.publicaciones : (editorial.ejemplo ? [editorial.ejemplo] : []);
    obras.forEach(obra => estante.append(montarPublicacion(obra)));
  }
});
