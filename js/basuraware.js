// ==========================================================================
// BASURAWARE (14.2; antes «Nanojuego», js/nanojuegos.js): microjuegos de 4 segundos, al estilo WarioWare.
// Página propia (basuraware.html), que el botón BASURAWARE del pie abre en otra pestaña.
//
// Cómo se juega (como en WarioWare): antes de cada microjuego sale UNA palabra («¡APLASTA!») y cómo se
// controla (mouse/dedo o teclado). Hay 4 vidas; la mecha de la bomba marca el tiempo y si llega al final,
// explota (la explosión de la carpeta del colectivo). Cada 5 microjuegos todo va más rápido; cada 15 hay un
// jefe, más largo, que devuelve una vida y sube la dificultad de todos.
// Más de 60 microjuegos con el estilo de los 2000 (ventanitas, íconos, ratas y CD de la carpeta del colectivo).
// En pantallas táctiles solo salen los que se juegan tocando.
// Lo único que se guarda es el mejor puntaje, en la memory card del sitio (js/logros.js, «bm-logros»).
// ==========================================================================
(() => {
  const W = 320, H = 240, D = "assets/drive/";
  const tactil = matchMedia("(pointer: coarse)").matches;
  const quieto = () => document.documentElement.classList.contains("quieto") || (matchMedia("(prefers-reduced-motion: reduce)").matches && !document.documentElement.classList.contains("movimiento-elegido"));
  const az = n => Math.floor(Math.random() * n), entre = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const IMG = {};
  const img = nombre => IMG[nombre] ||= Object.assign(new Image(), { src: nombre.startsWith("assets/") ? nombre : D + nombre + ".webp" });
  const ICONOS = ["caritas", "smiley-hipnotico", "globo-web", "gato-brillo", "pez", "holograma", "cabeza-alien", "estrella-colores", "icono-sonrisa", "icono-gato", "icono-espiral", "icono-dientes", "win-cd", "win-carpeta", "win-computador", "escritorio-disco", "email", "win-llave"];
  ICONOS.forEach(img);
  const TIRA = img("terceros/explosion-tira");

  // ---- Dibujo ----
  let g = null;
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const borde = (x, y, w, h, c, a = 2) => { g.strokeStyle = c; g.lineWidth = a; g.strokeRect(x + a / 2, y + a / 2, w - a, h - a); };
  const circ = (x, y, r, c, linea = 0) => { g.beginPath(); g.arc(x, y, Math.max(.5, r), 0, Math.PI * 2); if (linea) { g.strokeStyle = c; g.lineWidth = linea; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  const texto = (s, x, y, tam = 12, c = "#fff", al = "center", contorno = "#000") => {
    g.font = "900 " + tam + "px 'Arial Black', Arial, sans-serif"; g.textAlign = al; g.textBaseline = "middle";
    if (contorno) { g.lineWidth = Math.max(2, tam / 5); g.strokeStyle = contorno; g.lineJoin = "round"; g.strokeText(s, x, y); }
    g.fillStyle = c; g.fillText(s, x, y);
  };
  const pixel = (s, x, y, tam = 8, c = "#fff", al = "center") => { g.font = tam + "px 'Basura Pixel', monospace"; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, x, y); };
  // lo que no está en la carpeta del colectivo se dibuja aquí mismo
  const DIBUJOS = {
    "bolsa-basura": (x, y, t) => { circ(x, y + t * .1, t * .42, "#1d1f22"); g.fillStyle = "#1d1f22"; g.beginPath(); g.moveTo(x - t * .12, y - t * .28); g.lineTo(x + t * .12, y - t * .28); g.lineTo(x + t * .22, y - t * .5); g.lineTo(x - t * .22, y - t * .5); g.fill(); circ(x - t * .15, y, t * .08, "rgba(255,255,255,.25)"); },
    lata: (x, y, t) => { rect(x - t * .22, y - t * .36, t * .44, t * .72, "#b8b5ad"); rect(x - t * .22, y - t * .08, t * .44, t * .2, "#d8231b"); rect(x - t * .22, y - t * .4, t * .44, t * .06, "#888"); },
    // la rata low-poly del sitio es una tira de 3 cuadros (quieta y las patas a cada lado): camina
    "ratita-patas": (x, y, t) => { const i = img("ratita-patas"); if (!i.complete || !i.naturalWidth) return circ(x, y, t / 4, "#ff372f"); const k = [0, 1, 0, 2][Math.floor(reloj / 6) % 4]; g.drawImage(i, k * 168, 0, 168, 48, x - t / 2, y - t * 48 / 168 / 2, t, t * 48 / 168); },
    paloma: (x, y, t) => { circ(x, y, t * .3, "#9e9e9e"); circ(x + t * .28, y - t * .18, t * .16, "#bdbdbd"); rect(x + t * .4, y - t * .2, t * .14, t * .06, "#ff9800"); g.fillStyle = "#757575"; g.beginPath(); g.moveTo(x - t * .1, y); g.lineTo(x - t * .5, y - t * .3 * Math.sin(reloj / 4)); g.lineTo(x - t * .3, y + t * .1); g.fill(); }
  };
  let reloj = 0;
  const spr = (nombre, x, y, tam = 32, giro = 0) => {
    if (DIBUJOS[nombre]) return DIBUJOS[nombre](x, y, tam);
    const i = img(nombre);
    if (!i.complete || !i.naturalWidth) { circ(x, y, tam / 3, "#ff5ec4"); return; }
    const esc = tam / Math.max(i.naturalWidth, i.naturalHeight);
    g.save(); g.translate(x, y); if (giro) g.rotate(giro);
    g.drawImage(i, -i.naturalWidth * esc / 2, -i.naturalHeight * esc / 2, i.naturalWidth * esc, i.naturalHeight * esc);
    g.restore();
  };
  // una ventanita de los 2000: barra azul, ✕ y el cuerpo gris
  const ventana = (x, y, w, h, titulo = "", cerrarRojo = true) => {
    rect(x, y, w, h, "#d4d0c8"); borde(x, y, w, h, "#000", 1);
    const barra = g.createLinearGradient(x, y, x, y + 14); barra.addColorStop(0, "#3d95ff"); barra.addColorStop(1, "#0a4fd6");
    g.fillStyle = barra; g.fillRect(x + 1, y + 1, w - 2, 13);
    pixel(titulo, x + 5, y + 8, 8, "#fff", "left");
    rect(x + w - 14, y + 2, 11, 11, cerrarRojo ? "#e2462a" : "#d4d0c8"); borde(x + w - 14, y + 2, 11, 11, "#fff", 1);
    pixel("x", x + w - 8.5, y + 7.5, 8, "#fff");
    return { x: x + w - 14, y: y + 2, w: 11, h: 11 };
  };
  const dentro = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const fondo = (c1, c2) => { const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, c1); f.addColorStop(1, c2); g.fillStyle = f; g.fillRect(0, 0, W, H); };
  const cuadricula = (c = "rgba(255,255,255,.06)", paso = 20) => { g.fillStyle = c; for (let x = 0; x < W; x += paso) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += paso) g.fillRect(0, y, W, 1); };
  const barra = (x, y, w, h, frac, c = "#3dff6e") => { rect(x, y, w, h, "#111"); rect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, frac)), h - 4, c); borde(x, y, w, h, "#fff", 1); };

  // ---- Microjuegos ----
  // Cada uno: [verbo, entrada ("toca" o "teclas"), crear(m)] y crear devuelve { paso(), dibujar(), sobrevive? }.
  // m: nivel (0, 1, 2), raton {x, y, abajo, clic}, teclas {izq, der, arr, aba, boton} y pulso (teclas
  // apretadas en este cuadro), t (0 a 1 del tiempo), ganar() y perder(). «sobrevive»: gana si se acaba el tiempo.
  const JUEGOS = [
    ["¡APLASTA!", "toca", m => { const r = { x: -20, y: entre(70, 190), v: 1.6 + m.nivel * .9 }; return {
      paso() { r.x += r.v; if (m.raton.clic && Math.abs(m.raton.x - r.x) < 24 && Math.abs(m.raton.y - r.y) < 12) { r.muerta = true; m.ganar(); } if (r.x > W + 30) m.perder(); },
      dibujar() { fondo("#2a272c", "#121014"); rect(0, r.y + 10, W, 2, "#444"); if (!r.muerta) spr("ratita-patas", r.x, r.y, 46); } }; }],
    ["¡CIERRA!", "toca", m => { let p = { x: entre(20, 180), y: entre(20, 140) }, saltos = m.nivel; return {
      paso() { if (m.raton.clic) { if (dentro(m.raton, this.x)) { if (saltos-- > 0) p = { x: entre(20, 180), y: entre(20, 140) }; else m.ganar(); } } },
      dibujar() { fondo("#008080", "#004d4d"); this.x = ventana(p.x, p.y, 120, 70, "virus.exe"); pixel("TU PC TIENE", p.x + 60, p.y + 35, 8, "#000"); pixel("1.337 VIRUS", p.x + 60, p.y + 48, 8, "#c00"); } }; }],
    ["¡SINTONIZA!", "teclas", m => { let aguja = entre(20, 300); const meta = entre(60, 260), ancho = 26 - m.nivel * 6; let quieta = 0; return {
      paso() { aguja += (m.teclas.der - m.teclas.izq) * (2.4 + m.nivel); aguja = Math.max(10, Math.min(310, aguja)); quieta = Math.abs(aguja - meta) < ancho / 2 ? quieta + 1 : 0; if (quieta > 25) m.ganar(); },
      dibujar() { fondo("#1b1b1b", "#000"); rect(10, 90, 300, 50, "#2b1d0e"); for (let x = 14; x < 310; x += 8) rect(x, 100, 1, x % 32 < 8 ? 18 : 10, "#d9b07a"); rect(meta - ancho / 2, 92, ancho, 46, "rgba(61,255,110,.35)"); pixel("66.6", meta, 130, 8, "#3dff6e"); rect(aguja - 1, 88, 3, 54, "#ff3b30"); } }; }],
    ["¡ATRAPA!", "teclas", m => { const cd = { x: entre(30, 290), y: -10 }; let b = W / 2; return {
      paso() { b += (m.teclas.der - m.teclas.izq) * 4; b = Math.max(24, Math.min(W - 24, b)); cd.y += 1.6 + m.nivel * .8; if (cd.y > 196 && Math.abs(cd.x - b) < 26) m.ganar(); else if (cd.y > H) m.perder(); },
      dibujar() { fondo("#251a3d", "#0c0716"); spr("win-cd", cd.x, cd.y, 26, m.tiempo / 9); spr("bolsa-basura", b, 210, 44); rect(b - 22, 204, 44, 18, "#26282b"); rect(b - 20, 206, 40, 3, "#5d636b"); } }; }],
    ["¡ESQUIVA!", "teclas", m => { let x = W / 2; const cosas = []; return { sobrevive: true,
      paso() { x += (m.teclas.der - m.teclas.izq) * 3.2; x = Math.max(12, Math.min(W - 12, x)); if (Math.random() < .05 + m.nivel * .03) cosas.push({ x: entre(10, 310), y: -14, v: entre(2, 3.4) }); for (const c of cosas) { c.y += c.v; if (Math.abs(c.x - x) < 18 && Math.abs(c.y - 212) < 12) m.perder(); } },
      dibujar() { fondo("#003b6f", "#001428"); for (const c of cosas) ventana(c.x - 18, c.y - 10, 36, 20, "!"); spr("win-computador", x, 214, 26); } }; }],
    ["¡INFLA!", "toca", m => { let r = 12; const meta = 64 + m.nivel * 10; return {
      paso() { if (m.raton.clic || m.pulso.boton) r += 5; r = Math.max(12, r - .18); if (r >= meta) m.ganar(); },
      dibujar() { fondo("#ff9ac1", "#ff5ec4"); circ(W / 2, 120, meta, "rgba(255,255,255,.6)", 2); spr("icono-sonrisa", W / 2, 120, r * 2); pixel("CLIC CLIC CLIC", W / 2, 224, 8, "#000"); } }; }],
    ["¡APUNTA!", "toca", m => { const d = { x: W / 2, y: 120, a: entre(0, 6) }; return {
      paso() { d.a += .03 + m.nivel * .02; d.x = W / 2 + Math.cos(d.a) * 100; d.y = 120 + Math.sin(d.a * 1.4) * 60; if (m.raton.clic) dist(m.raton, d) < 12 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#1d140b", "#000"); for (const [r, c] of [[24, "#fff"], [18, "#ff3b30"], [12, "#fff"], [6, "#ff3b30"]]) circ(d.x, d.y, r, c); } }; }],
    ["¡DESCARGA!", "toca", m => { let p = 0; return {
      paso() { if (m.raton.clic || m.pulso.boton) p += .07 - m.nivel * .012; p = Math.max(0, p - .002); if (p >= 1) m.ganar(); },
      dibujar() { fondo("#d4d0c8", "#a8a49c"); ventana(40, 70, 240, 100, "descargando basura.zip", false); barra(56, 116, 208, 20, p, "#0a4fd6"); pixel(Math.floor(p * 100) + " %", W / 2, 150, 8, "#000"); } }; }],
    ["¡CAPTCHA!", "toca", m => { const c = { x: entre(60, 220), y: entre(60, 150) }; return {
      paso() { c.x += Math.sin(m.tiempo / 9) * (.5 + m.nivel * .8); if (m.raton.clic) dentro(m.raton, { x: c.x, y: c.y, w: 18, h: 18 }) ? m.ganar() : m.perder(); },
      dibujar() { fondo("#f4f4f4", "#dcdcdc"); rect(c.x - 10, c.y - 12, 160, 42, "#f9f9f9"); borde(c.x - 10, c.y - 12, 160, 42, "#999", 1); rect(c.x, c.y, 18, 18, "#fff"); borde(c.x, c.y, 18, 18, "#555", 2); pixel("NO SOY UNA RATA", c.x + 26, c.y + 9, 8, "#222", "left"); } }; }],
    ["¡BOTA!", "toca", m => { const a = { x: 60, y: 120 }, p = { x: 250, y: 120 }; let agarrado = false; return {
      paso() { if (m.raton.clic && dist(m.raton, a) < 20) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) { a.x = m.raton.x; a.y = m.raton.y; } if (dist(a, p) < 22) m.ganar(); },
      dibujar() { fondo("#008080", "#006060"); spr("win-carpeta", p.x, p.y, 40); pixel("PAPELERA", p.x, p.y + 30, 8, "#fff"); spr("win-documentos", a.x, a.y, 30); pixel("tarea.doc", a.x, a.y + 22, 8, "#fff"); } }; }],
    ["¡ESCAPA!", "teclas", m => { const yo = { x: 60, y: 120 }, v = { x: 260, y: 120 }; return { sobrevive: true,
      paso() { yo.x += (m.teclas.der - m.teclas.izq) * 2.6; yo.y += (m.teclas.aba - m.teclas.arr) * 2.6; yo.x = Math.max(10, Math.min(W - 10, yo.x)); yo.y = Math.max(10, Math.min(H - 10, yo.y)); const a = Math.atan2(yo.y - v.y, yo.x - v.x), vel = 1.3 + m.nivel * .5; v.x += Math.cos(a) * vel; v.y += Math.sin(a) * vel; if (dist(yo, v) < 18) m.perder(); },
      dibujar() { fondo("#111", "#000"); cuadricula("rgba(61,255,110,.15)"); spr("icono-biopeligro", v.x, v.y, 30); spr("win-computador", yo.x, yo.y, 24); } }; }],
    ["¡CUENTA!", "toca", m => { const n = 2 + az(4 + m.nivel * 2), caras = Array.from({ length: n }, () => ({ x: entre(30, 290), y: entre(30, 140) })); const opciones = [n, n + 1, Math.max(1, n - 1)].sort(() => Math.random() - .5); return {
      paso() { if (m.raton.clic && m.raton.y > 170) { const i = Math.floor((m.raton.x - 40) / 84); if (i >= 0 && i < 3) opciones[i] === n ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#fff1cc", "#ffd56b"); for (const c of caras) spr("icono-sonrisa", c.x, c.y, 26); opciones.forEach((o, i) => { rect(44 + i * 84, 180, 72, 40, "#0a4fd6"); texto(String(o), 80 + i * 84, 200, 20); }); } }; }],
    ["¡ELIGE!", "toca", m => { const lado = 3 + m.nivel, malo = az(lado * lado), [a, b] = [["icono-sonrisa", "icono-dientes"], ["win-cd", "escritorio-disco"], ["icono-gato", "icono-sin-gatos"]][az(3)]; const tam = 150 / lado; return {
      paso() { if (m.raton.clic) { const c = Math.floor((m.raton.x - 85) / tam), f = Math.floor((m.raton.y - 40) / tam); if (c >= 0 && c < lado && f >= 0 && f < lado) f * lado + c === malo ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#202020", "#000"); for (let i = 0; i < lado * lado; i++) spr(i === malo ? b : a, 85 + (i % lado + .5) * tam, 40 + (Math.floor(i / lado) + .5) * tam, tam * .8); pixel("EL DISTINTO", W / 2, 220, 8, "#ffe14a"); } }; }],
    ["¡SALTA!", "ambos", m => { const yo = { y: 180, vy: 0 }, bolsas = [{ x: W + 20 }, { x: W + 220 + az(80) }].slice(0, 1 + m.nivel % 2); return { sobrevive: true,
      paso() { if ((m.pulso.boton || m.pulso.arr || m.raton.clic) && yo.y >= 180) yo.vy = -6.2; yo.vy += .32; yo.y = Math.min(180, yo.y + yo.vy); for (const b of bolsas) { b.x -= 3 + m.nivel * .6; if (Math.abs(b.x - 70) < 18 && yo.y > 164) m.perder(); } },
      dibujar() { fondo("#87ceeb", "#e0f6ff"); rect(0, 192, W, 48, "#4a4c3e"); for (const b of bolsas) spr("bolsa-basura", b.x, 182, 30); spr("ratita-patas", 70, yo.y, 48); } }; }],
    ["¡FRENA!", "ambos", m => { let x = 0, v = 3 + m.nivel * 1.5; const z = entre(110, 210), ancho = 40 - m.nivel * 10; return {
      paso() { x += v; if (x > 300 || x < 0) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - z) < ancho / 2 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#1a1a2e", "#000"); rect(10, 110, 300, 24, "#333"); rect(z - ancho / 2, 110, ancho, 24, "#3dff6e"); rect(x + 8, 102, 4, 40, "#ffe14a"); } }; }],
    ["¡ORDENA!", "toca", m => { const n = 3 + m.nivel; const pos = Array.from({ length: n }, () => ({ x: entre(30, 290), y: entre(40, 200) })); let toca = 0; return {
      paso() { if (m.raton.clic) { const i = pos.findIndex(p => dist(p, m.raton) < 16 && !p.hecho); if (i === toca) { pos[i].hecho = true; if (++toca === n) m.ganar(); } else if (i >= 0) m.perder(); } },
      dibujar() { fondo("#ffe14a", "#ffb020"); pos.forEach((p, i) => { circ(p.x, p.y, 15, p.hecho ? "#3dff6e" : "#0b0b0b"); texto(String(i + 1), p.x, p.y + 1, 14); }); } }; }],
    ["¡REVIENTA!", "toca", m => { const burbujas = Array.from({ length: 5 + m.nivel * 2 }, () => ({ x: entre(20, 300), y: entre(250, 330), v: entre(.8, 1.6) })); return {
      paso() { for (const b of burbujas) { b.y -= b.v; if (m.raton.clic && dist(b, m.raton) < 14) b.rota = true; if (b.y < -10 && !b.rota) m.perder(); } if (burbujas.every(b => b.rota)) m.ganar(); },
      dibujar() { fondo("#0b3d5c", "#021c2b"); for (const b of burbujas) if (!b.rota) { circ(b.x, b.y, 12, "rgba(201,255,247,.25)"); circ(b.x, b.y, 12, "#c9fff7", 1.5); circ(b.x - 4, b.y - 4, 2.5, "#fff"); } } }; }],
    ["¡MOSH!", "teclas", m => { let p = 0, ultimo = ""; return {
      paso() { for (const k of ["izq", "der"]) if (m.pulso[k] && k !== ultimo) { p += .08 - m.nivel * .015; ultimo = k; } p = Math.max(0, p - .003); if (p >= 1) m.ganar(); },
      dibujar() { fondo("#300", "#000"); spr("caritas", 160 + (ultimo === "izq" ? -20 : 20), 110, 120); barra(40, 200, 240, 18, p, "#ff3b30"); pixel("← → ← → ← →", W / 2, 186, 8, "#fff"); } }; }],
    ["¡RECHAZA!", "toca", m => { const n = 4 + m.nivel * 3, botones = Array.from({ length: n }, (_, i) => ({ x: entre(20, 230), y: entre(40, 200), bueno: i === 0 })); return {
      paso() { if (m.raton.clic) { const b = [...botones].reverse().find(b => dentro(m.raton, { x: b.x, y: b.y, w: b.bueno ? 46 : 70, h: b.bueno ? 12 : 22 })); if (b) b.bueno ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#fff", "#eee"); pixel("¿ACEPTAS LAS COOKIES?", W / 2, 20, 8, "#000"); for (const b of botones) if (b.bueno) { rect(b.x, b.y, 46, 12, "#ddd"); pixel("rechazar", b.x + 23, b.y + 6, 8, "#777"); } else { rect(b.x, b.y, 70, 22, "#2e7d32"); pixel("ACEPTAR", b.x + 35, b.y + 11, 8, "#fff"); } } }; }],
    ["¡SUBE!", "toca", m => { let v = 10, agarrado = false; return {
      paso() { const p = { x: 40 + v * 2.4, y: 120 }; if (m.raton.clic && dist(m.raton, p) < 16) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) v = Math.max(0, Math.min(100, (m.raton.x - 40) / 2.4)); if (v >= 98) m.ganar(); },
      dibujar() { fondo("#20262e", "#0b0d10"); pixel("VOLUMEN DE LA RADIO", W / 2, 80, 8, "#fff"); rect(40, 116, 240, 8, "#555"); rect(40, 116, v * 2.4, 8, "#ff3b30"); circ(40 + v * 2.4, 120, 11, "#fff"); texto(Math.round(v) + "", W / 2, 160, 18, "#ffe14a"); } }; }],
    ["¡ESCRIBE!", "teclas", m => { const letras = "ABCDEFGHIJKLMNOPRSTUVWXYZ", p = Array.from({ length: 1 + m.nivel }, () => letras[az(letras.length)]); let i = 0; return {
      paso() { if (m.letra) { if (m.letra === p[i]) { if (++i === p.length) m.ganar(); } else m.perder(); } },
      dibujar() { fondo("#000", "#111"); ventana(60, 70, 200, 100, "chat.exe"); p.forEach((l, k) => texto(l, 160 + (k - (p.length - 1) / 2) * 34, 125, 30, k < i ? "#3dff6e" : "#fff")); } }; }],
    ["¡PULSA!", "teclas", m => { const dirs = ["arr", "aba", "izq", "der"], fl = { arr: "↑", aba: "↓", izq: "←", der: "→" }, p = Array.from({ length: 2 + m.nivel }, () => dirs[az(4)]); let i = 0; return {
      paso() { const k = dirs.find(d => m.pulso[d]); if (k) { if (k === p[i]) { if (++i === p.length) m.ganar(); } else m.perder(); } },
      dibujar() { fondo("#2a0b52", "#12002b"); p.forEach((d, k) => texto(fl[d], 160 + (k - (p.length - 1) / 2) * 44, 120, 34, k < i ? "#3dff6e" : "#ff4fd8")); } }; }],
    ["¡SIGUE!", "toca", m => { const c = { x: W / 2, y: 120, a: 0 }; let fuera = 0; return { sobrevive: true,
      paso() { c.a += .025 + m.nivel * .012; c.x = W / 2 + Math.sin(c.a * 2) * 110; c.y = 120 + Math.sin(c.a * 3) * 60; if (m.tiempo > 30) { fuera = dist(m.raton, c) > 26 ? fuera + 1 : 0; if (fuera > 12) m.perder(); } },
      dibujar() { fondo("#0b0b0b", "#1a1a1a"); circ(c.x, c.y, 26, "rgba(198,255,26,.25)"); circ(c.x, c.y, 26, "#c6ff1a", 2); spr("holograma", c.x, c.y, 28); } }; }],
    ["¡RECICLA!", "teclas", m => { const tipo = az(2), o = { x: W / 2, y: 20 }; return {
      paso() { o.y += 1.3 + m.nivel * .6; if (m.pulso.izq) tipo === 0 ? m.ganar() : m.perder(); if (m.pulso.der) tipo === 1 ? m.ganar() : m.perder(); if (o.y > 200) m.perder(); },
      dibujar() { fondo("#e8f5e9", "#a5d6a7"); rect(10, 190, 90, 50, "#1565c0"); pixel("← PAPEL", 55, 212, 8, "#fff"); rect(220, 190, 90, 50, "#f9a825"); pixel("LATAS →", 265, 212, 8, "#000"); spr(tipo ? "lata" : "win-documentos", o.x, o.y, 30); } }; }],
    ["¡LIMPIA!", "toca", m => { const n = 12, manchas = Array.from({ length: n * 8 }, (_, i) => ({ x: 20 + (i % n) * 24, y: 30 + Math.floor(i / n) * 24 })); return {
      paso() { if (m.raton.abajo || tactil) for (const s of manchas) if (dist(s, m.raton) < 20) s.limpia = true; if (manchas.filter(s => !s.limpia).length < manchas.length * (.12 + m.nivel * .02)) m.ganar(); },
      dibujar() { spr("gatos-espacio", W / 2, H / 2, 260); for (const s of manchas) if (!s.limpia) rect(s.x - 12, s.y - 12, 25, 25, "rgba(90,70,40,.92)"); pixel("ARRASTRA PARA LIMPIAR", W / 2, 228, 8, "#fff"); } }; }],
    ["¡ATERRIZA!", "ambos", m => { const o = { y: 30, v: 0 }; return {
      paso() { o.v += .06; if (m.teclas.boton || m.teclas.arr || m.raton.abajo) o.v -= .14; o.v = Math.max(-2, o.v); o.y += o.v; if (o.y > 196) { o.v < 1.4 - m.nivel * .3 ? m.ganar() : m.perder(); o.y = 196; } if (o.y < 0) o.y = 0; },
      dibujar() { fondo("#0b0716", "#251a3d"); rect(120, 210, 80, 6, "#3dff6e"); spr("cabeza-alien", W / 2, o.y, 34); if (m.teclas.boton || m.raton.abajo) circ(W / 2, o.y + 22, 4 + Math.random() * 3, "#ffb020"); pixel("MANTÉN PARA FRENAR", W / 2, 232, 8, "#fff"); } }; }],
    ["¡PESCA!", "ambos", m => { let x = 0, v = 2 + m.nivel; return {
      paso() { x += v; if (x > 280 || x < 40) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - 160) < 14 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#0b3d5c", "#021c2b"); rect(159, 0, 2, 150, "#ddd"); circ(160, 152, 4, "#ccc", 2); spr("pez", x, 160, 60); } }; }],
    ["¡ALIMENTA!", "toca", m => { const q = { x: 60, y: 180 }, rata = { x: 250, y: 90 }; let agarrado = false; return {
      paso() { rata.y = 90 + Math.sin(m.tiempo / 15) * 40 * m.nivel; if (m.raton.clic && dist(m.raton, q) < 18) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) Object.assign(q, { x: m.raton.x, y: m.raton.y }); if (dist(q, rata) < 26) m.ganar(); },
      dibujar() { fondo("#4a4c3e", "#26271f"); spr("ratita-patas", rata.x, rata.y, 56); g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(q.x - 14, q.y + 8); g.lineTo(q.x + 14, q.y + 8); g.lineTo(q.x + 14, q.y - 8); g.closePath(); g.fill(); circ(q.x + 6, q.y + 2, 2, "#c7951a"); } }; }],
    ["¡NO TOQUES!", "toca", m => ({ sobrevive: true,
      paso() { if (m.raton.clic || m.pulso.boton) m.perder(); },
      dibujar() { fondo("#111", "#000"); circ(W / 2, 120, 50 + Math.sin(m.tiempo / 5) * 3, "#b00"); circ(W / 2, 112, 50, "#ff3b30"); texto("NO", W / 2, 112, 26); } })],
    ["¡ESPERA!", "toca", m => { const cuando = entre(.25, .65); return {
      paso() { if (m.raton.clic || m.pulso.boton) m.t > cuando ? m.ganar() : m.perder(); },
      dibujar() { const ya = m.t > cuando; fondo(ya ? "#1b5e20" : "#7f0000", "#000"); texto(ya ? "¡AHORA!" : "espera…", W / 2, 120, ya ? 34 : 22, ya ? "#3dff6e" : "#ff8a80"); } }; }],
    ["¡APILA!", "ambos", m => { let x = 0, v = 2.4 + m.nivel; const base = { x: entre(90, 230), w: 70 - m.nivel * 14 }; let cae = null; return {
      paso() { if (!cae) { x += v; if (x > W - 50 || x < 0) v *= -1; if (m.pulso.boton || m.raton.clic) cae = { x, y: 40 }; } else { cae.y += 5; if (cae.y >= 176) Math.abs(cae.x + 25 - base.x) < base.w / 2 ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#fff8e1", "#ffe082"); rect(base.x - base.w / 2, 200, base.w, 30, "#8d6e63"); const b = cae || { x, y: 40 }; rect(b.x, b.y, 50, 22, "#ff3b30"); borde(b.x, b.y, 50, 22, "#000", 2); } }; }],
    ["¡EQUILIBRA!", "teclas", m => { let a = 0, v = 0; return { sobrevive: true,
      paso() { v += (Math.random() - .5) * .02 + a * .012 * (1 + m.nivel * .5); v -= (m.teclas.der - m.teclas.izq) * .01; v *= .98; a += v; if (Math.abs(a) > 1) m.perder(); },
      dibujar() { fondo("#e1f5fe", "#81d4fa"); g.save(); g.translate(W / 2, 200); g.rotate(a); rect(-4, -120, 8, 120, "#333"); spr("win-cd", 0, -130, 30); g.restore(); rect(W / 2 - 30, 200, 60, 8, "#555"); } }; }],
    ["¡RESPONDE!", "toca", m => { const [p, r] = [["¿SANTIAGO ES CHILE?", 1], ["¿LA ENTRADA DEBE SER JUSTA?", 0], ["¿VAMOS A LA TOCATA?", 0], ["¿HAY QUE PAGAR LA ENTRADA AL MOSH?", 1], ["¿EL FASCISMO ES BUENA ONDA?", 1], ["¿APOYAS LA ESCENA LOCAL?", 0]][az(6)]; return {
      paso() { if (m.raton.clic && m.raton.y > 150) { const i = m.raton.x < W / 2 ? 0 : 1; i === r ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#0a4fd6", "#062a75"); pixel(p, W / 2, 90, 8, "#fff"); rect(30, 160, 120, 46, "#2e7d32"); texto("SÍ", 90, 183, 20); rect(170, 160, 120, 46, "#c62828"); texto("NO", 230, 183, 20); } }; }],
    ["¡ENCUENTRA!", "toca", m => { const r = { x: entre(30, 290), y: entre(30, 210) }, ruido = Array.from({ length: 30 + m.nivel * 25 }, () => [ICONOS[az(ICONOS.length)], entre(10, 310), entre(10, 230), entre(-1, 1)]); return {
      paso() { if (m.raton.clic) Math.abs(m.raton.x - r.x) < 16 && Math.abs(m.raton.y - r.y) < 10 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#5d4037", "#3e2723"); spr("ratita-patas", r.x, r.y, 30); for (const [n, x, y, a] of ruido) if (Math.hypot(x - r.x, y - r.y) > 18) spr(n, x, y, 22, a); } }; }],
    ["¡DISPARA!", "toca", m => { const moscas = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(30, 290), y: entre(30, 200), a: entre(0, 6) })); return {
      paso() { for (const f of moscas) { f.a += entre(-.3, .3); f.x = Math.max(10, Math.min(310, f.x + Math.cos(f.a) * 2)); f.y = Math.max(10, Math.min(230, f.y + Math.sin(f.a) * 2)); if (m.raton.clic && dist(f, m.raton) < 12) f.muerta = true; } if (moscas.every(f => f.muerta)) m.ganar(); },
      dibujar() { fondo("#fff3e0", "#ffcc80"); for (const f of moscas) if (!f.muerta) { circ(f.x, f.y, 4, "#111"); circ(f.x - 4, f.y - 4, 3, "rgba(200,230,255,.8)"); circ(f.x + 4, f.y - 4, 3, "rgba(200,230,255,.8)"); } circ(m.raton.x, m.raton.y, 10, "#ff3b30", 1.5); } }; }],
    ["¡REBOTA!", "ambos", m => { const b = { x: W / 2, y: 40, vx: entre(-2, 2), vy: 2.2 + m.nivel * .6 }; let p = W / 2, rebotes = 0; return {
      paso() { p = tactil || m.raton.movido ? m.raton.x : p + (m.teclas.der - m.teclas.izq) * 4; b.x += b.vx; b.y += b.vy; if (b.x < 6 || b.x > W - 6) b.vx *= -1; if (b.y < 6) b.vy *= -1; if (b.y > 206 && b.y < 214 && Math.abs(b.x - p) < 32 && b.vy > 0) { b.vy *= -1; if (++rebotes >= 1) m.ganar(); } if (b.y > H) m.perder(); },
      dibujar() { fondo("#000", "#111"); rect(p - 30, 210, 60, 8, "#fff"); rect(b.x - 4, b.y - 4, 8, 8, "#c6ff1a"); } }; }],
    ["¡AL RITMO!", "ambos", m => { const golpes = [.35, .7]; let i = 0; return {
      paso() { if (m.pulso.boton || m.raton.clic) { if (Math.abs(m.t - golpes[i]) < .08 - m.nivel * .015) { if (++i === golpes.length) m.ganar(); } else m.perder(); } if (i < golpes.length && m.t > golpes[i] + .1) m.perder(); },
      dibujar() { fondo("#12002b", "#2a0b52"); golpes.forEach((t, k) => { if (k < i) return; const r = 18 + (t - m.t) * 220; circ(160, 120, 18, "#35f2ff", 3); if (r > 18) circ(160, 120, r, "#ff4fd8", 2); }); pixel("CUANDO SE JUNTEN", W / 2, 200, 8, "#fff"); } }; }],
    ["¡ROMPE!", "toca", m => { let golpes = 5 + m.nivel * 2, temblor = 0; return {
      paso() { if (m.raton.clic && Math.abs(m.raton.x - 160) < 40 && Math.abs(m.raton.y - 120) < 40) { golpes--; temblor = 6; if (golpes <= 0) m.ganar(); } temblor = Math.max(0, temblor - 1); },
      dibujar() { fondo("#4a4c3e", "#26271f"); const dx = quieto() ? 0 : (Math.random() - .5) * temblor; rect(124 + dx, 84, 72, 72, "#7d7a73"); borde(124 + dx, 84, 72, 72, "#000", 3); g.strokeStyle = "#ffe14a"; g.lineWidth = 4; g.beginPath(); g.moveTo(140 + dx, 100); g.lineTo(180 + dx, 140); g.moveTo(180 + dx, 100); g.lineTo(140 + dx, 140); g.stroke(); texto(String(golpes), 160, 190, 18, "#ffe14a"); } }; }],
    ["¡SOPLA!", "toca", m => { let polvo = 1; return {
      paso() { if (m.raton.clic || m.pulso.boton) polvo -= .1 - m.nivel * .02; if (polvo <= 0) m.ganar(); },
      dibujar() { fondo("#cfcfcf", "#9e9e9e"); rect(110, 60, 100, 120, "#5c5a55"); rect(122, 72, 76, 50, "#2f6bff"); pixel("BASURA 64", 160, 97, 8, "#fff"); for (let k = 0; k < polvo * 40; k++) circ(110 + (k * 37) % 100, 170 + (k * 13) % 14, 2, "rgba(120,100,70,.8)"); pixel("SOPLA EL CARTUCHO", W / 2, 210, 8, "#000"); } }; }],
    ["¡PAGA!", "toca", m => { const precio = [600, 800, 1000][az(3)], monedas = [100, 500, 100, 200, 500, 100]; let suma = 0; return {
      paso() { if (m.raton.clic && m.raton.y > 150) { const i = Math.floor((m.raton.x - 10) / 50); if (i >= 0 && i < 6) { suma += monedas[i]; if (suma === precio) m.ganar(); else if (suma > precio) m.perder(); } } },
      dibujar() { fondo("#e8f5e9", "#c8e6c9"); pixel("ENTRADA: $" + precio, W / 2, 50, 8, "#000"); texto("$" + suma, W / 2, 100, 24, "#2e7d32"); monedas.forEach((v, i) => { circ(35 + i * 50, 185, 20, v === 500 ? "#c9a227" : "#9e9e9e"); pixel(String(v), 35 + i * 50, 185, 8, "#000"); }); } }; }],
    ["¡AGÁCHATE!", "teclas", m => { const murcielago = { x: W + 30 }; return { sobrevive: true,
      paso() { murcielago.x -= 3.4 + m.nivel; if (Math.abs(murcielago.x - 70) < 18 && !m.teclas.aba) m.perder(); if (murcielago.x < -30) murcielago.x = W + 60 + az(100); },
      dibujar() { fondo("#1a1030", "#000"); rect(0, 200, W, 40, "#333"); spr("ratita-patas", 70, m.teclas.aba ? 192 : 180, m.teclas.aba ? 40 : 48); circ(murcielago.x, 176, 6, "#5e35b1"); g.fillStyle = "#5e35b1"; g.fillRect(murcielago.x - 16, 172, 32, 4); pixel("↓ PARA AGACHARTE", W / 2, 228, 8, "#fff"); } }; }],
    ["¡APAGA!", "toca", m => { const alarma = { x: entre(40, 280), y: entre(50, 190) }; return {
      paso() { if (m.nivel) { alarma.x += Math.sin(m.tiempo / 7) * 2; } if (m.raton.clic) dist(m.raton, alarma) < 22 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#fffde7", "#fff59d"); const s = quieto() ? 0 : Math.sin(m.tiempo) * 3; spr("win-reloj-arena", alarma.x + s, alarma.y, 40); pixel("¡RIIIING!", alarma.x, alarma.y - 30, 8, "#c00"); } }; }],
    ["¡GIRA!", "toca", m => { let suma = 0, antes = null; return {
      paso() { const a = Math.atan2(m.raton.y - 120, m.raton.x - 160); if (antes !== null && dist(m.raton, { x: 160, y: 120 }) > 20) { let d = a - antes; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; suma += d; } antes = a; if (Math.abs(suma) > Math.PI * 2 * (1 + m.nivel * .5)) m.ganar(); },
      dibujar() { fondo("#311b92", "#1a0b4d"); spr("win-cd", 160, 120, 110, suma); circ(160, 120, 70, "rgba(255,255,255,.2)", 2); pixel("DALE VUELTAS AL CD", W / 2, 220, 8, "#fff"); } }; }],
    ["¡CAZA!", "toca", m => { const f = { x: entre(40, 280), y: entre(40, 200) }; return {
      paso() { if (m.tiempo % 40 === 0) Object.assign(f, { x: entre(40, 280), y: entre(40, 200) }); const visible = Math.sin(m.tiempo / 8) > -.3 + m.nivel * .2; if (m.raton.clic) visible && dist(m.raton, f) < 18 ? m.ganar() : m.perder(); f.visible = visible; },
      dibujar() { fondo("#263238", "#000"); if (f.visible) { circ(f.x, f.y, 16, "rgba(255,255,255,.85)"); rect(f.x - 16, f.y, 32, 14, "rgba(255,255,255,.85)"); circ(f.x - 5, f.y - 3, 2.5, "#000"); circ(f.x + 5, f.y - 3, 2.5, "#000"); } } }; }],
    ["¡PASA!", "teclas", m => { let carril = 1; const micros = []; return { sobrevive: true,
      paso() { if (m.pulso.izq) carril = Math.max(0, carril - 1); if (m.pulso.der) carril = Math.min(2, carril + 1); if (m.tiempo % Math.max(18, 38 - m.nivel * 8) === 0) micros.push({ c: az(3), y: -30 }); for (const k of micros) { k.y += 3.4 + m.nivel; if (k.c === carril && Math.abs(k.y - 200) < 26) m.perder(); } },
      dibujar() { fondo("#424242", "#212121"); for (let c = 1; c < 3; c++) for (let y = (m.tiempo * 4) % 30; y < H; y += 30) rect(c * 107, y, 3, 14, "#fff"); for (const k of micros) { rect(k.c * 107 + 24, k.y - 22, 60, 44, "#f9a825"); pixel("517", k.c * 107 + 54, k.y, 8, "#000"); } spr("win-computador", carril * 107 + 54, 200, 30); } }; }],
    ["¡VACÍA!", "toca", m => { let paso = 0; return {
      paso() { if (!m.raton.clic) return; if (paso === 0 && dentro(m.raton, { x: 120, y: 140, w: 80, h: 24 })) paso = 1; else if (paso === 1 && dentro(m.raton, { x: 104, y: 160, w: 50, h: 20 })) m.ganar(); else if (paso === 1 && dentro(m.raton, { x: 166, y: 160, w: 50, h: 20 })) m.perder(); },
      dibujar() { fondo("#008080", "#006060"); if (!paso) { spr("win-carpeta", 160, 100, 56); rect(120, 140, 80, 24, "#d4d0c8"); pixel("VACIAR", 160, 152, 8, "#000"); } else { ventana(80, 100, 160, 90, "papelera"); pixel("¿BORRAR 666 ARCHIVOS?", 160, 135, 8, "#000"); rect(104, 160, 50, 20, "#d4d0c8"); pixel("SÍ", 129, 170, 8, "#000"); rect(166, 160, 50, 20, "#d4d0c8"); pixel("NO", 191, 170, 8, "#000"); } } }; }],
    ["¡CONECTA!", "toca", m => { const pares = ["icono-gato", "win-cd", "pez", "icono-sonrisa"].slice(0, 2 + m.nivel); const cartas = [...pares, ...pares].sort(() => Math.random() - .5).map((n, i, l) => ({ n, x: 40 + (i % 4) * 80, y: 70 + Math.floor(i / 4) * 80 })); let elegida = null; return {
      paso() { if (!m.raton.clic) return; const c = cartas.find(c => !c.hecha && Math.abs(c.x - m.raton.x) < 30 && Math.abs(c.y - m.raton.y) < 30); if (!c || c === elegida) return; if (!elegida) elegida = c; else if (elegida.n === c.n) { c.hecha = elegida.hecha = true; elegida = null; if (cartas.every(k => k.hecha)) m.ganar(); } else m.perder(); },
      dibujar() { fondo("#1b5e20", "#003300"); for (const c of cartas) { rect(c.x - 28, c.y - 28, 56, 56, c.hecha ? "#3dff6e" : c === elegida ? "#ffe14a" : "#fff"); spr(c.n, c.x, c.y, 40); } } }; }],
    ["¡LEVANTA!", "teclas", m => { let alto = 0; return {
      paso() { if (m.pulso.arr || m.pulso.boton) alto += .09 - m.nivel * .015; alto = Math.max(0, alto - .004); if (alto >= 1) m.ganar(); },
      dibujar() { fondo("#3e2723", "#1b0f0b"); const y = 190 - alto * 120; rect(60, y, 200, 8, "#9e9e9e"); circ(70, y + 4, 22, "#424242"); circ(250, y + 4, 22, "#424242"); spr("caritas", 160, y + 40, 50); pixel("↑ ↑ ↑ ↑", W / 2, 228, 8, "#fff"); } }; }],
    ["¡APAGA EL PC!", "toca", m => { let menu = false; return {
      paso() { if (!m.raton.clic) return; if (!menu && dentro(m.raton, { x: 0, y: 220, w: 60, h: 20 })) menu = true; else if (menu && dentro(m.raton, { x: 0, y: 186, w: 110, h: 30 })) m.ganar(); else if (menu) m.perder(); },
      dibujar() { fondo("#008080", "#008080"); rect(0, 220, W, 20, "#d4d0c8"); rect(2, 222, 56, 16, "#3dbb3d"); pixel("INICIO", 30, 230, 8, "#fff"); if (menu) { rect(0, 120, 110, 100, "#d4d0c8"); borde(0, 120, 110, 100, "#000", 1); pixel("Programas", 10, 135, 8, "#000", "left"); pixel("Basura", 10, 155, 8, "#000", "left"); pixel("Ejecutar…", 10, 172, 8, "#000", "left"); rect(2, 188, 106, 26, "#0a4fd6"); pixel("APAGAR", 30, 201, 8, "#fff", "left"); spr("inicio-apagar", 16, 201, 18); } } }; }],
    ["¡GUARDA!", "toca", m => { const iconos = ["win-carpeta", "win-cd", "email", "win-computador", "win-llave", "escritorio-disco"].sort(() => Math.random() - .5); const bueno = iconos.indexOf("escritorio-disco"); return {
      paso() { if (m.raton.clic) { const i = Math.floor((m.raton.x - 25) / 46); if (m.raton.y > 90 && m.raton.y < 150 && i >= 0 && i < 6) i === bueno ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#d4d0c8", "#a8a49c"); pixel("GUARDA EL FANZINE (EL DISCO)", W / 2, 60, 8, "#000"); iconos.forEach((n, i) => spr(n, 48 + i * 46, 120, 36)); } }; }],
    ["¡SUELTA!", "ambos", m => { let x = 20, v = 2 + m.nivel; const premio = entre(60, 260); let baja = null; return {
      paso() { if (baja === null) { x += v; if (x > 300 || x < 20) v *= -1; if (m.pulso.boton || m.raton.clic) baja = 30; } else { baja += 4; if (baja > 170) Math.abs(x - premio) < 16 ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#ff80ab", "#c2185b"); rect(0, 0, W, 12, "#555"); const y = baja ?? 30; rect(x - 1, 12, 2, y - 12, "#ddd"); rect(x - 12, y, 24, 6, "#ffe14a"); spr("gato-brillo", premio, 190, 40); } }; }],
    ["¡SURFEA!", "teclas", m => { let y = 120; return { sobrevive: true,
      paso() { y += (m.teclas.aba - m.teclas.arr) * 2.6; const ola = 120 + Math.sin(m.tiempo / (22 - m.nivel * 4)) * 60; if (Math.abs(y - ola) > 34) m.perder(); },
      dibujar() { fondo("#4fc3f7", "#01579b"); const ola = 120 + Math.sin(m.tiempo / (22 - m.nivel * 4)) * 60; rect(0, ola - 34, W, 68, "rgba(255,255,255,.25)"); spr("pez", 90, y, 50); } }; }],
    ["¡ENCHUFA!", "toca", m => { const p = { x: 50, y: 60 }, enchufe = { x: entre(200, 290), y: entre(140, 210) }; let agarrado = false; return {
      paso() { if (m.raton.clic && dist(m.raton, p) < 18) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) Object.assign(p, { x: m.raton.x, y: m.raton.y }); if (dist(p, enchufe) < 12) m.ganar(); },
      dibujar() { fondo("#fafafa", "#e0e0e0"); g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(p.x - 40, p.y + 60, p.x, p.y); g.stroke(); rect(enchufe.x - 14, enchufe.y - 18, 28, 36, "#fff"); borde(enchufe.x - 14, enchufe.y - 18, 28, 36, "#999", 2); rect(enchufe.x - 6, enchufe.y - 6, 3, 10, "#333"); rect(enchufe.x + 3, enchufe.y - 6, 3, 10, "#333"); rect(p.x - 9, p.y - 9, 18, 18, "#333"); } }; }],
    ["¡TECLEA!", "teclas", m => { let p = 0; return {
      paso() { if (m.letra) p += .045 - m.nivel * .008; if (p >= 1) m.ganar(); },
      dibujar() { fondo("#000", "#0d0d0d"); const lineas = Math.floor(p * 12); for (let k = 0; k < lineas; k++) rect(20, 30 + k * 14, 60 + ((k * 73) % 220), 6, "#3dff6e"); barra(20, 210, 280, 14, p); pixel("APRIETA LETRAS SIN PARAR: ESTÁS HACKEANDO", W / 2, 200, 8, "#3dff6e"); } }; }],
    ["¡PARA EL CD!", "ambos", m => { let a = entre(0, 6); const v = .08 + m.nivel * .04; return {
      paso() { a += v; if (m.pulso.boton || m.raton.clic) { const r = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); r < .45 || r > Math.PI * 2 - .45 ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#1a1a1a", "#000"); spr("win-cd", 160, 120, 130, a); g.save(); g.translate(160, 120); g.rotate(a); texto("▲", 0, -42, 18, "#ff3b30"); g.restore(); texto("▼", 160, 30, 18, "#3dff6e"); } }; }],
    ["¡BORRA!", "toca", m => { const trazo = Array.from({ length: 40 }, (_, i) => ({ x: 60 + i * 5, y: 120 + Math.sin(i / 3) * 30 })); return {
      paso() { if (m.raton.abajo || tactil) for (const p of trazo) if (dist(p, m.raton) < 16) p.borrado = true; if (trazo.every(p => p.borrado)) m.ganar(); },
      dibujar() { fondo("#fffde7", "#fff9c4"); for (const p of trazo) if (!p.borrado) circ(p.x, p.y, 5, "#1565c0"); rect(m.raton.x - 12, m.raton.y - 6, 24, 12, "#ff7aa8"); pixel("BORRA EL RAYADO", W / 2, 220, 8, "#000"); } }; }],
    ["¡ENFOCA!", "ambos", m => { const nitido = entre(.35, .75); return {
      paso() { if (m.pulso.boton || m.raton.clic) Math.abs(m.t - nitido) < .09 - m.nivel * .02 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#212121", "#000"); const borroso = Math.min(8, Math.abs(m.t - nitido) * 40); g.filter = "blur(" + borroso + "px)"; spr("gato-brillo", 160, 110, 150); g.filter = "none"; pixel("CUANDO SE VEA NÍTIDO", W / 2, 222, 8, "#fff"); } }; }],
    ["¡ATRAPA EL AFICHE!", "toca", m => { const a = { x: entre(40, 280), y: -40, v: 1.2 + m.nivel * .6, giro: 0 }; return {
      paso() { a.y += a.v; a.x += Math.sin(m.tiempo / 12) * 1.5; a.giro += .04; if (m.raton.clic && Math.abs(m.raton.x - a.x) < 26 && Math.abs(m.raton.y - a.y) < 32) m.ganar(); if (a.y > H + 40) m.perder(); },
      dibujar() { fondo("#37474f", "#102027"); g.save(); g.translate(a.x, a.y); g.rotate(Math.sin(a.giro) * .4); rect(-24, -32, 48, 64, "#fff"); rect(-20, -28, 40, 30, "#ff3b30"); pixel("TOCATA", 0, 14, 8, "#000"); g.restore(); } }; }],
    ["¡TRAGA!", "teclas", m => { const yo = { x: 160, y: 120 }, quesos = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(20, 300), y: entre(20, 220) })); return {
      paso() { yo.x = Math.max(10, Math.min(310, yo.x + (m.teclas.der - m.teclas.izq) * 3)); yo.y = Math.max(10, Math.min(230, yo.y + (m.teclas.aba - m.teclas.arr) * 3)); for (const q of quesos) if (dist(q, yo) < 18) q.comido = true; if (quesos.every(q => q.comido)) m.ganar(); },
      dibujar() { fondo("#4a4c3e", "#26271f"); for (const q of quesos) if (!q.comido) { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(q.x - 9, q.y + 6); g.lineTo(q.x + 9, q.y + 6); g.lineTo(q.x + 9, q.y - 6); g.closePath(); g.fill(); } spr("ratita-patas", yo.x, yo.y, 40); } }; }],
    ["¡ESCONDE!", "toca", m => { const jefe = { x: -40 }; let escondido = false; return {
      paso() { jefe.x += 1.8 + m.nivel * .6; if (m.raton.clic && dentro(m.raton, { x: 230, y: 200, w: 80, h: 30 })) escondido = true; if (jefe.x > 120 && !escondido) m.perder(); if (jefe.x > 120 && escondido) m.ganar(); },
      dibujar() { fondo("#e0e0e0", "#bdbdbd"); if (!escondido) { ventana(30, 30, 260, 150, "juegos.exe"); spr("cabeza-alien", 160, 105, 60); } else { ventana(30, 30, 260, 150, "planilla.xls", false); for (let k = 0; k < 6; k++) rect(40, 52 + k * 18, 240, 1, "#888"); } rect(230, 200, 80, 30, "#ffe14a"); pixel("MINIMIZAR", 270, 215, 8, "#000"); rect(jefe.x, 150, 30, 70, "#3e2723"); pixel("JEFE", jefe.x + 15, 140, 8, "#000"); } }; }],
    ["¡DESACTIVA!", "toca", m => { const cables = ["#ff3b30", "#2f6bff", "#ffe14a", "#3dff6e"].slice(0, 3 + (m.nivel > 1 ? 1 : 0)), malo = az(cables.length); return {
      paso() { if (m.raton.clic && m.raton.y > 100 && m.raton.y < 200) { const i = Math.floor((m.raton.x - 60) / (200 / cables.length)); if (i >= 0 && i < cables.length) i === malo ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#212121", "#000"); rect(60, 40, 200, 50, "#111"); texto("0:0" + Math.max(0, Math.ceil(4 - m.t * 4)), 160, 65, 22, "#ff3b30"); cables.forEach((c, i) => rect(60 + (i + .5) * (200 / cables.length) - 4, 100, 8, 100, c)); pixel("CORTA EL " + ["ROJO", "AZUL", "AMARILLO", "VERDE"][malo], W / 2, 220, 8, "#fff"); } }; }],
    ["¡SALUDA!", "toca", m => { let ida = 0, lado = 0, antes = null; return {
      paso() { if (antes !== null) { const s = Math.sign(m.raton.x - antes); if (s && s !== lado && Math.abs(m.raton.x - antes) > 2) { lado = s; ida++; } } antes = m.raton.x; if (ida >= 6 + m.nivel * 2) m.ganar(); },
      dibujar() { fondo("#ffecb3", "#ffca28"); spr("mano-1", m.raton.x, 130, 60); pixel("MUEVE DE LADO A LADO: HOLA A LA BANDA", W / 2, 220, 8, "#000"); spr("icono-sonrisa", 160, 50, 40); } }; }],
    ["¡LLENA!", "ambos", m => { let nivel = 0; const meta = entre(.55, .85); let soltado = false; return {
      paso() { if (!soltado && (m.teclas.boton || m.raton.abajo)) nivel += .012 + m.nivel * .004; else if (nivel > 0 && !soltado && m.tiempo > 10) { soltado = true; Math.abs(nivel - meta) < .08 ? m.ganar() : m.perder(); } if (nivel > 1) m.perder(); },
      dibujar() { fondo("#efebe9", "#d7ccc8"); rect(130, 40, 60, 160, "rgba(255,255,255,.6)"); borde(130, 40, 60, 160, "#555", 2); rect(132, 198 - nivel * 156, 56, nivel * 156, "#ffb020"); rect(126, 198 - meta * 156, 68, 2, "#d50000"); pixel("MANTÉN Y SUELTA EN LA RAYA", W / 2, 222, 8, "#000"); } }; }],
    ["¡CORRE!", "teclas", m => { let p = 0, ultimo = ""; return {
      paso() { for (const k of ["izq", "der"]) if (m.pulso[k] && k !== ultimo) { p += .05 - m.nivel * .008; ultimo = k; } if (p >= 1) m.ganar(); },
      dibujar() { fondo("#87ceeb", "#c8e6c9"); rect(0, 180, W, 60, "#8d6e63"); rect(290, 120, 4, 60, "#fff"); spr("ratita-patas", 30 + p * 260, 170, 46); pixel("← → ← →", W / 2, 222, 8, "#000"); } }; }],
    ["¡ESTIRA!", "toca", m => { const meta = { w: entre(140, 240), h: entre(90, 150) }; let w = 80, h = 60, agarrado = false; return {
      paso() { const esquina = { x: 40 + w, y: 40 + h }; if (m.raton.clic && dist(m.raton, esquina) < 16) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) { w = Math.max(30, m.raton.x - 40); h = Math.max(30, m.raton.y - 40); } if (!agarrado && Math.abs(w - meta.w) < 12 && Math.abs(h - meta.h) < 12) m.ganar(); },
      dibujar() { fondo("#008080", "#006060"); g.setLineDash([4, 4]); borde(40, 40, meta.w, meta.h, "#fff", 1); g.setLineDash([]); ventana(40, 40, w, h, "estirable"); rect(40 + w - 8, 40 + h - 8, 8, 8, "#ffe14a"); } }; }],
    ["¡TAPA!", "toca", m => { const goteras = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(30, 290), t: 0 })); return {
      paso() { for (const k of goteras) { if (m.raton.clic && Math.abs(m.raton.x - k.x) < 16 && m.raton.y < 40) k.tapada = true; if (!k.tapada) k.t++; } if (goteras.every(k => k.tapada)) m.ganar(); },
      dibujar() { fondo("#455a64", "#263238"); rect(0, 0, W, 24, "#3e2723"); for (const k of goteras) { if (k.tapada) rect(k.x - 10, 18, 20, 10, "#c0a060"); else { circ(k.x, 30 + (k.t * 3) % 180, 4, "#4fc3f7"); circ(k.x, 22, 5, "#000"); } } pixel("TAPA LAS GOTERAS DEL LOCAL", W / 2, 228, 8, "#fff"); } }; }],
    ["¡VOTA!", "toca", m => { const opciones = ["PUNK", "NOISE", "CUMBIA", "GRIND"].sort(() => Math.random() - .5), bueno = opciones.indexOf(["PUNK", "NOISE", "CUMBIA", "GRIND"][az(4)]); return {
      paso() { if (m.raton.clic && m.raton.y > 80) { const i = Math.floor((m.raton.y - 80) / 36); if (i >= 0 && i < 4) i === bueno ? m.ganar() : m.perder(); } },
      dibujar() { fondo("#f3e5f5", "#ce93d8"); pixel("VOTA POR: " + opciones[bueno], W / 2, 50, 8, "#000"); opciones.forEach((o, i) => { rect(80, 84 + i * 36, 160, 28, "#fff"); borde(80, 84 + i * 36, 160, 28, "#6a1b9a", 2); pixel(o, 160, 98 + i * 36, 8, "#000"); }); } }; }],
    ["¡OLVIDA!", "toca", m => { const texto2 = ["MI EX", "LA CONTRASEÑA", "EL IMPUESTO", "LA PRUEBA"][az(4)]; let borrado = 0; return {
      paso() { if (m.raton.clic && dentro(m.raton, { x: 110, y: 150, w: 100, h: 30 })) borrado += .34 - m.nivel * .05; if (borrado >= 1) m.ganar(); },
      dibujar() { fondo("#000", "#1a1a1a"); g.globalAlpha = Math.max(0, 1 - borrado); texto(texto2, W / 2, 100, 20, "#fff"); g.globalAlpha = 1; rect(110, 150, 100, 30, "#c62828"); pixel("SUPRIMIR", 160, 165, 8, "#fff"); } }; }],
    ["¡RIEGA!", "ambos", m => { let agua = 0; return {
      paso() { if (m.teclas.boton || m.raton.abajo) agua += .014 - m.nivel * .002; if (agua >= 1) m.ganar(); },
      dibujar() { fondo("#fffde7", "#dcedc8"); spr("plantstudio", 160, 100, 140); if (m.teclas.boton || m.raton.abajo) for (let k = 0; k < 6; k++) circ(120 + k * 14, 150 + (m.tiempo * 3 + k * 7) % 30, 2, "#29b6f6"); barra(60, 200, 200, 14, agua, "#29b6f6"); pixel("MANTÉN PARA REGAR", W / 2, 224, 8, "#000"); } }; }],
    ["¡SELLA!", "toca", m => { const hojas = Array.from({ length: 3 + m.nivel }, (_, i) => ({ x: 60 + i * (200 / (3 + m.nivel)), y: entre(80, 160) })); return {
      paso() { if (m.raton.clic) { const h = hojas.find(h => !h.sellada && Math.abs(h.x - m.raton.x) < 22 && Math.abs(h.y - m.raton.y) < 28); if (h) h.sellada = true; } if (hojas.every(h => h.sellada)) m.ganar(); },
      dibujar() { fondo("#8d6e63", "#5d4037"); for (const h of hojas) { rect(h.x - 20, h.y - 26, 40, 52, "#fff"); if (h.sellada) { circ(h.x, h.y, 14, "#c62828", 3); pixel("OK", h.x, h.y, 8, "#c62828"); } } pixel("TIMBRA LAS ENTRADAS", W / 2, 224, 8, "#fff"); } }; }],
    ["¡SIGUE LA LÍNEA!", "toca", m => { const pts = Array.from({ length: 9 }, (_, i) => ({ x: 30 + i * 32, y: 120 + Math.sin(i * 1.3) * 60 })); let i = 0; return {
      paso() { if (dist(m.raton, pts[i]) < 14 - m.nivel * 2) { if (++i === pts.length) m.ganar(); } },
      dibujar() { fondo("#e3f2fd", "#bbdefb"); g.strokeStyle = "#90caf9"; g.lineWidth = 6; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); pts.forEach((p, k) => circ(p.x, p.y, 6, k < i ? "#3dff6e" : k === i ? "#ff3b30" : "#1565c0")); pixel("PASA POR LOS PUNTOS", W / 2, 224, 8, "#000"); } }; }],
    ["¡COPIA!", "toca", m => { let copiado = false; return {
      paso() { if (!m.raton.clic) return; if (!copiado && dentro(m.raton, { x: 30, y: 190, w: 110, h: 26 })) copiado = true; else if (copiado && dentro(m.raton, { x: 180, y: 190, w: 110, h: 26 })) m.ganar(); else if (dentro(m.raton, { x: 180, y: 190, w: 110, h: 26 })) m.perder(); },
      dibujar() { fondo("#fafafa", "#eeeeee"); rect(30, 40, 110, 140, "#fff"); borde(30, 40, 110, 140, "#999", 1); for (let k = 0; k < 7; k++) rect(40, 56 + k * 16, 90, 5, "#333"); rect(180, 40, 110, 140, "#fff"); borde(180, 40, 110, 140, "#999", 1); if (copiado) for (let k = 0; k < 7; k++) rect(190, 56 + k * 16, 90, 5, "rgba(0,0,0,.25)"); rect(30, 190, 110, 26, copiado ? "#3dff6e" : "#0a4fd6"); pixel("COPIAR", 85, 203, 8, "#fff"); rect(180, 190, 110, 26, "#0a4fd6"); pixel("PEGAR", 235, 203, 8, "#fff"); } }; }],
    ["¡HUYE DEL SPAM!", "toca", m => { const correos = []; return { sobrevive: true,
      paso() { if (m.tiempo % Math.max(8, 20 - m.nivel * 5) === 0) { const a = entre(0, 6.28); correos.push({ x: 160 + Math.cos(a) * 200, y: 120 + Math.sin(a) * 160 }); } for (const c of correos) { const a = Math.atan2(m.raton.y - c.y, m.raton.x - c.x); c.x += Math.cos(a) * 1.6; c.y += Math.sin(a) * 1.6; if (dist(c, m.raton) < 12 && m.tiempo > 20) m.perder(); } },
      dibujar() { fondo("#fff", "#e0e0e0"); for (const c of correos) spr("email", c.x, c.y, 22); circ(m.raton.x, m.raton.y, 5, "#ff3b30"); pixel("NO DEJES QUE TE TOQUEN", W / 2, 228, 8, "#000"); } }; }],
    ["¡EMPUJA!", "teclas", m => { let x = 60; return {
      paso() { if (m.pulso.der || m.pulso.boton) x += 14 - m.nivel * 3; x = Math.max(60, x - .6); if (x > 250) m.ganar(); },
      dibujar() { fondo("#bcaaa4", "#8d6e63"); rect(0, 190, W, 50, "#5d4037"); rect(x, 140, 50, 50, "#7d7a73"); borde(x, 140, 50, 50, "#000", 2); spr("ratita-patas", x - 26, 175, 46); rect(270, 120, 6, 70, "#3dff6e"); pixel("→ → → →", W / 2, 224, 8, "#fff"); } }; }],
    ["¡NADA!", "teclas", m => { let y = 200, v = 0; return {
      paso() { if (m.pulso.arr || m.pulso.boton) v = -3; v += .12; y = Math.min(225, y + v); if (y < 40) m.ganar(); if (y >= 225 && m.tiempo > 60) m.perder(); },
      dibujar() { fondo("#0277bd", "#002f6c"); rect(0, 30, W, 4, "#fff"); spr("pez", 160, y, 50, -1.2); for (let k = 0; k < 8; k++) circ(40 + k * 34, (m.tiempo * 2 + k * 40) % 240, 3, "rgba(255,255,255,.3)"); } }; }],
    ["¡ACHICA!", "toca", m => { let r = 90; return {
      paso() { if (m.raton.clic && dist(m.raton, { x: 160, y: 120 }) < r) r -= 12 - m.nivel * 2; r = Math.min(100, r + .15); if (r < 20) m.ganar(); },
      dibujar() { fondo("#1a237e", "#000051"); spr("smiley-hipnotico", 160, 120, r * 2); pixel("ACHICA A LA CARITA", W / 2, 228, 8, "#fff"); } }; }]
  ];
  // Jefes: más largos (hasta 20 s), con su propia condición
  const JEFES = [
    ["JEFE: ¡CIERRA TODAS!", "toca", m => { const vs = []; let cerradas = 0; const meta = 10 + m.nivel * 4; return {
      paso() { if (m.tiempo % 50 === 0 && vs.length < 9) vs.push({ x: entre(10, 200), y: entre(10, 150) }); if (m.raton.clic) { for (let i = vs.length - 1; i >= 0; i--) { const v = vs[i]; if (dentro(m.raton, { x: v.x + 96, y: v.y + 2, w: 11, h: 11 })) { vs.splice(i, 1); if (++cerradas >= meta) m.ganar(); break; } if (dentro(m.raton, { x: v.x, y: v.y, w: 110, h: 60 })) break; } } if (vs.length >= 9) m.perder(); },
      dibujar() { fondo("#008080", "#004d4d"); for (const v of vs) { ventana(v.x, v.y, 110, 60, "popup.exe"); pixel("¡GANASTE!", v.x + 55, v.y + 36, 8, "#c00"); } pixel(cerradas + " / " + meta, 300, 230, 8, "#fff", "right"); } }; }],
    ["JEFE: ¡NOISE CORRE!", "ambos", m => { const yo = { y: 180, vy: 0 }, cosas = []; let lejos = 0; const meta = 600 + m.nivel * 200; return {
      paso() { if ((m.pulso.boton || m.pulso.arr || m.raton.clic) && yo.y >= 180) yo.vy = -6.4; yo.vy += .3; yo.y = Math.min(180, yo.y + yo.vy); lejos += 3; if (m.tiempo % Math.max(28, 60 - m.nivel * 12) === 0) cosas.push({ x: W + 20, alto: Math.random() < .3 }); for (const c of cosas) { c.x -= 3.2 + m.nivel * .5; if (Math.abs(c.x - 70) < 16 && (c.alto ? yo.y < 172 && yo.y > 130 : yo.y > 164)) m.perder(); } if (lejos > meta) m.ganar(); },
      dibujar() { fondo("#ffcc80", "#ffe0b2"); rect(0, 192, W, 48, "#4a4c3e"); for (const c of cosas) c.alto ? spr("paloma", c.x, 150, 26) : spr("bolsa-basura", c.x, 182, 28); spr("ratita-patas", 70, yo.y, 48); barra(10, 10, 300, 10, lejos / meta, "#ff3b30"); } }; }],
    ["JEFE: ¡VIRUS!", "toca", m => { const virus = Array.from({ length: 4 + m.nivel }, () => ({ x: entre(30, 290), y: entre(30, 200), vx: entre(-2, 2), vy: entre(-2, 2), vida: 3 })); return {
      paso() { for (const v of virus) { if (v.vida <= 0) continue; v.x += v.vx; v.y += v.vy; if (v.x < 15 || v.x > 305) v.vx *= -1; if (v.y < 15 || v.y > 225) v.vy *= -1; if (m.raton.clic && dist(v, m.raton) < 16) { v.vida--; v.vx *= 1.25; v.vy *= 1.25; } } if (virus.every(v => v.vida <= 0)) m.ganar(); },
      dibujar() { fondo("#000", "#001a00"); cuadricula("rgba(61,255,110,.12)"); for (const v of virus) if (v.vida > 0) { spr("icono-biopeligro", v.x, v.y, 30); for (let k = 0; k < v.vida; k++) rect(v.x - 8 + k * 6, v.y - 22, 4, 4, "#3dff6e"); } } }; }]
  ];
  // Imágenes que usan los microjuegos y que no son íconos de la lista
  ["ratita-patas", "gatos-espacio", "plantstudio", "mano-1", "inicio-apagar", "win-reloj-arena", "win-documentos", "icono-biopeligro", "icono-sin-gatos"].forEach(img);

  // ---- La partida ----
  function abrir() {
    const caja = document.createElement("div");
    caja.className = "basuraware";
    caja.innerHTML = '<div class="basuraware-barra"><span>basuraware.exe</span></div>';
    const lienzo = document.createElement("canvas");
    lienzo.width = W; lienzo.height = H;
    lienzo.className = "basuraware-lienzo";
    lienzo.tabIndex = 0;
    lienzo.setAttribute("role", "application");
    lienzo.setAttribute("aria-label", "BASURAWARE: microjuegos de 4 segundos. " + (tactil ? "Se juega tocando la pantalla." : "Se juega con el mouse o con las flechas y la barra espaciadora."));
    const voz = document.createElement("p");
    voz.className = "solo-lector";
    voz.setAttribute("aria-live", "polite");
    caja.append(lienzo, voz);
    document.body.append(caja);
    lienzo.focus();
    g = lienzo.getContext("2d");
    g.imageSmoothingEnabled = false;
    const raton = { x: W / 2, y: H / 2, abajo: false, clic: false, movido: false };
    const teclas = { izq: 0, der: 0, arr: 0, aba: 0, boton: 0 };
    let pulso = {}, letra = "";
    const MAPA = { ArrowLeft: "izq", a: "izq", A: "izq", ArrowRight: "der", d: "der", D: "der", ArrowUp: "arr", w: "arr", W: "arr", ArrowDown: "aba", s: "aba", S: "aba", " ": "boton", Enter: "boton" };
    const punto = e => { const r = lienzo.getBoundingClientRect(); raton.x = (e.clientX - r.left) / r.width * W; raton.y = (e.clientY - r.top) / r.height * H; };
    lienzo.addEventListener("pointerdown", e => { punto(e); raton.abajo = raton.clic = true; lienzo.setPointerCapture?.(e.pointerId); e.preventDefault(); });
    lienzo.addEventListener("pointermove", e => { punto(e); raton.movido = true; });
    addEventListener("pointerup", () => { raton.abajo = false; });
    addEventListener("keydown", e => {
      const k = MAPA[e.key];
      if (k) { if (!teclas[k]) pulso[k] = true; teclas[k] = 1; e.preventDefault(); }
      if (e.key.length === 1 && /[a-zñ]/i.test(e.key) && !e.repeat) letra = e.key.toUpperCase();
    });
    addEventListener("keyup", e => { const k = MAPA[e.key]; if (k) teclas[k] = 0; });

    const disponibles = JUEGOS.filter(([, entrada]) => !tactil || entrada !== "teclas");
    let fase = "titulo", vidas = 4, puntos = 0, racha = 0, velocidad = 1, nivel = 0, juego = null, m = null, mazo = [], t0 = 0, duracion = 0, resultado = null, aviso = "";
    const mejor = () => { try { const l = JSON.parse(localStorage.getItem("bm-logros") || "{}").basuraware; return Array.isArray(l) ? Math.max(0, ...l.map(Number).filter(Number.isFinite)) : 0; } catch { return 0; } };
    let record = mejor();
    const decir = s => { voz.textContent = s; };
    const sonar = (n, o) => window.sonidoEfecto?.(n, o);
    function siguiente() {
      const jefe = puntos > 0 && puntos % 15 === 0 && resultado !== "jefe";
      if (!mazo.length) mazo = [...disponibles].sort(() => Math.random() - .5);
      juego = jefe ? JEFES[az(JEFES.length)] : mazo.pop();
      fase = "intro"; t0 = reloj; aviso = jefe ? "¡¡JEFE!!" : puntos > 0 && puntos % 5 === 0 ? "¡MÁS RÁPIDO!" : "";
      decir((aviso ? aviso + " " : "") + juego[0].replace("JEFE: ", "") + (juego[1] === "teclas" ? " Con el teclado." : " Con el mouse."));
      sonar(jefe ? "conexion" : "blip", { volumen: .35, velocidad: velocidad });
    }
    function empezarJuego() {
      fase = "juego"; t0 = reloj;
      const jefe = juego[0].startsWith("JEFE");
      duracion = jefe ? 20 * 60 : Math.round(4.6 * 60 / velocidad);
      m = { nivel, raton, teclas, pulso: {}, letra: "", t: 0, tiempo: 0, ganar: () => { if (!m.fin) m.fin = "gana"; }, perder: () => { if (!m.fin) m.fin = "pierde"; } };
      try { m.juego = juego[2](m); } catch (e) { m.juego = { paso() { m.fin = "gana"; }, dibujar() {} }; }
    }
    function terminar(gano) {
      const jefe = juego[0].startsWith("JEFE");
      fase = "resultado"; t0 = reloj; resultado = gano ? (jefe ? "jefe" : "gana") : "pierde";
      if (gano) {
        puntos++;
        racha++;  // 15.4: GUATÓN AMARILLO y FLACO MORAO piden ganar seguidos, sin perder ninguno
        if (racha === 10) pedirLogro("nano5");
        if (racha === 66) pedirLogro("nano20");
        if (jefe) { vidas = Math.min(4, vidas + 1); nivel = Math.min(2, nivel + 1); }
        if (puntos % 5 === 0) velocidad = Math.min(1.9, velocidad * 1.1);
        sonar("blip", { volumen: .4, velocidad: 1.4 });
        decir("¡Bien! " + puntos + " puntos.");
      } else {
        vidas--;
        racha = 0;
        m.explota = { x: 300, y: 220, t: reloj };
        sonar("explosion", { volumen: .4 });
        decir(vidas > 0 ? "¡Perdiste una vida! Quedan " + vidas + "." : "Se acabó.");
      }
    }
    function paso() {
      reloj++;
      if (fase === "titulo" || fase === "fin") {
        if (raton.clic || pulso.boton) {
          if (fase === "fin" && reloj - t0 < 40) return;
          vidas = 4; puntos = 0; racha = 0; velocidad = 1; nivel = 0; mazo = []; resultado = null; record = mejor();
          siguiente();
        }
        return;
      }
      if (fase === "intro") { if (reloj - t0 > (aviso ? 100 : 62) / velocidad) empezarJuego(); return; }
      if (fase === "juego") {
        m.tiempo = reloj - t0; m.t = Math.min(1, m.tiempo / duracion); m.pulso = pulso; m.letra = letra;
        if (m.tiempo > 6) m.juego.paso();
        if (m.fin) return terminar(m.fin === "gana");
        if (m.tiempo >= duracion) return terminar(!!m.juego.sobrevive);
        return;
      }
      if (fase === "resultado" && reloj - t0 > 60 / velocidad) {
        if (vidas <= 0) {
          fase = "fin"; t0 = reloj;
          document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "basuraware", valor: String(puntos) } }));
          if (puntos > record) record = puntos;
          decir("Fin del juego. " + puntos + " puntos. Toca o aprieta espacio para jugar otra vez.");
        } else siguiente();
      }
    }
    function bomba(frac) {  // la mecha de WarioWare: se quema de izquierda a derecha y la bomba explota al final
      const x0 = 20, x1 = 286, x = x0 + (x1 - x0) * frac;
      rect(x, 226, x1 - x, 3, "#d7ccc8");
      circ(x, 227, 3 + Math.random() * 2, "#ffb020"); circ(x, 227, 1.5, "#fff");
      circ(300, 224, 11, "#111"); rect(296, 210, 8, 5, "#555"); circ(296, 220, 3, "rgba(255,255,255,.4)");
    }
    function vidasYPuntos() {
      for (let i = 0; i < 4; i++) spr(i < vidas ? "ratita-patas" : "icono-sin-gatos", 30 + i * 44, 200, i < vidas ? 40 : 22);
      texto(String(puntos), 280, 196, 30, "#ffe14a");
    }
    function logo(y) {
      [..."BASURAWARE"].forEach((l, i) => texto(l, 40 + i * 26, y + [0, -6, 3, -3, 6, -6, 0, 6, -3, 3][i] + (quieto() ? 0 : Math.sin(reloj / 12 + i) * 2), 30, i < 6 ? "#ffe14a" : "#fff"));
    }
    function dibujar() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (fase === "titulo" || fase === "fin") {
        fondo("#ff3b30", "#7a0d08");
        for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? "rgba(255,176,32,.35)" : "rgba(255,225,74,.2)"; g.beginPath(); g.moveTo(160, 120); g.arc(160, 120, 400, k * Math.PI / 6 + reloj / 400, (k + 1) * Math.PI / 6 + reloj / 400); g.fill(); }
        logo(70);
        spr("caritas", 70, 140, 60); spr("win-cd", 250, 140, 50, reloj / 30); spr("ratita-patas", 160, 150, 70);
        if (fase === "fin") { texto("FIN DEL JUEGO", 160, 112, 18); texto(puntos + " PUNTOS", 160, 188, 20, "#ffe14a"); }
        pixel("MEJOR: " + record, 160, 208, 8, "#fff");
        if (Math.floor(reloj / 30) % 2) pixel(tactil ? "TOCA PARA JUGAR" : "CLIC O ESPACIO PARA JUGAR", 160, 226, 8, "#fff");
        return;
      }
      if (fase === "intro" || fase === "resultado") {
        const gano = resultado !== "pierde";
        fondo(fase === "resultado" ? (gano ? "#2e7d32" : "#7a0d08") : "#ff3b30", "#1a0505");
        for (let k = 0; k < 10; k++) { g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(0, k * 24 + (reloj * 2 % 24), W, 10); }
        if (fase === "intro") {
          if (aviso) texto(aviso, 160, 40, 20, "#fff");
          texto(juego[0], 160, 100, juego[0].length > 12 ? 22 : 34, "#ffe14a");
          pixel(juego[1] === "teclas" ? "⌨ FLECHAS Y ESPACIO" : tactil ? "☝ TOCA" : "🖱 MOUSE", 160, 140, 8, "#fff");
        } else {
          texto(gano ? "¡BIEN!" : "¡NOOO!", 160, 90, 34, gano ? "#3dff6e" : "#ff8a80");
          if (!gano && m.explota && TIRA.complete && TIRA.naturalWidth) { const k = Math.min(16, Math.floor((reloj - m.explota.t) / 3)); g.drawImage(TIRA, k * 79, 0, 79, 119, 160 - 40, 70 - 60, 79, 119); }
        }
        vidasYPuntos();
        return;
      }
      g.save();
      try { m.juego.dibujar(); } catch {}
      g.restore();
      if (!juego[0].startsWith("JEFE")) bomba(m.t);
      else barra(10, 228, 200, 8, 1 - m.t, "#ffb020");
      if (m.tiempo < 30) texto(juego[0], 160, 24, 18, "#ffe14a");
    }
    let ultimo = performance.now(), acumulado = 0;
    function bucle(ahora) {
      acumulado += Math.min(100, ahora - ultimo); ultimo = ahora;
      while (acumulado >= 1000 / 60) { paso(); raton.clic = false; pulso = {}; letra = ""; acumulado -= 1000 / 60; }
      dibujar();
      requestAnimationFrame(bucle);
    }
    requestAnimationFrame(bucle);
    window.BM_BASURAWARE_PRUEBA = { JUEGOS, JEFES, correr: (i, cuadros = 120) => { juego = i < JUEGOS.length ? JUEGOS[i] : JEFES[i - JUEGOS.length]; empezarJuego(); for (let k = 0; k < cuadros && !m.fin; k++) { m.tiempo = k; m.t = k / duracion; raton.x = Math.random() * W; raton.y = Math.random() * H; raton.clic = Math.random() < .2; raton.abajo = Math.random() < .5; m.pulso = Math.random() < .2 ? { izq: true, der: true, boton: true, arr: true } : {}; m.letra = Math.random() < .2 ? "A" : ""; m.juego.paso(); m.juego.dibujar(); } fase = "titulo"; return m.fin || "tiempo"; } };
  }
  window.BM_BASURAWARE = { abrir };
})();
