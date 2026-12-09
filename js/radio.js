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
  iniciarVideos(document.getElementById("xm"), radio.xm || []);
  iniciarRotacion(radio.rotacion || [], tocatas);
  const videoteca = document.getElementById("videoteca");
  iniciarVideos(videoteca, radio.videos || []);
  if (urlExterna(radio.canal)) {
    const canal = nodo("p", "canal-youtube");
    canal.append(externo("Ir al canal de YouTube", radio.canal, "boton"));
    videoteca.after(canal);
  }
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
function iniciarVideos(caja, lista) {
  if (!caja) return;
  for (const video of lista) caja.append(videoYoutube(video || {}));
}

// En rotación: el reproductor oficial de Spotify (con la portada) o un video de YouTube, según el enlace.
function reproductorDeTema(url) {
  const limpia = urlExterna(url);
  if (!limpia) return null;
  const spotify = limpia.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album)\/([A-Za-z0-9]+)/);
  if (spotify) {
    const marco = document.createElement("iframe");
    marco.src = "https://open.spotify.com/embed/" + spotify[1] + "/" + spotify[2] + "?utm_source=generator&theme=0";
    marco.title = "Reproductor de Spotify";
    marco.loading = "lazy";
    marco.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    marco.className = "reproductor-spotify";
    return marco;
  }
  if (idDeYoutube(limpia)) return videoYoutube({ url: limpia }).firstElementChild;
  return null;
}
function iniciarRotacion(lista, tocatas) {
  const caja = document.getElementById("rotaciones");
  for (const tema of lista) {
    if (!tema || !tema.tema) continue;
    const ficha = nodo("article", "rotacion");
    const reproductor = reproductorDeTema(tema.url);
    const portada = nodo("div", "rotacion-portada");
    if (reproductor) portada.append(reproductor);
    else {
      portada.classList.add("portada-vacia");
      portada.append(nodo("span", "", "♪"));
    }
    const detalle = nodo("div", "rotacion-texto");
    if (tema.ciudad) detalle.append(nodo("p", "meta", "Desde " + tema.ciudad));
    detalle.append(nodo("h3", "", tema.tema), nodo("p", "rotacion-banda", "de " + (tema.banda || "")));
    const acciones = nodo("div", "acciones");
    const escuchar = urlExterna(tema.url) || urlExterna(tema.perfil);
    if (escuchar) acciones.append(externo("Escuchar en " + (tema.plataforma || "su canal"), escuchar, "enlace-linea"));
    const tocata = tocatas.find(t => t.id === tema.tocata);
    if (tocata) acciones.append(enlace("Ver tocata", fichaURL(tocata.id), "enlace-linea"));
    detalle.append(acciones);
    ficha.append(portada, detalle);
    caja.append(ficha);
  }
}

window.datosListos.then(datos => iniciarRadio(datos.radio, datos.tocatas));
