// Archivo de tocatas (colectivo) y ficha de cada tocata (tocata).
const ciudadesDe = evento => [evento.ciudad, ...(evento.otrasFechas || []).map(f => f && f.ciudad)].filter(Boolean);
const zonasDe = evento => [...new Set(ciudadesDe(evento).map(zonaDeCiudad))];

function iniciarArchivo(tocatas) {
  const muro = document.getElementById("muro-archivo");
  if (!muro) return;
  const eventos = [...tocatas].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const filtros = document.getElementById("filtros");
  const { consulta, ciudad, anio } = filtros.elements;
  const ciudades = Array.from(new Set(eventos.flatMap(zonasDe))).sort((a, b) => a.localeCompare(b, "es"));
  const anios = Array.from(new Set(eventos.map(e => e.fecha.slice(0, 4)))).sort().reverse();
  ciudades.forEach(c => ciudad.add(new Option(c, c)));
  anios.forEach(a => anio.add(new Option(a, a)));
  const params = new URLSearchParams(location.search);
  consulta.value = params.get("q") || "";
  if (ciudades.includes(params.get("ciudad"))) ciudad.value = params.get("ciudad");
  if (anios.includes(params.get("anio"))) anio.value = params.get("anio");
  // Años plegables: en el computador todos parten abiertos; en el celular, solo el año en curso
  // (así llegar a Artistas no carga las 70 miniaturas). Con cualquier búsqueda o filtro, todo se abre.
  const abiertos = new Set(matchMedia("(max-width: 760px)").matches ? anios.slice(0, 1) : anios);
  function pintar() {
    const texto = normalizar(consulta.value);
    const seleccion = eventos.filter(e =>
      (!ciudad.value || zonasDe(e).includes(ciudad.value)) &&
      (!anio.value || e.fecha.startsWith(anio.value)) &&
      normalizar([e.titulo, e.sala, ...ciudadesDe(e), ...zonasDe(e), ...(e.otrasFechas || []).map(f => f && f.sala), ...(e.bandas || [])].join(" ")).includes(texto)
    );
    const cambios = new URLSearchParams();
    if (consulta.value) cambios.set("q", consulta.value);
    if (ciudad.value) cambios.set("ciudad", ciudad.value);
    if (anio.value) cambios.set("anio", anio.value);
    if (/^https?:$/.test(location.protocol)) {
      // Solo se tocan los filtros del archivo; otros parámetros (?local=, ?artista=) se conservan.
      const enLaDireccion = new URLSearchParams(location.search);
      for (const clave of ["q", "ciudad", "anio"]) {
        if (cambios.has(clave)) enLaDireccion.set(clave, cambios.get(clave)); else enLaDireccion.delete(clave);
      }
      history.replaceState(null, "", location.pathname + (enLaDireccion.size ? "?" + enLaDireccion : "") + location.hash);
    }
    // Sin filtros, una indicación; filtrando, cuántas quedan (11.1)
    const conFiltro = Boolean(normalizar(consulta.value) || ciudad.value || anio.value);
    document.getElementById("cuenta-archivo").textContent = conFiltro
      ? seleccion.length + (seleccion.length === 1 ? " tocata" : " tocatas")
      : "Haz clic en una tocata para ver su ficha";
    muro.replaceChildren();
    if (!seleccion.length) muro.append(nodo("p", "sin-resultados", "Ninguna tocata coincide. Prueba con otra banda, ciudad o año."));
    const filtrando = Boolean(texto || ciudad.value || anio.value);
    const porAnio = {};
    seleccion.forEach(e => { const a = e.fecha.slice(0, 4); porAnio[a] = (porAnio[a] || 0) + 1; });
    let anioActual = "";
    for (const evento of seleccion) {
      const anioEvento = evento.fecha.slice(0, 4);
      if (anioEvento !== anioActual) {
        anioActual = anioEvento;
        const separador = nodo("h3", "banner-anio");
        if (filtrando) separador.append(nodo("span", "", anioEvento));
        else {
          const abierto = abiertos.has(anioEvento);
          const boton = nodo("button", "boton-sistema plegar-anio");
          boton.type = "button";
          boton.setAttribute("aria-expanded", String(abierto));
          boton.dataset.anio = anioEvento;
          boton.setAttribute("aria-label", (abierto ? "Contraer " : "Expandir ") + anioEvento);
          boton.append(nodo("b", "", abierto ? "Contraer" : "Expandir"));
          separador.append(boton, nodo("span", "", anioEvento), nodo("small", "cuenta-anio", porAnio[anioEvento] + (porAnio[anioEvento] === 1 ? " tocata" : " tocatas")));
          boton.addEventListener("click", () => {
            if (abiertos.has(anioEvento)) abiertos.delete(anioEvento); else abiertos.add(anioEvento);
            const y = boton.getBoundingClientRect().top;
            pintar();
            const nuevo = muro.querySelector('.plegar-anio[data-anio="' + anioEvento + '"]');
            if (nuevo) { scrollBy(0, nuevo.getBoundingClientRect().top - y); nuevo.focus({ preventScroll: true }); }
          });
        }
        muro.append(separador);
      }
      if (!filtrando && !abiertos.has(anioEvento)) continue;
      const ficha = fichaURL(evento.id);
      const destino = ficha + (cambios.size ? (ficha.includes("?") ? "&" : "?") + cambios.toString() : "");
      const tarjeta = enlace("", destino, "afiche-card");
      if (evento.afiche) {
        const img = imagen(evento.mini || evento.afiche, "");
        img.loading = "lazy";
        tarjeta.append(img);
      } else tarjeta.append(aficheTipografico(evento));
      const pie = nodo("div", "afiche-pie");
      pie.append(nodo("p", "meta", [ciudadesDe(evento).join(" · "), evento.fecha.slice(0, 4)].filter(Boolean).join(" / ")), nodo("h3", "", evento.titulo), nodo("p", "afiche-fecha", fechaCL(evento.fecha, { day: "numeric", month: "long" })));
      tarjeta.append(pie);
      muro.append(tarjeta);
    }
  }
  filtros.addEventListener("input", pintar);
  filtros.addEventListener("submit", e => { e.preventDefault(); pintar(); });
  filtros.addEventListener("reset", () => setTimeout(pintar, 0));
  window.addEventListener("pageshow", pintar);
  pintar();
}

