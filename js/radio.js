// Warén FM: una demo en la página; los programas completos se descargan desde enlaces externos.
function minutos(segundos) {
  const s = Math.floor(segundos);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function iniciarRadio(radio, tocatas) {
  const equipo = document.getElementById("radio-equipo");
  const frente = nodo("div", "radio-frente");
  const pantalla = nodo("div", "pantalla-fm");
  const tipoPrograma = nodo("p", "meta");
  const tituloPrograma = nodo("h3");
  const medidor = nodo("div", "medidor");
  medidor.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 52; i++) {
    const barra = nodo("i");
    barra.style.height = (16 + 76 * Math.abs(Math.sin(i * .66) * Math.cos(i * .21))) + "%";
    barra.style.setProperty("--fase", (-i * .053) + "s");
    medidor.append(barra);
  }
  pantalla.append(tipoPrograma, tituloPrograma, medidor);
  const audio = nodo("audio");
  audio.controls = true;
  audio.preload = "metadata";
  const informacion = nodo("div", "radio-lista");
  const descripcion = nodo("p");
  const tituloCortes = nodo("h3", "", "Cortes del programa");
  const partes = nodo("ul", "cortes");
  const descarga = nodo("div", "descarga-programa");
  const estadoAudio = nodo("p", "subdato");
  estadoAudio.setAttribute("role", "status");
  informacion.append(descripcion, tituloCortes, partes, descarga);
  frente.append(pantalla, audio, estadoAudio);
  equipo.append(frente, informacion);

  function cargarPrograma(programa) {
    audio.pause();
    audio.src = ruta(programa.audio);
    audio.setAttribute("aria-label", "Escuchar " + programa.titulo);
    estadoAudio.textContent = "";
    tituloPrograma.textContent = programa.titulo;
    tipoPrograma.textContent = programa.tipo || "";
    descripcion.textContent = programa.descripcion || "";
    partes.replaceChildren();
    tituloCortes.hidden = !programa.cortes?.length;
    for (const corte of programa.cortes || []) {
      const item = nodo("li");
      const boton = nodo("button");
      boton.type = "button";
      boton.append(nodo("span", "", minutos(corte.segundo || 0)), document.createTextNode(corte.titulo || ""));
      boton.addEventListener("click", () => {
        function iniciarCorte() {
          audio.currentTime = Number(corte.segundo) || 0;
          audio.play().catch(() => { estadoAudio.textContent = "Pulsa reproducir en los controles de audio."; });
        }
        if (audio.readyState >= 1) iniciarCorte();
        else {
          audio.addEventListener("loadedmetadata", iniciarCorte, { once: true });
          audio.load();
        }
      });
      item.append(boton);
      partes.append(item);
    }
    descarga.replaceChildren();
    if (urlExterna(programa.descarga)) {
      descarga.append(externo("Descargar el programa completo", programa.descarga, "boton rojo"),
        nodo("p", "subdato", "Descarga gratuita desde un sitio externo."));
    }
  }
  audio.addEventListener("playing", () => { equipo.classList.add("suena"); estadoAudio.textContent = ""; });
  for (const evento of ["pause", "ended", "emptied", "error"]) {
    audio.addEventListener(evento, () => equipo.classList.remove("suena"));
  }
  audio.addEventListener("error", () => { estadoAudio.textContent = "No se pudo cargar este audio."; });
  const programas = radio.programas || [];
  if (programas.length) {
    if (programas.length > 1) {
      const selector = nodo("select");
      selector.setAttribute("aria-label", "Elegir programa");
      programas.forEach((p, i) => selector.add(new Option(p.titulo, String(i))));
      selector.addEventListener("change", () => cargarPrograma(programas[Number(selector.value)]));
      informacion.prepend(selector);
    }
    cargarPrograma(programas[0]);
  } else equipo.replaceChildren(nodo("p", "ticket-vacio", "La próxima emisión se anunciará aquí."));

  iniciarTransmisiones(radio.transmisiones || []);
  iniciarVideos(document.getElementById("xm"), radio.xm || [], { marca: "WARÉN XM", guia: false, rota: true });
  iniciarRotacion(radio.rotacion || [], tocatas);
  const videoteca = document.getElementById("videoteca");
  iniciarVideos(videoteca, radio.videos || [], { canal: radio.canal });
}

