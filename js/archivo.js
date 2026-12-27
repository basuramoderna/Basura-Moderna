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
  // 18.0: en el poste (Tocatas) el muro muestra un año a la vez, el que elige la barra de años (js/poste.js): parte en el
  // año en curso (o el último con tocatas) y los años no se pliegan. Sin filtros en la dirección, se elige aquí.
  const enPoste = Boolean(muro.closest('[data-programa="poste"]'));
  if (enPoste && !params.has("anio") && !params.get("q") && !params.get("ciudad")) {
    const esteAnio = hoyEnChile().slice(0, 4);
    anio.value = anios.includes(esteAnio) ? esteAnio : anios.find(a => a < esteAnio) || anios[0] || "";
  }
  // Años plegables: en el computador todos parten abiertos; en el celular, solo el año en curso
  // (así llegar a Artistas no carga las 70 miniaturas). Con cualquier búsqueda o filtro, todo se abre.
  const abiertos = new Set(matchMedia("(max-width: 760px)").matches && !enPoste ? anios.slice(0, 1) : anios);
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
    document.dispatchEvent(new CustomEvent("bm:archivo", { detail: seleccion }));  // 13.9: la sala de chat (js/chat.js) usa lo mismo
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
        separador.dataset.anio = anioEvento;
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
      tarjeta.id = "t-" + evento.id;  // 18.0: «Volver al archivo» de la ficha vuelve a este afiche
      tarjeta.dataset.anio = anioEvento;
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
  const boton = nodo("button", "boton boton-secundario canal-azar", "Tocata aleatoria")  // 12.10: mismo estilo claro que sus vecinos;
  boton.type = "button";
  boton.addEventListener("click", () => {
    const id = sacarDelMazo("tocatas", orden.map(t => t.id), actual.id);  // sin repetir hasta verlas todas
    const destino = orden.find(t => t.id === id);
    if (!destino) return;
    document.dispatchEvent(new CustomEvent("bm:zapping"));  // logro ZAPPING
    zappingA(fichaURL(destino.id), canalDe(orden, destino));  // 14.2: la tragamonedas quedó solo para RANDOM
  });
  return boton;
}

// El crédito enlaza la ficha de cada afichista; sus redes están en esa ficha (12.8).
function creditoAfiche(evento, buscarArtista) {
  const pie = nodo("figcaption", "credito-afiche");
  const firma = nodo("strong", "", "Afiche por ");
  const nombres = nombresDeAfichistas(evento.afichista);
  nombres.forEach((nombre, i) => {
    if (i) firma.append(i === nombres.length - 1 ? " y " : ", ");
    const ficha = buscarArtista(nombre);
    firma.append(ficha ? enlace(nombre, fichaArtistaURL(ficha.id), "enlace-artista") : nombre);
  });
  pie.append(firma);
  return pie;
}

