// Publicaciones (11.3, rehecha en 13.7): arriba, el estante con el lomo de cada publicación; al elegir
// una, abajo a la izquierda queda la fotocopiadora (el vidrio con la página, la luz del escáner que la
// recorre al cambiar, la pantallita verde con el número y la hoja de contacto con todas las páginas) y
// a la derecha la ventana de propiedades del archivo, con sus datos.
// Editorial Laucha (11.3): Publicaciones (el estante y la fotocopiadora), Habla Basura,
// Haz tu fanzine (js/fanzine.js) y Tipografías. Las publicaciones reales aparecen cuando
// data/editorial.json tenga "mostrar": true; mientras, rotan los fanzines de ejemplo.
function montarPublicacion(obra, codigo) {
  const item = nodo("article", "publicacion");
  const paginas = obra.paginas || [];
  const maquina = nodo("div", "lector fotocopiadora");
  maquina.setAttribute("role", "region");
  maquina.setAttribute("aria-label", "Hojear " + obra.titulo);
  const atril = nodo("div", "atril");
  const folio = nodo("div", "folio");
  const luz = nodo("span", "luz-escaner");
  luz.setAttribute("aria-hidden", "true");
  atril.append(folio, luz);
  const panel = nodo("div", "panel-copiadora");
  const anterior = nodo("button", "tecla-copiadora", "◀");
  const siguiente = nodo("button", "tecla-copiadora", "▶");
  anterior.type = siguiente.type = "button";
  anterior.dataset.sonidoPropio = siguiente.dataset.sonidoPropio = "";  // la luz de la copiadora ya suena
  anterior.setAttribute("aria-label", "Página anterior");
  siguiente.setAttribute("aria-label", "Página siguiente");
  const pantalla = nodo("span", "pantalla-lcd");
  pantalla.setAttribute("role", "status");
  panel.append(anterior, pantalla, siguiente);
  const contacto = nodo("div", "hoja-contacto");
  contacto.setAttribute("role", "group");
  contacto.setAttribute("aria-label", "Todas las páginas");
  const pie = nodo("p", "folio-pie");
  let numero = 0;
  const vistas = new Set();  // logro SACRILEGIO (js/ps2.js): hojear todas las páginas
  function pagina(indice, conLuz = true) {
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
    pantalla.textContent = "PÁG " + String(numero + 1).padStart(2, "0") + "/" + String(paginas.length).padStart(2, "0");
    pantalla.setAttribute("aria-label", "Página " + (numero + 1) + " de " + paginas.length + ". " + (contenido.titulo || ""));
    anterior.disabled = numero === 0;
    siguiente.disabled = numero === paginas.length - 1;
    contacto.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === numero)));
    if (conLuz && !movimientoReducido.matches) {
      atril.classList.remove("escaneando");
      void atril.offsetWidth;  // reinicia la pasada de luz
      atril.classList.add("escaneando");
      window.sonidoEfecto?.("blip", { volumen: .25, velocidad: .8 });
    }
  }
  if (paginas.length) {
    paginas.forEach((p, i) => {
      const b = nodo("button", "miniatura-pagina");
      b.type = "button";
      b.setAttribute("aria-label", "Página " + (i + 1));
      // 14.2: la hoja de contacto usa la miniatura de cada afiche (antes bajaba el original, de 1 a 2 MB, para 50 px)
      const mini = imagen(String(p.imagen).replace(/(assets\/afiches\/[^/]+?)(?<!-mini|-medio)\.webp$/, "$1-mini.webp"), "");
      mini.loading = "lazy";
      b.append(mini, nodo("span", "", String(i + 1)));
      b.addEventListener("click", () => pagina(i));
      contacto.append(b);
    });
    anterior.addEventListener("click", () => pagina(numero - 1));
    siguiente.addEventListener("click", () => pagina(numero + 1));
    maquina.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      pagina(numero + (e.key === "ArrowRight" ? 1 : -1));
    });
    maquina.append(atril, panel, contacto, pie);
    item.append(maquina);
    pagina(0, false);
  }
  // Propiedades del archivo: solo datos reales de la publicación
  const props = nodo("div", "publicacion-info propiedades");
  const barra = nodo("div", "propiedades-barra", "Propiedades de " + slugArtista(obra.titulo) + ".zine");
  barra.setAttribute("aria-hidden", "true");
  const cuerpo = nodo("div", "propiedades-cuerpo");
  const datos = nodo("dl", "propiedades-datos");
  const fila = (dt, dd) => { if (dd) datos.append(nodo("dt", "", dt), nodo("dd", "", dd)); };
  fila("Código", codigo);
  fila("Tipo", obra.tipo);
  fila("Páginas", paginas.length ? String(paginas.length) : "");
  fila("Estado", obra.disponibilidad);
  cuerpo.append(nodo("p", "sello-info", obra.tipo || ""), nodo("h3", "", obra.titulo), datos);
  if (obra.nota) cuerpo.append(nodo("p", "propiedades-nota", obra.nota));
  if (obra.video) {
    const video = nodo("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.src = ruta(obra.video);
    video.setAttribute("aria-label", "Video de " + obra.titulo);
    cuerpo.append(video);
  }
  props.append(barra, cuerpo);
  item.append(props);
  return item;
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

// El estante: un lomo por publicación, con su código, título y tipo. El elegido sale hacia adelante.
function montarEstante(obras) {
  const caja = document.getElementById("estante");
  if (!caja || !obras.length) return;
  const lomos = nodo("div", "lomos");
  lomos.setAttribute("role", "group");
  lomos.setAttribute("aria-label", "Elegir publicación");
  const escenario = nodo("div", "escenario-publicacion");
  escenario.setAttribute("aria-live", "polite");
  // 13.9: cada publicación trae su código (data/editorial.json, campo «codigo»), así no cambia si se reordenan;
  // sin él, el número de orden, como antes
  const codigo = i => obras[i].codigo || "LAU-" + String(i + 1).padStart(3, "0");
  const mostrar = i => {
    escenario.replaceChildren(montarPublicacion(obras[i], codigo(i)));
    contarHecho("publicaciones", codigo(i));
    lomos.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  };
  obras.forEach((obra, i) => {
    const lomo = nodo("button", "lomo");
    lomo.type = "button";
    lomo.style.setProperty("--giro", ((i * 7) % 5 - 2) * .6 + "deg");
    lomo.append(nodo("span", "lomo-codigo", codigo(i)), nodo("span", "lomo-titulo", obra.titulo), nodo("span", "lomo-tipo", obra.tipo || "Publicación"));
    lomo.addEventListener("click", () => mostrar(i));
    lomos.append(lomo);
  });
  if (obras.length > 1) caja.append(lomos);
  caja.append(escenario);
  mostrar(0);
}

// Tipografías (11.3): una caja por fuente, con su nombre escrito en ella y el botón de descarga a la
// derecha (12.10). Lo que se escribe en la barra de arriba reemplaza los nombres. Cada fuente se carga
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
    pie.append([tipo.nombre, tipo.version].filter(Boolean).join(" ") + " · por ");
    pie.append(autor ? enlace(tipo.autor, fichaArtistaURL(autor.id)) : (tipo.autor || "Basura Moderna"));
    if (tipo.faltan) {
      const obra = nodo("span", "en-obra-tipo", "EN OBRA");
      obra.title = "Todavía le faltan: " + [...tipo.faltan].join(" ");
      pie.append(obra);
    }
    // 13.8: hoja de muestra de fundidora: un «Aa» grande al costado y el abecedario debajo, sin las letras que le faltan
    const faltan = new Set(tipo.faltan || "");
    const minusculas = ![..."abcdefghijklmnopqrstuvwxyz"].some(c => faltan.has(c));
    const glifo = nodo("span", "glifo-tipo", minusculas ? "Aa" : "AA");
    const abecedario = nodo("p", "abecedario-tipo", [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ 0123456789 ¡!¿?"].filter(c => !faltan.has(c)).join(""));
    glifo.setAttribute("aria-hidden", "true");
    abecedario.setAttribute("aria-hidden", "true");
    glifo.style.fontFamily = abecedario.style.fontFamily = muestra.style.fontFamily;
    cuerpo.append(muestra, abecedario, pie);
    item.append(glifo, cuerpo, bajar);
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
