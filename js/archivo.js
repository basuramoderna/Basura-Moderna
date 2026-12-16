// Archivo de tocatas (colectivo.html) y ficha de cada tocata (tocata.html).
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
    document.getElementById("cuenta-archivo").textContent = seleccion.length + (seleccion.length === 1 ? " tocata" : " tocatas");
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
      const destino = fichaURL(evento.id) + (cambios.size ? "&" + cambios.toString() : "");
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
addEventListener("pageshow", () => document.querySelectorAll(".nieve-zapping").forEach(n => n.remove()));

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
    const ir = () => { location.href = fichaURL(destino.id); };
    if (movimientoReducido.matches) { ir(); return; }
    const nieve = nodo("div", "nieve-zapping");
    nieve.setAttribute("aria-hidden", "true");
    const lienzo = nodo("canvas");
    lienzo.width = 240; lienzo.height = 160;
    nieve.append(lienzo, nodo("span", "", canalDe(orden, destino)));
    document.body.append(nieve);
    const ctx = lienzo.getContext("2d", { alpha: false });
    const texturas = texturasDeRuido(4, 105, 52, 128).map(t => ctx.createPattern(t, "repeat"));
    let cuadro = 0;
    const reloj = setInterval(() => {
      ctx.setTransform(1, 0, 0, 1, -Math.random() * 128, -Math.random() * 128);
      ctx.fillStyle = texturas[cuadro++ % texturas.length];
      ctx.fillRect(0, 0, 400, 300);
    }, 50);
    setTimeout(() => { clearInterval(reloj); ir(); }, 520);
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
    firma.append(ficha ? enlace(nombre, "artista.html?id=" + encodeURIComponent(ficha.id), "enlace-artista") : nombre);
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
  const id = params.get("id");
  const vuelta = new URLSearchParams();
  for (const clave of ["q", "ciudad", "anio"]) {
    if (params.has(clave)) vuelta.set(clave, params.get(clave));
  }
  const volver = document.getElementById("volver-archivo");
  if (vuelta.size) volver.href = "colectivo.html?" + vuelta + "#archivo";
  const evento = tocatas.find(t => t.id === id);
  ficha.replaceChildren();
  if (!evento) {
    volver.remove();
    document.title = "Tocata no encontrada — Basura Moderna";
    ficha.append(dialogoNoEncontrado({
      archivo: "archivo_de_tocatas.exe",
      titulo: "No se puede encontrar esta tocata.",
      texto: "Puede que el enlace esté incompleto o que la fecha haya cambiado de nombre.",
      acciones: [["Buscar en el archivo", "colectivo.html#archivo", "principal"], ["Cerrar", "index.html", "secundario"]]
    }));
    return;
  }
  document.title = evento.titulo + " — Basura Moderna";
  const detalle = nodo("div", "detalle-evento");
  const figura = nodo("figure", "figura-afiche");
  if (evento.afiche) {
    // Afiche principal + imágenes adicionales (afiche de la gira, alternativos):
    // se apilan como un mazo de cartas y el botón trae la siguiente al frente.
    const cartas = [
      { src: evento.afiche, medio: evento.medio, alt: evento.alt || "Afiche de " + evento.titulo, titulo: "Afiche" },
      ...(evento.adicionales || []).filter(a => a && a.src)
    ];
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
  const texto = nodo("div", "desc-evento");
  texto.append(nodo("h1", "", evento.titulo));
  const datos = nodo("dl", "datos");
  for (const [clave, valor] of [["Fecha", fechaCL(evento.fecha)], ["Hora", evento.hora && evento.hora + " h"], ["Lugar", [evento.sala, evento.direccion, evento.ciudad].filter(Boolean).join(" · ")], ["Organiza", listaConEnlaces(evento.organiza?.some(o => o && o.nombre) ? evento.organiza : ORGANIZA_POR_DEFECTO)], ["Colabora", listaConEnlaces(evento.colabora)]]) {
    if (!valor) continue;
    const dd = nodo("dd");
    if (typeof valor === "string") dd.textContent = valor; else dd.append(valor);
    datos.append(nodo("dt", "", clave), dd);
  }
  texto.append(datos);
  const acciones = nodo("div", "acciones-ficha");
  acciones.append(botonCompartir(evento));
  if (evento.fecha >= hoyEnChile()) acciones.append(botonCalendario(evento));
  texto.append(acciones);
  if (evento.descripcion) texto.append(nodo("h2", "", "Descripción"), parrafoConCorchetes(evento.descripcion, "descripcion-tocata"));
  const paradas = (evento.otrasFechas || []).filter(p => p && p.fecha);
  if (paradas.length) {
    const gira = nodo("ul", "fechas-gira");
    for (const parada of [evento, ...paradas]) {
      gira.append(nodo("li", "", [fechaCL(parada.fecha), parada.sala, parada.ciudad].filter(Boolean).join(" · ")));
    }
    texto.append(nodo("h2", "", "Fechas de la gira"), gira);
  }
  if (evento.bandas?.length) {
    const bandas = nodo("ul", "bandas");
    for (const banda of evento.bandas) {
      const item = nodo("li");
      const ficha = buscarArtista(banda);
      item.append(ficha ? enlace(banda, "artista.html?id=" + encodeURIComponent(ficha.id)) : banda);
      bandas.append(item);
    }
    texto.append(nodo("h2", "", "En el cartel"), bandas);
  }
  const nota = nodo("div", "nota-archivo");
  if (evento.nota) nota.append(parrafoConCorchetes(evento.nota));
  else nota.append(nodo("p", "nota-vacia", "Aún no hay notas sobre esta fecha."));
  texto.append(nodo("h2", "", "Nota de archivo"), nota);
  const columna = nodo("div", "columna-afiche");
  columna.append(volver, figura);
  detalle.append(columna, texto);
  ficha.append(detalle);
  const registro = registroFotografico(evento);
  texto.append(nodo("h2", "", "Registro fotográfico"), registro);
  iniciarCarrusel(registro);
  texto.append(navegacionTocatas(tocatas, evento));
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
