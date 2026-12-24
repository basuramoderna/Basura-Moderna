// Nanojuegos (13.7): «BASURA FEVER», microjuegos de 4 segundos a lo WarioWare, con una sola palabra de
// instrucción. Se abren con el botón «NANOJUEGO» del pie (este archivo se baja recién ahí). Cuatro vidas;
// cada 4 superados la cosa se acelera. Al perder la última (o con Esc) sale la pantalla de puntaje con
// los números de la partida. Todos se juegan con un clic/toque o con la barra espaciadora (y las flechas
// en «¡ATRAPA!»). Se dibuja en un lienzo de 320 × 180 agrandado con píxeles gruesos.
(() => {
  const W = 320, H = 180;
  const raiz = document.documentElement;
  const color = (v, d) => getComputedStyle(raiz).getPropertyValue(v).trim() || d;
  const azar = (a, b) => a + Math.random() * (b - a);
  const rata = new Image();
  rata.src = new URL("assets/marcas/bm-inicial-420.webp", document.baseURI).href;

  // ---- Los juegos ----
  // Cada uno: verbo, y crear(e) → { paso(dt), dibujar(x), tocar(px, py), tecla(k), alFinal() }.
  // Para ganar o perder antes de tiempo, el juego pone e.fin = true o false.
  const JUEGOS = [
    { verbo: "¡APLASTA!", crear(e) {
      const y = azar(60, 130), v = azar(110, 170) * e.vel;
      let x = -30;
      const dentro = (px, py) => Math.abs(px - x) < 24 && Math.abs(py - y) < 22;
      return {
        paso(dt) { x += v * dt; if (x > W + 30) e.fin = false; },
        dibujar(c) {
          c.strokeStyle = e.acido; c.lineWidth = 2; c.strokeRect(W / 2 - 26, y - 24, 52, 48);  // la mira: aplasta ahí con la barra
          c.drawImage(rata, x - 20, y - 20, 40, 40);
        },
        tocar(px, py) { e.fin = dentro(px, py); },
        tecla() { e.fin = Math.abs(x - W / 2) < 26; },
        alFinal: () => false
      };
    } },
    { verbo: "¡SINTONIZA!", crear(e) {
      let t = 0;
      const blanco = azar(.25, .75), ancho = .09;
      const aguja = () => (Math.sin(t * 2.6 * e.vel) + 1) / 2;
      const marcar = () => { e.fin = Math.abs(aguja() - blanco) < ancho / 2; };
      return {
        paso(dt) { t += dt; },
        dibujar(c) {
          c.fillStyle = "#111"; c.fillRect(20, 70, W - 40, 40);
          c.fillStyle = e.rojo; c.fillRect(20 + (blanco - ancho / 2) * (W - 40), 70, ancho * (W - 40), 40);
          c.fillStyle = "#fff"; c.font = "12px " + e.letra; c.fillText("66.6", 20 + blanco * (W - 40) - 14, 64);
          c.fillStyle = e.acido; c.fillRect(20 + aguja() * (W - 40) - 2, 62, 4, 56);
        },
        tocar: marcar, tecla: marcar, alFinal: () => false
      };
    } },
    { verbo: "¡SALTA!", crear(e) {
      let y = 0, vy = 0, bx = W + 20;
      const suelo = 140, vb = 190 * e.vel;
      const saltar = () => { if (y === 0) vy = 330; };
      return {
        paso(dt) {
          vy -= 900 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = Math.max(0, vy);
          bx -= vb * dt;
          if (bx < 74 && bx > 30 && y < 26) e.fin = false;
        },
        dibujar(c) {
          c.fillStyle = "#333"; c.fillRect(0, suelo, W, 2);
          c.drawImage(rata, 40, suelo - 36 - y, 36, 36);
          c.fillStyle = "#0b0b0b"; c.beginPath(); c.ellipse(bx, suelo - 14, 14, 15, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = e.rojo; c.fillRect(bx - 3, suelo - 33, 6, 6);
        },
        tocar: saltar, tecla: saltar, alFinal: () => true
      };
    } },
    { verbo: "¡FOTOCOPIA!", crear(e) {
      let ly = 20;
      const marca = azar(70, 130), v = 75 * e.vel;
      const copiar = () => { e.fin = Math.abs(ly - marca) < 9; };
      return {
        paso(dt) { ly += v * dt; if (ly > 170) e.fin = false; },
        dibujar(c) {
          c.fillStyle = "#e9e4d6"; c.fillRect(110, 14, 100, 156);
          c.fillStyle = e.rojo; c.fillRect(104, marca - 3, 112, 6);
          c.fillStyle = "rgba(160,255,200,.85)"; c.fillRect(100, ly - 2, 120, 4);
        },
        tocar: copiar, tecla: copiar, alFinal: () => false
      };
    } },
    { verbo: "¡ATRAPA!", crear(e) {
      let cx = W / 2, ty = -10;
      const tx = azar(40, W - 40), v = 85 * e.vel;
      return {
        paso(dt) { ty += v * dt; if (ty > 150) e.fin = Math.abs(tx - cx) < 30; },
        dibujar(c) {
          c.fillStyle = "#fff"; c.fillRect(tx - 18, ty - 8, 36, 16);
          c.fillStyle = e.rojo; c.fillRect(tx - 18, ty - 8, 8, 16);
          c.fillStyle = e.acido; c.fillRect(cx - 30, 154, 60, 8);
        },
        tocar(px) { cx = px; }, mover(px) { cx = px; },
        tecla(k) { if (k === "ArrowLeft") cx -= 34; if (k === "ArrowRight") cx += 34; cx = Math.max(30, Math.min(W - 30, cx)); },
        alFinal: () => false
      };
    } },
    { verbo: "¡NO TOQUES!", crear(e) {
      return {
        paso() {},
        dibujar(c) {
          c.fillStyle = e.rojo; c.beginPath(); c.arc(W / 2, 96, 40, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#fff"; c.font = "16px " + e.letra; c.textAlign = "center"; c.fillText("NO", W / 2, 102); c.textAlign = "left";
        },
        tocar() { e.fin = false; }, tecla() { e.fin = false; }, alFinal: () => true
      };
    } },
    { verbo: "¡CIERRA!", crear(e) {
      const vx = azar(20, W - 150), vy = azar(30, 110);
      const cerrar = () => { e.fin = true; };
      return {
        paso() {},
        dibujar(c) {
          c.fillStyle = "#ece9d8"; c.fillRect(vx, vy, 130, 56);
          c.fillStyle = "#0a5ce8"; c.fillRect(vx, vy, 130, 14);
          c.fillStyle = "#e35b2c"; c.fillRect(vx + 116, vy + 2, 11, 10);
          c.fillStyle = "#fff"; c.font = "9px " + e.letra; c.fillText("oye", vx + 4, vy + 11); c.fillText("x", vx + 119, vy + 10);
          c.fillStyle = "#111"; c.fillText("no nada", vx + 10, vy + 36);
        },
        tocar(px, py) { e.fin = px > vx + 110 && px < vx + 130 && py > vy && py < vy + 16; },
        tecla: cerrar, alFinal: () => false
      };
    } }
  ];

  function abrir() {
    if (document.querySelector(".nanojuegos")) return;
    const volverA = document.activeElement;  // al salir, el foco vuelve al botón que lo abrió
    const capa = nodo("div", "nanojuegos");
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-modal", "true");
    capa.setAttribute("aria-label", "Nanojuegos: BASURA FEVER. Clic, toque o barra espaciadora para jugar; Esc para salir.");
    capa.tabIndex = -1;
    const lienzo = nodo("canvas", "nanojuegos-pantalla");
    lienzo.width = W; lienzo.height = H;
    const hud = nodo("p", "nanojuegos-hud");
    hud.setAttribute("aria-live", "polite");
    const salir = nodo("button", "nanojuegos-salir", "Salir (Esc)");
    salir.type = "button";
    capa.append(lienzo, hud, salir);
    document.body.append(capa);
    document.documentElement.classList.add("con-nanojuego");  // sin scroll detrás
    capa.focus();
    const c = lienzo.getContext("2d");
    const e = { vel: 1, acido: color("--acido", "#c6ff1a"), rojo: color("--rojo", "#ff372f"), letra: color("--letra-pixel", "monospace") };
    let vidas = 4, puntos = 0, juego = null, fase = "titulo", reloj = 0, limite = 4, cartel = "", ultimo = -1, mejorVel = 1;
    const pintarHud = () => { hud.textContent = "VIDAS " + "♥".repeat(vidas) + "♡".repeat(4 - vidas) + " · SUPERADOS " + puntos + " · VELOCIDAD x" + e.vel.toFixed(2); };
    pintarHud();
    const siguiente = () => {
      let i;
      do { i = Math.floor(Math.random() * JUEGOS.length); } while (i === ultimo);
      ultimo = i;
      e.fin = undefined;
      juego = { ...JUEGOS[i], ...JUEGOS[i].crear(e) };
      fase = "verbo"; reloj = 0; limite = 4 / e.vel;
      window.sonidoEfecto?.("tartamudeo", { largo: .2, volumen: .3 });
    };
    const cerrar = () => {
      capa.remove();
      document.documentElement.classList.remove("con-nanojuego");
      volverA?.focus?.();
      cancelAnimationFrame(cuadro);
      removeEventListener("keydown", teclado, true);
      if (puntos || vidas < 4) window.pantallaPuntaje?.({
        titulo: "BASURA FEVER",
        filas: [["Nanojuegos superados", puntos], ["Velocidad máxima (x100)", Math.round(mejorVel * 100)]],
        rango: puntos >= 16 ? "S" : puntos >= 10 ? "A" : puntos >= 5 ? "B" : "C",
        frase: puntos >= 16 ? "¡PERFECTO!" : puntos >= 10 ? "¡SUPERIOR!" : puntos >= 5 ? "¡OK!" : "¡OTRA VEZ!"
      });
    };
    const resolver = gano => {
      if (gano) { puntos++; cartel = "¡BIEN!"; window.sonidoEfecto?.("blip", { volumen: .35, velocidad: 1.4 }); contarHecho("nanos"); }
      else { vidas--; cartel = "¡NOOO!"; window.sonidoEfecto?.("error", { volumen: .3, largo: .3 }); }
      if (gano && puntos % 4 === 0) { e.vel *= 1.18; mejorVel = e.vel; cartel = "¡MÁS RÁPIDO!"; }
      pintarHud();
      fase = "resultado"; reloj = 0;
    };
    const coords = ev => {
      const r = lienzo.getBoundingClientRect();
      return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
    };
    lienzo.addEventListener("pointerdown", ev => {
      if (fase === "titulo") { siguiente(); return; }
      if (fase === "juego") juego.tocar?.(...coords(ev));
    });
    lienzo.addEventListener("pointermove", ev => { if (fase === "juego") juego.mover?.(coords(ev)[0]); });
    salir.addEventListener("click", cerrar);
    function teclado(ev) {
      if (ev.key === "Escape") { ev.preventDefault(); cerrar(); return; }
      if (ev.target === salir && (ev.key === "Enter" || ev.key === " ")) return;
      if ([" ", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) ev.preventDefault();  // la página de atrás no se mueve
      if (fase === "titulo" && (ev.key === " " || ev.key === "Enter")) { siguiente(); return; }
      if (fase === "juego" && [" ", "Enter", "ArrowLeft", "ArrowRight"].includes(ev.key)) juego.tecla?.(ev.key);
    }
    addEventListener("keydown", teclado, true);

    let antes = performance.now(), cuadro = 0;
    function dibujar(ahora) {
      const dt = Math.min(.05, (ahora - antes) / 1000);
      antes = ahora;
      reloj += dt;
      c.fillStyle = "#f4f1e6"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(0,0,0,.05)"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
      c.font = "10px " + e.letra; c.textBaseline = "alphabetic";
      if (fase === "titulo") {
        c.fillStyle = e.rojo; c.font = "bold 30px Impact, 'Arial Black', sans-serif"; c.textAlign = "center";
        c.strokeStyle = "#000"; c.lineWidth = 5; c.strokeText("BASURA FEVER", W / 2, 80); c.fillText("BASURA FEVER", W / 2, 80);
        c.fillStyle = "#111"; c.font = "10px " + e.letra;
        if (Math.floor(reloj * 2) % 2 === 0 || movimientoReducido.matches) c.fillText("Toca o aprieta ESPACIO para empezar", W / 2, 120);
        c.textAlign = "left";
      } else if (fase === "verbo") {
        c.fillStyle = "#111"; c.font = "bold 34px Impact, 'Arial Black', sans-serif"; c.textAlign = "center";
        c.fillText(juego.verbo, W / 2, 100); c.textAlign = "left";
        if (reloj > .8) { fase = "juego"; reloj = 0; }
      } else if (fase === "juego") {
        if (e.fin === undefined) juego.paso(dt);
        juego.dibujar(c);
        c.fillStyle = "#111"; c.fillRect(0, 0, W, 6);  // la mecha
        c.fillStyle = e.rojo; c.fillRect(0, 0, W * Math.max(0, 1 - reloj / limite), 6);
        c.fillStyle = "#111"; c.font = "bold 12px Impact, 'Arial Black', sans-serif"; c.fillText(juego.verbo, 6, 22);
        if (e.fin !== undefined) resolver(e.fin);
        else if (reloj >= limite) resolver(juego.alFinal());
      } else if (fase === "resultado") {
        c.fillStyle = cartel === "¡NOOO!" ? e.rojo : "#1f9d3a"; c.font = "bold 36px Impact, 'Arial Black', sans-serif"; c.textAlign = "center";
        c.strokeStyle = "#000"; c.lineWidth = 5; c.strokeText(cartel, W / 2, 96); c.fillText(cartel, W / 2, 96);
        c.fillStyle = "#111"; c.font = "12px " + e.letra; c.fillText("+" + puntos, W / 2, 124); c.textAlign = "left";
        if (reloj > .9) { if (vidas <= 0) { cerrar(); return; } siguiente(); }
      }
      cuadro = requestAnimationFrame(dibujar);
    }
    cuadro = requestAnimationFrame(dibujar);
  }
  window.nanojuego = abrir;
})();
