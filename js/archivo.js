// Tocatas: la tarjeta de cada afiche del muro (js/poste.js) y la ficha de cada tocata, que se arma igual en su página
// propia (tocata.html y sus copias) y en las ventanitas de Tocatas (js/ventana-ficha.js, 18.1).
const ciudadesDe = evento => [evento.ciudad, ...(evento.otrasFechas || []).map(f => f && f.ciudad)].filter(Boolean);
const zonasDe = evento => [...new Set(ciudadesDe(evento).map(zonaDeCiudad))];

// La tarjeta de un afiche del muro. «cambios» son los filtros del archivo (vuelven con «Volver al archivo»); «conId»
// le pone el id #t-<id> al que vuelve la ficha (solo en el panel de su año: en «todos» la tarjeta se repite).
function tarjetaTocata(evento, cambios, { conId = false } = {}) {
  const ficha = fichaURL(evento.id);
  const destino = ficha + (cambios.size ? (ficha.includes("?") ? "&" : "?") + cambios.toString() : "");
  const tarjeta = enlace("", destino, "afiche-card");
  if (conId) tarjeta.id = "t-" + evento.id;
  tarjeta.dataset.tocata = evento.id;
  if (evento.afiche) {
    const img = imagen(evento.mini || evento.afiche, "");
    img.loading = "lazy";
    tarjeta.append(img);
  } else tarjeta.append(aficheTipografico(evento));
  // 18.3: la fecha va arriba, pegada sobre el afiche; abajo, el código y la ciudad (el año ya lo dice el muro) y el
  // título, sin nada encima que lo corte
  tarjeta.append(nodo("p", "afiche-fecha", fechaCL(evento.fecha, { day: "numeric", month: "long" })));
  const pie = nodo("div", "afiche-pie");
  pie.append(nodo("p", "meta", [codigoFicha("tocatas", evento.id), ciudadesDe(evento).join(" · ")].filter(Boolean).join(" / ")), nodo("h3", "", evento.titulo));
  tarjeta.append(pie);
  return tarjeta;
}

// Las tocatas en orden de fecha: la primera es el canal 1 (CH01), y así sucesivamente.
function tocatasEnOrden(tocatas) {
  return [...tocatas].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
}
const canalDe = (orden, tocata) => "CH" + String(1 + orden.indexOf(tocata)).padStart(2, "0");

// Al final de cada ficha: tocata anterior, tocata aleatoria y tocata siguiente (por fecha). En la página propia
// se va a la otra ficha (la aleatoria con un golpe de nieve); en una ventanita, «ir» cambia la ficha ahí mismo.
function navegacionTocatas(tocatas, evento, ir) {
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
    if (ir) a.addEventListener("click", e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ir(tocata.id); });
    return a;
  };
  barra.append(vecina(orden[i - 1], "← Tocata anterior", "tocata-anterior"), botonTocataAleatoria(orden, evento, ir), vecina(orden[i + 1], "Tocata siguiente →", "tocata-siguiente"));
  return barra;
}

