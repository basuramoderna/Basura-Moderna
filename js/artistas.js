// Artistas: cartel dentro de Tocatas (colectivo.html#artistas) y ficha de cada artista (artista.html).
// Todo nombre que aparece en el archivo tiene ficha; data/artistas.json suma ciudad, redes, discografía y descripción.

const fichaArtistaURL = id => "artista.html?id=" + encodeURIComponent(id);
const esMusical = a => a.tipo === "musical" || (a.tocatas.length > 0 && a.tipo !== "visual");
const esVisual = a => a.tipo === "visual" || a.afiches.length > 0 || a.fotos.length > 0;

// Cartel de festival (sección «Artistas del circuito» en colectivo.html): un bloque por región de procedencia,
// con los nombres más grandes mientras más tocatas tienen. Los visuales van aparte, como créditos.
function nivelEnCartel(n) {
  return n >= 10 ? 1 : n >= 5 ? 2 : n >= 3 ? 3 : n === 2 ? 4 : 5;
}

function iniciarCartel(artistas) {
  const cartel = document.getElementById("cartel-musicales");
  if (!cartel) return;
  const buscador = document.getElementById("buscar-cartel");
  const consulta = buscador.elements.consulta;
  const nombre = (a, extra) => {
    const enlaceArtista = enlace(a.nombre, fichaArtistaURL(a.id), "nombre-cartel");
    enlaceArtista.dataset.busqueda = normalizar([a.nombre, ...a.alias, a.ciudad, a.region].join(" "));
    if (extra) enlaceArtista.title = extra;
    return enlaceArtista;
  };

  // Bloques por región de procedencia; dentro de cada bloque, el nombre crece con las tocatas.
  // La región de Valparaíso primero; después el resto de norte a sur y, al final, fuera de Chile.
  const ORDEN_REGIONES = ["Región de Valparaíso", "Región Metropolitana", "Región de Arica y Parinacota", "Región de Tarapacá", "Región de Antofagasta", "Región de Atacama", "Región de Coquimbo", "Región de O'Higgins", "Región del Maule", "Región de Ñuble", "Región del Biobío", "Región de La Araucanía", "Región de Los Ríos", "Región de Los Lagos", "Región de Aysén", "Región de Magallanes", "Fuera de Chile"];
  const SIN_REGION = "Procedencia por confirmar";
  const musicales = artistas.filter(a => esMusical(a) && a.tocatas.length).sort((a, b) => b.tocatas.length - a.tocatas.length || a.nombre.localeCompare(b.nombre, "es"));
  const visuales = artistas.filter(a => a.afiches.length || a.fotos.length)
    .sort((a, b) => (b.afiches.length + b.fotos.length) - (a.afiches.length + a.fotos.length) || a.nombre.localeCompare(b.nombre, "es"));
  const porRegion = new Map();
  const bloqueDe = region => {
    if (!porRegion.has(region)) porRegion.set(region, { musicales: [], visuales: [] });
    return porRegion.get(region);
  };
  musicales.forEach(a => bloqueDe(a.region || SIN_REGION).musicales.push(a));
  visuales.forEach(a => bloqueDe(a.region || SIN_REGION).visuales.push(a));
  const detalleVisual = a => [a.afiches.length && plural(a.afiches.length, "afiche", "afiches"), a.fotos.length && "fotos en " + plural(a.fotos.length, "tocata", "tocatas")].filter(Boolean).join(" · ");
  const posicion = r => r === SIN_REGION ? 999 : (ORDEN_REGIONES.indexOf(r) + 1 || 900);
  const regiones = [...porRegion.keys()].sort((a, b) => posicion(a) - posicion(b) || a.localeCompare(b, "es"));
  for (const region of regiones) {
    const { musicales: musicos, visuales: graficos } = porRegion.get(region);
    const bloque = nodo("div", "bloque-region" + (region === SIN_REGION ? " sin-region" : ""));
    const titulo = nodo("h3", "titulo-region");
    titulo.append(nodo("span", "", region), nodo("small", "cuantos-region", String(musicos.length + graficos.length)));
    titulo.lastChild.title = plural(musicos.length + graficos.length, "artista", "artistas");
    bloque.append(titulo);
    if (musicos.length) {
      const renglon = nodo("p", "renglon-cartel");
      musicos.forEach((a, i) => {
        if (i) renglon.append(nodo("span", "separador-cartel", " ✶ "));
        const n = nombre(a, plural(a.tocatas.length, "tocata", "tocatas"));
        n.classList.add("nivel-" + nivelEnCartel(a.tocatas.length));
        renglon.append(n);
      });
      bloque.append(renglon);
    }
    // Afichistas y fotógrafxs de la misma región, como créditos al pie del bloque.
    if (graficos.length) {
      const creditosRegion = nodo("p", "creditos-region");
      creditosRegion.append(nodo("span", "rotulo-creditos", "Afiches y fotos: "));
      graficos.forEach((a, i) => {
        if (i) creditosRegion.append(nodo("span", "separador-cartel", " · "));
        creditosRegion.append(nombre(a, detalleVisual(a)));
      });
      bloque.append(creditosRegion);
    }
    cartel.append(bloque);
  }

  const todos = [...document.querySelectorAll("#artistas .nombre-cartel")];
  const cuenta = document.getElementById("cuenta-cartel");
  const filtrar = () => {
    const texto = normalizar(consulta.value);
    let visibles = 0;
    for (const n of todos) {
      const coincide = !texto || n.dataset.busqueda.includes(texto);
      n.classList.toggle("apagado", !coincide);
      if (coincide) visibles++;
    }
    cuenta.textContent = texto ? plural(visibles, "coincidencia", "coincidencias")
      : plural(musicales.length, "artista musical", "artistas musicales") + " · " + plural(visuales.length, "artista visual", "artistas visuales");
  };
  // Desde el buscador del sitio: colectivo.html?artista=flores#artistas llega con el cartel filtrado.
  const pedido = new URLSearchParams(location.search).get("artista");
  if (pedido) consulta.value = pedido;
  buscador.addEventListener("input", filtrar);
  buscador.addEventListener("reset", () => setTimeout(filtrar));
  buscador.addEventListener("submit", e => {
    e.preventDefault();
    const primero = todos.find(n => !n.classList.contains("apagado"));
    if (consulta.value && primero) location.href = primero.href;
  });
  filtrar();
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

// Columna derecha de la ficha (computador): mosaico con los afiches de sus tocatas, como una pared.
function muroDeAfiches(artista) {
  const columna = nodo("aside", "muro-artista");
  columna.setAttribute("aria-label", "Afiches de " + artista.nombre);
  const vistas = new Set();
  for (const t of [...artista.tocatas, ...artista.afiches, ...artista.fotos]) {
    if (!t.afiche || vistas.has(t.id) || vistas.size >= 12) continue;
    vistas.add(t.id);
    const a = enlace("", fichaURL(t.id), "muro-afiche");
    a.setAttribute("aria-label", t.titulo + ", " + fechaCL(t.fecha));
    const img = imagen(t.mini || t.afiche, "");
    img.loading = "lazy";
    a.append(img);
    a.style.setProperty("--giro", ((vistas.size * 37) % 9 - 4) + "deg");
    columna.append(a);
  }
  return columna;
}

function iniciarFichaArtista(artistas) {
  const ficha = document.getElementById("ficha-artista");
  if (!ficha) return;
  const id = new URLSearchParams(location.search).get("id");
  const artista = artistas.find(a => a.id === id);
  if (!artista) {
    document.getElementById("volver-artistas")?.remove();
    document.title = "Artista no encontrado — Basura Moderna";
    ficha.replaceChildren(dialogoNoEncontrado({
      archivo: "artistas.exe",
      titulo: "No se puede encontrar esta ficha.",
      texto: "Puede que el enlace esté incompleto o que el nombre se escriba distinto en los carteles.",
      acciones: [["Buscar en el cartel", "colectivo.html#artistas", "principal"], ["Cerrar", "index.html", "secundario"]]
    }));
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
  fila("Procedencia", [artista.ciudad, artista.region].filter(Boolean).join(", "));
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
  // Ficha en obra: nombra solo lo que falta (los visuales no llevan discografía).
  const faltan = [
    !artista.ciudad && !artista.region && "procedencia",
    !redes.length && "redes",
    musical && !discos.length && "discografía",
    !artista.descripcion && "descripción"
  ].filter(Boolean);
  if (faltan.length) cuerpo.append(nodo("p", "ficha-en-obra", "FICHA EN OBRA — faltan: " + faltan.join(" · ")));
  const acciones = nodo("div", "acciones-ficha");
  acciones.append(botonCompartir({ ...artista, titulo: artista.nombre }, {
    url: new URL("t/artista-" + encodeURIComponent(artista.id) + ".html", location.href.replace(/[^/]*$/, "")).href,
    texto: artista.nombre + " en el archivo de Basura Moderna"
  }));
  cabeza.append(acciones);
  cuerpo.append(
    bloqueTocatas(visual && !musical ? "Tocatas donde ha participado" : "Tocatas en el archivo", artista.tocatas),
    bloqueTocatas("Afiches que ha realizado", artista.afiches),
    bloqueTocatas("Registro fotográfico", artista.fotos, t => plural((t.fotos || []).filter(f => normalizar(f.autor) === normalizar(artista.nombre)).length, "foto", "fotos")));
  ficha.classList.add("desc-evento");
  ficha.replaceChildren(cabeza, cuerpo, muroDeAfiches(artista));
}

window.datosListos.then(datos => {
  iniciarCartel(datos.artistas);
  iniciarFichaArtista(datos.artistas);
});
