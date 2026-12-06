// Editorial Laucha. Mientras data/editorial.json tenga "mostrar": false, la página queda «en obra».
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
  function pagina(indice) {
    numero = Math.max(0, Math.min(paginas.length - 1, indice));
    const contenido = paginas[numero];
    folio.className = "folio " + (contenido.portada ? "cubierta" : "lamina");
    folio.replaceChildren();
    if (contenido.portada) folio.append(nodo("span", "folio-info", "Editorial Laucha"), nodo("strong", "", contenido.titulo));
    folio.append(imagen(contenido.imagen, contenido.alt));
    if (contenido.portada) folio.append(nodo("span", "folio-info", "Fanzine"));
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

window.datosListos.then(({ editorial }) => {
  if (!editorial.mostrar) return;
  const estante = document.getElementById("publicaciones");
  document.querySelector(".en-obra")?.remove();
  estante.hidden = false;
  (editorial.publicaciones || []).forEach(obra => estante.append(montarPublicacion(obra)));
});