// Transmisiones oficiales: los programas completos, para descargar desde un sitio externo.
function iniciarTransmisiones(lista) {
  const caja = document.getElementById("transmisiones");
  if (!caja) return;
  const validas = lista.filter(t => t && t.titulo);
  if (!validas.length) {
    caja.append(nodo("p", "transmisiones-vacio", "Las transmisiones oficiales se publicarán aquí, para descargar gratis."));
    return;
  }
  const ul = nodo("ul", "transmisiones-lista");
  for (const t of validas) {
    const li = nodo("li");
    const texto = nodo("div");
    texto.append(nodo("strong", "", t.titulo));
    if (t.descripcion) texto.append(nodo("p", "", t.descripcion));
    li.append(texto);
    if (urlExterna(t.url)) li.append(externo("Descargar", t.url, "boton rojo"));
    ul.append(li);
  }
  caja.append(ul);
}

// Videos de YouTube: se ve la miniatura y el reproductor se carga solo al pulsar,
// así la página no carga YouTube (ni sus cookies) si nadie lo pide.
function idDeYoutube(url) {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("youtu.be")) return u.pathname.slice(1).split("/")[0];
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const partes = u.pathname.split("/");
    const i = partes.findIndex(p => p === "shorts" || p === "embed" || p === "live");
    return i >= 0 ? partes[i + 1] : "";
  } catch { return ""; }
}
function videoYoutube(video) {
  const tarjeta = nodo("article", "video-tarjeta");
  const id = idDeYoutube(video.url || "");
  const pantalla = nodo("div", "video-pantalla");
  if (!/^[\w-]{6,}$/.test(id)) {
    pantalla.classList.add("video-vacio");
    pantalla.append(nodo("span", "", "VIDEO POR CARGAR"));
    tarjeta.append(pantalla);
    return tarjeta;
  }
  const boton = nodo("button", "video-portada");
  boton.type = "button";
  boton.dataset.video = id;
  boton.setAttribute("aria-label", "Reproducir " + (video.titulo || "video") + " (carga YouTube)");
  const miniatura = imagen("https://i.ytimg.com/vi/" + id + "/hqdefault.jpg", "");
  miniatura.loading = "lazy";
  boton.append(miniatura, nodo("span", "video-play", "▶"));
  boton.addEventListener("click", () => {
    const marco = document.createElement("iframe");
    marco.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    marco.title = video.titulo || "Video de YouTube";
    marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    marco.allowFullscreen = true;
    pantalla.replaceChildren(marco);
  }, { once: true });
  pantalla.append(boton);
  tarjeta.append(pantalla);
  if (video.titulo || video.credito) {
    const pie = nodo("div", "video-pie");
    if (video.titulo) pie.append(nodo("h3", "", video.titulo));
    if (video.credito) pie.append(nodo("p", "", video.credito));
    tarjeta.append(pie);
  }
  return tarjeta;
}
// Televisor con canales (7.1): una pantalla y la lista de canales al lado. Cada canal es un video;
// al cambiar de canal hay un golpe de estática y el número de canal aparece en pantalla, como en una tele de verdad.
// YouTube sigue sin cargarse hasta que alguien aprieta play.
// Opciones: marca (nombre en el mueble), guia (lista de canales al lado), rota (pantalla trizada,
// para Warén XM) y canal (enlace al canal de YouTube, como un botón más de la tele).
function iniciarVideos(caja, lista, { marca = "BASURA-VISIÓN", guia: conGuia = true, rota = false, canal = "" } = {}) {
  if (!caja) return;
  const videos = lista.filter(v => v && v.url);
  if (!videos.length) { caja.append(nodo("p", "transmisiones-vacio", "Sin señal por ahora.")); return; }
  const numero = i => String(i + 1).padStart(2, "0");
  const nombreDe = v => v.titulo || "Señal sin identificar";
  const tele = nodo("div", "tele");
  const mueble = nodo("div", "tele-mueble");
  const pantalla = nodo("div", "tele-pantalla");
  const osd = nodo("span", "tele-osd");
  osd.setAttribute("aria-hidden", "true");
  const nieve = nodo("span", "tele-nieve");
  nieve.setAttribute("aria-hidden", "true");
  const panelTele = nodo("div", "tele-panel");
  const anterior = nodo("button", "tele-boton", "CH ▼");
  const siguiente = nodo("button", "tele-boton", "CH ▲");
  anterior.type = siguiente.type = "button";
  anterior.setAttribute("aria-label", "Canal anterior");
  siguiente.setAttribute("aria-label", "Canal siguiente");
  const led = nodo("i", "tele-led");
  led.setAttribute("aria-hidden", "true");
  panelTele.append(nodo("span", "tele-marca", marca), led, anterior, siguiente);
  if (urlExterna(canal)) {
    const youtube = externo("▶ YouTube", canal, "tele-boton tele-youtube");
    youtube.setAttribute("aria-label", "Ir al canal de YouTube (se abre en otra pestaña)");
    panelTele.append(youtube);
  }
  mueble.append(pantalla, panelTele);
  let trizadura = null;
  if (rota) {
    tele.classList.add("tele-rota");
    trizadura = nodo("span", "tele-trizadura");
    trizadura.setAttribute("aria-hidden", "true");
    trizadura.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-linecap="round" vector-effect="non-scaling-stroke">'
      + '<path vector-effect="non-scaling-stroke" d="M112 26 L160 6 M112 26 L150 0 M112 26 L160 30 M112 26 L138 90 M112 26 L96 90 M112 26 L60 62 L0 70 M112 26 L72 0 M112 26 L40 14 L0 10 M112 26 L126 54 L160 66" stroke-width="1.3" opacity=".6"/>'
      + '<path vector-effect="non-scaling-stroke" d="M104 20 L120 18 L124 32 L108 36 Z M98 12 L104 20 M120 18 L128 12 M124 32 L132 40 M108 36 L100 44" stroke-width="1.1" opacity=".85"/>'
      + '<path vector-effect="non-scaling-stroke" d="M86 34 L94 46 L82 50 M136 18 L144 24 L140 34 M70 60 L76 72 M118 60 L124 74" stroke-width=".8" opacity=".45"/></g>'
      + '<circle cx="112" cy="26" r="2.2" fill="#fff" opacity=".85"/></svg>';
  }
  const guia = nodo("div", "tele-guia");
  const ahora = nodo("div", "tele-ahora");
  ahora.setAttribute("aria-live", "polite");
  const canales = nodo("ol", "tele-canales");
  canales.setAttribute("aria-label", "Canales");
  const botones = videos.map((video, i) => {
    const boton = nodo("button", "tele-canal");
    boton.type = "button";
    boton.append(nodo("span", "tele-canal-numero", "CH " + numero(i)), nodo("span", "tele-canal-nombre", nombreDe(video)));
    if (video.credito) boton.append(nodo("small", "", video.credito));
    boton.addEventListener("click", () => sintonizar(i));
    const item = nodo("li");
    item.append(boton);
    canales.append(item);
    return boton;
  });
  guia.append(nodo("p", "tele-guia-titulo", "Guía de canales"), canales);
  tele.append(mueble);
  if (conGuia) tele.append(guia);
  else tele.classList.add("tele-sola");
  caja.append(tele);
  let actual = -1, esperaNieve = 0, esperaOsd = 0;
  function sintonizar(i, primera = false) {
    actual = (i + videos.length) % videos.length;
    const video = videos[actual];
    const tarjeta = videoYoutube({ ...video, titulo: video.titulo || "Canal " + numero(actual) });
    const nuevaPantalla = tarjeta.querySelector(".video-pantalla");
    pantalla.replaceChildren(nuevaPantalla, osd, nieve);
    if (trizadura) pantalla.append(trizadura);
    botones.forEach((b, n) => b.setAttribute("aria-pressed", String(n === actual)));
    ahora.replaceChildren(nodo("span", "tele-ahora-numero", "AHORA EN CH " + numero(actual)), nodo("strong", "", nombreDe(video)));
    if (video.credito) ahora.append(nodo("span", "", video.credito));
    osd.textContent = conGuia ? "CH " + numero(actual) : "CH " + numero(actual) + (video.titulo ? " · " + video.titulo : "");
    clearTimeout(esperaOsd); clearTimeout(esperaNieve);
    tele.classList.add("con-osd");
    esperaOsd = setTimeout(() => tele.classList.remove("con-osd"), 2600);
    if (!primera && !movimientoReducido.matches) {
      tele.classList.add("cambiando");
      esperaNieve = setTimeout(() => tele.classList.remove("cambiando"), 380);
    }
  }
  anterior.addEventListener("click", () => sintonizar(actual - 1));
  siguiente.addEventListener("click", () => sintonizar(actual + 1));
  sintonizar(0, true);
  guia.prepend(ahora);
}