// Al volver atrás, el navegador puede restaurar la página tal como quedó, con la nieve encima: se quita.

// Las tocatas en orden de fecha: la primera es el canal 1 (CH01), y así sucesivamente.
function tocatasEnOrden(tocatas) {
  return [...tocatas].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
}
const canalDe = (orden, tocata) => "CH" + String(1 + orden.indexOf(tocata)).padStart(2, "0");

// Al final de cada ficha: tocata anterior, tocata aleatoria y tocata siguiente (por fecha).
// La aleatoria cambia de canal con un golpe de nieve en pantalla completa.
function navegacionTocatas(tocatas, evento) {
  const orden = tocatasEnOrden(tocatas);
  const i = orden.indexOf(evento);
  const barra = nodo("nav", "navegar-tocatas");
  barra.setAttribute("aria-label", "Otras tocatas");
  const vecina = (tocata, texto, clase) => {
    if (!tocata) {
      const vacio = nodo("span", "boton boton-secundario " + clase + " deshabilitado", texto);
      vacio.setAttribute("aria-disabled", "true");
      return vacio;
    }
    const a = enlace(texto, fichaURL(tocata.id), "boton boton-secundario " + clase);
    a.title = canalDe(orden, tocata) + " · " + tocata.titulo;
    return a;
  };
  barra.append(vecina(orden[i - 1], "← Tocata anterior", "tocata-anterior"), botonTocataAleatoria(orden, evento), vecina(orden[i + 1], "Tocata siguiente →", "tocata-siguiente"));
  return barra;
}

