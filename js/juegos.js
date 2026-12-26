// ==========================================================================
// JUEGOS — versión 10.1
// Dos juegos, cada uno en su lugar:
//
// 1. Sin señal (sin_señal.exe): si se corta internet, aparece una ventana con la rata que corre y
//    salta bolsas de basura, como el dinosaurio de Chrome. Vive entero en este archivo (menos de 7 KB
//    comprimido, sin imágenes ni audio), así funciona sin conexión. También se abre buscando
//    «sin señal». El mejor puntaje queda en este navegador («bm-sin-senal»); no da logros.
//    Arregla lo que fallaba en la versión de la 8.1:
//      · la velocidad dependía de la pantalla (en una de 30 cuadros iba a la mitad, en una de 120
//        iba al doble): ahora el juego avanza en pasos fijos de 1/60 s, sea cual sea la pantalla;
//      · los choques se medían con una caja más grande que la rata: ahora son cajas ajustadas al dibujo;
//      · a veces salían bolsas imposibles de saltar: la distancia mínima crece con la velocidad;
//      · un toque justo al morir empezaba otra partida sin querer: ahora espera medio segundo;
//      · solo se saltaba tocando el dibujo: ahora sirve toda la ventana, y mantener apretado salta
//        más alto, como en Chrome;
//      · seguía corriendo con la pestaña escondida: ahora se pausa.
//
// 2. NOISAAC (js/noisaac/, rehecho en la 15.2; hasta la 14.1 «The Bolsing of Noisac») tiene su propia página, noisaac.html.
//    El botón NOISAAC del pie y el buscador («noisaac», evento «bm:noisac») la abren en una pestaña nueva;
//    la pestaña del sitio queda abierta. La memory card es la misma.
// ==========================================================================
(() => {
  // ------------------------------------------------------------------
  // NOISAAC: en otra pestaña
  // ------------------------------------------------------------------
  // Sin «.html» (10.3): GitHub Pages y herramientas/servidor.py sirven igual noisaac.html
  const PAGINA_NOISAC = "noisaac";
  function abrirNoisac() {
    const pestana = window.open(PAGINA_NOISAC, "_blank");
    if (!pestana) location.href = PAGINA_NOISAC;  // si el navegador bloquea pestañas nuevas, va en la misma
  }
  document.addEventListener("bm:noisac", abrirNoisac);
  const fila = document.querySelector(".botones-88");
  if (fila) {
    // 14.2: el botón dice NOISAAC con letras de cuento de terror dibujadas a mano (como el título de The
    // Binding of Isaac): serifas de libro viejo, cada letra torcida a su manera, papel sucio y tinta corrida
    const gamer = nodo("button", "boton-88 boton-gamer boton-noisaac");
    gamer.type = "button";
    gamer.setAttribute("aria-label", "Jugar NOISAAC en una pestaña nueva");
    gamer.title = "NOISAAC";
    const giros = [-7, 4, -3, 6, -5, 3, -6], bajadas = [1, -1, 2, 0, 1, -2, 1];
    gamer.innerHTML = '<svg viewBox="0 0 88 31" width="88" height="31" aria-hidden="true">' +
      '<rect width="88" height="31" fill="#120b08"/><rect x="1" y="1" width="86" height="29" fill="#2b1a12" stroke="#5a3b26"/>' +
      '<path d="M4 25 q20 -3 40 0 t40 -1" stroke="#4a2a1a" stroke-width="2" fill="none"/>' +
      [..."NOISAAC"].map((l, i) => `<text x="${9 + i * 11.6}" y="${21 + bajadas[i]}" transform="rotate(${giros[i]} ${9 + i * 11.6} ${17 + bajadas[i]})" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${i === 0 ? 17 : 14}" fill="#efe3c8" stroke="#000" stroke-width="1.4" paint-order="stroke">${l}</text>`).join("") +
      '<circle cx="80" cy="7" r="1.4" fill="#8a0c0c"/><circle cx="83" cy="10" r=".9" fill="#8a0c0c"/></svg>';
    gamer.addEventListener("click", abrirNoisac);
    fila.append(gamer);
  }

  // ------------------------------------------------------------------
  // Sin señal: la rata que salta
  // ------------------------------------------------------------------
  const W = 240, H = 80, SUELO = 70, X_RATA = 18;
  const PASO = 1000 / 60;
  const FISICA = { gravedad: .3, salto: -4.7, corte: -2.2, caidaRapida: .9, velocidad: 2.4, maxima: 5.2, aceleracion: .0005 };
  const COLORES = { papel: "#f1f0e9", tinta: "#0b0b0b", gris: "#9d9a92", rata: "#ff372f", rosa: "#ff8a80", acido: "#c6ff1a" };
  const NOCHE = { papel: "#101010", tinta: "#f1f0e9", gris: "#5d5a54", rata: "#ff372f", rosa: "#ff8a80", acido: "#c6ff1a" };

  // Dibujos de 1 px por letra: r rata, p rosa, k tinta, . nada
  const RATA = {
    corre1: ["...........pp...", "..........prr...", "...rrrrrrrrrrr..", "..rrrrrrrrrrkrr.", "rrrrrrrrrrrrrrrp", "r.rrrrrrrrrrrrr.", "...rrrrrrrrrr...", "...k.......k....", "..k.........k..."],
    corre2: ["...........pp...", "..........prr...", "...rrrrrrrrrrr..", "..rrrrrrrrrrkrr.", "rrrrrrrrrrrrrrrp", "r.rrrrrrrrrrrrr.", "...rrrrrrrrrr...", ".....k...k......", ".....k...k......"],
    salta: ["...........pp...", "..........prr...", "...rrrrrrrrrrr..", "..rrrrrrrrrrkrr.", "rrrrrrrrrrrrrrrp", "r.rrrrrrrrrrrrr.", "...rrrrrrrrrr...", "..k.........k...", ".k...........k.."],
    agachada1: ["..............pp..", "rrrrrrrrrrrrrrrrr.", "r.rrrrrrrrrrrrkrrp", "...rrrrrrrrrrrrr..", "...k.........k....", "..k...........k..."],
    agachada2: ["..............pp..", "rrrrrrrrrrrrrrrrr.", "r.rrrrrrrrrrrrkrrp", "...rrrrrrrrrrrrr..", ".....k.....k......", ".....k.....k......"],
    muerta: ["...........pp...", "..........prr...", "...rrrrrrrrrrr..", "..rrrrrrrrrrprr.", "rrrrrrrrrrrrrrrp", "r.rrrrrrrrrrrrr.", "...rrrrrrrrrr...", "...k.......k....", "..k.........k..."]
  };
  // Cajas de choque de cada postura, un poco más chicas que el dibujo (así se perdona el roce)
  const CAJAS = {
    parada: [[3, 2, 10, 5], [10, 0, 5, 6], [1, 4, 3, 2]],
    agachada: [[1, 1, 15, 3], [13, 0, 4, 4]]
  };
  const PALOMA = {
    a: ["....kk........", "...kgk........", "..kggggk......", "kkggggggggggk.", "..kggggggggk..", "......kkk....."],
    b: ["..............", "...kk.........", "..kgggggggggk.", "kkggggggggggk.", "..kgggggk.....", "...kkk........"]
  };
  // Letra de 3 × 5 para el marcador y el «SIN SEÑAL» (solo lo que se usa)
  const LETRA = {
    0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001",
    5: "111100111001111", 6: "111100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001111",
    H: "101101111101101", I: "111010010010111", S: "111100111001111", N: "101111111111101", E: "111100110100111",
    A: "010101111101101", L: "100100100100111", "Ñ": "111000101111101", " ": "000000000000000"
  };

  let ventana = null;

  function abrirSinSenal({ porCorte = false } = {}) {
    if (ventana) return;
    const anterior = document.activeElement;
    ventana = nodo("div", "ventana sin-senal sin-senal-rata");
    ventana.setAttribute("role", "dialog");
    ventana.setAttribute("aria-label", "Sin señal");
    ventana.setAttribute("aria-modal", "true");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "sin_señal.exe"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    const tactil = matchMedia("(pointer: coarse)").matches;
    const instrucciones = tactil
      ? "Toca la ventana para saltar las bolsas; deja el dedo apoyado para saltar más alto."
      : "Salta las bolsas con espacio o flecha arriba; mantén apretado para saltar más alto. Flecha abajo para agacharte.";
    const aviso = nodo("p", "", (porCorte ? "Se cortó internet. " : "") + instrucciones);
    aviso.setAttribute("aria-live", "polite");
    const lienzo = nodo("canvas");
    lienzo.width = W; lienzo.height = H;
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "Sin señal: la rata salta bolsas de basura");
    const pie = nodo("div", "sin-senal-pie");
    const marcador = nodo("span", "", "PUNTOS 0");
    marcador.setAttribute("aria-live", "off");
    const cerrar = nodo("button", "boton-sistema", "Cerrar");
    cerrar.type = "button";
    pie.append(marcador, cerrar);
    cuerpo.append(aviso, lienzo, pie);
    ventana.append(barra, cuerpo);
    document.body.append(ventana);
    lienzo.focus();
    if (typeof escena !== "undefined") escena.detener(true);  // la página de atrás se queda quieta

    const ctx = lienzo.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    let mejor = 0;
    try { mejor = Math.max(0, Number(localStorage.getItem("bm-sin-senal")) || 0); } catch {}

    // --- Sonido: tres pitidos hechos con código; respeta el silencio del sitio ---
    let audio = null;
    function pitido(frecuencias, largo = .06, tipo = "square") {
      try {
        if (localStorage.getItem("bm-sonido") === "no") return;
        audio ||= new (window.AudioContext || window.webkitAudioContext)();
        const t0 = audio.currentTime;
        frecuencias.forEach((f, i) => {
          const o = audio.createOscillator(), g = audio.createGain();
          o.type = tipo; o.frequency.value = f;
          g.gain.setValueAtTime(.05, t0 + i * largo);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + (i + 1) * largo);
          o.connect(g).connect(audio.destination);
          o.start(t0 + i * largo); o.stop(t0 + (i + 1) * largo);
        });
      } catch {}
    }

    // --- Estado ---
    let fase = "espera";  // espera → corre → muerta
    let rata, obstaculos, velocidad, distancia, puntos, cuadro, muerteEn, noche, nocheDesde, siguienteGrupo, destello;
    const teclas = { salto: false, abajo: false };
    function reiniciar() {
      rata = { y: SUELO, vy: 0, agachada: false };
      obstaculos = [];
      velocidad = FISICA.velocidad;
      distancia = 0; puntos = 0; cuadro = 0; destello = 0;
      noche = false; nocheDesde = 0;
      siguienteGrupo = W * .6;
    }
    reiniciar();
    function enSuelo() { return rata.y >= SUELO; }
    function saltar() {
      if (fase === "espera") { fase = "corre"; }
      else if (fase === "muerta") {
        if (performance.now() - muerteEn < 500) return;  // nada de partidas nuevas por un toque justo al morir
        reiniciar(); fase = "corre";
        aviso.textContent = "Otra vuelta. " + instrucciones;
      }
      if (enSuelo() && !rata.agachada) { rata.vy = FISICA.salto; pitido([520, 780], .035); }
    }

    // --- Obstáculos: bolsas de 1 a 3 y, desde los 300 puntos, palomas ---
    function nuevoObstaculo() {
      const ultimo = obstaculos[obstaculos.length - 1];
      if (ultimo && ultimo.x + ultimo.ancho > W - siguienteGrupo) return;
      let o;
      if (puntos > 300 && Math.random() < .28) {
        // Alturas de paloma: a ras de suelo (hay que saltar), media (hay que agacharse; no sale en
        // pantallas táctiles, donde no hay cómo agacharse) y alta (pasa por arriba de la rata parada)
        const alturas = tactil ? [0, 14] : [0, 7, 14];
        const altura = alturas[Math.floor(Math.random() * alturas.length)];
        o = { tipo: "paloma", x: W + 4, ancho: 14, alto: 6, y: SUELO - altura - 6 };
      } else {
        const grande = Math.random() < .35;
        const cuantas = velocidad > 3.3 ? 1 + Math.floor(Math.random() * 3) : velocidad > 2.8 ? 1 + Math.floor(Math.random() * 2) : 1;
        const ancho = (grande ? 11 : 8) * cuantas + (cuantas - 1);
        o = { tipo: "bolsas", x: W + 4, ancho, alto: grande ? 15 : 10, cuantas, grande, y: SUELO - (grande ? 15 : 10) };
      }
      obstaculos.push(o);
      // Distancia hasta el siguiente: nunca menos de lo que recorre un salto completo a esta velocidad
      const tiempoDeSalto = 2 * -FISICA.salto / FISICA.gravedad;
      const minima = Math.max(o.ancho * velocidad + 30, velocidad * tiempoDeSalto * .8);
      siguienteGrupo = minima + Math.random() * minima * .6;
    }

    // --- Choques: cajas ajustadas de la rata contra la caja (recortada) de cada obstáculo ---
    function cajasRata() {
      const lista = rata.agachada ? CAJAS.agachada : CAJAS.parada;
      const alto = rata.agachada ? 6 : 9;
      return lista.map(([x, y, w, h]) => ({ x: X_RATA + x, y: rata.y - alto + y, w, h }));
    }
    function cajaObstaculo(o) {
      return o.tipo === "paloma" ? { x: o.x + 2, y: o.y + 1, w: o.ancho - 4, h: o.alto - 2 } : { x: o.x + 1, y: o.y + 2, w: o.ancho - 2, h: o.alto - 2 };
    }
    const choca = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

    // --- Un paso de 1/60 s ---
    function paso() {
      cuadro++;
      if (fase !== "corre") return;
      velocidad = Math.min(FISICA.maxima, velocidad + FISICA.aceleracion);
      distancia += velocidad;
      const antes = puntos;
      puntos = Math.floor(distancia * .0625);
      if (Math.floor(puntos / 100) > Math.floor(antes / 100)) { destello = 60; pitido([660, 990], .07); }
      if (destello) destello--;
      // Noche cada 700 puntos, por 250 puntos (como en Chrome)
      if (puntos >= 700 && puntos % 700 < 250 !== noche) { noche = !noche; nocheDesde = cuadro; }
      // Rata: agacharse solo en el suelo; en el aire, flecha abajo la hace caer rápido
      rata.agachada = teclas.abajo && enSuelo();
      if (!enSuelo() || rata.vy < 0) {
        if (!teclas.salto && rata.vy < FISICA.corte) rata.vy = FISICA.corte;  // soltar antes salta más bajo
        rata.vy += FISICA.gravedad + (teclas.abajo ? FISICA.caidaRapida : 0);
        rata.y = Math.min(SUELO, rata.y + rata.vy);
        if (rata.y >= SUELO) rata.vy = 0;
      }
      nuevoObstaculo();
      for (const o of obstaculos) o.x -= velocidad * (o.tipo === "paloma" ? 1.08 : 1);
      obstaculos = obstaculos.filter(o => o.x + o.ancho > -4);
      const mias = cajasRata();
      if (obstaculos.some(o => mias.some(c => choca(c, cajaObstaculo(o))))) morir();
    }
    function morir() {
      fase = "muerta";
      muerteEn = performance.now();
      pitido([220, 140], .09, "sawtooth");
      if (navigator.vibrate) try { navigator.vibrate(60); } catch {}
      const record = puntos > mejor;
      if (record) {
        mejor = puntos;
        try { localStorage.setItem("bm-sin-senal", String(mejor)); } catch {}
      }
      aviso.textContent = "Sin señal. " + puntos + " puntos" + (record ? ", tu mejor marca" : "") + (tactil ? ". Toca para volver a correr." : ". Pulsa espacio para volver a correr.");
    }

    // --- Dibujo ---
    function sprite(filas, x, y, c) {
      for (let j = 0; j < filas.length; j++) {
        const fila = filas[j];
        for (let i = 0; i < fila.length; i++) {
          const letra = fila[i];
          if (letra === ".") continue;
          ctx.fillStyle = letra === "r" ? c.rata : letra === "p" ? c.rosa : letra === "g" ? c.gris : c.tinta;
          ctx.fillRect(x + i, y + j, 1, 1);
        }
      }
    }
    function texto(cadena, x, y, color, escala = 1) {
      ctx.fillStyle = color;
      for (const letra of String(cadena)) {
        const mapa = LETRA[letra];
        if (mapa) for (let k = 0; k < 15; k++) if (mapa[k] === "1") ctx.fillRect(x + (k % 3) * escala, y + Math.floor(k / 3) * escala, escala, escala);
        x += 4 * escala;
      }
    }
    const cinco = n => String(Math.min(99999, n)).padStart(5, "0");
    function dibujar() {
      // Noche en cuatro escalones, sin fundido suave (la estética es de saltos)
      const avance = Math.min(1, (cuadro - nocheDesde) / 40);
      const c = (noche ? avance >= .5 : avance < .5) ? NOCHE : COLORES;
      ctx.fillStyle = c.papel;
      ctx.fillRect(0, 0, W, H);
      // Cerros de Valparaíso al fondo, más lentos que el suelo
      ctx.fillStyle = c.gris;
      const fondo = (distancia * .15) % 120;
      for (let x = -fondo - 120; x < W + 120; x += 120) {
        for (let i = 0; i < 120; i++) {
          const alto = 10 + Math.round(8 * Math.sin((x + fondo + i) / 19) + 5 * Math.sin((x + fondo + i) / 7));
          if (i % 2 === 0) ctx.fillRect(x + i, SUELO - 22 - alto * .4, 1, 1);
        }
      }
      // Suelo con piedritas que pasan
      ctx.fillStyle = c.tinta;
      ctx.fillRect(0, SUELO, W, 1);
      ctx.fillStyle = c.gris;
      for (let x = -(distancia % 23); x < W; x += 23) ctx.fillRect(x, SUELO + 4, 3, 1);
      for (let x = -(distancia % 37) + 11; x < W; x += 37) ctx.fillRect(x, SUELO + 7, 1, 1);
      // Obstáculos
      for (const o of obstaculos) {
        if (o.tipo === "paloma") { sprite(Math.floor(cuadro / 10) % 2 ? PALOMA.a : PALOMA.b, Math.round(o.x), Math.round(o.y), c); continue; }
        const una = o.grande ? 11 : 8;
        for (let k = 0; k < o.cuantas; k++) {
          const x = Math.round(o.x) + k * (una + 1);
          ctx.fillStyle = c.tinta;
          ctx.fillRect(x, o.y + 2, una, o.alto - 2);
          ctx.fillRect(x + 1, o.y + 1, una - 2, 1);
          ctx.fillRect(x + Math.floor(una / 2) - 1, o.y - 1, 2, 2);  // nudo
          ctx.fillStyle = c.acido;
          ctx.fillRect(x + 2, o.y + 4, 1, 2);  // brillo
        }
      }
      // Rata
      const corre = fase === "corre" && enSuelo();
      const pierna = Math.floor(cuadro / 6) % 2;
      let dibujo = RATA.corre1;
      if (fase === "muerta") dibujo = RATA.muerta;
      else if (rata.agachada) dibujo = pierna ? RATA.agachada1 : RATA.agachada2;
      else if (!enSuelo()) dibujo = RATA.salta;
      else if (corre) dibujo = pierna ? RATA.corre1 : RATA.corre2;
      sprite(dibujo, X_RATA, Math.round(rata.y) - dibujo.length, c);
      // Marcador: HI y puntos; parpadea cada 100
      const visible = !destello || Math.floor(destello / 8) % 2;
      texto("HI " + cinco(mejor), W - 60, 4, c.gris);
      if (visible) texto(cinco(puntos), W - 23, 4, c.tinta);
      if (fase !== "corre") texto("SIN SEÑAL", W / 2 - 35, 22, c.tinta, 2);
      const rotulo = "PUNTOS " + puntos + (mejor ? "  ·  MEJOR " + mejor : "");
      if (marcador.textContent !== rotulo) marcador.textContent = rotulo;
    }

    // --- Bucle en pasos fijos: igual de rápido en pantallas de 30, 60 o 120 cuadros ---
    let pedido = 0, ultimo = 0, sobra = 0;
    function bucle(t) {
      pedido = requestAnimationFrame(bucle);
      if (!ultimo) ultimo = t;
      sobra += Math.min(250, t - ultimo);  // tras una pausa larga no se adelanta de golpe
      ultimo = t;
      while (sobra >= PASO) { paso(); sobra -= PASO; }
      dibujar();
    }
    function encender() {
      cancelAnimationFrame(pedido);
      ultimo = 0; sobra = 0;
      if (!document.hidden) pedido = requestAnimationFrame(bucle);
    }
    document.addEventListener("visibilitychange", encender);
    encender();

    // --- Controles ---
    const alTeclear = e => {
      if (e.key === "Escape") { e.preventDefault(); salir(); return; }
      if (e.key === "Tab") { e.preventDefault(); (document.activeElement === lienzo ? cerrar : lienzo).focus(); return; }
      if (e.target === cerrar) return;
      if ([" ", "ArrowUp", "Enter", "w", "W"].includes(e.key)) { e.preventDefault(); if (!e.repeat) { teclas.salto = true; saltar(); } }
      if (["ArrowDown", "s", "S"].includes(e.key)) { e.preventDefault(); teclas.abajo = true; }
    };
    const alSoltar = e => {
      if ([" ", "ArrowUp", "Enter", "w", "W"].includes(e.key)) teclas.salto = false;
      if (["ArrowDown", "s", "S"].includes(e.key)) teclas.abajo = false;
    };
    ventana.addEventListener("keydown", alTeclear);
    ventana.addEventListener("keyup", alSoltar);
    // Toda la ventana sirve para saltar (menos el botón Cerrar); mantener el dedo salta más alto
    cuerpo.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      lienzo.focus({ preventScroll: true });
      teclas.salto = true;
      saltar();
    });
    const soltarToque = () => { teclas.salto = false; };
    cuerpo.addEventListener("pointerup", soltarToque);
    cuerpo.addEventListener("pointercancel", soltarToque);
    const olvidar = () => { teclas.salto = teclas.abajo = false; };
    addEventListener("blur", olvidar);

    function salir() {
      cancelAnimationFrame(pedido);
      document.removeEventListener("visibilitychange", encender);
      removeEventListener("blur", olvidar);
      removeEventListener("online", volvio);
      try { audio?.close(); } catch {}
      ventana.remove();
      ventana = null;
      if (typeof escena !== "undefined") escena.detener(false);
      anterior?.focus?.({ preventScroll: true });
    }
    cerrar.addEventListener("click", salir);
    function volvio() { aviso.textContent = "Volvió la señal. Puedes cerrar la ventana o seguir corriendo."; }
    addEventListener("online", volvio);
  }

  addEventListener("offline", () => abrirSinSenal({ porCorte: true }));
  document.addEventListener("bm:sin-senal", () => abrirSinSenal());
  window.BM_SIN_SENAL = { abrir: abrirSinSenal, abierto: () => !!ventana };
})();