// En rotación: la portada del tema es la imagen principal. Si hay video de YouTube,
// la portada es un botón que carga el reproductor ahí mismo (YouTube no se carga si nadie lo pide).
// Abajo van los enlaces a todas las plataformas donde está el tema.
function enlacesDeTema(tema) {
  const lista = (Array.isArray(tema.enlaces) ? tema.enlaces : [])
    .filter(e => e && urlExterna(e.url))
    .map(e => ({ plataforma: e.plataforma || "Escuchar", url: e.url }));
  // Formato antiguo del panel: un solo enlace (url) o el perfil del artista.
  if (!lista.length && urlExterna(tema.url)) lista.push({ plataforma: tema.plataforma || "Escuchar", url: tema.url });
  if (!lista.length && urlExterna(tema.perfil)) lista.push({ plataforma: tema.plataforma || "Perfil", url: tema.perfil });
  const yt = urlExterna(tema.youtube);
  if (yt && !lista.some(e => idDeYoutube(e.url))) lista.push({ plataforma: "YouTube", url: yt });
  return lista;
}
function portadaDeTema(tema) {
  const caja = nodo("div", "rotacion-portada");
  const id = idDeYoutube(urlExterna(tema.youtube) || "");
  const titulo = (tema.tema || "tema") + (tema.banda ? " de " + tema.banda : "");
  // Sin portada propia, se usa la imagen del video de YouTube (así basta con pegar el link).
  const valido = /^[\w-]{6,}$/.test(id);
  const origen = tema.portada || (valido ? "https://i.ytimg.com/vi/" + id + "/hq720.jpg" : "");
  const arte = origen ? imagen(origen, "Portada de " + titulo) : nodo("span", "portada-nota", "♪");
  if (arte.tagName === "IMG") {
    arte.loading = "lazy";
    let intentos = 0;
    arte.addEventListener("error", () => {
      // La imagen grande de YouTube no siempre existe: se prueba la mediana antes de rendirse.
      if (!tema.portada && valido && intentos++ === 0) { arte.src = "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg"; return; }
      // Si nada carga, queda la textura de fotocopia en vez de la imagen rota.
      arte.remove(); caja.classList.add("portada-vacia");
    });
  } else caja.classList.add("portada-vacia");
  if (!valido) {
    caja.append(arte);
    return caja;
  }
  const boton = nodo("button", "tema-play");
  boton.type = "button";
  boton.setAttribute("aria-label", "Reproducir " + titulo + " (carga YouTube)");
  boton.append(arte, nodo("span", "video-play", "▶"));
  boton.addEventListener("click", () => {
    const marco = document.createElement("iframe");
    marco.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    marco.title = titulo + " en YouTube";
    marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    marco.allowFullscreen = true;
    caja.classList.add("sonando");
    caja.replaceChildren(marco);
  }, { once: true });
  caja.append(boton);
  return caja;
}
function iniciarRotacion(lista, tocatas) {
  const caja = document.getElementById("rotaciones");
  for (const tema of lista) {
    if (!tema || !tema.tema) continue;
    const ficha = nodo("article", "rotacion");
    const detalle = nodo("div", "rotacion-texto");
    if (tema.ciudad) detalle.append(nodo("p", "meta", "Desde " + tema.ciudad));
    detalle.append(nodo("h3", "", tema.tema), nodo("p", "rotacion-banda", "de " + (tema.banda || "")));
    const enlaces = enlacesDeTema(tema);
    if (enlaces.length) {
      const plataformas = nodo("ul", "plataformas");
      plataformas.setAttribute("aria-label", "Escuchar " + tema.tema + " en");
      for (const e of enlaces) {
        const li = nodo("li");
        li.append(externo(e.plataforma, e.url, "plataforma"));
        plataformas.append(li);
      }
      detalle.append(plataformas);
    }
    const tocata = tocatas.find(t => t.id === tema.tocata);
    if (tocata) {
      const acciones = nodo("div", "acciones");
      acciones.append(enlace("Ver tocata", fichaURL(tocata.id), "enlace-linea"));
      detalle.append(acciones);
    }
    ficha.append(portadaDeTema(tema), detalle);
    caja.append(ficha);
  }
}

window.datosListos.then(datos => iniciarRadio(datos.radio, datos.tocatas));
