// Sección Artistas: lista (artistas.html) y ficha de cada artista (artista.html).
// Todo nombre que aparece en el archivo tiene ficha; data/artistas.json suma ciudad, redes, discografía y descripción.

const fichaArtistaURL = id => "artista.html?id=" + encodeURIComponent(id);
const esMusical = a => a.tipo === "musical" || (a.tocatas.length > 0 && a.tipo !== "visual");
const esVisual = a => a.tipo === "visual" || a.afiches.length > 0 || a.fotos.length > 0;
const plural = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);

function resumenArtista(artista, comoVisual) {
  if (comoVisual) {
    return [artista.afiches.length && plural(artista.afiches.length, "afiche", "afiches"),
      artista.fotos.length && plural(artista.fotos.length, "registro fotográfico", "registros fotográficos")].filter(Boolean).join(" · ");
  }
  return artista.tocatas.length ? plural(artista.tocatas.length, "tocata", "tocatas") : "";
}

function tarjetaArtista(artista, comoVisual) {
  const item = nodo("li", "tarjeta-artista");
  const a = enlace("", fichaArtistaURL(artista.id));
  a.append(nodo("strong", "", artista.nombre));
  const datos = [artista.ciudad, resumenArtista(artista, comoVisual)].filter(Boolean).join(" · ");
  if (datos) a.append(nodo("span", "datos-artista", datos));
  item.append(a);
  return item;
}

function iniciarListaArtistas(artistas) {
  const listaMusicales = document.getElementById("lista-musicales");
  if (!listaMusicales) return;
  const listaVisuales = document.getElementById("lista-visuales");
  const filtros = document.getElementById("filtros-artistas");
  const { consulta, orden } = filtros.elements;
  const params = new URLSearchParams(location.search);
  consulta.value = params.get("q") || "";
  if (params.get("orden") === "tocatas") orden.value = "tocatas";

  function pintar() {
    const texto = normalizar(consulta.value);
    const coincide = a => normalizar([a.nombre, ...a.alias, a.ciudad].join(" ")).includes(texto);
    const ordenar = (lista, cuenta) => lista.sort((a, b) =>
      orden.value === "tocatas" ? cuenta(b) - cuenta(a) || a.nombre.localeCompare(b.nombre, "es") : a.nombre.localeCompare(b.nombre, "es"));
    const musicales = ordenar(artistas.filter(a => esMusical(a) && coincide(a)), a => a.tocatas.length);
    const visuales = ordenar(artistas.filter(a => esVisual(a) && coincide(a)), a => a.afiches.length + a.fotos.length);
    listaMusicales.replaceChildren(...musicales.map(a => tarjetaArtista(a, false)));
    listaVisuales.replaceChildren(...visuales.map(a => tarjetaArtista(a, true)));
    document.getElementById("cuenta-musicales").textContent = plural(musicales.length, "artista musical", "artistas musicales");
    document.getElementById("cuenta-visuales").textContent = plural(visuales.length, "artista visual", "artistas visuales");
    const cambios = new URLSearchParams();
    if (consulta.value) cambios.set("q", consulta.value);
    if (orden.value !== "alfa") cambios.set("orden", orden.value);
    if (/^https?:$/.test(location.protocol)) history.replaceState(null, "", location.pathname + (cambios.size ? "?" + cambios : ""));
  }
  filtros.addEventListener("input", pintar);
  filtros.addEventListener("submit", e => { e.preventDefault(); pintar(); });
  filtros.addEventListener("reset", () => setTimeout(pintar));
  pintar();
}

// Fila de tocata con su afiche en miniatura, enlazada a la ficha.
function filaTocata(tocata, detalle) {
  const item = nodo("li", "fila-tocata-artista");
  const a = enlace("", fichaURL(tocata.id));
  const marco = nodo("span", "mini-tocata");
  if (tocata.afiche) {
    const img = imagen(tocata.mini || tocata.afiche, "");
    img.loading = "lazy";
    marco.append(img);
  } else {
    marco.append(aficheTipografico(tocata));
  }
  const texto = nodo("span", "texto-tocata");
  texto.append(nodo("strong", "", tocata.titulo),
    nodo("span", "", [fechaCL(tocata.fecha), [tocata.sala, tocata.ciudad].filter(Boolean).join(", ")].join(" · ")));
  if (detalle) texto.append(nodo("small", "", detalle));
  a.append(marco, texto);
  item.append(a);
  return item;
}

