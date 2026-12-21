// Editorial Laucha (11.3): Publicaciones (un fanzine a la vez, con flechas), Habla Basura,
// Haz tu fanzine (js/fanzine.js) y Tipografías. Las publicaciones reales aparecen cuando
// data/editorial.json tenga "mostrar": true; mientras, rotan los fanzines de ejemplo.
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

// Publicaciones (11.3): el fanzine hojeable arriba, su información abajo y flechas a los lados
// para pasar de una publicación a otra.
function montarEstante(obras) {
  const caja = document.getElementById("estante");
  if (!caja || !obras.length) return;
  const escenario = nodo("div", "escenario-publicacion");
  escenario.setAttribute("aria-live", "polite");
  let actual = 0;
  const mostrar = indice => {
    actual = (indice + obras.length) % obras.length;
    escenario.replaceChildren(montarPublicacion(obras[actual]));
    cuenta.textContent = (actual + 1) + " / " + obras.length;
  };
  const flecha = (paso, texto, simbolo) => {
    const boton = nodo("button", "flecha-publicacion flecha-" + (paso < 0 ? "anterior" : "siguiente"));
    boton.type = "button";
    boton.setAttribute("aria-label", texto);
    boton.innerHTML = '<span aria-hidden="true">' + simbolo + "</span>";
    boton.addEventListener("click", () => mostrar(actual + paso));
    return boton;
  };
  const cuenta = nodo("p", "cuenta-publicaciones");
  if (obras.length > 1) caja.append(flecha(-1, "Publicación anterior", "◀"), escenario, flecha(1, "Publicación siguiente", "▶"), cuenta);
  else caja.append(escenario);
  caja.classList.toggle("una-sola", obras.length < 2);
  mostrar(0);
}

// Tipografías (11.3): una caja por fuente, con su nombre escrito en ella y el botón de descarga a la
// izquierda. Lo que se escribe en la barra de arriba reemplaza los nombres. Cada fuente se carga
// recién cuando la sección está por verse.
function montarTipografias(tipos, buscarArtista) {
  const lista = document.getElementById("lista-tipografias");
  const entrada = document.getElementById("probar-texto");
  if (!lista) return;
  const listos = (tipos || []).filter(t => t && t.nombre && t.web && t.descarga);
  const muestras = [];
  listos.forEach((tipo, i) => {
    const familia = "Laucha Tipo " + (i + 1);
    const item = nodo("li", "caja-tipografia");
    const bajar = enlace("", ruta(tipo.descarga), "descargar-tipo");
    bajar.download = "";
    bajar.setAttribute("aria-label", "Descargar " + tipo.nombre + " (.zip" + (tipo.peso ? ", " + tipo.peso + " KB" : "") + ")");
    bajar.innerHTML = '<span class="flecha-descarga" aria-hidden="true">⬇</span>';
    bajar.append(nodo("span", "", "Descargar"), nodo("small", "", "ZIP" + (tipo.peso ? " · " + tipo.peso + " KB" : "")));
    const cuerpo = nodo("div", "cuerpo-tipografia");
    const muestra = nodo("p", "muestra-tipo", tipo.nombre);
    muestra.style.fontFamily = `"${familia}", var(--letra-texto)`;
    // Si le faltan las minúsculas, la muestra se escribe en mayúsculas
    if (/[a-z]/.test(tipo.faltan || "")) muestra.classList.add("solo-mayusculas");
    muestras.push({ muestra, tipo, familia });
    const pie = nodo("p", "pie-tipografia");
    const autor = tipo.autor ? buscarArtista(tipo.autor) : null;
    pie.append(tipo.nombre + " · por ");
    pie.append(autor ? enlace(tipo.autor, fichaArtistaURL(autor.id)) : (tipo.autor || "Basura Moderna"));
    pie.append(nodo("span", "licencia-tipo", "OFL 1.1"));
    if (tipo.faltan) {
      const obra = nodo("span", "en-obra-tipo", "EN OBRA");
      obra.title = "Todavía le faltan: " + [...tipo.faltan].join(" ");
      pie.append(obra);
    }
    cuerpo.append(muestra, pie);
    if (tipo.nota) cuerpo.append(nodo("p", "nota-tipografia", tipo.nota));
    item.append(bajar, cuerpo);
    lista.append(item);
  });
  entrada?.addEventListener("input", () => {
    const texto = entrada.value.trim();
    for (const { muestra, tipo } of muestras) muestra.textContent = texto || tipo.nombre;
  });
  let cargadas = false;
  const cargar = () => {
    if (cargadas) return;
    cargadas = true;
    for (const { tipo, familia } of muestras) {
      new FontFace(familia, `url("${new URL(ruta(tipo.web), document.baseURI).href}")`).load()
        .then(f => document.fonts.add(f)).catch(() => {});
    }
  };
  if ("IntersectionObserver" in window) {
    const ojo = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { cargar(); ojo.disconnect(); } }, { rootMargin: "600px" });
    ojo.observe(lista);
  } else cargar();
}

window.datosListos.then(({ editorial, artistaPorNombre }) => {
  montarSobre(editorial.sobre);
  const reales = editorial.mostrar && editorial.publicaciones?.length ? editorial.publicaciones : [];
  montarEstante(reales.length ? reales : (editorial.ejemplos || []));
  montarHablaBasura(editorial.hablaBasura);
  montarTipografias(editorial.tipografias, artistaPorNombre || (() => null));
  // Anclas de antes de la 11.3: «Lo más nuevo» y «Muestrario virtual» ahora son Publicaciones
  if (/^#(ejemplo|muestrario)$/.test(location.hash)) {
    history.replaceState(null, "", "#publicaciones");
    document.getElementById("publicaciones")?.scrollIntoView();
  }
});
