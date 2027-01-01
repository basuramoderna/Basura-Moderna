// Artistas: cartel dentro de Tocatas (tocatas/#artistas) y ficha de cada artista (artista).
// Todo nombre que aparece en el archivo tiene ficha; data/artistas.json suma ciudad, redes, discografía y descripción.

const esMusical = a => a.tipo === "musical" || (a.tocatas.length > 0 && a.tipo !== "visual");
const esVisual = a => a.tipo === "visual" || a.afiches.length > 0 || a.fotos.length > 0;

// Cartel de festival (13.9: en su propia página, artistas/; antes iba en Tocatas): un bloque por región de procedencia,
// con los nombres más grandes mientras más tocatas tienen. Los visuales van aparte, como créditos.
function nivelEnCartel(n) {
  return n >= 10 ? 1 : n >= 5 ? 2 : n >= 3 ? 3 : n === 2 ? 4 : 5;
}

function iniciarCartel(artistas) {
  const cartel = document.getElementById("cartel-musicales");
  if (!cartel) return;
  const buscador = document.getElementById("buscar-cartel");
  const { consulta, genero: campoGenero, anio: campoAnio } = buscador.elements;
  // 14.1: el año en que llegó al archivo es el de su primera tocata (o su primer afiche o foto)
  const llego = a => [...a.tocatas, ...a.afiches, ...a.fotos].map(t => t.fecha.slice(0, 4)).sort()[0] || "";
  const nombre = (a, extra) => {
    const enlaceArtista = enlace(a.nombre, fichaArtistaURL(a.id), "nombre-cartel");
    enlaceArtista.dataset.busqueda = normalizar([a.nombre, ...a.alias, a.ciudad, a.region, ...a.generos].join(" "));
    enlaceArtista.dataset.generos = "|" + a.generos.join("|") + "|";
    enlaceArtista.dataset.anio = llego(a);
    enlaceArtista.dataset.id = a.id;  // 20.0: js/messenger.js muestra su conversación al señalarlo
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
  const hoy = hoyEnChile();
  for (const region of regiones) {
    const { musicales: musicos, visuales: graficos } = porRegion.get(region);
    const bloque = nodo("div", "bloque-region" + (region === SIN_REGION ? " sin-region" : ""));
    const titulo = nodo("h2", "titulo-region");
    titulo.append(nodo("span", "", region), nodo("small", "cuantos-region", String(musicos.length + graficos.length)));
    titulo.lastChild.title = plural(musicos.length + graficos.length, "artista", "artistas");
    bloque.append(titulo);
    if (musicos.length) {
      const renglon = nodo("p", "renglon-cartel");
      musicos.forEach((a, i) => {
        if (i) renglon.append(nodo("span", "separador-cartel", " ✶ "));
        const n = nombre(a, plural(a.tocatas.length, "tocata", "tocatas"));
        n.classList.add("nivel-" + nivelEnCartel(a.tocatas.length));
        // 18.13: quien toca pronto (20.0: su nombre en verde, sin el punto)
        const pronto = a.tocatas.map(t => t.fecha).filter(f => f >= hoy).sort()[0];
        if (pronto) {
          n.classList.add("toca-pronto");
          n.append(nodo("span", "solo-lector", " (toca el " + fechaCL(pronto, { day: "numeric", month: "long" }) + ")"));
        }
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
  const enCartel = [...musicales, ...visuales];
  const opciones = (campo, valores) => campo.append(...[...new Set(valores)].filter(Boolean).sort((a, b) => a.localeCompare(b, "es")).map(v => Object.assign(nodo("option", "", v), { value: v })));
  opciones(campoGenero, enCartel.flatMap(a => a.generos));
  opciones(campoAnio, enCartel.map(llego));
  // Desde la ficha de artista: artistas/?genero=SHOEGAZE llega con ese género elegido.
  const pedidoGenero = (new URLSearchParams(location.search).get("genero") || "").toUpperCase();
  if ([...campoGenero.options].some(o => o.value === pedidoGenero)) campoGenero.value = pedidoGenero;
  // 18.13: plegados solo en celular; abiertos si llega un género elegido
  const mas = buscador.querySelector(".filtros-mas");
  const ancho = matchMedia("(min-width: 1000px)");
  if (mas && (ancho.matches || campoGenero.value)) mas.open = true;
  // 18.14: en computador «Filtros ▾» no se ve: si la ventana se agranda con los filtros plegados, se abren (si no, quedaban inalcanzables)
  if (mas) ancho.addEventListener("change", e => { if (e.matches) mas.open = true; });
  const filtrar = () => {
    const texto = normalizar(consulta.value), genero = campoGenero.value, anio = campoAnio.value;
    let visibles = 0;
    for (const n of todos) {
      const coincide = (!texto || n.dataset.busqueda.includes(texto)) && (!genero || n.dataset.generos.includes("|" + genero + "|")) && (!anio || n.dataset.anio === anio);
      n.classList.toggle("apagado", !coincide);
      if (coincide) visibles++;
    }
    cuenta.textContent = texto || genero || anio ? plural(visibles, "coincidencia", "coincidencias") : "Toca un artista para ver su ficha";
  };
  // Desde el buscador del sitio: artistas/?artista=flores llega con el cartel filtrado.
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

// ---- Ficha de artista (9.1) ----
// Cabecera de fotocopia con el nombre recortado, redes con íconos de cromo y un HUD con lo que hay
// en el archivo; después «Sobre», la discografía en tarjetas (portada y color complementario) y las
// tocatas, afiches y fotos en carruseles infinitos. Cada dato aparece una sola vez.

// Tarjeta de tocata para los carruseles: afiche entero, nombre, fecha y lugar.
function tarjetaTocataArtista(tocata, detalle) {  // 18.8: con otro nombre que la del muro (js/archivo.js): ahora conviven en Tocatas
  const a = enlace("", fichaURL(tocata.id), "tarjeta-tocata-artista");
  const marco = nodo("span", "tarjeta-tocata-afiche");
  if (tocata.afiche) {
    const img = imagen(tocata.mini || tocata.afiche, "");
    img.loading = "lazy";
    marco.append(img);
  } else {
    marco.append(aficheTipografico(tocata));
  }
  const pie = nodo("span", "tarjeta-tocata-pie");
  pie.append(nodo("strong", "", tocata.titulo),
    nodo("time", "", fechaCL(tocata.fecha, { day: "numeric", month: "short", year: "numeric" })),
    nodo("span", "", [tocata.sala, tocata.ciudad].filter(Boolean).join(", ")));
  if (detalle) pie.append(nodo("small", "", detalle));
  a.append(marco, pie);
  return a;
}

// Título de sección en cinta adhesiva (capa punk: contenido).
const tituloCinta = texto => nodo("h2", "titulo-cinta", texto);

function seccionCarrusel(titulo, tocatas, detalle) {
  if (!tocatas.length) return null;
  const seccion = nodo("section", "seccion-artista");
  seccion.append(tituloCinta(titulo + " · " + tocatas.length), carruselInfinito(tocatas.map(t => tarjetaTocataArtista(t, detalle?.(t)))));
  return seccion;
}

// Discografía: una tarjeta por disco, con su portada (copia local) y un fondo del color
// complementario a la portada (lo calcula herramientas/imagenes.py).
function tarjetaDisco(disco, artista) {
  const url = urlExterna(disco.url);
  const tarjeta = url ? externo("", disco.url, "tarjeta-disco") : nodo("div", "tarjeta-disco");
  const color = (window.datosColores || {})["disco:" + disco.url];
  if (color) { tarjeta.style.setProperty("--fondo-disco", color.fondo); tarjeta.style.setProperty("--texto-disco", color.texto); }
  const portada = nodo("span", "tarjeta-disco-portada");
  const copia = (window.datosEspejo || {})["disco:" + disco.url];
  if (copia) {
    const img = imagen(copia, "");
    img.loading = "lazy";
    portada.append(img);
  } else {
    portada.classList.add("sin-portada");
    portada.append(nodo("span", "", disco.titulo));
  }
  const texto = nodo("span", "tarjeta-disco-texto");
  texto.append(nodo("strong", "", disco.titulo));
  const [tipo, red] = tipoDeRed("", disco.url || "");
  const linea = nodo("span", "tarjeta-disco-datos");
  if (disco.anio) linea.append(nodo("time", "", disco.anio));
  if (url) { linea.insertAdjacentHTML("beforeend", iconoRed(tipo)); linea.append(" ", nodo("span", "", red)); }
  texto.append(" ", linea);  // 18.11: espacios entre partes, para que el texto que se ve calce con el nombre del enlace
  tarjeta.append(portada, texto);
  if (url) tarjeta.setAttribute("aria-label", disco.titulo + (disco.anio ? " " + disco.anio : "") + " " + red + ": de " + artista.nombre);  // 18.11: en el orden en que se ve
  return tarjeta;
}

// Al final de cada ficha (9.6): artista anterior, aleatorio y siguiente, en orden alfabético.
// El aleatorio cambia de canal como la tocata aleatoria; el número es su lugar en el abecedario.
// 18.8: con «ir» (la ficha está en una ventanita, js/ventana-ficha.js) cambian la ficha dentro de la ventanita.
function navegacionArtistas(artistas, artista, ir) {
  const orden = [...artistas].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));
  const i = orden.indexOf(artista);
  const canal = a => "CH" + String(1 + orden.indexOf(a)).padStart(2, "0");
  const barra = nodo("nav", "navegar-tocatas navegar-artistas");
  barra.setAttribute("aria-label", "Otros artistas");
  const vecino = (otro, texto, clase) => {
    if (!otro) {
      const vacio = nodo("span", "boton boton-secundario " + clase + " deshabilitado", texto);
      vacio.setAttribute("aria-disabled", "true");
      return vacio;
    }
    const a = enlace(texto, fichaArtistaURL(otro.id), "boton boton-secundario " + clase);
    a.title = canal(otro) + " · " + otro.nombre;
    if (ir) a.addEventListener("click", e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;  // así se abre como enlace normal
      e.preventDefault();
      ir(otro.id);
    });
    return a;
  };
  const azar = nodo("button", "boton canal-azar", "Artista aleatorio");
  azar.type = "button";
  azar.addEventListener("click", () => {
    const id = sacarDelMazo("artistas", orden.map(a => a.id), artista.id);  // sin repetir hasta verlos todos
    const destino = orden.find(a => a.id === id);
    if (destino) ir ? ir(destino.id, { zapping: canal(destino) }) : zappingA(fichaArtistaURL(destino.id), canal(destino));
  });
  barra.append(vecino(orden[i - 1], "← Artista anterior", "tocata-anterior"), azar, vecino(orden[i + 1], "Artista siguiente →", "tocata-siguiente"));
  return barra;
}

function iniciarFichaArtista(artistas) {
  const ficha = document.getElementById("ficha-artista");
  if (!ficha) return;
  const id = idDeFicha();
  if (aDireccionPropia("artistas", id)) return;
  const artista = artistas.find(a => a.id === id);
  if (!artista) {
    document.getElementById("volver-artistas")?.remove();
    document.title = "Artista no encontrado — Basura Moderna";
    ficha.replaceChildren(dialogoNoEncontrado({
      archivo: "artistas.exe",
      titulo: "No se puede encontrar esta ficha.",
      texto: "Puede que el enlace esté incompleto o que el nombre se escriba distinto en los carteles.",
      acciones: [["Buscar en el cartel", "artistas/", "principal"], ["Cerrar", "./", "secundario"]]
    }));
    return;
  }
  document.title = artista.nombre + " — Artistas — Basura Moderna";
  ficha.classList.add("ficha-artista-91");
  const armada = armarFichaArtista(artistas, artista);
  ficha.replaceChildren(...armada.nodos);
  armada.montar();
}

// 18.8: la ficha armada, para su página propia o para una ventanita (js/ventana-ficha.js, en Artistas y Tocatas).
// «ir» cambia de artista dentro de la ventanita; «idTitulo» nombra la ventanita con el nombre del artista.
function armarFichaArtista(artistas, artista, { ir, idTitulo } = {}) {
  const visual = esVisual(artista), musical = esMusical(artista);
  const todas = [...new Set([...artista.tocatas, ...artista.afiches, ...artista.fotos])].sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Cabecera: fondo con el afiche más reciente fotocopiado, nombre recortado, procedencia y redes.
  const cabeza = nodo("header", "hero-artista");
  const reciente = [...todas].reverse().find(t => t.afiche);
  // URL completa: dentro de una variable CSS, una ruta relativa se leería desde la carpeta del CSS.
  if (reciente) cabeza.style.setProperty("--fondo-hero", `url("${new URL(ruta(aficheDeFondo(reciente)), document.baseURI).href}")`);
  const texto = nodo("div", "hero-artista-texto");
  const etiquetas = nodo("p", "etiquetas-artista");
  if (musical) etiquetas.append(nodo("span", "etiqueta-artista", "Artista musical"));
  if (visual) etiquetas.append(nodo("span", "etiqueta-artista visual", "Artista visual"));
  const nombre = nodo("h1", "nombre-artista", artista.nombre);
  if (idTitulo) nombre.id = idTitulo;
  nombre.style.setProperty("--largo", Math.max(...artista.nombre.split(/\s+/).map(p => [...p].length)));
  const codigo = codigoFicha("artistas", artista.id);
  if (codigo) texto.append(nodo("p", "codigo-ficha", codigo));
  texto.append(etiquetas, nombre);
  const procedencia = [artista.ciudad, artista.region].filter(Boolean).join(", ");
  const bajada = [procedencia, artista.alias.length && "También como " + artista.alias.join(", ")].filter(Boolean);
  if (bajada.length) texto.append(nodo("p", "bajada-artista", bajada.join(" · ")));
  // Géneros (12.9): cada uno lleva al cartel con quienes lo comparten.
  if (artista.generos.length) {
    const generos = nodo("ul", "generos-artista");
    generos.setAttribute("aria-label", "Géneros");
    for (const g of artista.generos) {
      const li = nodo("li");
      const a = enlace("[[" + g + "]]", "artistas/?genero=" + encodeURIComponent(g), "genero-artista");
      a.title = "Otros artistas con " + g;
      li.append(a);
      generos.append(li);
    }
    texto.append(generos);
  }
  const redes = (artista.redes || []).filter(r => r && urlExterna(r.url));
  if (redes.length) {
    const lista = nodo("ul", "redes-cromo");
    lista.setAttribute("aria-label", "Redes de " + artista.nombre);
    for (const r of redes) {
      const [tipo, red] = tipoDeRed(r.red, r.url);
      const a = externo("", r.url, "red-cromo");
      a.insertAdjacentHTML("afterbegin", iconoRed(tipo));
      a.append(nodo("span", "", r.red || red));
      const li = nodo("li");
      li.append(a);
      lista.append(li);
    }
    texto.append(lista);
  }
  const acciones = nodo("div", "acciones-ficha");
  acciones.append(botonCompartir({ ...artista, titulo: artista.nombre }, { url: new URL(fichaArtistaURL(artista.id), document.baseURI).href }));
  texto.append(acciones);

  // HUD con lo que hay en el archivo (capa PS2): solo lo que no es cero.
  const hud = nodo("dl", "hud-artista");
  hud.setAttribute("aria-label", "En el archivo");
  const dato = (rotulo, valor) => { if (valor) hud.append(nodo("dt", "", rotulo), nodo("dd", "", valor)); };
  dato("Tocatas", artista.tocatas.length && String(artista.tocatas.length).padStart(2, "0"));
  dato("Afiches", artista.afiches.length && String(artista.afiches.length).padStart(2, "0"));
  dato("Registros", artista.fotos.length && String(artista.fotos.length).padStart(2, "0"));
  if (todas.length) dato("Desde", fechaCL(todas[0].fecha, { month: "short", year: "numeric" }).replace(".", ""));
  // 18.9: la tarjeta del artista, para reclamarla (la llena js/logros.js, «8. Tarjetas»)
  const tarjeta = nodo("figure", "tarjeta-ficha");
  Object.assign(tarjeta.dataset, { artista: artista.id, nombre: artista.nombre });
  cabeza.append(texto, tarjeta);
  if (hud.children.length) cabeza.append(hud);
  window.BM_TARJETAS?.ficha(tarjeta);

  const cuerpo = nodo("div", "cuerpo-artista");
  // 20.0: bajo la tarjeta, la próxima tocata en que participa, con su afiche
  const hoy = hoyEnChile();
  const proximas = [...artista.tocatas, ...artista.afiches].filter(t => t.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (proximas.length) {
    const pronto = nodo("section", "seccion-artista proximamente-artista");
    const grilla = nodo("div", "proximamente-afiches");
    [...new Set(proximas)].forEach(t => grilla.append(tarjetaTocataArtista(t)));
    pronto.append(tituloCinta("PRÓXIMAMENTE:"), grilla);
    cuerpo.append(pronto);
  }
  if (artista.descripcion) {
    const sobre = nodo("section", "seccion-artista sobre-artista");
    sobre.append(tituloCinta("Sobre " + artista.nombre), parrafoConCorchetes(artista.descripcion, "papel-artista"));
    cuerpo.append(sobre);
  }
  const discos = (artista.discografia || []).filter(d => d && d.titulo)
    .sort((a, b) => (Number(b.anio) || 0) - (Number(a.anio) || 0));
  if (discos.length) {
    const seccion = nodo("section", "seccion-artista");
    const grilla = nodo("div", "grilla-discos");
    discos.forEach(d => grilla.append(tarjetaDisco(d, artista)));
    seccion.append(tituloCinta("Discografía · " + discos.length), grilla);
    cuerpo.append(seccion);
  }
  cuerpo.append(...[
    seccionCarrusel(visual && !musical ? "Tocatas donde ha participado" : "Tocatas en el archivo", artista.tocatas),
    seccionCarrusel("Afiches que ha realizado", artista.afiches),
    seccionCarrusel("Registro fotográfico", artista.fotos, t => plural((t.fotos || []).filter(f => normalizar(f.autor) === normalizar(artista.nombre)).length, "foto", "fotos"))
  ].filter(Boolean));
  // Ficha en obra: nombra solo lo que falta (los visuales no llevan discografía).
  const faltan = [
    !artista.ciudad && !artista.region && "procedencia",
    !redes.length && "redes",
    musical && !discos.length && "discografía",
    !artista.descripcion && !artista.generos.length && "géneros"
  ].filter(Boolean);
  if (faltan.length) cuerpo.append(nodo("p", "ficha-en-obra", "FICHA EN OBRA — faltan: " + faltan.join(" · ")));
  cuerpo.append(navegacionArtistas(artistas, artista, ir));
  return { nodos: [cabeza, cuerpo], montar: () => recortar(nombre) };  // recortar mide: va con la ficha ya puesta
}

window.datosListos.then(datos => {
  iniciarCartel(datos.artistas);
  iniciarFichaArtista(datos.artistas);
  // 13.9: en la página de Artistas, un botón que lleva a una ficha al azar (sin repetir hasta verlas todas)
  document.querySelector(".artista-azar")?.addEventListener("click", () => {
    const id = sacarDelMazo("artistas", (datos.artistas || []).map(a => a.id), "");
    if (!id) return;
    if (window.bmAbrirFicha) window.bmAbrirFicha("artistas", id);  // 18.8: en su ventanita
    else zappingA(fichaArtistaURL(id), "CH ?");
  });
});
