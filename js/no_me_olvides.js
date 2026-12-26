// ==================================================================
// /no_me_olvides (10.2): página secreta del logro WINGDINGS (secreto4).
//
// Todo negro. Un árbol al medio, con las hojas meneándose a saltos de un píxel, cada una por su
// cuenta. El pequeño Noise camina (no dispara). Detrás del árbol, con E, aparece abajo una cabina
// como la del DJ (marco morado, «          .exe»): a la izquierda solo estática y sin nombre, a la
// derecha [[pequeño noise]]. Suena en bucle assets/audio/pagina_audio_webo.mp3 (si el sitio no está
// silenciado) y solo se puede apretar «Siguiente». Al final el hombre ofrece algo: «Sí» cierra todo,
// apaga la música y deja un huevo de cromo morado bajo el árbol; tocarlo da el logro. «No» cierra
// todo y se puede volver a intentar. Si después se vuelve detrás del árbol: [[SIN SEÑAL]],
// «...No hay un hombre aquí.» y solo «Colgar».
// Con el logro ya conseguido la página no se vuelve a abrir: la cabeza de no_me_olvides.html manda
// a la 404 (y aquí abajo, lo mismo si el navegador la devuelve desde su memoria con «Atrás»).
// Los textos se editan en el panel (Radio → La cabina → Diálogo secreto) o en la pestaña
// «Dialogo Secreto» de la planilla.
// ==================================================================
(() => {
  const escena = document.getElementById("secreto");
  if (!escena) return;

  const conLogro = () => {
    try { return !!JSON.parse(localStorage.getItem("bm-logros") || "{}").logros?.secreto4; } catch { return false; }
  };
  // «Atrás» puede traer la página guardada sin volver a correr la cabeza
  addEventListener("pageshow", e => { if (e.persisted && conLogro()) location.replace("404"); });

  // ------------------------------------------------------------------
  // 1. Textos (data/radio.json → codec). Si no cargan, estos.
  // ------------------------------------------------------------------
  const TEXTOS = {
    secretoAparicion: "01001000 01010101 01000101 01010110 01001111",
    secretoDialogo: [
      "...Hay un hombre aquí.",
      "...El hombre te pregunta quién eres tú.",
      "...Tú no eres la persona que él estaba esperando.",
      "...",
      "...Este no es el lugar que el hombre creía que era.",
      "...Por lo tanto, al hombre no le haría diferencia que tú supieras lo que él tiene que decir.",
      "...El hombre se acerca a ti y te empieza a hablar.",
      "...Pero no logras entender nada de lo que dice; es como si hablara en otro idioma.",
      "...A veces logras distinguir palabras que suenan familiares... algo sobre...",
      "...Colores... Copias...",
      "...Luego, el hombre saca algo de su bolsillo...",
      "...Te está ofreciendo algo..."
    ],
    secretoHuevo: "",
    secretoSinSenal: "...No hay un hombre aquí."
  };
  const version = document.documentElement.dataset.version || "";
  fetch("data/radio.json?v=" + version).then(r => r.ok ? r.json() : null).then(radio => {
    const codec = radio?.codec || {};
    if (typeof codec.secretoAparicion === "string" && codec.secretoAparicion.trim()) TEXTOS.secretoAparicion = codec.secretoAparicion;
    if (Array.isArray(codec.secretoDialogo) && codec.secretoDialogo.some(Boolean)) TEXTOS.secretoDialogo = codec.secretoDialogo.filter(Boolean);
    if (typeof codec.secretoHuevo === "string") TEXTOS.secretoHuevo = codec.secretoHuevo;
    if (typeof codec.secretoSinSenal === "string" && codec.secretoSinSenal.trim()) TEXTOS.secretoSinSenal = codec.secretoSinSenal;
  }).catch(() => {});

  // ------------------------------------------------------------------
  // 2. Mundo: 240 × 150 píxeles, el árbol (98 × 92) al medio
  // ------------------------------------------------------------------
  const W = 240, H = 150;
  const AX = Math.round((W - 98) / 2), AY = 16;          // esquina del árbol
  const BASE = AY + 86;                                    // pie del tronco: más arriba, Noise queda detrás
  const RAICES = { x1: AX + 26, x2: AX + 58, y1: AY + 84, y2: AY + 90 };   // no se puede pisar
  const DETRAS = { x1: AX + 22, x2: AX + 62, y1: AY + 58, y2: AY + 84 };   // «detrás del árbol»
  const HUEVO = { x: AX + 41, y: AY + 99 };
  const quieto = () => typeof movimientoReducido !== "undefined" ? movimientoReducido.matches : document.documentElement.classList.contains("quieto");

  const imagen = nombre => { const i = new Image(); i.src = "assets/no-me-olvides/" + nombre + ".png?v=" + version; return i; };
  const tronco = imagen("tronco");
  // Las cinco hojas, cada una con su propio meneo: saltos de un píxel, sin suavizar, a destiempo
  const hojas = [1, 2, 3, 4, 5].map(n => ({ img: imagen("hoja-" + n), dx: 0, dy: 0, proximo: 0 }));
  function menear(ahora) {
    if (quieto()) { hojas.forEach(h => { h.dx = h.dy = 0; }); return; }
    for (const h of hojas) {
      if (ahora < h.proximo) continue;
      const r = Math.random();
      // casi siempre vuelve a su lugar o se corre un píxel de lado; a veces sube o baja uno
      h.dx = r < .4 ? 0 : r < .7 ? (Math.random() < .5 ? -1 : 1) : h.dx;
      h.dy = Math.random() < .25 ? (Math.random() < .5 ? -1 : 1) : 0;
      // a veces un tirón doble (rápido), casi siempre una pausa
      h.proximo = ahora + (Math.random() < .2 ? 70 + Math.random() * 90 : 260 + Math.random() * 780);
    }
  }

  // Pequeño Noise (el mismo de NOISAAC, provisorio hasta el sprite dibujado)
  const PALETA = { k: "#0d0b10", w: "#f2efe4", G: "#55524b", v: "#c6ff1a" };
  const NOISE = [[
    "...kkkkkk...", "..kwwwwwwk..", ".kwwwwwwwwk.", ".kwkkwwkkwk.", ".kwkvwwkvwk.", ".kwwwwwwwwk.", ".kwwwkkwwwk.",
    "..kwwwwwwk..", "...kkkkkk...", "..kGGGGGGk..", ".kwkGGGGkwk.", "..kGGGGGGk..", "..kGk..kGk..", "..kk....kk.."
  ], [
    "...kkkkkk...", "..kwwwwwwk..", ".kwwwwwwwwk.", ".kwkkwwkkwk.", ".kwkvwwkvwk.", ".kwwwwwwwwk.", ".kwwwkkwwwk.",
    "..kwwwwwwk..", "...kkkkkk...", "..kGGGGGGk..", ".kwkGGGGkwk.", "..kGGGGGGk..", "...kGkkGk...", "...kk..kk..."
  ]];
  function pixeles(filas, colores) {
    const c = document.createElement("canvas");
    c.width = filas[0].length; c.height = filas.length;
    const x = c.getContext("2d");
    filas.forEach((fila, j) => [...fila].forEach((letra, i) => {
      if (!colores[letra]) return;
      x.fillStyle = colores[letra];
      x.fillRect(i, j, 1, 1);
    }));
    return c;
  }
  const spriteNoise = NOISE.map(f => pixeles(f, PALETA));
  // 15.4: el huevo es igual a los de cromo del sitio (no pixelado), pero morado: un botón encima del lienzo
  const botonHuevo = Object.assign(nodo("button", "huevo-cromo huevo-morado"), { type: "button", hidden: true });
  botonHuevo.setAttribute("aria-label", "Un huevo morado...");
  botonHuevo.innerHTML = '<svg viewBox="0 0 40 52" aria-hidden="true"><defs><linearGradient id="cromo-morado" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#c18cff"/><stop offset=".5" stop-color="#3a0c6e"/><stop offset=".58" stop-color="#ecdcff"/><stop offset="1" stop-color="#7a3cc2"/></linearGradient></defs><path d="M20 2C9 2 2 20 2 32a18 18 0 0 0 36 0C38 20 31 2 20 2Z" fill="url(#cromo-morado)" stroke="#050505" stroke-width="2.5"/><ellipse cx="13" cy="18" rx="4" ry="7" fill="#fff" opacity=".8"/></svg>';
  function ubicarHuevo() {
    const r = lienzo.getBoundingClientRect(), k = r.width / W;
    Object.assign(botonHuevo.style, { position: "fixed", left: r.left + (HUEVO.x - 4.5) * k + "px", top: r.top + (HUEVO.y - 11.5) * k + "px", width: 9 * k + "px", height: 11.7 * k + "px" });
  }

  // ------------------------------------------------------------------
  // 3. Lienzo y controles
  // ------------------------------------------------------------------
  const tactil = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  const lienzo = nodo("canvas");
  lienzo.width = W; lienzo.height = H;
  lienzo.tabIndex = 0;
  lienzo.setAttribute("role", "img");
  lienzo.setAttribute("aria-label", "Un árbol en la oscuridad. " + (tactil ? "Palanca para caminar, botón E para mirar." : "WASD o flechas para caminar, E para mirar."));
  const ctx = lienzo.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const mandos = nodo("div", "secreto-mandos");
  const palanca = nodo("div", "noisac-palanca mover");
  palanca.append(nodo("span", "noisac-perilla"));
  const botonE = nodo("button", "noisac-boton", "E");
  botonE.type = "button";
  botonE.setAttribute("aria-label", "Mirar");
  mandos.append(palanca, botonE);
  mandos.hidden = !tactil;
  escena.append(lienzo, mandos, botonHuevo);

  // Escala entera de píxeles del dispositivo si no se pierde mucho; si no, todo el espacio
  function ajustar() {
    const libreW = innerWidth - 16;
    const libreH = innerHeight - 24 - (tactil ? mandos.offsetHeight + 12 : 0);
    const dpr = devicePixelRatio || 1;
    let esc = Math.max(1 / dpr, Math.min(libreW / W, libreH / H));
    const exacta = esc * dpr, entera = Math.floor(exacta);
    if (entera >= 1 && (exacta - entera) / exacta <= .15) esc = entera / dpr;
    lienzo.style.width = Math.floor(W * esc) + "px";
    lienzo.style.height = Math.floor(H * esc) + "px";
    ubicarHuevo();
  }
  ajustar();
  addEventListener("resize", ajustar);
  lienzo.focus({ preventScroll: true });

  const entrada = { teclas: new Set(), palanca: null };
  const MOVER = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (cabina.abierta) {
      // En la cabina, E también avanza (además de Enter o Espacio sobre el botón)
      if (k === "e" && !e.repeat && !seguir.hidden) { e.preventDefault(); seguir.click(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (MOVER[k]) { e.preventDefault(); entrada.teclas.add(k); }
    if (k === "e" && !e.repeat) { e.preventDefault(); mirar(); }
  });
  addEventListener("keyup", e => entrada.teclas.delete(e.key.toLowerCase()));
  addEventListener("blur", () => { entrada.teclas.clear(); entrada.palanca = null; });

  // La palanca (igual que la de Noisac: el vector desde su centro)
  {
    const perilla = palanca.querySelector(".noisac-perilla");
    let id = null;
    const leer = e => {
      const caja = palanca.getBoundingClientRect();
      const dx = e.clientX - (caja.left + caja.width / 2), dy = e.clientY - (caja.top + caja.height / 2);
      const max = caja.width / 2 - 12, d = Math.hypot(dx, dy), k = d > max ? max / d : 1;
      perilla.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      entrada.palanca = d > 8 ? [dx / d * Math.min(1, d / max), dy / d * Math.min(1, d / max)] : null;
    };
    palanca.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; palanca.setPointerCapture?.(id); leer(e); });
    palanca.addEventListener("pointermove", e => { if (e.pointerId === id) leer(e); });
    const soltar = e => { if (e.pointerId !== id) return; id = null; perilla.style.transform = ""; entrada.palanca = null; };
    palanca.addEventListener("pointerup", soltar);
    palanca.addEventListener("pointercancel", soltar);
  }
  botonE.addEventListener("pointerdown", e => { e.preventDefault(); if (cabina.abierta) { if (!seguir.hidden) seguir.click(); } else mirar(); });

  // Tocar o hacer clic en el huevo
  lienzo.addEventListener("pointerdown", () => lienzo.focus({ preventScroll: true }));
  botonHuevo.addEventListener("click", () => recogerHuevo());

  // ------------------------------------------------------------------
  // 4. Estado y ciclo
  // ------------------------------------------------------------------
  const noise = { x: W / 2, y: H - 10, paso: 0 };
  const huevo = { visible: false, brillo: 0 };
  let ofrecido = false;      // el hombre ya dio el huevo (o ya estaba el logro): solo queda la estática
  let chispas = [];

  const pisaRaices = (x, y) => x + 3 > RAICES.x1 && x - 3 < RAICES.x2 && y > RAICES.y1 && y - 2 < RAICES.y2;
  const detras = () => noise.x >= DETRAS.x1 && noise.x <= DETRAS.x2 && noise.y >= DETRAS.y1 && noise.y < DETRAS.y2;

  function paso() {
    if (cabina.abierta) return;
    let mx = 0, my = 0;
    if (entrada.palanca) [mx, my] = entrada.palanca;
    else {
      for (const k of entrada.teclas) { mx += MOVER[k][0]; my += MOVER[k][1]; }
      const d = Math.hypot(mx, my); if (d) { mx /= d; my /= d; }
    }
    if (!mx && !my) return;
    noise.paso++;
    const vel = 1.1;
    const nx = Math.min(W - 6, Math.max(6, noise.x + mx * vel));
    if (!pisaRaices(nx, noise.y)) noise.x = nx;
    const ny = Math.min(H - 2, Math.max(16, noise.y + my * vel));
    if (!pisaRaices(noise.x, ny)) noise.y = ny;
    if (huevo.visible && Math.abs(noise.x - HUEVO.x) < 7 && Math.abs(noise.y - HUEVO.y) < 6) recogerHuevo();
  }

  function dibujarArbol() {
    if (tronco.complete) ctx.drawImage(tronco, AX, AY);
    for (const h of hojas) if (h.img.complete) ctx.drawImage(h.img, AX + h.dx, AY + h.dy);
  }
  function dibujarNoise() {
    const x = Math.round(noise.x), y = Math.round(noise.y);
    ctx.drawImage(spriteNoise[Math.floor(noise.paso / 8) % 2], x - 6, y - 14);
    // Pelo de estática
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = Math.random() < .5 ? PALETA.w : PALETA.G;
      ctx.fillRect(Math.round(x - 4 + Math.random() * 8), Math.round(y - 15 + Math.random() * 2), 1, 1);
    }
  }
  function dibujar(ahora) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (noise.y < BASE) { dibujarNoise(); dibujarArbol(); }
    else { dibujarArbol(); dibujarNoise(); }
    chispas = chispas.filter(c => c.vida-- > 0);
    for (const c of chispas) { c.x += c.vx; c.y += c.vy; ctx.fillStyle = c.vida % 4 < 2 ? "#e2c2ff" : "#a944ff"; ctx.fillRect(Math.round(c.x), Math.round(c.y), 1, 1); }
  }
  let antes = 0, acumulado = 0;
  function cuadro(ahora) {
    acumulado += Math.min(100, ahora - (antes || ahora));
    antes = ahora;
    while (acumulado >= 1000 / 60) { paso(); acumulado -= 1000 / 60; }
    menear(ahora);
    dibujar(ahora);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);

  function recogerHuevo() {
    if (!huevo.visible) return;
    huevo.visible = false;
    botonHuevo.hidden = true;
    for (let i = 0; i < 14; i++) chispas.push({ x: HUEVO.x, y: HUEVO.y - 4, vx: (Math.random() - .5) * 1.6, vy: -Math.random() * 1.4, vida: 22 + Math.random() * 14 });
    document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id: "secreto4" } }));
  }

  // ------------------------------------------------------------------
  // 5. La cabina del hombre (con las clases del codec de Warén FM)
  // ------------------------------------------------------------------
  const TINTAS = { k: "#041a06", a: "#1f6b2a", b: "#3fa64f", c: "#9dff8a", d: "#c6ff1a" };
  // Retrato provisorio del pequeño Noise: su sprite en verde de codec
  function retratoNoise() {
    const tono = { k: "k", w: "c", G: "a", v: "d" };
    let rects = "";
    NOISE[0].forEach((fila, y) => [...fila].forEach((letra, x) => {
      const t = TINTAS[tono[letra]];
      if (t) rects += `<rect x="${x + 4}" y="${y + 4}" width="1" height="1" fill="${t}"/>`;
    }));
    return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  const ICONO = {
    seguir: ["d......", "ddd....", "ddddd..", "ddddddd", "ddddd..", "ddd....", "d......"],
    colgar: [".......", ".......", ".ddddd.", "ddddddd", "dd...dd", "dd...dd", "......."]
  };
  function rotular(boton, icono, texto) {
    const rects = icono ? ICONO[icono].flatMap((f, y) => [...f].map((c, x) => c === "d" ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : "")).join("") : "";
    boton.innerHTML = icono ? `<svg class="codec-icono" viewBox="0 0 7 7" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>` : "";
    boton.append(nodo("span", "", texto));
  }

  const VACIO = "\u00a0".repeat(10);
  const ventana = nodo("section", "ventana ventana-codec ventana-secreta");
  ventana.setAttribute("aria-label", "Llamada");
  ventana.hidden = true;
  const barra = nodo("div", "ventana-barra");
  barra.append(nodo("span", "", VACIO + ".exe"));
  const cuerpo = nodo("div", "ventana-cuerpo");
  const codec = nodo("div", "codec");
  const hombre = nodo("figure", "codec-retrato codec-dj");
  const estatica = nodo("canvas", "codec-estatica");
  estatica.width = estatica.height = 40;
  estatica.setAttribute("aria-hidden", "true");
  const pieHombre = nodo("figcaption", "", "[[" + "\u00a0".repeat(6) + "]]");
  hombre.append(estatica, pieHombre);
  const centro = nodo("div", "codec-centro");
  centro.setAttribute("aria-hidden", "true");
  const barras = nodo("span", "codec-barras");
  for (let i = 0; i < 9; i++) barras.append(nodo("i"));
  centro.append(nodo("span", "codec-ptt", "PTT"), nodo("span", "codec-frecuencia", "--.-"), barras, nodo("span", "codec-memoria", "MEMORY"));
  const tu = nodo("figure", "codec-retrato codec-tu");
  tu.innerHTML = retratoNoise();
  tu.append(nodo("figcaption", "", "[[pequeño noise]]"));
  const dialogo = nodo("div", "codec-dialogo");
  const quien = nodo("p", "codec-quien", "[[" + "\u00a0".repeat(6) + "]]");
  const pantalla = nodo("p", "codec-texto");
  pantalla.setAttribute("aria-hidden", "true");
  const lector = nodo("p", "solo-lector");
  lector.setAttribute("aria-live", "polite");
  dialogo.append(quien, pantalla, lector);
  const botones = nodo("div", "codec-botones");
  const seguir = nodo("button", "boton-sistema codec-seguir");
  const si = nodo("button", "boton-sistema codec-si");
  const no = nodo("button", "boton-sistema codec-no");
  const colgar = nodo("button", "boton-sistema codec-colgar");
  rotular(seguir, "seguir", "Siguiente");
  rotular(si, null, "Sí");
  rotular(no, null, "No");
  rotular(colgar, "colgar", "Colgar");
  [seguir, si, no, colgar].forEach(b => { b.type = "button"; });
  botones.append(seguir, si, no, colgar);
  codec.append(hombre, centro, tu, dialogo, botones);
  cuerpo.append(codec);
  ventana.append(barra, cuerpo);
  document.body.append(ventana);

  // Estática del hombre, unos 12 cuadros por segundo y solo con la cabina a la vista
  let bucle = null;
  function prenderEstatica() {
    const c = estatica.getContext("2d");
    const img = c.createImageData(40, 40);
    bucle = bucleVisible(estatica, 12, () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v * .25; img.data[i + 1] = v * .9; img.data[i + 2] = v * .3; img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    });
  }

  // Música: en bucle mientras habla el hombre; si el sitio está silenciado, nada
  const musica = new Audio();
  musica.loop = true;
  musica.preload = "none";
  function sonar() {
    try { if (localStorage.getItem("bm-sonido") === "no") return; } catch {}
    if (!musica.src) musica.src = "assets/audio/pagina_audio_webo.mp3?v=" + version;
    musica.currentTime = 0;
    musica.play().catch(() => {});
  }
  function callar() { musica.pause(); }
  // Si silencian el sitio con su botón mientras suena, se calla; si lo vuelven a activar con la cabina abierta, vuelve
  document.addEventListener("click", e => {
    if (!e.target.closest(".boton-sonido")) return;
    setTimeout(() => {
      let silencio = false;
      try { silencio = localStorage.getItem("bm-sonido") === "no"; } catch {}
      if (silencio) callar();
      else if (cabina.abierta && codec.classList.contains("en-llamada")) sonar();
    });
  });

  // Texto que se escribe solo (de golpe si el movimiento está apagado)
  let escribiendo = 0;
  function pintar(texto) {
    pantalla.replaceChildren();
    for (const parte of texto.split(/(\[\[[^\]]+\]\])/)) {
      if (!parte) continue;
      pantalla.append(/^\[\[.+\]\]$/.test(parte) ? nodo("span", "corchetes", parte) : document.createTextNode(parte));
    }
  }
  function escribir(texto) {
    clearInterval(escribiendo);
    lector.textContent = texto.replace(/\[\[|\]\]/g, "") || " ";
    if (quieto() || !texto) { pintar(texto); return; }
    let n = 0;
    pantalla.textContent = "";
    escribiendo = setInterval(() => {
      n += 2;
      pantalla.textContent = texto.slice(0, n);
      if (n >= texto.length) { clearInterval(escribiendo); escribiendo = 0; pintar(texto); }
    }, 28);
  }

  const cabina = { abierta: false, lineas: [], paso: 0 };
  function mostrarBotones(...visibles) {
    [seguir, si, no, colgar].forEach(b => { b.hidden = !visibles.includes(b); });
    visibles[0]?.focus({ preventScroll: true });
  }
  function abrirCabina(sinSenal) {
    cabina.abierta = true;
    entrada.teclas.clear(); entrada.palanca = null;
    ventana.hidden = false;
    codec.classList.toggle("en-llamada", !sinSenal);
    pieHombre.textContent = sinSenal ? "[[SIN SEÑAL]]" : "[[" + "\u00a0".repeat(6) + "]]";
    prenderEstatica();
  }
  function cerrarCabina() {
    clearInterval(escribiendo); escribiendo = 0;
    cabina.abierta = false;
    ventana.hidden = true;
    bucle?.soltar(); bucle = null;
    callar();
    lienzo.focus({ preventScroll: true });
  }
  function mirar() {
    if (cabina.abierta || !detras()) return;
    if (ofrecido || conLogro()) {
      // El hombre ya no está
      abrirCabina(true);
      escribir(TEXTOS.secretoSinSenal);
      mostrarBotones(colgar);
      return;
    }
    abrirCabina(false);
    sonar();
    cabina.lineas = [TEXTOS.secretoAparicion, ...TEXTOS.secretoDialogo];
    cabina.paso = 0;
    escribir(cabina.lineas[0]);
    mostrarBotones(seguir);
  }
  seguir.addEventListener("click", () => {
    // Si la línea todavía se está escribiendo, el primer clic la termina
    if (escribiendo) { clearInterval(escribiendo); escribiendo = 0; pintar(cabina.lineas[cabina.paso]); return; }
    cabina.paso++;
    if (cabina.paso < cabina.lineas.length) { escribir(cabina.lineas[cabina.paso]); return; }
    // El hombre ofrece algo: un diálogo en blanco (o lo que diga el panel) y «Sí» / «No»
    escribir(TEXTOS.secretoHuevo || "");
    mostrarBotones(si, no);
  });
  si.addEventListener("click", () => {
    ofrecido = true;
    cerrarCabina();
    huevo.visible = true;
    botonHuevo.hidden = false;
    ubicarHuevo();
  });
  no.addEventListener("click", cerrarCabina);
  colgar.addEventListener("click", cerrarCabina);
})();