// Un carrusel con las fotos de la tocata (12.8: de vuelta a una sola fila). Sin fotos, una tira de
// negativos sin revelar, que no se amplían.
function registroFotografico(evento) {
  const propias = (evento.fotos || []).filter(f => f && f.src);
  const marco = nodo("div", "carrusel-fotos");
  const pista = nodo("div", "pista-fotos");
  const grupo = nodo("div", "grupo-fotos");
  if (propias.length) {
    propias.forEach((foto, i) => {
      const pie = foto.autor ? "Fotografía por " + foto.autor : "Fotografía del archivo";
      grupo.append(visorDeImagen(foto.src, foto.alt || "", "Ampliar fotografía " + (i + 1), pie, foto.mini));
    });
  } else {
    // 13.8: una tira de negativos sin revelar (cuadros 1A–6A), en vez de seis imágenes iguales
    marco.classList.add("sin-registro");
    grupo.append(nodo("span", "solo-lector", "Todavía no hay registro fotográfico de esta tocata."));
    for (let i = 0; i < 6; i++) {
      const vacio = nodo("span", "ampliar registro-vacio");
      vacio.setAttribute("aria-hidden", "true");
      vacio.append(nodo("span", "negativo-numero", (i + 1) + "A"), nodo("span", "negativo-texto", "SIN REVELAR"));
      grupo.append(vacio);
    }
  }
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
  const evento = tocatas.find(t => t.id === id);
  // 18.0: vuelve al afiche exacto en el muro (su año, si no venía con filtros)
  if (evento && !vuelta.size) vuelta.set("anio", evento.fecha.slice(0, 4));
  if (vuelta.size || evento) volver.href = "tocatas/" + (vuelta.size ? "?" + vuelta : "") + (evento ? "#t-" + evento.id : "#archivo");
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
  if (evento.afiche) {
    // Afiche principal + imágenes adicionales (afiche de la gira, alternativos), apiladas como un mazo.
    // 12.8: con más de una, tocar el afiche trae la siguiente al frente; el original se abre con
    // el botón «Ver afiche completo», bajo el crédito.
    const cartas = [
      { src: evento.afiche, medio: evento.medio, alt: evento.alt || "Afiche de " + evento.titulo, titulo: "Afiche" },
      ...(evento.adicionales || []).filter(a => a && a.src)
    ];
    const varias = cartas.length > 1;
    const mazo = nodo("div", "mazo-afiches");
    const nodos = cartas.map((carta, i) => {
      const carta_ = nodo(varias ? "button" : "div", "afiche-completo");
      if (varias) carta_.type = "button";
      // En la ficha se muestra la versión mediana (más liviana)
      const img = imagen(carta.medio || carta.src, carta.alt || "Imagen adicional de " + evento.titulo);
      if (i) img.loading = "lazy";
      carta_.append(img);
      mazo.append(carta_);
      return carta_;
    });
    let frente = 0;
    const verCompleto = enlace("Ver afiche completo", ruta(cartas[0].src), "boton boton-secundario ver-afiche-completo");
    verCompleto.target = "_blank";
    verCompleto.rel = "noopener";
    const ordenar = () => {
      nodos.forEach((n, i) => {
        const pos = (i - frente + nodos.length) % nodos.length;
        n.dataset.pos = Math.min(pos, 3);
        n.style.zIndex = String(nodos.length - pos);
        if (!varias) return;
        n.tabIndex = pos ? -1 : 0;
        n.setAttribute("aria-hidden", pos ? "true" : "false");
        n.setAttribute("aria-label", "Imagen " + (frente + 1) + " de " + nodos.length + ": " + (cartas[frente].titulo || "imagen adicional") + ". Mostrar la siguiente");
      });
      verCompleto.href = ruta(cartas[frente].src);
      verCompleto.textContent = varias ? "Ver " + (cartas[frente].titulo || "imagen").toLowerCase() + " completo (" + (frente + 1) + "/" + nodos.length + ")" : "Ver afiche completo";
    };
    if (varias) {
      mazo.classList.add("con-cartas");
      mazo.addEventListener("click", e => {
        if (!e.target.closest(".afiche-completo")) return;
        frente = (frente + 1) % nodos.length;
        ordenar();
        nodos[frente].focus({ preventScroll: true });
      });
    }
    ordenar();
    // Mira Y2K (13.6): esquinas de recorte y un globo partido con el código y la fecha de la tocata,
    // que «escanea» un rato al abrir la ficha y queda en OK
    const mira = nodo("span", "mira-y2k");
    mira.setAttribute("aria-hidden", "true");
    const estado = nodo("i", "", "ESCANEANDO…");
    const globo = nodo("span", "mira-globo");
    globo.append(nodo("b", "", codigoFicha("tocatas", evento.id) || "BM"), nodo("b", "", evento.fecha.split("-").reverse().join("·")), estado);
    mira.append(globo);
    mazo.append(mira);
    setTimeout(() => { estado.textContent = "OK"; }, 3000);
    figura.append(mazo);
    if (evento.afichista) figura.append(creditoAfiche(evento, buscarArtista));
    figura.append(verCompleto);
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
  // 12.8: «Volver al archivo» y «Compartir» en la misma línea, arriba de la cabecera
  const acciones = nodo("div", "acciones-ficha");
  acciones.append(botonCompartir(evento));
  if (evento.fecha >= hoy) acciones.append(botonCalendario(evento));
  const barra = nodo("div", "barra-ficha");
  barra.append(volver, acciones);
  // 12.7: el afiche va en la misma cabecera, a la izquierda de los datos
  cabeza.append(figura, texto);
  // Sello de goma sobre la cabecera, del tono del afiche
  const sello = nodo("span", "sello-tocata", evento.fecha > hoy ? "PRÓXIMA" : evento.fecha === hoy ? "¡HOY!" : "SE HIZO");
  sello.setAttribute("aria-hidden", "true");
  cabeza.append(sello);
  const propias = (evento.fotos || []).filter(f => f && f.src);

  // Debajo (12.7): «En el cartel» centrado a todo el ancho; luego descripción y nota de archivo a la
  // izquierda y el registro fotográfico (tres carruseles) a la derecha.
  const seccion = (padre, rotulo, ...contenido) => {
    const caja = nodo("section", "seccion-tocata");
    caja.append(nodo("h2", "titulo-cinta", rotulo), ...contenido);
    padre.append(caja);
    return caja;
  };
  const cartel = nodo("div", "cartel-ficha");
  if (evento.bandas?.length) {
    const bandas = nodo("ul", "bandas cartel-lineup");
    for (const banda of evento.bandas) {
      const item = nodo("li");
      const ficha = buscarArtista(banda);
      item.append("[[", ficha ? enlace(banda, fichaArtistaURL(ficha.id)) : banda, "]]");
      bandas.append(item);
    }
    seccion(cartel, "En el cartel · " + evento.bandas.length, bandas);
  }
  const izquierda = nodo("div", "desc-evento");
  if (evento.descripcion) seccion(izquierda, "Descripción", parrafoConCorchetes(evento.descripcion, "descripcion-tocata papel-artista"));
  if (paradas.length) {
    const gira = nodo("ul", "fechas-gira");
    for (const parada of [evento, ...paradas]) {
      const li = nodo("li");
      li.innerHTML = iconoCromo("boleto");
      li.append(nodo("span", "", [fechaCL(parada.fecha), parada.sala, parada.ciudad].filter(Boolean).join(" · ")));
      gira.append(li);
    }
    seccion(izquierda, "Fechas de la gira", gira);
  }
  const notas = notasDeArchivo(evento.nota);
  const nota = nodo("div", "nota-archivo");
  if (!notas.length) nota.append(nodo("p", "nota-vacia", "Aún no hay notas sobre esta fecha."));
  // Una nota a la vez (12.9): se pasan con las flechas, no se apilan en un solo papel.
  let actual = 0;
  const mostrarNota = () => {
    const { autor, texto } = notas[actual];
    const p = parrafoConCorchetes(texto);
    if (autor) p.prepend(nodo("strong", "autor-nota", autor + ": "));
    nota.firstChild.replaceWith(p);
    if (contador) contador.textContent = String(actual + 1).padStart(2, "0") + "/" + String(notas.length).padStart(2, "0");
  };
  let contador = null;
  if (notas.length) nota.append(nodo("p"));
  if (notas.length > 1) {
    const pasar = (paso, rotulo, texto) => {
      const b = nodo("button", "boton-nota", texto);
      b.type = "button";
      b.setAttribute("aria-label", rotulo);
      b.addEventListener("click", () => { actual = (actual + paso + notas.length) % notas.length; mostrarNota(); });
      return b;
    };
    contador = nodo("span", "contador-nota");
    contador.setAttribute("aria-live", "polite");
    const pie = nodo("div", "pie-nota");
    pie.append(pasar(-1, "Nota anterior", "◄"), contador, pasar(1, "Nota siguiente", "►"));
    nota.append(pie);
  }
  if (notas.length) mostrarNota();
  seccion(izquierda, notas.length > 1 ? "Notas de archivo" : "Nota de archivo", nota);
  const registro = registroFotografico(evento);
  const fotos = nodo("section", "seccion-tocata registro-tocata");
  const mandar = enlace("¿Tienes registro de esta tocata? Haz clic aquí para hacérnoslo llegar", "registro?tocata=" + encodeURIComponent(evento.id), "boton boton-secundario mandar-registro");
  fotos.append(nodo("h2", "titulo-cinta", "Registro fotográfico" + (propias.length ? " · " + propias.length : "")), registro, mandar);
  detalle.append(izquierda);
  ficha.append(barra, cabeza, cartel, detalle, fotos, navegacionTocatas(tocatas, evento));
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
