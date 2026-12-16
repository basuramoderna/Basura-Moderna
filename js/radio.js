// Warén FM (waren-fm.html): el equipo con la demo, las transmisiones oficiales, la cabina del DJ
// (codec), Warén XM con su canal de estática, Rotación semanal y la Videoteca.
// YouTube no se carga hasta que alguien aprieta play, y sus imágenes salen de la copia local
// (assets/espejo/) cuando la construcción automática ya la hizo.
function minutos(segundos) {
  const s = Math.floor(segundos);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function iniciarRadio(radio, tocatas, datosRadio = {}) {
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
  audio.preload = "metadata";
  // Controles propios (9.6): una barra de reproductor de los 2000 que sigue a la paleta de BM//OS.
  const barraAudio = nodo("div", "barra-audio");
  const tocar = nodo("button", "barra-audio-play");
  tocar.type = "button";
  tocar.setAttribute("aria-label", "Reproducir");
  tocar.append(nodo("span", "", "▶"));
  const avance = Object.assign(nodo("input", "barra-audio-avance"), { type: "range", min: 0, max: 1000, value: 0, step: 1 });
  avance.setAttribute("aria-label", "Posición en el programa");
  const reloj = nodo("span", "barra-audio-tiempo", "0:00 / 0:00");
  const volumen = Object.assign(nodo("input", "barra-audio-volumen"), { type: "range", min: 0, max: 100, value: 80, step: 1 });
  volumen.setAttribute("aria-label", "Volumen");
  const altavoz = nodo("span", "barra-audio-altavoz", "🔊");
  altavoz.setAttribute("aria-hidden", "true");
  barraAudio.append(tocar, avance, reloj, altavoz, volumen);
  const llenar = rango => rango.style.setProperty("--lleno", (100 * (rango.value - rango.min) / (rango.max - rango.min)) + "%");
  const pintarTiempo = () => {
    const total = isFinite(audio.duration) ? audio.duration : 0;
    if (!arrastrando) avance.value = total ? Math.round(1000 * audio.currentTime / total) : 0;
    llenar(avance);
    reloj.textContent = minutos(audio.currentTime || 0) + " / " + minutos(total);
  };
  let arrastrando = false;
  tocar.addEventListener("click", () => {
    if (audio.paused) audio.play().catch(() => { estadoAudio.textContent = "No se pudo reproducir este audio."; });
    else audio.pause();
  });
  avance.addEventListener("input", () => { arrastrando = true; llenar(avance); });
  avance.addEventListener("change", () => {
    arrastrando = false;
    if (isFinite(audio.duration)) audio.currentTime = audio.duration * avance.value / 1000;
  });
  volumen.addEventListener("input", () => { audio.volume = volumen.value / 100; llenar(volumen); });
  audio.volume = .8;
  llenar(volumen);
  for (const evento of ["timeupdate", "loadedmetadata", "durationchange", "emptied"]) audio.addEventListener(evento, pintarTiempo);
  const pintarBoton = () => {
    tocar.firstChild.textContent = audio.paused ? "▶" : "❚❚";
    tocar.setAttribute("aria-label", audio.paused ? "Reproducir" : "Pausar");
  };
  for (const evento of ["play", "pause", "ended", "emptied"]) audio.addEventListener(evento, pintarBoton);
  const informacion = nodo("div", "radio-lista");
  const descripcion = nodo("p");
  const tituloCortes = nodo("h3", "", "Cortes del programa");
  const partes = nodo("ul", "cortes");
  const descarga = nodo("div", "descarga-programa");
  const estadoAudio = nodo("p", "subdato");
  estadoAudio.setAttribute("role", "status");
  informacion.append(descripcion, tituloCortes, partes, descarga);
  frente.append(pantalla, audio, barraAudio, estadoAudio);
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
      const segundo = Number(String(corte.segundo ?? 0).replace(",", ".")) || 0;  // en el panel es texto (admite decimales)
      const item = nodo("li");
      const boton = nodo("button");
      boton.type = "button";
      boton.append(nodo("span", "", minutos(segundo)), document.createTextNode(corte.titulo || ""));
      boton.addEventListener("click", () => {
        function iniciarCorte() {
          audio.currentTime = segundo;
          audio.play().catch(() => { estadoAudio.textContent = "Pulsa ▶ en la barra del reproductor."; });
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
  // Warén XM siempre tiene un canal de pura estática, al final del dial.
  const estatica = { estatica: true, titulo: radio.estatica?.titulo || "Estática de protesta", texto: radio.estatica?.texto || "" };
  const xm = document.getElementById("xm");
  if (radio.xmProximamente) {
    // Mientras no abre: la tele queda en estática fija y la cruzan las cintas (9.6)
    iniciarVideos(xm, [{ ...estatica, titulo: "", texto: "" }], { marca: "WARÉN XM", guia: false, rota: true });
    xm?.classList.add("xm-proximamente");
    clausurar(xm);
  } else iniciarVideos(xm, [...(radio.xm || []), estatica], { marca: "WARÉN XM", guia: false, rota: true });
  iniciarCodec(radio.codec || {}, datosRadio);
  iniciarRotacion(radio, datosRadio.artistas || []);
  const videoteca = document.getElementById("videoteca");
  iniciarVideos(videoteca, radio.videos || [], { azar: true });
}

// Transmisiones oficiales: los programas completos, para descargar desde un sitio externo.
function iniciarTransmisiones(lista) {
  const caja = document.getElementById("transmisiones");
  if (!caja) return;
  const validas = lista.filter(t => t && t.titulo);
  if (!validas.length) {
    caja.append(nodo("p", "transmisiones-vacio", "Sin transmisiones todavía. Cuando salgan, se descargan gratis desde aquí."));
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
  const miniatura = imagen(copiaLocal("yt:" + id, "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"), "");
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
// Estática de protesta: un canal de pura nieve, con su texto encima. No descarga nada.
// La tarjeta trae su propio «detener», para apagar la nieve al cambiar de canal.
function canalDeEstatica(canal) {
  const tarjeta = nodo("article", "video-tarjeta");
  const pantalla = nodo("div", "video-pantalla estatica-protesta");
  const lienzo = nodo("canvas");
  lienzo.width = 320; lienzo.height = 180;
  lienzo.setAttribute("aria-hidden", "true");
  pantalla.append(lienzo);
  if (canal.titulo || canal.texto) {
    const texto = nodo("p", "estatica-texto");
    if (canal.titulo) texto.append(nodo("strong", "", canal.titulo));
    if (canal.texto) texto.append(nodo("span", "", canal.texto));
    pantalla.append(texto);
  }
  tarjeta.append(pantalla);
  const ctx = lienzo.getContext("2d", { alpha: false });
  const nieve = texturasDeRuido(5, 110, 60, 128).map(t => ctx.createPattern(t, "repeat"));
  let cuadro = 0, pedido = 0, ultimo = 0;
  const dibujar = () => {
    ctx.setTransform(1, 0, 0, 1, -Math.random() * 128, -Math.random() * 128);
    ctx.fillStyle = nieve[cuadro++ % nieve.length];
    ctx.fillRect(0, 0, lienzo.width + 128, lienzo.height + 128);
  };
  const bucle = t => {
    pedido = requestAnimationFrame(bucle);
    if (t - ultimo > 60) { ultimo = t; dibujar(); }
  };
  dibujar();
  if (!movimientoReducido.matches) pedido = requestAnimationFrame(bucle);
  tarjeta.detener = () => cancelAnimationFrame(pedido);
  return tarjeta;
}

// Televisor con canales (7.1): una pantalla y la lista de canales al lado. Cada canal es un video;
// al cambiar de canal hay un golpe de estática y el número de canal aparece en pantalla, como en una tele de verdad.
// YouTube sigue sin cargarse hasta que alguien aprieta play.
// Opciones: marca (nombre en el mueble), guia (lista de canales al lado), rota (pantalla trizada,
// para Warén XM), canal (enlace al canal de YouTube, como un botón más de la tele) y azar (9.10: botón
// «CH ?» que salta a un canal al azar, con nieve y el número dando vueltas como en la tocata aleatoria).
function iniciarVideos(caja, lista, { marca = "BASURA-VISIÓN", guia: conGuia = true, rota = false, canal = "", azar = false } = {}) {
  if (!caja) return;
  const videos = lista.filter(v => v && (v.url || v.estatica));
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
  const anterior = nodo("button", "boton-sistema tele-boton", "CH ▼");
  const siguiente = nodo("button", "boton-sistema tele-boton", "CH ▲");
  anterior.type = siguiente.type = "button";
  anterior.setAttribute("aria-label", "Canal anterior");
  siguiente.setAttribute("aria-label", "Canal siguiente");
  const led = nodo("i", "tele-led");
  led.setAttribute("aria-hidden", "true");
  panelTele.append(nodo("span", "tele-marca", marca), led, anterior, siguiente);
  if (azar && videos.length > 1) {
    const dado = nodo("button", "boton-sistema tele-boton tele-azar", "CH ?");
    dado.type = "button";
    dado.setAttribute("aria-label", "Canal al azar");
    dado.addEventListener("click", () => canalAlAzar());
    panelTele.append(dado);
  } else if (urlExterna(canal)) {
    const youtube = externo("▶ YouTube", canal, "boton-sistema tele-boton tele-youtube");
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
  let actual = -1, esperaNieve = 0, esperaOsd = 0, alAire = null;
  function sintonizar(i, primera = false) {
    actual = (i + videos.length) % videos.length;
    const video = videos[actual];
    alAire?.detener?.();
    const tarjeta = video.estatica ? canalDeEstatica(video) : videoYoutube({ ...video, titulo: video.titulo || "Canal " + numero(actual) });
    alAire = tarjeta;
    const nuevaPantalla = tarjeta.querySelector(".video-pantalla");
    pantalla.replaceChildren(nuevaPantalla, osd, nieve);
    if (trizadura) pantalla.append(trizadura);
    botones.forEach((b, n) => b.setAttribute("aria-pressed", String(n === actual)));
    // La guía se desplaza sola (sin mover la página) hasta dejar el canal elegido a la vista
    if (!primera && conGuia) {
      const caja = canales.getBoundingClientRect(), fila = botones[actual].getBoundingClientRect();
      if (fila.top < caja.top || fila.bottom > caja.bottom) canales.scrollBy({ top: fila.top - caja.top - (caja.height - fila.height) / 2, behavior: movimientoReducido.matches ? "auto" : "smooth" });
    }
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
  // «CH ?»: nieve con el número girando hasta caer en un canal distinto del actual
  const rotuloAzar = nodo("span", "tele-azar-rotulo");
  rotuloAzar.setAttribute("aria-hidden", "true");
  let girandoAzar = 0;
  function canalAlAzar() {
    const destino = (actual + 1 + Math.floor(Math.random() * (videos.length - 1))) % videos.length;
    if (movimientoReducido.matches) { sintonizar(destino); return; }
    clearInterval(girandoAzar);
    alAire?.detener?.();
    pantalla.querySelector("iframe")?.remove();  // que no siga sonando el video anterior bajo la nieve
    pantalla.append(rotuloAzar);
    tele.classList.add("cambiando", "al-azar");
    const inicio = performance.now();
    girandoAzar = setInterval(() => {
      const fin = performance.now() - inicio > 650;
      rotuloAzar.textContent = "CH " + numero(fin ? destino : Math.floor(Math.random() * videos.length));
      if (!fin) return;
      clearInterval(girandoAzar);
      setTimeout(() => {
        tele.classList.remove("al-azar");
        sintonizar(destino);
      }, 260);
    }, 55);
  }
  anterior.addEventListener("click", () => sintonizar(actual - 1));
  siguiente.addEventListener("click", () => sintonizar(actual + 1));
  sintonizar(0, true);
  guia.prepend(ahora);
}

// Rotación semanal (9.6; antes «En rotación»): la música de la semana, una semana por fila de la planilla («semanas»).
// Cada disco es un CD con la portada impresa (como en Poolsuite); al darle play gira y suena el tema
// desde YouTube, con el reproductor escondido. Sin YouTube, suena el de Spotify (también escondido).
// Nada de eso se carga hasta que alguien aprieta play.
const PLATAFORMAS_DISCO = [["spotify", "Spotify"], ["bandcamp", "Bandcamp"], ["youtube", "YouTube"]];
function semanasDeRotacion(radio) {
  if (Array.isArray(radio.semanas) && radio.semanas.length) return [...radio.semanas].sort((a, b) => a.semana - b.semana);
  // Formato anterior a la 9.6: una sola lista de temas
  const discos = (radio.rotacion || []).map(t => {
    const de = nombre => (t.enlaces || []).find(e => (e.plataforma || "").toLowerCase() === nombre)?.url || "";
    return { tema: t.tema, banda: t.banda, ciudad: t.ciudad, youtube: t.youtube, spotify: de("spotify"), bandcamp: de("bandcamp"), tocata: t.tocata };
  });
  return discos.length ? [{ semana: 1, discos }] : [];
}
function idDeSpotify(url) {
  const m = /open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/.exec(url || "");
  return m ? m[1] + "/" + m[2] : "";
}
let discoSonando = null;  // solo un disco suena a la vez
// Spotify trae su propio control remoto (iFrame API): se carga una sola vez, al primer play.
let apiSpotify = null;
function cargarApiSpotify() {
  apiSpotify ||= new Promise(listo => {
    window.onSpotifyIframeApiReady = listo;
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.head.append(script);
  });
  return apiSpotify;
}
// Giro del CD con algo de física (9.8): medido en Poolsuite, el disco llega a su velocidad máxima,
// unas 3 vueltas por segundo, en poco menos de 2 segundos, con aceleración pareja como un motor.
// Al pausar se va frenando de a poco. Con movimiento apagado no gira.
function giroDeCd(cd) {
  const VELOCIDAD = 1080;            // grados por segundo a toda marcha (3 vueltas por segundo)
  const ACELERACION = VELOCIDAD / 1.8;  // llega a toda marcha en 1,8 s
  const FRENADO = VELOCIDAD / 1.4;      // se detiene en 1,4 s
  let angulo = 0, velocidad = 0, meta = 0, ultimo = 0, pedido = 0;
  const paso = t => {
    const dt = Math.min(.05, (t - (ultimo || t)) / 1000);
    ultimo = t;
    velocidad = meta > velocidad ? Math.min(meta, velocidad + ACELERACION * dt) : Math.max(meta, velocidad - FRENADO * dt);
    angulo = (angulo + velocidad * dt) % 360;
    cd.style.transform = `rotate(${angulo.toFixed(2)}deg)`;
    if (meta === 0 && velocidad === 0) { pedido = 0; ultimo = 0; return; }
    pedido = requestAnimationFrame(paso);
  };
  return si => {
    meta = si && !movimientoReducido.matches ? VELOCIDAD : 0;
    if (!pedido && (meta || velocidad)) pedido = requestAnimationFrame(paso);
  };
}
// 9.7: un solo equipo manda. El reproductor de YouTube o Spotify queda escondido detrás del equipo
// y solo se oye. (Decisión del colectivo: YouTube y Spotify piden que su reproductor se vea; si algún
// día dejan de sonar escondidos, se vuelve a mostrar en radio.css.)
// 9.8: botones de casetera (play y pausa por separado, el que está apretado queda hundido),
// barra de avance que se puede arrastrar y botones de las plataformas con pictogramas.
// Volumen de la rotación (9.10): uno para todos los discos; se recuerda solo en este navegador
const volumenRotacion = { nivel: 80, mudo: false, perillas: new Set(), controles: new Set() };
try {
  const guardado = JSON.parse(localStorage.getItem("bm-volumen-rotacion") || "null");
  if (guardado && Number.isFinite(guardado.nivel)) Object.assign(volumenRotacion, { nivel: Math.min(100, Math.max(0, guardado.nivel)), mudo: !!guardado.mudo });
} catch {}
function pintarVolumen() {
  const { nivel, mudo } = volumenRotacion;
  for (const { perilla, silenciar, cifra } of volumenRotacion.perillas) {
    perilla.value = nivel;
    perilla.style.setProperty("--lleno", (mudo ? 0 : nivel) + "%");
    silenciar.setAttribute("aria-pressed", String(mudo));
    cifra.textContent = mudo ? "MUDO" : String(nivel).padStart(3, "0");
  }
}
function fijarVolumen(nivel, mudo) {
  Object.assign(volumenRotacion, { nivel, mudo });
  pintarVolumen();
  for (const control of volumenRotacion.controles) control.volumen();
  try { localStorage.setItem("bm-volumen-rotacion", JSON.stringify({ nivel: volumenRotacion.nivel, mudo: volumenRotacion.mudo })); } catch {}
}
function discoDeRotacion(disco, artistas, eventos = {}) {
  const titulo = disco.tema + (disco.banda ? " de " + disco.banda : "");
  const youtube = idDeYoutube(urlExterna(disco.youtube) || "");
  const conYoutube = /^[\w-]{6,}$/.test(youtube);
  const spotify = idDeSpotify(urlExterna(disco.spotify) || "");
  const suena = conYoutube || !!spotify;
  const ficha = nodo("article", "disco-rotacion");
  // Portada: la copia local que hace la construcción; si falta, la imagen del video de YouTube.
  const clave = "disco:" + (urlExterna(disco.spotify) || urlExterna(disco.youtube) || urlExterna(disco.bandcamp) || "");
  const portada = copiaLocal(clave, "") || (conYoutube ? copiaLocal("yt:" + youtube, "https://i.ytimg.com/vi/" + youtube + "/hqdefault.jpg") : "");
  // El CD: la portada impresa en todo el disco, el brillo tornasol y el centro de plástico punteado.
  const cd = nodo("div", "cd");
  cd.setAttribute("aria-hidden", "true");
  if (portada) {
    const arte = imagen(portada, "");
    arte.loading = "lazy";
    arte.addEventListener("error", () => { arte.remove(); cd.classList.add("cd-liso"); });
    cd.append(arte);
  } else cd.classList.add("cd-liso");
  cd.append(nodo("span", "cd-brillo"), nodo("span", "cd-centro"));
  const girar = giroDeCd(cd);
  // La pantalla negra: de dónde es (arriba, en color secundario), el tema y la banda, y los mandos.
  const pantalla = nodo("div", "disco-pantalla");
  if (disco.ciudad) pantalla.append(nodo("p", "meta", "Desde " + disco.ciudad));
  // «de [[Banda]]» o «de [[A]] y [[B]]», con los corchetes a la vista (9.10): el nombre de quien tiene
  // ficha en el sitio lleva a ella; las bandas invitadas sin ficha quedan como texto
  const buscar = nombre => artistas.find(a => [a.nombre, ...(a.alias || [])].some(n => claveArtista(n) === claveArtista(nombre)));
  const autores = disco.artistas && disco.artistas.length ? disco.artistas : [disco.banda].filter(Boolean);
  const autoria = nodo("p", "rotacion-banda");
  autores.forEach((nombre, i) => {
    const artista = buscar(nombre);
    const marca = artista ? enlace("[[" + nombre + "]]", "artista.html?id=" + encodeURIComponent(artista.id), "corchetes") : nodo("span", "corchetes", "[[" + nombre + "]]");
    if (artista) marca.title = "Ficha de " + artista.nombre;
    autoria.append(i === 0 ? "de " : i === autores.length - 1 ? " y " : ", ", marca);
  });
  pantalla.append(nodo("h3", "", disco.tema), autoria);
  const mandos = nodo("div", "disco-mandos");
  pantalla.append(mandos);
  const reproductor = nodo("div", "disco-video");
  reproductor.setAttribute("aria-hidden", "true");
  const progreso = nodo("div", "disco-progreso");
  const avance = Object.assign(nodo("input", "disco-avance"), { type: "range", min: 0, max: 1000, value: 0, step: 1 });
  avance.setAttribute("aria-label", "Avance de " + titulo);
  const reloj = nodo("span", "disco-tiempo", "0:00 / --:--");
  progreso.append(avance, reloj);
  // Volumen (9.10), donde antes iba «Ver ficha del artista». Es uno solo para toda la rotación:
  // moverlo en un disco mueve los demás. YouTube lo obedece; el control remoto de Spotify no tiene
  // volumen, así que en los discos que suenan desde Spotify queda apagado.
  const volumen = nodo("div", "disco-volumen");
  const silenciar = nodo("button", "disco-silenciar", "VOL");
  silenciar.type = "button";
  silenciar.setAttribute("aria-pressed", "false");
  silenciar.setAttribute("aria-label", "Silenciar la rotación");
  const perilla = Object.assign(nodo("input", "disco-nivel"), { type: "range", min: 0, max: 100, step: 1, value: volumenRotacion.nivel });
  perilla.setAttribute("aria-label", "Volumen de la rotación");
  const cifra = nodo("span", "disco-tiempo disco-cifra");
  volumen.append(silenciar, perilla, cifra);
  // En iPhone y iPad el volumen lo mandan solo los botones del teléfono (Safari no deja que una
  // página lo cambie), así que ahí el control no aparece
  if (esIOS) volumen.hidden = true;
  else if (!conYoutube) {
    perilla.disabled = silenciar.disabled = true;
    volumen.title = "Spotify no deja cambiar el volumen desde aquí: usa el del equipo";
  }
  volumenRotacion.perillas.add({ perilla, silenciar, cifra });
  pintarVolumen();
  perilla.addEventListener("input", () => fijarVolumen(Number(perilla.value), false));
  silenciar.addEventListener("click", () => fijarVolumen(volumenRotacion.nivel, !volumenRotacion.mudo));
  if (suena) {
    const play = nodo("button", "tecla-casetera tecla-play");
    const pausa = nodo("button", "tecla-casetera tecla-pausa");
    play.type = pausa.type = "button";
    play.innerHTML = '<span aria-hidden="true">▶</span>';
    pausa.innerHTML = '<span aria-hidden="true">❚❚</span>';
    play.setAttribute("aria-label", "Reproducir " + titulo);
    pausa.setAttribute("aria-label", "Pausar " + titulo);
    play.setAttribute("aria-pressed", "false");
    pausa.setAttribute("aria-pressed", "false");
    mandos.append(play, pausa);
    let marco = null, spot = null, cargado = false, duracion = 0, arrastrando = false;
    const mandar = (orden, args = []) => marco?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: orden, args }), "*");
    // estado: "parado" (las dos teclas arriba), "sonando" (play hundida) o "pausado" (pausa hundida)
    const poner = estado => {
      play.setAttribute("aria-pressed", String(estado === "sonando"));
      pausa.setAttribute("aria-pressed", String(estado === "pausado"));
      ficha.classList.toggle("girando", estado === "sonando");
      girar(estado === "sonando");
      if (estado === "sonando" && discoSonando && discoSonando !== control) discoSonando.pausar();
      if (estado === "sonando") discoSonando = control;
      eventos.alCambiar?.(control, estado);
    };
    const mostrarTiempo = (actual, total) => {
      if (total > 0) duracion = total;
      if (!arrastrando && duracion) avance.value = Math.round(1000 * actual / duracion);
      avance.style.setProperty("--lleno", (avance.value / 10) + "%");
      reloj.textContent = minutos(actual || 0) + " / " + (duracion ? minutos(duracion) : "--:--");
      control.segundo = actual || 0;
      control.duracion = duracion;
      eventos.alAvanzar?.(control);
    };
    // Lo que el resto de la rotación (pasar al siguiente, la pantalla bloqueada) puede pedirle a este disco
    const control = {
      disco, portada, segundo: 0, duracion: 0,
      reproducir: () => play.click(),
      pausar: () => { if (!cargado) return; if (conYoutube) mandar("pauseVideo"); else spot?.pause(); poner("pausado"); },
      saltar: segundo => { if (!cargado) return; if (conYoutube) mandar("seekTo", [segundo, true]); else spot?.seek(segundo); },
      volumen: () => { if (!cargado || !conYoutube) return; mandar("setVolume", [volumenRotacion.mudo ? 0 : volumenRotacion.nivel]); }
    };
    volumenRotacion.controles.add(control);
    ficha.control = control;
    // Terminó el tema: las teclas se levantan y la rotación pasa al siguiente disco
    const terminar = () => { poner("parado"); eventos.alTerminar?.(control); };
    const abrir = () => {
      cargado = true;
      if (conYoutube) {
        marco = document.createElement("iframe");
        marco.title = titulo + " en YouTube";
        marco.tabIndex = -1;
        marco.allow = "autoplay; encrypted-media";
        marco.src = "https://www.youtube-nocookie.com/embed/" + youtube + "?autoplay=1&controls=0&disablekb=1&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
        // YouTube cuenta cómo va: estado, segundo actual y duración
        marco.addEventListener("load", () => {
          marco.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
          control.volumen();
        });
        addEventListener("message", e => {
          if (e.source !== marco.contentWindow) return;
          try {
            const info = JSON.parse(e.data).info || {};
            if (info.playerState === 1) { if (!control.conVolumen) { control.conVolumen = true; control.volumen(); } poner("sonando"); }
            else if (info.playerState === 2) poner("pausado");
            else if (info.playerState === 0 && ficha.classList.contains("girando")) terminar();
            if (typeof info.currentTime === "number" || typeof info.duration === "number") mostrarTiempo(info.currentTime ?? 0, info.duration ?? 0);
          } catch {}
        });
        reproductor.append(marco);
      } else {
        const lugar = nodo("div");
        reproductor.append(lugar);
        cargarApiSpotify().then(api => api.createController(lugar, { uri: "spotify:" + spotify.replace("/", ":"), width: 200, height: 80 }, c => {
          spot = c;
          c.addListener("ready", () => c.play());
          let ultimaPosicion = 0;
          c.addListener("playback_update", e => {
            const d = e.data || {};
            // Spotify no avisa «terminó»: se nota porque se detiene al final o vuelve a cero solo
            const fin = d.isPaused && d.duration > 0 && (d.position >= d.duration - 800 || (d.position === 0 && ultimaPosicion > d.duration - 3000));
            ultimaPosicion = d.position || 0;
            if (fin && ficha.classList.contains("girando")) terminar();
            else if (!d.isPaused) poner("sonando");
            else if (cargado && ficha.classList.contains("girando")) poner("pausado");
            mostrarTiempo((d.position || 0) / 1000, (d.duration || 0) / 1000);
          });
        }));
      }
      poner("sonando");
    };
    play.addEventListener("click", () => {
      if (!cargado) { abrir(); return; }
      if (conYoutube) mandar("playVideo"); else spot?.resume();
      poner("sonando");
    });
    pausa.addEventListener("click", () => {
      if (!cargado) return;
      if (conYoutube) mandar("pauseVideo"); else spot?.pause();
      poner("pausado");
    });
    avance.addEventListener("input", () => {
      arrastrando = true;
      avance.style.setProperty("--lleno", (avance.value / 10) + "%");
      if (duracion) reloj.textContent = minutos(duracion * avance.value / 1000) + " / " + minutos(duracion);
    });
    avance.addEventListener("change", () => {
      arrastrando = false;
      if (!duracion) return;
      const segundo = duracion * avance.value / 1000;
      control.saltar(segundo);
    });
  } else progreso.hidden = true;
  // Botones de las plataformas: pictogramas de cromo sobre colores propios, para que no parezcan mandos
  const enlaces = PLATAFORMAS_DISCO.filter(([campo]) => urlExterna(disco[campo]));
  if (enlaces.length) {
    const plataformas = nodo("ul", "plataformas-disco");
    plataformas.setAttribute("aria-label", "Escuchar " + disco.tema + " en");
    for (const [campo, nombre] of enlaces) {
      const li = nodo("li");
      const a = externo("", disco[campo], "plataforma-disco plataforma-" + campo);
      a.innerHTML = iconoCromo(tipoDeRed(nombre, disco[campo])[0]);
      a.append(nodo("span", "solo-lector", nombre));
      a.title = "Escuchar en " + nombre;
      li.append(a);
      plataformas.append(li);
    }
    mandos.append(plataformas);
  }
  const equipo = nodo("div", "disco-equipo");
  equipo.append(pantalla, progreso);
  if (suena) equipo.append(volumen);
  const plato = nodo("div", "tocadiscos");
  plato.append(equipo, cd);
  ficha.append(plato, reproductor);
  return ficha;
}
// Pantalla bloqueada del celular (9.9): título, banda, portada y los botones de reproducir, pausar,
// anterior y siguiente, con la Media Session del navegador. Como el sonido sale de YouTube o Spotify
// escondidos (en otro dominio), la página toca además un audio en silencio para que el teléfono
// le haga caso a ella. En iPhone y iPad no se usa ese silencio: allá un segundo audio puede
// cortar el de YouTube, así que el teléfono muestra los controles que ponga YouTube.
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let audioSilencio = null;
function silencio(si) {
  if (esIOS || !("mediaSession" in navigator)) return;
  if (si && !audioSilencio) {
    // 10 s de silencio hechos aquí mismo (WAV de 8 kHz): no se descarga nada
    const muestras = 80000, cabecera = new DataView(new ArrayBuffer(44));
    const texto = (o, t) => [...t].forEach((c, i) => cabecera.setUint8(o + i, c.charCodeAt(0)));
    texto(0, "RIFF"); cabecera.setUint32(4, 36 + muestras, true); texto(8, "WAVEfmt ");
    cabecera.setUint32(16, 16, true); cabecera.setUint16(20, 1, true); cabecera.setUint16(22, 1, true);
    cabecera.setUint32(24, 8000, true); cabecera.setUint32(28, 8000, true); cabecera.setUint16(32, 1, true);
    cabecera.setUint16(34, 8, true); texto(36, "data"); cabecera.setUint32(40, muestras, true);
    audioSilencio = new Audio(URL.createObjectURL(new Blob([cabecera, new Uint8Array(muestras).fill(128)], { type: "audio/wav" })));
    audioSilencio.loop = true;
  }
  if (!audioSilencio) return;
  if (si) audioSilencio.play().catch(() => {});
  else audioSilencio.pause();
}
function anunciarEnPantalla(control, estado, acciones) {
  if (!("mediaSession" in navigator)) return;
  const sesion = navigator.mediaSession;
  const { disco, portada } = control;
  const arte = portada ? [{ src: new URL(portada, location.href).href, sizes: "512x512", type: portada.endsWith(".webp") ? "image/webp" : "image/jpeg" }] : [];
  sesion.metadata = new MediaMetadata({ title: disco.tema, artist: disco.banda || "", album: "Rotación semanal · Warén FM", artwork: arte });
  sesion.playbackState = estado === "sonando" ? "playing" : estado === "pausado" ? "paused" : "none";
  for (const [accion, f] of Object.entries(acciones)) {
    try { sesion.setActionHandler(accion, f); } catch {}
  }
  silencio(estado === "sonando");
}
function posicionEnPantalla(control) {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState || !control.duracion) return;
  try { navigator.mediaSession.setPositionState({ duration: control.duracion, position: Math.min(control.segundo, control.duracion), playbackRate: 1 }); } catch {}
}

// Los eventos de una lista de discos que suenan en orden (la semana al aire o una semana archivada):
// al terminar un tema suena el siguiente (9.9) y la pantalla bloqueada ofrece anterior y siguiente.
function eventosDeLista(lista, extra = {}) {
  const sonables = () => lista().filter(Boolean);
  const vecino = (control, paso) => { const l = sonables(); return l[l.indexOf(control) + paso]; };
  return {
    alTerminar: control => vecino(control, 1)?.reproducir(),
    alAvanzar: control => { posicionEnPantalla(control); extra.alAvanzar?.(control); },
    alCambiar: (control, estado) => {
      extra.alCambiar?.(control, estado);
      anunciarEnPantalla(control, estado, {
        play: () => control.reproducir(),
        pause: () => control.pausar(),
        previoustrack: vecino(control, -1) ? () => vecino(control, -1).reproducir() : null,
        nexttrack: vecino(control, 1) ? () => vecino(control, 1).reproducir() : null,
        seekto: e => control.saltar(e.seekTime)
      });
    }
  };
}
const autoriaEnTexto = disco => {
  const autores = disco.artistas && disco.artistas.length ? disco.artistas : [disco.banda].filter(Boolean);
  return autores.length > 1 ? autores.slice(0, -1).join(", ") + " y " + autores[autores.length - 1] : autores[0] || "";
};
function iniciarRotacion(radio, artistas) {
  const caja = document.getElementById("rotaciones");
  if (!caja) return;
  const semanas = semanasDeRotacion(radio);
  if (!semanas.length) { caja.append(nodo("p", "transmisiones-vacio", "La selección de la semana se anunciará aquí.")); return; }
  // Arriba, solo la semana al aire (las que vienen son sorpresa); las anteriores bajan al archivo (9.10)
  const alAire = semanaAlAire(radio, semanas.length);
  const semana = semanas[alAire - 1];
  const rotulo = nodo("p", "semana-rotulo");
  rotulo.append(nodo("span", "semana-numero", "SEMANA " + String(semana.semana).padStart(2, "0")), nodo("span", "semana-estado", "AL AIRE"));
  let fichas = [];
  const eventos = eventosDeLista(() => fichas.map(f => f.control));
  fichas = (semana.discos || []).filter(d => d && d.tema).map(d => discoDeRotacion(d, artistas, eventos));
  const lista = nodo("div", "discos-rotacion");
  lista.append(...fichas);
  caja.append(rotulo, lista);
  archivoSemanal(semanas.slice(0, alAire - 1), artistas);
}
// Archivo semanal (9.10): las semanas que ya pasaron, en formato simple. Cada tema es un botón del
// color complementario a su portada, con autor y título; suena ahí mismo con el mismo motor de los
// CD (el reproductor escondido va detrás del botón) y pasa solo al siguiente tema de esa semana.
function archivoSemanal(pasadas, artistas) {
  const caja = document.getElementById("archivo-semanal");
  if (!caja) return;
  caja.append(nodo("h3", "archivo-titulo", "ARCHIVO SEMANAL"));
  if (!pasadas.length) {
    caja.append(nodo("p", "archivo-vacio", "Todavía no hay semanas archivadas: cuando termine la semana al aire, sus temas quedarán aquí."));
    return;
  }
  const colores = window.datosColores || {};
  for (const semana of pasadas) {
    const grupo = nodo("section", "archivo-semana");
    const nombre = "Semana " + semana.semana;
    grupo.setAttribute("aria-label", nombre);
    grupo.append(nodo("h4", "archivo-rotulo", nombre.toUpperCase()));
    const botones = nodo("div", "archivo-discos");
    let controles = [];
    const porControl = new Map();
    const eventos = eventosDeLista(() => controles, {
      alCambiar: (control, estado) => {
        const boton = porControl.get(control);
        if (!boton) return;
        boton.setAttribute("aria-pressed", String(estado === "sonando"));
        boton.classList.toggle("pausado", estado === "pausado");
        boton.querySelector(".archivo-icono").textContent = estado === "sonando" ? "❚❚" : "▶";
      },
      alAvanzar: control => porControl.get(control)?.style.setProperty("--avance", (control.duracion ? 100 * control.segundo / control.duracion : 0) + "%")
    });
    for (const disco of (semana.discos || []).filter(d => d && d.tema)) {
      const motor = discoDeRotacion(disco, artistas, eventos);
      const autor = autoriaEnTexto(disco);
      const item = nodo("div", "archivo-disco");
      const boton = nodo("button", "archivo-boton");
      boton.type = "button";
      const clave = "disco:" + (urlExterna(disco.spotify) || urlExterna(disco.youtube) || urlExterna(disco.bandcamp) || "");
      const color = colores[clave];
      if (color) { boton.style.setProperty("--fondo-disco", color.fondo); boton.style.setProperty("--texto-disco", color.texto); }
      boton.append(nodo("span", "archivo-icono", "▶"), nodo("span", "archivo-autor", autor), nodo("span", "archivo-tema", disco.tema));
      boton.setAttribute("aria-label", "Reproducir " + disco.tema + ", de " + autor);
      if (motor.control) {
        controles.push(motor.control);
        porControl.set(motor.control, boton);
        boton.setAttribute("aria-pressed", "false");
        boton.addEventListener("click", () => boton.getAttribute("aria-pressed") === "true" ? motor.control.pausar() : motor.control.reproducir());
        item.append(motor.querySelector(".disco-video"));
      } else {
        // Sin YouTube ni Spotify no suena aquí: el botón lleva a donde esté (Bandcamp)
        const destino = urlExterna(disco.bandcamp);
        if (destino) boton.addEventListener("click", () => open(destino, "_blank", "noopener"));
        else boton.disabled = true;
        boton.querySelector(".archivo-icono").textContent = "↗";
      }
      item.append(boton);
      botones.append(item);
    }
    grupo.append(botones);
    caja.append(grupo);
  }
}


// ------------------------------------------------------------------
// Cabina del DJ (codec): una llamada al estilo de Metal Gear. Retratos a los lados,
// la frecuencia al medio y el texto que se escribe solo. El DJ da la pista de un logro
// que falte (js/logros.js). Una frecuencia impresa abre aquí su transmisión secreta.
// El audio (campo «voz») es opcional: todo se entiende sin sonido.
// ------------------------------------------------------------------
const RETRATO_DJ = [
  "..kk............kk..",
  ".kbbk..........kbbk.",
  ".kbcbk.kkkkkk.kbcbk.",
  ".kbbbkkaaaaaakkbbbk.",
  "..kkkaabbbbbbaakkk..",
  "..kddkabbbbbbbakddk.",
  "..kddkbkkbbkkbbkddk.",
  "..kddkbkcbbkcbbkddk.",
  "..kddkbbbbbbbbbkddk.",
  "...kkkbbbbbbbbbkkk..",
  ".....kbbbbkkbbbk....",
  ".....kcbbbkkbbck....",
  "......kbbbbbbbk.kk..",
  "......kbkkkkkbk.kdk.",
  ".......kbbbbbk.kdk..",
  "........kkkkk.kk....",
  "......kaaaaaaak.....",
  "....kaaaaaaaaaaak...",
  "...kaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaaak."
];
const RETRATO_TU = [
  "....................",
  "......kkkkkkkk......",
  ".....kaaaaaaaak.....",
  "....kaaaaaaaaaak....",
  "....kaaaakkaaaak....",
  "....kaaakaakaaak....",
  "....kaaaaaakaaak....",
  "....kaaaaakaaaak....",
  ".....kaaaakaaak.....",
  "......kaaaaaak......",
  ".......kaakaak......",
  "........kkkk........",
  "....................",
  "......kaaaaaak......",
  "....kaaaaaaaaaak....",
  "...kaaaaaaaaaaaak...",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak.."
];
const TINTAS_CODEC = { k: "#041a06", a: "#1f6b2a", b: "#3fa64f", c: "#9dff8a", d: "#c6ff1a" };
function retratoCodec(mapa) {
  const rects = mapa.flatMap((fila, y) => [...fila].map((c, x) => TINTAS_CODEC[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${TINTAS_CODEC[c]}"/>` : "")).join("");
  return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
const elegirUna = lista => lista[Math.floor(Math.random() * lista.length)];

// Íconos de 7 × 7 para los botones de la cabina (toman el color del texto).
const ICONOS_CODEC = {
  llamar: ["dd.....", "ddd....", ".dd....", ".dd....", "..dd...", "...dddd", "....ddd"],
  colgar: [".......", ".......", ".ddddd.", "ddddddd", "dd...dd", "dd...dd", "......."],
  seguir: ["d......", "ddd....", "ddddd..", "ddddddd", "ddddd..", "ddd....", "d......"],
  pista: ["..ddd..", ".d...d.", ".....d.", "....d..", "...d...", ".......", "...d..."],
  recomendacion: ["..ddddd", "..d...d", "..d...d", "..d...d", "ddd.ddd", "ddd.ddd", "......."],
  personal: ["..ddd..", "..ddd..", "..ddd..", ".......", ".ddddd.", "ddddddd", "ddddddd"],
  efemerides: ["ddddddd", "d.....d", "ddddddd", "d.d.d.d", "ddddddd", "d.d.d.d", "ddddddd"],
  correo: [".......", "ddddddd", "dd...dd", "d.d.d.d", "d..d..d", "d.....d", "ddddddd"],
  horoscopo: ["..ddd..", ".dd....", "dd.....", "dd.....", "dd.....", ".dd....", "..ddd.."],
  boletin: ["ddddddd", "d.....d", "d.ddd.d", "d.....d", "d.dd..d", "d.....d", "ddddddd"],
  anecdota: ["ddd.ddd", "d.ddd.d", "d..d..d", "d..d..d", "d..d..d", "ddddddd", "......."]
};
function iconoCodec(nombre) {
  const rects = ICONOS_CODEC[nombre].flatMap((fila, y) => [...fila].map((c, x) => c === "d" ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : "")).join("");
  return `<svg class="codec-icono" viewBox="0 0 7 7" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
function rotularBoton(boton, icono, texto) {
  boton.innerHTML = iconoCodec(icono);
  boton.append(nodo("span", "", texto));
}
// Quien llama mientras conecta: su silueta, un teléfono y tres puntos que van cargando.
function retratoConectando() {
  const silueta = RETRATO_TU.flatMap((fila, y) => [...fila].map((c, x) => c !== "." ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#0d3a12"/>` : "")).join("");
  const telefono = ICONOS_CODEC.llamar.flatMap((fila, y) => [...fila].map((c, x) => c === "d" ? `<rect x="${x + 12}" y="${y + 12}" width="1" height="1" fill="#c6ff1a"/>` : "")).join("");
  const puntos = [11, 14, 17].map((x, i) => `<rect class="codec-punto p${i}" x="${x}" y="8" width="2" height="2" fill="#9dff8a"/>`).join("");
  return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${silueta}${telefono}${puntos}</svg>`;
}

// La cabina, paso a paso:
//   1. Sin llamada, el DJ dice una frase de locutor (porDefecto).
//   2. «Llamar»: un saludo y una frase para que hable quien llama (conversacion).
//   3. Aparecen los temas: Pista, Recomendación, Personal, Efemérides, Correo, Horóscopo, Boletín y Anécdota
//      (9.10: Consejo se fue, porque repetía lo que ya dicen las pistas; los nuevos son cosas que solo da el DJ).
//   4. Cada tema tiene su secuencia; todas terminan con un cierre (se acaba el tiempo) y después solo queda colgar (9.10: sin despedida aparte).
// Todas las frases se editan en el panel (Radio → La cabina). Una línea puede llevar [[corchetes]]:
// se ven como en el resto del sitio y, si se sabe adónde, son enlace.
const TEMAS_CODEC = [["pista", "Pista"], ["recomendacion", "Recomendación"], ["personal", "Personal"], ["efemerides", "Efemérides"],
  ["correo", "Correo"], ["horoscopo", "Horóscopo"], ["boletin", "Boletín"], ["anecdota", "Anécdota"]];
const SIGNOS = ["ARIES", "TAURO", "GÉMINIS", "CÁNCER", "LEO", "VIRGO", "LIBRA", "ESCORPIO", "SAGITARIO", "CAPRICORNIO", "ACUARIO", "PISCIS"];
const COLORES_SUERTE = ["ROJO BRASA", "VERDE REACTOR", "AZUL PECERA", "GRIS CENICERO", "AMARILLO CINTA DE OBRA", "MORADO SECRETO", "NEGRO FOTOCOPIA", "CROMO"];
// Un número fijo para un texto (el horóscopo de un signo es el mismo para todos durante el día)
function semilla(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h;
}

function iniciarCodec(codec, datos = {}) {
  const caja = document.getElementById("codec-cabina");
  if (!caja) return;
  const nombreDJ = codec.nombre || "DJ Toloza Homo Chan";
  const lista = (clave, porDefecto) => {
    const frases = (codec[clave] || []).filter(Boolean);
    return frases.length ? frases : porDefecto;
  };
  const una = (clave, porDefecto) => elegirUna(lista(clave, porDefecto));

  const retrato = (clase, mapa, nombre) => {
    const marco = nodo("figure", "codec-retrato " + clase);
    marco.innerHTML = retratoCodec(mapa);
    marco.append(nodo("figcaption", "", nombre));
    return marco;
  };
  const centro = nodo("div", "codec-centro");
  centro.setAttribute("aria-hidden", "true");
  const frecuencia = nodo("span", "codec-frecuencia", "66.6");
  const barras = nodo("span", "codec-barras");
  for (let i = 0; i < 9; i++) barras.append(nodo("i"));
  centro.append(nodo("span", "codec-ptt", "PTT"), frecuencia, barras, nodo("span", "codec-memoria", "MEMORY"));
  const dj = retrato("codec-dj", RETRATO_DJ, nombreDJ.toUpperCase());
  const tu = retrato("codec-tu", RETRATO_TU, "[[tú]]");
  // El cuadro de quien llama: estática verde sin llamada, «conectando...» y después la persona.
  let pedidoEstatica = 0;
  function estaticaVerde(lienzo) {
    const ctx = lienzo.getContext("2d");
    const img = ctx.createImageData(lienzo.width, lienzo.height);
    const pintar = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v * .25; img.data[i + 1] = v * .9; img.data[i + 2] = v * .3; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };
    pintar();
    if (movimientoReducido.matches) return;
    let ultimo = 0;
    const cuadro = t => {
      if (!lienzo.isConnected) return;
      pedidoEstatica = requestAnimationFrame(cuadro);
      if (t - ultimo > 80) { ultimo = t; pintar(); }
    };
    pedidoEstatica = requestAnimationFrame(cuadro);
  }
  function ponerTu(modo) {
    cancelAnimationFrame(pedidoEstatica);
    const pie = tu.querySelector("figcaption");
    tu.classList.toggle("tu-sin-senal", modo === "libre");  // («sin-senal» ya es la ventana del minijuego)
    tu.classList.toggle("conectando", modo === "conectando");
    if (modo === "libre") {
      const lienzo = nodo("canvas", "codec-estatica");
      lienzo.width = 40; lienzo.height = 40;
      lienzo.setAttribute("aria-hidden", "true");
      tu.replaceChildren(lienzo, pie);
      estaticaVerde(lienzo);
      pie.textContent = "[[SIN SEÑAL]]";
    } else if (modo === "conectando") {
      tu.innerHTML = retratoConectando();
      tu.append(pie);
      pie.textContent = "[[conectando...]]";
    } else {
      tu.innerHTML = retratoCodec(RETRATO_TU);
      tu.append(pie);
      pie.textContent = "[[" + (window.BM_LOGROS?.nombre?.() || "tú") + "]]";
    }
  }
  const dialogo = nodo("div", "codec-dialogo");
  const cabeza = nodo("p", "codec-quien");
  const pantalla = nodo("p", "codec-texto");
  pantalla.setAttribute("aria-hidden", "true");
  const lector = nodo("p", "solo-lector");
  lector.setAttribute("aria-live", "polite");
  dialogo.append(cabeza, pantalla, lector);
  const botones = nodo("div", "codec-botones");
  const llamar = nodo("button", "boton-sistema codec-llamar");
  const seguir = nodo("button", "boton-sistema codec-seguir");
  const colgar = nodo("button", "boton-sistema codec-colgar");
  rotularBoton(llamar, "llamar", "Llamar");
  rotularBoton(seguir, "seguir", "Siguiente");
  rotularBoton(colgar, "colgar", "Colgar");
  const temas = nodo("div", "codec-temas");
  temas.setAttribute("role", "group");
  temas.setAttribute("aria-label", "¿De qué quieres hablar?");
  const botonesTema = TEMAS_CODEC.map(([clave, texto]) => {
    const b = nodo("button", "boton-sistema codec-tema");
    rotularBoton(b, clave, texto);
    b.addEventListener("click", () => conversar(clave));
    temas.append(b);
    return b;
  });
  [llamar, seguir, colgar, ...botonesTema].forEach(b => { b.type = "button"; });
  botones.append(temas, llamar, seguir, colgar);
  caja.append(dj, centro, tu, dialogo, botones);

  // Una línea es texto, o un objeto { texto, enlaces: { "Nombre": url }, nivel } para las que llevan formato
  // (nivel: la pista va del color del nivel de su logro).
  const textoDe = linea => typeof linea === "string" ? linea : linea.texto;
  function pintarLinea(linea) {
    const destino = typeof linea === "string" ? pantalla : nodo("span", linea.nivel ? "codec-pista codec-nivel-" + linea.nivel : linea.secreto ? "codec-pista codec-nivel-5" : "");
    for (const parte of textoDe(linea).split(/(\[\[[^\]]+\]\])/)) {
      const nombre = /^\[\[([^\]]+)\]\]$/.exec(parte)?.[1];
      if (!nombre) { if (parte) destino.append(document.createTextNode(parte)); continue; }
      const href = linea.enlaces?.[nombre];
      const marca = href ? enlace(parte, href, "corchetes") : nodo("span", "corchetes", parte);
      if (href && /^https?:/.test(href)) { marca.target = "_blank"; marca.rel = "noopener"; }
      destino.append(marca);
    }
    if (destino !== pantalla) pantalla.append(destino);
  }

  let lineas = [], paso = 0, escribiendo = 0, voz = null, alTerminar = null;
  const estado = modo => {
    caja.classList.toggle("en-llamada", modo !== "libre");
    llamar.hidden = modo !== "libre";
    seguir.hidden = modo !== "hablando";
    colgar.hidden = modo === "libre";
    temas.hidden = modo !== "temas";
  };
  // Texto que se escribe solo (de golpe si el movimiento está apagado); al terminar se le da formato.
  function escribir(linea) {
    clearInterval(escribiendo);
    const texto = textoDe(linea);
    lector.textContent = texto.replace(/\[\[|\]\]/g, "");
    const terminar = () => { clearInterval(escribiendo); escribiendo = 0; pantalla.replaceChildren(); pintarLinea(linea); };
    if (movimientoReducido.matches) { terminar(); return; }
    let n = 0;
    pantalla.textContent = "";
    escribiendo = setInterval(() => {
      n += 2;
      pantalla.textContent = texto.slice(0, n);
      if (n >= texto.length) terminar();
    }, 28);
  }
  let alMostrar = null;
  function mostrar() {
    // En la última línea la única opción es terminar: solo queda «Colgar» (9.6)
    const ultima = paso >= lineas.length - 1 && !alTerminar;
    rotularBoton(seguir, "seguir", "Siguiente");
    seguir.hidden = ultima;
    if (ultima && document.activeElement === seguir) colgar.focus({ preventScroll: true });
    escribir(lineas[paso]);
    alMostrar?.(paso);
  }
  function hablar(nuevas, despues = null, cadaLinea = null) {
    lineas = nuevas;
    paso = 0;
    alTerminar = despues;
    alMostrar = cadaLinea;
    estado("hablando");
    mostrar();
    (seguir.hidden ? colgar : seguir).focus({ preventScroll: true });
  }
  // Arriba del texto siempre: DJ TOLOZA HOMO CHAN · AL AIRE (el «· AL AIRE» parpadea).
  function rotularCabeza() {
    cabeza.replaceChildren(nombreDJ.toUpperCase(), nodo("span", "codec-aire", " · AL AIRE"));
  }
  function abrir(texto, frec = "66.6", despues = null, cadaLinea = null) {
    rotularCabeza();
    frecuencia.textContent = frec;
    hablar(texto, despues, cadaLinea);
    if (codec.voz) {
      try { voz = voz || new Audio(ruta(codec.voz)); voz.currentTime = 0; voz.play().catch(() => {}); } catch {}
    }
  }
  // Sin llamada: el DJ sigue al aire con una frase de locutor.
  function cortar(conFoco = true) {
    clearInterval(escribiendo);
    voz?.pause();
    estado("libre");
    ponerTu("libre");
    rotularCabeza();
    frecuencia.textContent = "66.6";
    escribir(una("porDefecto", ["¡WARÉN FM, AL AIRE!!!"]));
    if (conFoco) llamar.focus({ preventScroll: true });
  }
  seguir.addEventListener("click", () => {
    if (escribiendo) {  // primero termina de escribir
      clearInterval(escribiendo); escribiendo = 0;
      pantalla.replaceChildren(); pintarLinea(lineas[paso]);
      return;
    }
    if (++paso < lineas.length) { mostrar(); return; }
    if (alTerminar) { const f = alTerminar; alTerminar = null; f(); } else cortar();
  });
  colgar.addEventListener("click", () => cortar());
  llamar.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("bm:llamada"));  // logros DJ T.H.C, OYENTE FRECUENTE y SPAM
    ponerTu("conectando");
    // Saludo mientras conecta; con la frase de conversación ya aparece quien llama y los temas.
    abrir([una("saludos", ["¡LLEGÓ UNA LLAMADA A LA CABINA!!!"]), una("conversacion", ["¿CÓMO TE PODEMOS AYUDAR, QUERIDO AUDITOR?"])], "66.6", null, linea => {
      if (linea !== 1) return;
      ponerTu("conectado");
      estado("temas");
      botonesTema[0].focus({ preventScroll: true });
    });
  });

  const cierre = () => [una("cierres", ["¡SE NOS ACABÓ EL TIEMPO!!! ¡CAMBIO Y FUERA!!!"])];
  const TEMA = {
    pista() {
      const faltan = window.BM_LOGROS?.bloqueados() || [];
      if (faltan.length) {
        const logro = elegirUna(faltan);
        document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "pistas", valor: logro.id } }));
        // 9.10: la pista sale del color del nivel de su logro (verde, azul, rojo, amarillo o morado)
        return [una("pistaInicio", ["¿UNA PISTA???"]), una("pistaFuente", ["ME DIJERON ALGO ASÍ COMO..."]), { texto: "«" + logro.pista + "»", nivel: logro.nivel }];
      }
      // Basura de platino: el DJ cuenta la pista de un secreto, en morado.
      const secretos = window.BM_LOGROS?.secretosBloqueados?.() || [];
      const inicio = [una("pistaPlatino", ["¿UNA PISTA PARA UNA BASURA DE PLATINO???"]), una("pistaPlatinoFuente", ["EJEM..."]), una("pistaPlatinoRaro", ["...quizás a ti sí te haga algo de sentido..."])];
      if (!secretos.length) return [...inicio, una("pistaNadaMas", ["...aunque ya lo sabes todo."])];
      const secreto = elegirUna(secretos);
      document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "pistas", valor: secreto.id } }));
      return [...inicio, { texto: "«" + secreto.pista + "»", nivel: secreto.nivel || 5 }];
    },
    recomendacion() {
      const musicales = (datos.artistas || []).filter(a => (a.tipo || "musical") === "musical" && (a.tocatas || []).length);
      const conDiscos = musicales.filter(a => (a.discografia || []).some(d => d.titulo));
      const artista = conDiscos.length && Math.random() < .5 ? elegirUna(conDiscos) : elegirUna(musicales);
      if (!artista) return [una("recomendacionInicio", ["¡UNA RECOMENDACIÓN!!!"]), "...EL ARCHIVO ESTÁ VACÍO. ¡ANDA A UNA TOCATA Y DESPUÉS ME CUENTAS!!!"];
      const fichaArtista = "artista.html?id=" + encodeURIComponent(artista.id);
      const nombre = artista.nombre.toUpperCase();
      const discos = (artista.discografia || []).filter(d => d.titulo);
      let linea;
      if (discos.length && Math.random() < .7) {
        const disco = elegirUna(discos);
        const titulo = disco.titulo.toUpperCase();
        const enlaces = { [nombre]: fichaArtista };
        if (disco.url) enlaces[titulo] = disco.url;
        linea = { texto: "[[" + titulo + "]]" + (disco.anio ? " (" + disco.anio + ")" : "") + ", ¡DE [[" + nombre + "]]!!!", enlaces };
      } else {
        linea = { texto: "¡[[" + nombre + "]]!!!", enlaces: { [nombre]: fichaArtista } };
      }
      return [una("recomendacionInicio", ["¡UNA RECOMENDACIÓN!!!"]), una("recomendacionPresenta", ["TE PRESENTO A..."]), linea];
    },
    personal: () => [una("personalInicio", ["¡UNA PREGUNTA PERSONAL!!!"]), una("personal", ["TRANSMITO DESDE EL SUBSUELO."])],
    // Efemérides (9.10): una tocata del archivo de un día como hoy (o de esa semana) en años anteriores
    efemerides() {
      const inicio = una("efemeridesInicio", ["¡EFEMÉRIDES!!!"]);
      const hoy = hoyEnChile();
      const anio = Number(hoy.slice(0, 4));
      const alDia = f => new Date(anio + f.slice(4) + "T12:00");
      const candidatas = (datos.tocatas || []).filter(t => !t.simulada && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || "") && Number(t.fecha.slice(0, 4)) < anio)
        .map(t => ({ t, distancia: Math.round(Math.abs(alDia(t.fecha) - new Date(hoy + "T12:00")) / 864e5) }))
        .filter(c => Number.isFinite(c.distancia) && c.distancia <= 7);
      if (!candidatas.length) return [inicio, una("efemeridesNada", ["...NADA POR ESTAS FECHAS."])];
      const exactas = candidatas.filter(c => c.distancia === 0);
      const { t, distancia } = elegirUna(exactas.length ? exactas : candidatas);
      const hace = anio - Number(t.fecha.slice(0, 4));
      const titulo = t.titulo.toUpperCase();
      const enlaces = { [titulo]: fichaURL(t.id) };
      const bandas = (t.bandas || []).slice(0, 4).map(nombre => {
        const artista = (datos.artistas || []).find(a => [a.nombre, ...(a.alias || [])].some(n => claveArtista(n) === claveArtista(nombre)));
        const mayus = nombre.toUpperCase();
        if (artista) enlaces[mayus] = "artista.html?id=" + encodeURIComponent(artista.id);
        return "[[" + mayus + "]]";
      });
      const masBandas = (t.bandas || []).length > 4 ? " Y MÁS" : "";
      const lista = bandas.length > 1 ? bandas.slice(0, -1).join(", ") + (masBandas ? ", " + bandas.at(-1) + masBandas : " Y " + bandas.at(-1)) : bandas[0] || "";
      const lugar = [t.sala, t.ciudad].filter(Boolean).join(", ").toUpperCase();
      const cuando = distancia === 0 ? "¡UN DÍA COMO HOY" : "¡POR ESTAS FECHAS (EL " + fechaCL(t.fecha, { day: "numeric", month: "long" }).toUpperCase() + ")";
      const texto = cuando + ", HACE " + hace + (hace === 1 ? " AÑO" : " AÑOS") + ", [[" + titulo + "]] " + (lista ? "JUNTABA A " + lista : "ABRÍA SUS PUERTAS") + (lugar ? " EN " + lugar : "") + "!!!";
      return [inicio, { texto, enlaces }, una("efemeridesReaccion", ["¡CÓMO PASA EL TIEMPO!!!"])];
    },
    // Correo de los oyentes (9.10): una carta inventada y la respuesta del DJ
    correo() {
      const cartas = (codec.correo || []).filter(c => c && c.carta && c.respuesta);
      const inicio = una("correoInicio", ["¡LLEGÓ CORREO!!!"]);
      if (!cartas.length) return [inicio, "...ESTÁ VACÍO. ¡ESCRÍBANNOS, QUERIDOS AUDITORES!!!"];
      const { carta, respuesta } = elegirUna(cartas);
      return [inicio, "«" + carta.trim() + "»", respuesta];
    },
    // Horóscopo de la cañería (9.10): cada llamada lee un signo; para cada signo, la predicción es la misma todo el día
    horoscopo() {
      const signo = elegirUna(SIGNOS);
      const n = semilla(hoyEnChile() + signo);
      const de = (clave, respaldo, salto) => { const l = lista(clave, respaldo); return l[(n >>> salto) % l.length]; };
      return [
        una("horoscopoInicio", ["¡EL HORÓSCOPO!!!"]),
        "[[" + signo + "]]: " + de("horoscopoA", ["HOY VA A SONAR ALGO BUENO,"], 0) + " " + de("horoscopoB", ["ASÍ QUE SUBE EL VOLUMEN."], 7),
        "COLOR DE LA SUERTE: [[" + COLORES_SUERTE[(n >>> 14) % COLORES_SUERTE.length] + "]]. NÚMERO DE LA SUERTE: [[" + ((n >>> 3) % 667) + "]].",
        una("horoscopoCierre", ["ESO DICEN LOS ASTROS."])
      ];
    },
    // Boletín del subsuelo (9.10): noticias absurdas del mundo rata
    boletin: () => [una("boletinInicio", ["¡BOLETÍN URGENTE!!!"]), una("boletin", ["SIN NOVEDADES EN LA CAÑERÍA."]), una("boletinRemate", ["¡SEGUIREMOS INFORMANDO!!!"])],
    anecdota() {
      const conNota = (datos.tocatas || []).filter(t => t.nota);
      const inicio = una("anecdotaInicio", ["¡UNA ANÉCDOTA!!!"]);
      if (!conNota.length) return [inicio, "...EL ARCHIVO NO TIENE ANÉCDOTAS TODAVÍA. ¡VAYAN A MÁS TOCATAS PARA QUE PASEN COSAS!!!"];
      const t = elegirUna(conNota);
      const titulo = t.titulo.toUpperCase();
      const lugar = [t.sala, t.ciudad].filter(Boolean).join(", ").toUpperCase();
      return [
        inicio,
        { texto: "FUE EN [[" + titulo + "]], EL " + fechaCL(t.fecha).toUpperCase() + (lugar ? ", EN " + lugar : "") + ". LA NOTA DE ARCHIVO DICE...", enlaces: { [titulo]: fichaURL(t.id) } },
        "«" + t.nota.trim() + "»",
        una("anecdotaReaccion", ["¡QUÉ TIEMPOS AQUELLOS!!!"])
      ];
    }
  };
  function conversar(clave) {
    hablar([...TEMA[clave](), ...cierre()]);
  }

  // Transmisión secreta que llega desde el buscador (frecuencia impresa)
  function transmisionPendiente() {
    let transmision = null;
    try { transmision = JSON.parse(sessionStorage.getItem("bm-transmision") || "null"); sessionStorage.removeItem("bm-transmision"); } catch {}
    if (!transmision?.lineas?.length) return;
    document.getElementById("codec")?.scrollIntoView({ block: "start" });
    ponerTu("conectado");
    abrir(transmision.lineas, "??.?");
  }
  document.addEventListener("bm:transmision", transmisionPendiente);
  cortar(false);
  transmisionPendiente();
}

window.datosListos.then(datos => iniciarRadio(datos.radio, datos.tocatas, datos));