function bloqueTocatas(titulo, tocatas, detalle) {
  const caja = document.createDocumentFragment();
  if (!tocatas.length) return caja;
  const lista = nodo("ul", "tocatas-artista");
  tocatas.forEach(t => lista.append(filaTocata(t, detalle?.(t))));
  caja.append(nodo("h2", "", titulo), lista);
  return caja;
}

function iniciarFichaArtista(artistas) {
  const ficha = document.getElementById("ficha-artista");
  if (!ficha) return;
  const id = new URLSearchParams(location.search).get("id");
  const artista = artistas.find(a => a.id === id);
  if (!artista) {
    ficha.replaceChildren(nodo("h1", "", "No encontramos a este artista"),
      nodo("p", "", "Puede que el enlace esté incompleto."), enlace("Ver todos los artistas", "artistas.html", "boton rojo"));
    return;
  }
  document.title = artista.nombre + " — Artistas — Basura Moderna";
  const visual = esVisual(artista), musical = esMusical(artista);

  const cabeza = nodo("header", "cabeza-artista");
  cabeza.append(nodo("p", "rotulo-artista", [musical && "Artista musical", visual && "Artista visual"].filter(Boolean).join(" · ")),
    nodo("h1", "", artista.nombre));
  if (artista.alias.length) cabeza.append(nodo("p", "alias-artista", "También como " + artista.alias.join(", ")));

  const datos = nodo("dl", "datos");
  const fila = (rotulo, valor) => {
    if (!valor) return;
    const dd = nodo("dd");
    dd.append(valor);
    datos.append(nodo("dt", "", rotulo), dd);
  };
  fila("Procedencia", artista.ciudad);
  const todas = [...new Set([...artista.tocatas, ...artista.afiches, ...artista.fotos])].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (todas.length) fila("En el archivo", "Desde " + fechaCL(todas[0].fecha, { month: "long", year: "numeric" }));
  if (musical) fila("Tocatas", String(artista.tocatas.length));
  if (artista.afiches.length) fila("Afiches", String(artista.afiches.length));
  const redes = (artista.redes || []).filter(r => r && urlExterna(r.url));
  if (redes.length) {
    const caja = document.createDocumentFragment();
    redes.forEach((r, i) => { if (i) caja.append(" · "); caja.append(externo(r.red || "Perfil", r.url)); });
    fila("Redes", caja);
  }

  const cuerpo = nodo("div", "cuerpo-artista");
  cuerpo.append(datos);
  if (artista.descripcion) cuerpo.append(nodo("h2", "", "Sobre " + artista.nombre), parrafoConCorchetes(artista.descripcion, "descripcion-artista"));
  const discos = (artista.discografia || []).filter(d => d && d.titulo);
  if (discos.length) {
    const lista = nodo("ul", "discografia");
    for (const disco of discos) {
      const item = nodo("li");
      const titulo = disco.titulo + (disco.anio ? " (" + disco.anio + ")" : "");
      item.append(urlExterna(disco.url) ? externo(titulo, disco.url) : titulo);
      lista.append(item);
    }
    cuerpo.append(nodo("h2", "", "Discografía"), lista);
  }
  if (!artista.descripcion && !artista.ciudad && !redes.length && !discos.length) {
    cuerpo.append(nodo("p", "ficha-en-obra", "Ficha en construcción: pronto sumaremos procedencia, redes y discografía."));
  }
  cuerpo.append(
    bloqueTocatas(visual && !musical ? "Tocatas donde ha participado" : "Tocatas en el archivo", artista.tocatas),
    bloqueTocatas("Afiches que ha realizado", artista.afiches),
    bloqueTocatas("Registro fotográfico", artista.fotos, t => plural((t.fotos || []).filter(f => normalizar(f.autor) === normalizar(artista.nombre)).length, "foto", "fotos")));
  ficha.classList.add("desc-evento");
  ficha.replaceChildren(cabeza, cuerpo);
}

window.datosListos.then(datos => {
  iniciarListaArtistas(datos.artistas);
  iniciarFichaArtista(datos.artistas);
});