function botonTocataAleatoria(orden, actual, ir) {
  const boton = nodo("button", "boton boton-secundario canal-azar", "Tocata aleatoria")  // 12.10: mismo estilo claro que sus vecinos;
  boton.type = "button";
  boton.addEventListener("click", () => {
    const id = sacarDelMazo("tocatas", orden.map(t => t.id), actual.id);  // sin repetir hasta verlas todas
    const destino = orden.find(t => t.id === id);
    if (!destino) return;
    document.dispatchEvent(new CustomEvent("bm:zapping"));  // logro ZAPPING
    if (ir) ir(destino.id, { zapping: canalDe(orden, destino) });
    else zappingA(fichaURL(destino.id), canalDe(orden, destino));  // 14.2: la tragamonedas quedó solo para RANDOM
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

// La ficha de una tocata (18.1): arriba el afiche con lo importante al lado (como antes de la 18.0, con «Compartir»
// adentro), al medio el cuadernillo que se hojea (js/cuadernillo.js) y abajo «mandar registro» y las otras tocatas.
// Devuelve los nodos y «montar», que se llama cuando ya están en la página (el cuadernillo mide sus hojas).
// En una ventanita: «ir» cambia la ficha ahí mismo y el título es h2 (la página ya tiene su h1).
function armarFicha(evento, tocatas, buscarArtista, { ir = null, idTitulo = "" } = {}) {
  const hoy = hoyEnChile();
  const codigo = codigoFicha("tocatas", evento.id);
  const figura = nodo("figure", "figura-afiche");
  if (evento.afiche) {
    // Afiche principal + imágenes adicionales (afiche de la gira, alternativos), apiladas como un mazo.
    // 12.8: con más de una, tocar el afiche trae la siguiente al frente; el original se abre con
    // el botón «Ver afiche completo», bajo el crédito.
    const cartas = [
      { src: evento.afiche, medio: evento.medio, celu: evento.celu, alt: evento.alt || "Afiche de " + evento.titulo, titulo: "Afiche" },
      ...(evento.adicionales || []).filter(a => a && a.src)
    ];
    const varias = cartas.length > 1;
    const mazo = nodo("div", "mazo-afiches");
    const nodos = cartas.map((carta, i) => {
      const carta_ = nodo(varias ? "button" : "div", "afiche-completo");
      if (varias) carta_.type = "button";
      // En la ficha se muestra la versión mediana (más liviana)
      const img = afichePorTamano(imagen(carta.medio || carta.src, carta.alt || "Imagen adicional de " + evento.titulo), carta);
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
    globo.append(nodo("b", "", codigo || "BM"), nodo("b", "", evento.fecha.split("-").reverse().join("·")), estado);
    mira.append(globo);
    mazo.append(mira);
    setTimeout(() => { estado.textContent = "OK"; }, 3000);
    figura.append(mazo);
    if (evento.afichista) figura.append(creditoAfiche(evento, buscarArtista));
    figura.append(verCompleto);
  } else figura.append(aficheTipografico(evento));

  // Cabecera (11.2): el afiche fotocopiado de fondo, sello de estado, título recortado, los datos en un boleto con
  // íconos de cromo y, desde la 18.1, «Compartir» (y «Agregar al calendario» si viene) debajo del boleto.
  const cabeza = nodo("header", "hero-artista hero-tocata");
  if (evento.afiche) cabeza.style.setProperty("--fondo-hero", `url("${new URL(ruta(evento.celu || evento.medio || evento.mini || evento.afiche), document.baseURI).href}")`);
  const texto = nodo("div", "hero-artista-texto");
  if (codigo) texto.append(nodo("p", "codigo-ficha", codigo));
  const paradas = (evento.otrasFechas || []).filter(p => p && p.fecha);
  const etiquetas = nodo("p", "etiquetas-artista");
  etiquetas.append(nodo("span", "etiqueta-artista etiqueta-estado", evento.fecha > hoy ? "Próxima tocata" : evento.fecha === hoy ? "¡Es hoy!" : "Tocata archivada"));
  if (evento.ciudad) etiquetas.append(nodo("span", "etiqueta-artista visual", evento.ciudad));
  if (paradas.length) etiquetas.append(nodo("span", "etiqueta-artista etiqueta-gira", "Gira · " + (paradas.length + 1) + " fechas"));
  const titulo = nodo(ir ? "h2" : "h1", "nombre-artista titulo-tocata", evento.titulo);
  if (idTitulo) titulo.id = idTitulo;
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
  const acciones = nodo("div", "acciones-ficha");
  // 18.12: la ficha de una tocata que viene también vende: lleva a su página de entradas (ahí está todo para comprar)
  if (evento.fecha >= hoy && !evento.entradaLiberada && (evento.entrada || evento.tramos?.length || evento.ventaEntradas))
    acciones.append(enlace("Comprar entradas", "entradas/" + evento.id, "boton rojo boton-entradas-ficha"));
  acciones.append(botonCompartir(evento));
  if (evento.fecha >= hoy) acciones.append(botonCalendario(evento));
  texto.append(boleto, acciones);
  // 12.7: el afiche va en la misma cabecera, a la izquierda de los datos
  cabeza.append(figura, texto);
  // Sello de goma sobre la cabecera, del tono del afiche (18.1: sin el disco, que lo tapaba)
  const sello = nodo("span", "sello-tocata", evento.fecha > hoy ? "PRÓXIMA" : evento.fecha === hoy ? "¡HOY!" : "SE HIZO");
  sello.setAttribute("aria-hidden", "true");
  cabeza.append(sello);

  const librito = cuadernilloTocata(evento, buscarArtista);
  const pie = nodo("div", "pie-ficha");
  const mandar = enlace("¿Tienes registro de esta tocata? Toca aquí para hacérnoslo llegar", "registro?tocata=" + encodeURIComponent(evento.id), "boton boton-secundario mandar-registro");
  pie.append(mandar);
  // 18.11: en las que vienen, el aviso de fotos (y cómo pedir que te saquen), como en la puerta
  if (evento.fecha >= hoy) {
    const aviso = nodo("p", "aviso-fotos", "En esta tocata se sacan fotos para el archivo. Si no quieres salir, avisa en la puerta o escríbenos: ");
    aviso.append(enlace("cómo pedir que saquemos una foto", "privacidad#fotos", ""), ".");
    pie.append(aviso);
  }
  pie.append(navegacionTocatas(tocatas, evento, ir));
  return {
    nodos: [cabeza, librito.elemento, pie],
    montar() { recortar(titulo); librito.montar(); }
  };
}

// 11.2: cada ficha toma los dos tonos de su propio afiche (herramientas/imagenes.py)
function tonosDeFicha(caja, evento) {
  const tonos = (window.datosTonos || {})[evento.afiche] || {};
  for (const [variable, valor] of [["--acento", tonos.acento], ["--tinta-acento", tonos.tinta], ["--otro", tonos.otro], ["--tinta-otro", tonos.tintaOtro]]) {
    if (valor) caja.style.setProperty(variable, valor); else caja.style.removeProperty(variable);
  }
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
  ficha.classList.add("ficha-tocata-112");
  tonosDeFicha(ficha, evento);
  const armada = armarFicha(evento, tocatas, buscarArtista);
  const barra = nodo("div", "barra-ficha");
  barra.append(volver);
  ficha.append(barra, ...armada.nodos);
  armada.montar();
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

window.datosListos.then(datos => iniciarFicha(datos.tocatas, datos.artistaPorNombre));