function botonTocataAleatoria(orden, actual) {
  const boton = nodo("button", "boton canal-azar", "Tocata aleatoria");
  boton.type = "button";
  boton.addEventListener("click", () => {
    const opciones = orden.filter(t => t !== actual);
    const destino = opciones[Math.floor(Math.random() * opciones.length)];
    if (!destino) return;
    document.dispatchEvent(new CustomEvent("bm:zapping"));  // logro ZAPPING
    zappingA(fichaURL(destino.id), canalDe(orden, destino));
  });
  return boton;
}

function visorDeImagen(origen, alt, rotulo, pie = "", miniatura = "") {
  const boton = nodo("button", "ampliar");
  boton.type = "button";
  boton.setAttribute("aria-label", rotulo);
  const vista = imagen(miniatura || origen, alt);
  vista.loading = "lazy";
  boton.append(vista);
  if (!pie) boton.append(nodo("span", "", rotulo));
  boton.addEventListener("click", () => {
    const visor = nodo("dialog", "visor");
    visor.setAttribute("aria-label", rotulo);
    const cerrar = nodo("button", "boton", "Cerrar");
    const foto = imagen(origen, alt);
    cerrar.type = "button";
    visor.append(cerrar);
    if (pie) {
      const figura = nodo("figure", "foto-ampliada");
      figura.append(foto, nodo("figcaption", "", pie));
      visor.append(figura);
    } else visor.append(foto);
    document.body.append(visor);
    cerrar.addEventListener("click", () => visor.close());
    visor.addEventListener("click", e => { if (e.target === visor) visor.close(); });
    visor.addEventListener("close", () => { visor.remove(); boton.focus({ preventScroll: true }); }, { once: true });
    visor.showModal();
    cerrar.focus();
  });
  return boton;
}

// El crédito enlaza la ficha de cada afichista (sección Artistas) y sus redes.
function creditoAfiche(evento, buscarArtista) {
  const pie = nodo("figcaption", "credito-afiche");
  const nombres = nombresDeAfichistas(evento.afichista);
  const firma = nodo("strong", "", "Afiche por ");
  nombres.forEach((nombre, i) => {
    if (i) firma.append(i === nombres.length - 1 ? " y " : ", ");
    const ficha = buscarArtista(nombre);
    firma.append(ficha ? enlace(nombre, fichaArtistaURL(ficha.id), "enlace-artista") : nombre);
  });
  pie.append(firma);
  for (const nombre of nombres) {
    const ficha = buscarArtista(nombre);
    const alias = (nombre.match(/"([^"]+)"/) || [, nombre.split(" ")[0]])[1];
    for (const red of ficha?.redes || []) {
      const rotulo = (red.red || "Perfil") + (nombres.length > 1 ? " (" + alias + ")" : "");
      if (urlExterna(red.url)) pie.append(externo(rotulo, red.url));
    }
  }
  return pie;
}

function registroFotografico(evento) {
  const propias = (evento.fotos || []).filter(f => f && f.src);
  const fotos = propias.length ? propias : Array.from({ length: 5 }, () => ({
    src: "assets/fotos/placeholder-1a1.webp",
    alt: "Imagen de muestra de la galería",
    autor: 'NOMBRE "ALIAS" APELLIDO'
  }));
  const marco = nodo("div", "carrusel-fotos");
  const pista = nodo("div", "pista-fotos");
  const grupo = nodo("div", "grupo-fotos");
  fotos.forEach((foto, i) => {
    const pie = foto.autor ? "Fotografía por " + foto.autor : "Fotografía del archivo";
    grupo.append(visorDeImagen(foto.src, foto.alt || "", "Ampliar fotografía " + (i + 1), pie, foto.mini));
  });
  pista.append(grupo);
  marco.append(pista);
  return marco;
}

function iniciarFicha(tocatas, buscarArtista) {
  const ficha = document.getElementById("ficha-tocata");
  if (!ficha) return;
  const params = new URLSearchParams(location.search);
  const id = idDeFicha();
  if (aDireccionPropia("tocatas", id)) return;
  const vuelta = new URLSearchParams();
  for (const clave of ["q", "ciudad", "anio"]) {
    if (params.has(clave)) vuelta.set(clave, params.get(clave));
  }
  const volver = document.getElementById("volver-archivo");
  if (vuelta.size) volver.href = "tocatas/?" + vuelta + "#archivo";
  const evento = tocatas.find(t => t.id === id);
  ficha.replaceChildren();
  if (!evento) {
    volver.remove();
    document.title = "Tocata no encontrada — Basura Moderna";
    ficha.append(dialogoNoEncontrado({
      archivo: "archivo_de_tocatas.exe",
      titulo: "No se puede encontrar esta tocata.",
      texto: "Puede que el enlace esté incompleto o que la fecha haya cambiado de nombre.",
      acciones: [["Buscar en el archivo", "tocatas/#archivo", "principal"], ["Cerrar", "./", "secundario"]]
    }));
    return;
  }
  document.title = evento.titulo + " — Basura Moderna";
  // 11.2: cada ficha toma los dos tonos de su propio afiche (herramientas/imagenes.py)
  const tonos = (window.datosTonos || {})[evento.afiche] || {};
  ficha.classList.add("ficha-tocata-112");
  for (const [variable, valor] of [["--acento", tonos.acento], ["--tinta-acento", tonos.tinta], ["--otro", tonos.otro], ["--tinta-otro", tonos.tintaOtro]]) {
    if (valor) ficha.style.setProperty(variable, valor);
  }
  const detalle = nodo("div", "detalle-evento");
  const figura = nodo("figure", "figura-afiche");
  let imagenes = 0;
  if (evento.afiche) {
    // Afiche principal + imágenes adicionales (afiche de la gira, alternativos):
    // se apilan como un mazo de cartas y el botón trae la siguiente al frente.
    const cartas = [
      { src: evento.afiche, medio: evento.medio, alt: evento.alt || "Afiche de " + evento.titulo, titulo: "Afiche" },
      ...(evento.adicionales || []).filter(a => a && a.src)
    ];
    imagenes = cartas.length;
    const mazo = nodo("div", "mazo-afiches");
    const nodos = cartas.map((carta, i) => {
      // Cada carta abre en una pestaña nueva, en su tamaño original.
      const completo = enlace("", ruta(carta.src), "afiche-completo");
      completo.target = "_blank";
      completo.rel = "noopener";
      completo.setAttribute("aria-label", "Ver " + (i ? (carta.titulo || "imagen adicional").toLowerCase() : "el afiche de " + evento.titulo) + " completo, en una pestaña nueva");
      // En la ficha se muestra la versión mediana (más liviana); el original se abre al hacer clic.
      const img = imagen(carta.medio || carta.src, carta.alt || "Imagen adicional de " + evento.titulo);
      if (i) img.loading = "lazy";
      completo.append(img);
      mazo.append(completo);
      return completo;
    });
    let frente = 0;
    const ordenar = () => nodos.forEach((n, i) => {
      const pos = (i - frente + nodos.length) % nodos.length;
      n.dataset.pos = Math.min(pos, 3);
      n.style.zIndex = String(nodos.length - pos);
      n.tabIndex = pos ? -1 : 0;
      n.setAttribute("aria-hidden", pos ? "true" : "false");
    });
    ordenar();
    figura.append(mazo);
    if (evento.afichista) figura.append(creditoAfiche(evento, buscarArtista));
    figura.append(nodo("p", "pista-afiche", "Haz clic en el afiche para verlo completo."));
    if (nodos.length > 1) {
      mazo.classList.add("con-cartas");
      const siguiente = nodo("button", "boton boton-secundario barajar");
      siguiente.type = "button";
      const rotular = () => {
        siguiente.textContent = "⟳ Siguiente imagen (" + (frente + 1) + "/" + nodos.length + ")";
        siguiente.setAttribute("aria-label", "Mostrar la siguiente imagen. Ahora: " + (cartas[frente].titulo || "imagen " + (frente + 1)) + ", " + (frente + 1) + " de " + nodos.length);
      };
      rotular();
      siguiente.addEventListener("click", () => { frente = (frente + 1) % nodos.length; ordenar(); rotular(); });
      figura.append(siguiente);
    }
  } else figura.append(aficheTipografico(evento));

  // Cabecera (11.2), como la de los artistas: el afiche fotocopiado de fondo, sello de estado,
  // título recortado, los datos en un boleto con íconos de cromo y un HUD con lo que hay.
  const cabeza = nodo("header", "hero-artista hero-tocata");
  if (evento.afiche) cabeza.style.setProperty("--fondo-hero", `url("${new URL(ruta(evento.medio || evento.mini || evento.afiche), document.baseURI).href}")`);
  const texto = nodo("div", "hero-artista-texto");
  const codigo = codigoFicha("tocatas", evento.id);
  if (codigo) texto.append(nodo("p", "codigo-ficha", codigo));
  const hoy = hoyEnChile();
  const paradas = (evento.otrasFechas || []).filter(p => p && p.fecha);
  const etiquetas = nodo("p", "etiquetas-artista");
  etiquetas.append(nodo("span", "etiqueta-artista etiqueta-estado", evento.fecha > hoy ? "Próxima tocata" : evento.fecha === hoy ? "¡Es hoy!" : "Tocata archivada"));
  if (evento.ciudad) etiquetas.append(nodo("span", "etiqueta-artista visual", evento.ciudad));
  if (paradas.length) etiquetas.append(nodo("span", "etiqueta-artista etiqueta-gira", "Gira · " + (paradas.length + 1) + " fechas"));
  const titulo = nodo("h1", "nombre-artista titulo-tocata", evento.titulo);
  // La palabra más larga decide el tamaño en el celular, para que ninguna se salga de la cabecera
  titulo.style.setProperty("--largo", Math.max(...evento.titulo.split(/\s+/).map(p => [...p].length)));
  texto.append(etiquetas, titulo);
  const boleto = nodo("div", "boleto-tocata");
  const datos = nodo("dl", "datos");
  for (const [clave, icono, valor] of [
    ["Fecha", "calendario", fechaCL(evento.fecha)],
    ["Hora", "reloj", evento.hora && evento.hora + " h"],
    ["Lugar", "pin", [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(" · ")],
    ["Organiza", "megafono", listaConEnlaces(evento.organiza?.some(o => o && o.nombre) ? evento.organiza : ORGANIZA_POR_DEFECTO)],
    ["Colabora", "estrella", listaConEnlaces(evento.colabora)]
  ]) {
    if (!valor) continue;
    const fila = nodo("div", "dato-boleto");
    const dt = nodo("dt");
    dt.innerHTML = iconoCromo(icono);
    dt.append(nodo("span", "", clave));
    const dd = nodo("dd");
    if (typeof valor === "string") dd.textContent = valor; else dd.append(valor);
    fila.append(dt, dd);
    datos.append(fila);
  }
  const talon = nodo("div", "talon-boleto");
  talon.setAttribute("aria-hidden", "true");
  talon.append(nodo("span", "talon-marca", "BASURA MODERNA"), nodo("span", "talon-codigo", codigo || "BM"), nodo("span", "talon-fecha", evento.fecha.split("-").reverse().join("·")));
  boleto.append(datos, talon);
  texto.append(boleto);
  const acciones = nodo("div", "acciones-ficha");
  acciones.append(botonCompartir(evento));
  if (evento.fecha >= hoy) acciones.append(botonCalendario(evento));
  texto.append(acciones);
  cabeza.append(texto);
  // Sello de goma sobre la cabecera, del tono del afiche
  const sello = nodo("span", "sello-tocata", evento.fecha > hoy ? "PRÓXIMA" : evento.fecha === hoy ? "¡HOY!" : "SE HIZO");
  sello.setAttribute("aria-hidden", "true");
  cabeza.append(sello);
  const propias = (evento.fotos || []).filter(f => f && f.src);
  const orden = tocatasEnOrden(tocatas);
  const hud = nodo("dl", "hud-artista hud-tocata");
  hud.setAttribute("aria-label", "En el archivo");
  const dato = (rotulo, valor) => { if (valor) hud.append(nodo("dt", "", rotulo), nodo("dd", "", valor)); };
  dato("Canal", canalDe(orden, evento).replace("CH", ""));
  dato("Bandas", evento.bandas?.length && String(evento.bandas.length).padStart(2, "0"));
  dato("Imágenes", imagenes > 1 && String(imagenes).padStart(2, "0"));
  dato("Fotos", propias.length && String(propias.length).padStart(2, "0"));
  if (hud.children.length) cabeza.append(hud);

  // Cuerpo: el afiche a la izquierda y las secciones con título en cinta del color del afiche
  const cuerpo = nodo("div", "desc-evento");
  const seccion = (rotulo, ...contenido) => {
    const caja = nodo("section", "seccion-tocata");
    caja.append(nodo("h2", "titulo-cinta", rotulo), ...contenido);
    cuerpo.append(caja);
    return caja;
  };
  if (evento.descripcion) seccion("Descripción", parrafoConCorchetes(evento.descripcion, "descripcion-tocata papel-artista"));
  if (evento.bandas?.length) {
    // «En el cartel» como la grilla de nombres de un afiche: grande, en mayúsculas, con estrellitas
    const bandas = nodo("ul", "bandas cartel-lineup");
    for (const banda of evento.bandas) {
      const item = nodo("li");
      const ficha = buscarArtista(banda);
      item.append(ficha ? enlace(banda, fichaArtistaURL(ficha.id)) : banda);
      bandas.append(item);
    }
    seccion("En el cartel · " + evento.bandas.length, bandas);
  }
  if (paradas.length) {
    const gira = nodo("ul", "fechas-gira");
    for (const parada of [evento, ...paradas]) {
      const li = nodo("li");
      li.innerHTML = iconoCromo("boleto");
      li.append(nodo("span", "", [fechaCL(parada.fecha), parada.sala, parada.ciudad].filter(Boolean).join(" · ")));
      gira.append(li);
    }
    seccion("Fechas de la gira", gira);
  }
  const nota = nodo("div", "nota-archivo");
  if (evento.nota) nota.append(parrafoConCorchetes(evento.nota));
  else nota.append(nodo("p", "nota-vacia", "Aún no hay notas sobre esta fecha."));
  seccion("Nota de archivo", nota);
  const columna = nodo("div", "columna-afiche");
  columna.append(figura);
  detalle.append(columna, cuerpo);
  const registro = registroFotografico(evento);
  const fotos = nodo("section", "seccion-tocata registro-tocata");
  fotos.append(nodo("h2", "titulo-cinta", "Registro fotográfico" + (propias.length ? " · " + propias.length : "")), registro);
  ficha.append(cabeza, detalle, fotos, navegacionTocatas(tocatas, evento));
  recortar(titulo);
  iniciarCarrusel(registro);
}

const ORGANIZA_POR_DEFECTO = [{ nombre: "Basura Moderna", url: "https://www.instagram.com/basuramoderna.cl/" }];

// Nombres separados por comas; los que tienen enlace se abren en otra pestaña.
function listaConEnlaces(lista) {
  const validos = (lista || []).filter(item => item && item.nombre);
  if (!validos.length) return "";
  const caja = document.createDocumentFragment();
  validos.forEach((item, i) => {
    if (i) caja.append(", ");
    caja.append(urlExterna(item.url) ? externo(item.nombre, item.url) : document.createTextNode(item.nombre));
  });
  return caja;
}

window.datosListos.then(datos => {
  iniciarArchivo(datos.tocatas);
  iniciarFicha(datos.tocatas, datos.artistaPorNombre);
});
