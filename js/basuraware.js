// ==========================================================================
// BASURAWARE (14.2; antes «Nanojuego»; 19.8, versión nueva): microjuegos de 4 segundos, al estilo de WarioWare
// y de MINDWAVE. Página propia (basuraware.html), que el botón BASURAWARE del pie abre en otra pestaña.
//
// Cómo se juega: se elige una ZONA del colectivo (BM//OS, WARÉN FM, TOCATAS, NOCTANASIA, LAUCHA) o el REVOLTIJO.
// Todo va a un pulso (110 por minuto, que sube con cada «¡MÁS RÁPIDO!»). Entre microjuego y microjuego, el
// interludio de la zona: el puntaje en grande, las 4 vidas, el anfitrión que celebra o se apaga, y en los dos
// últimos pulsos la orden («¡APLASTA!») con el dibujo de cómo se controla. Cada microjuego dura 8 pulsos (12 los
// que piden pensar); la mecha marca el tiempo y la bomba cuenta los últimos 4. Ganar o perder antes de tiempo se
// marca con un sello y se pasa al pulso siguiente. Una vuelta de zona: 12 microjuegos (más rápido antes del 5.º y
// del 9.º) y su jefe; la primera vez que se le gana, la zona queda LIMPIA y sube el nivel (3 niveles, como en
// WarioWare; después, solo más rápido). En pantallas táctiles solo salen los que se juegan tocando.
// Lo que se guarda, en la memory card del sitio (js/logros.js, «bm-logros»): el mejor puntaje del revoltijo y,
// por zona, el mejor puntaje y si ya está limpia.
// ==========================================================================
(() => {
  const W = 320, H = 240, D = "assets/drive/";
  const tactil = matchMedia("(pointer: coarse)").matches;
  const quieto = () => document.documentElement.classList.contains("quieto") || (matchMedia("(prefers-reduced-motion: reduce)").matches && !document.documentElement.classList.contains("movimiento-elegido"));
  const az = n => Math.floor(Math.random() * n), entre = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const adentro = (p, poli) => { let si = false; for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) { const a = poli[i], b = poli[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) si = !si; } return si; };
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
      paso() { if (m.raton.clic && this.x) { if (dentro(m.raton, this.x)) { if (saltos-- > 0) p = { x: entre(20, 180), y: entre(20, 140) }; else m.ganar(); } } },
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
      dibujar() { fondo("#1a237e", "#000051"); spr("smiley-hipnotico", 160, 120, r * 2); pixel("ACHICA A LA CARITA", W / 2, 228, 8, "#fff"); } }; }],
    // 19.8: microjuegos nuevos, casi todos de mouse o dedo (así cada zona alcanza en celular)
    ["¡MARCA!", "toca", m => { const n = 3 + m.nivel, numero = Array.from({ length: n }, () => 1 + az(9)); let i = 0, ultima = 0; return {
      paso() { if (!m.raton.clic) return; const c = Math.floor((m.raton.x - 40) / 40), f = Math.floor((m.raton.y - 64) / 40); if (c < 0 || c > 2 || f < 0 || f > 2) return; ultima = f * 3 + c + 1; if (ultima === numero[i]) { if (++i === n) m.ganar(); } else m.perder(); },
      dibujar() { fondo("#3b2b3a", "#1a1219"); rect(28, 16, 144, 214, "#ff80ab"); borde(28, 16, 144, 214, "#000", 3); rect(40, 26, 120, 30, "#c8f7c5"); borde(40, 26, 120, 30, "#000", 2); texto(numero.slice(0, i).join(""), 100, 42, 16, "#000", "center", null);
        for (let k = 0; k < 9; k++) { const x = 40 + (k % 3) * 40, y = 64 + Math.floor(k / 3) * 40; rect(x + 3, y + 3, 34, 34, ultima === k + 1 && m.raton.abajo ? "#ffe14a" : "#bfe8ff"); borde(x + 3, y + 3, 34, 34, "#000", 2); texto(String(k + 1), x + 20, y + 21, 16, "#000", "center", null); }
        g.save(); g.translate(250, 110); g.rotate(-.08); rect(-58, -36, 116, 72, "#fffdf5"); borde(-58, -36, 116, 72, "#000", 2); pixel("EL LOCAL:", 0, -22, 8, "#c00"); texto(numero.join(""), 0, 6, 22 - m.nivel * 2, "#111", "center", null); g.restore();
        pixel("MARCA EL NÚMERO", 250, 170, 8, "#fff"); } }; }],
    ["¡RASGUEA!", "toca", m => { const meta = 2 + m.nivel; let hechos = 0, cruzadas = new Set(), antes = null, vibra = 0; return {
      paso() { if (m.raton.abajo && antes !== null && m.raton.x > 80 && m.raton.x < 240) for (let k = 0; k < 6; k++) { const y = 70 + k * 18; if (antes < y && m.raton.y >= y) cruzadas.add(k); } if (cruzadas.size === 6) { hechos++; cruzadas = new Set(); vibra = 14; if (hechos >= meta) m.ganar(); } if (!m.raton.abajo) cruzadas = new Set(); antes = m.raton.abajo ? m.raton.y : null; vibra = Math.max(0, vibra - 1); },
      dibujar() { fondo("#2b1d0e", "#120a04"); circ(160, 128, 92, "#8d4b1f"); circ(160, 128, 92, "#000", 3); circ(160, 118, 28, "#1a0d05"); for (let k = 0; k < 6; k++) { const y = 70 + k * 18, o = quieto() ? 0 : Math.sin(reloj * 1.7 + k) * vibra / 5; g.strokeStyle = cruzadas.has(k) ? "#3dff6e" : "#ffe9b0"; g.lineWidth = 1 + k * .4; g.beginPath(); g.moveTo(80, y); g.quadraticCurveTo(160, y + o, 240, y); g.stroke(); }
        texto("↓", 272, 116, 44, "#ffe14a"); texto(hechos + "/" + meta, 36, 30, 16, "#ffe14a"); pixel("ARRASTRA HACIA ABAJO POR LAS SEIS CUERDAS", W / 2, 226, 8, "#fff"); } }; }],
    ["¡PEINA!", "toca", m => { const n = 5 + m.nivel * 2, puas = Array.from({ length: n }, (_, i) => ({ x: 160 - (n - 1) * 7 + i * 14, arriba: false })); return {
      paso() { if (m.raton.abajo || tactil) for (const p of puas) if (Math.abs(m.raton.x - p.x) < 9 && m.raton.y > 24 && m.raton.y < 124) p.arriba = true; if (puas.every(p => p.arriba)) m.ganar(); },
      dibujar() { fondo("#ff80ab", "#7a0d08"); circ(160, 168, 62, "#f2c6a0"); circ(160, 168, 62, "#000", 3); circ(138, 166, 6, "#000"); circ(182, 166, 6, "#000"); rect(146, 194, 28, 4, "#000"); circ(208, 176, 5, "#c0c0c0", 2);
        for (const p of puas) { g.fillStyle = p.arriba ? "#3dff6e" : "#2e7d32"; g.beginPath(); g.moveTo(p.x - 7, 112); g.lineTo(p.x + 7, 112); if (p.arriba) g.lineTo(p.x, 34); else g.lineTo(p.x + 22, 100); g.closePath(); g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1.5; g.stroke(); }
        rect(m.raton.x - 18, m.raton.y - 5, 36, 6, "#111"); for (let k = 0; k < 9; k++) rect(m.raton.x - 17 + k * 4, m.raton.y + 1, 2, 7, "#111"); pixel("ARRASTRA POR LA CRESTA", W / 2, 230, 8, "#fff"); } }; }],
    ["¡SEPARA!", "toca", m => { const n = 3 + m.nivel, cosas = Array.from({ length: n }, (_, i) => ({ x: entre(120, 200), y: 44 + (i + .5) * (150 / n), cd: i === 0 ? true : i === 1 ? false : Math.random() < .5 })); let agarrada = null; return {
      paso() { if (m.raton.clic) agarrada = [...cosas].reverse().find(c => !c.lista && Math.abs(c.x - m.raton.x) < 18 && Math.abs(c.y - m.raton.y) < 20) || null; if (agarrada && m.raton.abajo) Object.assign(agarrada, { x: m.raton.x, y: m.raton.y }); if (agarrada && !m.raton.abajo) { const c = agarrada; agarrada = null; if (c.x < 82) c.cd ? m.perder() : c.lista = true; else if (c.x > 238) c.cd ? c.lista = true : m.perder(); } if (cosas.every(c => c.lista)) m.ganar(); },
      dibujar() { fondo("#b98a55", "#7a5a32"); rect(0, 56, 80, 160, "#5d3a1a"); borde(0, 56, 80, 160, "#000", 3); pixel("FANZINES", 40, 70, 8, "#fff"); rect(240, 56, 80, 160, "#2a0b52"); borde(240, 56, 80, 160, "#000", 3); pixel("DISCOS", 280, 70, 8, "#fff");
        for (const c of cosas) { const x = c.lista ? (c.cd ? 280 : 40) : c.x, y = c.lista ? 120 + (cosas.indexOf(c) % 4) * 18 : c.y; if (c.cd) spr("win-cd", x, y, 30); else { rect(x - 12, y - 15, 24, 30, "#fff"); borde(x - 12, y - 15, 24, 30, "#000", 2); rect(x - 10, y - 13, 20, 8, "#ff3b30"); } }
        pixel("ARRASTRA CADA COSA A SU CAJA", W / 2, 228, 8, "#fff"); } }; }],
    ["¡DUELO!", "ambos", m => { const ya = entre(.3, .55), rival = ya + .2 - m.nivel * .05; return {
      paso() { if (m.pulso.boton || m.raton.clic) m.t < ya ? m.perder() : m.ganar(); else if (m.t > rival) m.perder(); },
      dibujar() { const listo = m.t >= ya; fondo("#f1f0e9", "#cfcabb"); rect(0, 196, W, 44, "#d9c49a"); spr("ratita-patas", 76, 184, 70); spr("cabeza-alien", 246, 166, 54); if (m.fin === "gana") { rect(110, 176, 100, 3, "#ff3b30"); texto("¡PUM!", 160, 150, 22, "#ff3b30"); }
        if (listo) texto("¡YA!", 160, 70, 44, "#ff3b30"); else pixel("ESPERA LA SEÑAL… SI DISPARAS ANTES, PIERDES", 160, 70, 8, "#000"); pixel("TÚ", 76, 214, 8, "#000"); } }; }],
    ["¡ENCIERRA!", "toca", m => { const blanco = { x: entre(90, 230), y: entre(70, 170) }, otros = Array.from({ length: 3 + m.nivel * 2 }, () => ({ x: entre(24, 296), y: entre(24, 206) })).filter(o => dist(o, blanco) > 50 - m.nivel * 6); let trazo = []; return {
      paso() { if (m.raton.abajo) { const u = trazo[trazo.length - 1]; if (!u || dist(u, m.raton) > 3) trazo.push({ x: m.raton.x, y: m.raton.y }); return; } if (trazo.length > 10) { const vale = dist(trazo[0], trazo[trazo.length - 1]) < 44 && adentro(blanco, trazo) && !otros.some(o => adentro(o, trazo)); vale ? m.ganar() : m.perder(); } trazo = []; },
      dibujar() { fondo("#fffdf5", "#efe9d8"); for (const o of otros) spr("icono-sonrisa", o.x, o.y, 22); spr("ratita-patas", blanco.x, blanco.y, 40); g.strokeStyle = "#ff3b30"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); trazo.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); pixel("DIBUJA UN CÍRCULO SOLO ALREDEDOR DE LA RATA", W / 2, 228, 8, "#000"); } }; }],
    ["¡FOTOCOPIA!", "ambos", m => { let x = 50, v = 2.2 + m.nivel * 1.1; const ancho = 18 - m.nivel * 4; return {
      paso() { x += v; if (x > 190 || x < 50) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - 130) < ancho / 2 ? m.ganar() : m.perder(); },
      dibujar() { fondo("#d6d3cb", "#9d9a92"); rect(40, 56, 240, 126, "#3a3d40"); rect(50, 66, 220, 106, "#6b8a99"); g.setLineDash([4, 3]); borde(130 - ancho / 2, 70, 80 + ancho, 98, "#ffe14a", 2); g.setLineDash([]);
        rect(x, 74, 80, 90, "rgba(255,255,255,.92)"); for (let k = 0; k < 6; k++) rect(x + 8, 86 + k * 12, 64, 3, "#333"); rect(40, 190, 240, 16, "#2b2b2b"); if (m.fin === "gana") { rect(120, 198, 80, 30, "#fff"); pixel("LAUCHA", 160, 212, 8, "#000"); }
        pixel("APRIETA CUANDO LA HOJA CALCE EN LO AMARILLO", W / 2, 30, 8, "#000"); } }; }],
    ["¡CORCHETEA!", "toca", m => { const n = 2 + m.nivel, marcas = Array.from({ length: n }, (_, i) => ({ y: 50 + (i + .5) * (150 / n) })); return {
      paso() { if (!m.raton.clic) return; const k = marcas.find(k => !k.hecha && Math.abs(m.raton.y - k.y) < 10 - m.nivel * 2 && Math.abs(m.raton.x - 160) < 14); if (k) { k.hecha = true; if (marcas.every(k => k.hecha)) m.ganar(); } else if (Math.abs(m.raton.x - 160) < 40) m.perder(); },
      dibujar() { fondo("#2b2b2b", "#111"); rect(70, 40, 180, 160, "#f1f0e9"); rect(159, 40, 2, 160, "#aaa"); for (let k = 0; k < 11; k++) { rect(82, 54 + k * 13, 64, 3, "#888"); rect(174, 54 + k * 13, 64, 3, "#888"); }
        for (const k of marcas) if (k.hecha) { rect(156, k.y - 7, 8, 14, "#9e9e9e"); borde(156, k.y - 7, 8, 14, "#333", 1); } else { rect(148, k.y - 1, 24, 3, "#ff3b30"); rect(158, k.y - 6, 4, 12, "#ff3b30"); }
        if (m.raton.movido || m.raton.abajo) { rect(m.raton.x - 20, m.raton.y - 26, 40, 14, "#555"); borde(m.raton.x - 20, m.raton.y - 26, 40, 14, "#000", 2); } pixel("CORCHETEA EN LAS CRUCES", W / 2, 222, 8, "#fff"); } }; }],
    ["¡MEZCLA!", "toca", m => { let f = .5, agarrado = false, fuera = 0; const ancho = .26 - m.nivel * .05; let centro = .5; return { sobrevive: true,
      paso() { centro = .5 + Math.sin(m.tiempo / (44 - m.nivel * 9)) * .34; const kx = 60 + f * 200; if (m.raton.clic && Math.abs(m.raton.x - kx) < 18 && Math.abs(m.raton.y - 150) < 24) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado || (tactil && m.raton.abajo)) f = Math.max(0, Math.min(1, (m.raton.x - 60) / 200)); if (m.tiempo > 30) { fuera = Math.abs(f - centro) > ancho / 2 ? fuera + 1 : 0; if (fuera > 20) m.perder(); } },
      dibujar() { fondo("#12002b", "#2a0b52"); spr("win-cd", 56, 70, 60, quieto() ? 0 : m.tiempo / 10); spr("win-cd", 264, 70, 60, quieto() ? 0 : -m.tiempo / 10); rect(60, 146, 200, 8, "#333"); rect(60 + (centro - ancho / 2) * 200, 138, ancho * 200, 24, "rgba(61,255,110,.4)"); rect(60 + f * 200 - 8, 132, 16, 36, "#ff4fd8"); borde(60 + f * 200 - 8, 132, 16, 36, "#000", 2);
        pixel("MANTÉN EL FADER EN LO VERDE", W / 2, 206, 8, "#fff"); } }; }],
    ["¡PEGA!", "toca", m => { const hueco = { x: entre(160, 256), y: entre(76, 150) }, a = { x: 60, y: 176 }; let agarrado = null; const tol = 12 - m.nivel * 3; return {
      paso() { if (m.raton.clic && Math.abs(m.raton.x - a.x) < 26 && Math.abs(m.raton.y - a.y) < 34) agarrado = { dx: a.x - m.raton.x, dy: a.y - m.raton.y }; if (agarrado && !m.raton.abajo) { agarrado = null; if (dist(a, hueco) < tol) m.ganar(); } if (agarrado) { a.x = m.raton.x + agarrado.dx; a.y = m.raton.y + agarrado.dy; } },
      dibujar() { fondo("#8d8d8d", "#5c5c5c"); for (let f = 0; f < 12; f++) for (let c = -1; c < 9; c++) borde(c * 40 + (f % 2) * 20, f * 20, 40, 20, "rgba(0,0,0,.25)", 1); g.setLineDash([4, 4]); borde(hueco.x - 25, hueco.y - 33, 50, 66, "#fff", 2); g.setLineDash([]);
        rect(a.x - 24, a.y - 32, 48, 64, "#fff"); borde(a.x - 24, a.y - 32, 48, 64, "#000", 2); rect(a.x - 20, a.y - 28, 40, 30, "#ff3b30"); pixel("TOCATA", a.x, a.y + 14, 8, "#000"); pixel("PEGA EL AFICHE JUSTO EN EL HUECO", W / 2, 228, 8, "#fff"); } }; }]
  ];
  // Jefes: más largos (hasta 40 pulsos, unos 22 s), con su propia condición
  const JEFES = [
    ["JEFE: ¡CIERRA TODAS!", "toca", m => { const vs = []; let cerradas = 0; const meta = 10 + m.nivel * 4; return {
      paso() { if (m.tiempo % 50 === 0 && vs.length < 9) vs.push({ x: entre(10, 200), y: entre(10, 150) }); if (m.raton.clic) { for (let i = vs.length - 1; i >= 0; i--) { const v = vs[i]; if (dentro(m.raton, { x: v.x + 96, y: v.y + 2, w: 11, h: 11 })) { vs.splice(i, 1); if (++cerradas >= meta) m.ganar(); break; } if (dentro(m.raton, { x: v.x, y: v.y, w: 110, h: 60 })) break; } } if (vs.length >= 9) m.perder(); },
      dibujar() { fondo("#008080", "#004d4d"); for (const v of vs) { ventana(v.x, v.y, 110, 60, "popup.exe"); pixel("¡GANASTE!", v.x + 55, v.y + 36, 8, "#c00"); } pixel(cerradas + " / " + meta, 300, 230, 8, "#fff", "right"); } }; }],
    ["JEFE: ¡NOISE CORRE!", "ambos", m => { const yo = { y: 180, vy: 0 }, cosas = []; let lejos = 0; const meta = 600 + m.nivel * 200; return {
      paso() { if ((m.pulso.boton || m.pulso.arr || m.raton.clic) && yo.y >= 180) yo.vy = -6.4; yo.vy += .3; yo.y = Math.min(180, yo.y + yo.vy); lejos += 3; if (m.tiempo % Math.max(28, 60 - m.nivel * 12) === 0) cosas.push({ x: W + 20, alto: Math.random() < .3 }); for (const c of cosas) { c.x -= 3.2 + m.nivel * .5; if (Math.abs(c.x - 70) < 16 && (c.alto ? yo.y < 172 && yo.y > 130 : yo.y > 164)) m.perder(); } if (lejos > meta) m.ganar(); },
      dibujar() { fondo("#ffcc80", "#ffe0b2"); rect(0, 192, W, 48, "#4a4c3e"); for (const c of cosas) c.alto ? spr("paloma", c.x, 150, 26) : spr("bolsa-basura", c.x, 182, 28); spr("ratita-patas", 70, yo.y, 48); barra(10, 10, 300, 10, lejos / meta, "#ff3b30"); } }; }],
    ["JEFE: ¡VIRUS!", "toca", m => { const virus = Array.from({ length: 4 + m.nivel }, () => ({ x: entre(30, 290), y: entre(30, 200), vx: entre(-2, 2), vy: entre(-2, 2), vida: 3 })); return {
      paso() { for (const v of virus) { if (v.vida <= 0) continue; v.x += v.vx; v.y += v.vy; if (v.x < 15 || v.x > 305) v.vx *= -1; if (v.y < 15 || v.y > 225) v.vy *= -1; if (m.raton.clic && dist(v, m.raton) < 16) { v.vida--; v.vx *= 1.25; v.vy *= 1.25; } } if (virus.every(v => v.vida <= 0)) m.ganar(); },
      dibujar() { fondo("#000", "#001a00"); cuadricula("rgba(61,255,110,.12)"); for (const v of virus) if (v.vida > 0) { spr("icono-biopeligro", v.x, v.y, 30); for (let k = 0; k < v.vida; k++) rect(v.x - 8 + k * 6, v.y - 22, 4, 4, "#3dff6e"); } } }; }],
    // 19.8: un jefe por zona (los de arriba son de BM//OS, Noctanasia y el revoltijo)
    ["JEFE: ¡AL AIRE!", "ambos", m => { const meta = 12 + m.nivel * 4, notas = []; let aciertos = 0, fallas = 0, siguiente = 30, brillo = 0; return {
      paso() { const v = 250 / (2 * m.compas); if (m.tiempo >= siguiente) { notas.push({ x: W + 10 }); siguiente += m.compas * (m.nivel && Math.random() < .25 + m.nivel * .1 ? .5 : 1); } for (const n of notas) { n.x -= v; if (!n.listo && n.x < 48) { n.listo = true; if (++fallas >= 5) m.perder(); } }
        if (m.pulso.boton || m.raton.clic) { const n = notas.find(n => !n.listo && Math.abs(n.x - 70) < 18); if (n) { n.listo = n.bien = true; brillo = 8; if (++aciertos >= meta) m.ganar(); } else if (++fallas >= 5) m.perder(); } brillo = Math.max(0, brillo - 1); },
      dibujar() { fondo("#12002b", "#2a0b52"); rect(0, 118, W, 4, "#ff4fd8"); circ(70, 120, 20 + brillo, "#35f2ff", 3); for (const n of notas) if (!n.listo) spr("win-cd", n.x, 120, 30, n.x / 20); spr("assets/marcas/waren-blanco.webp", 70, 60, 56);
        for (let k = 0; k < 5; k++) rect(200 + k * 20, 196 - k * 6, 14, 12 + k * 6, k < 5 - fallas ? "#3dff6e" : "#333"); pixel("SEÑAL", 240, 210, 8, "#fff"); texto(aciertos + "/" + meta, 70, 180, 18, "#ffe14a"); pixel("ESPACIO O CLIC CUANDO EL CD PASE POR EL CÍRCULO", W / 2, 228, 8, "#fff"); } }; }],
    ["JEFE: ¡SACA AL FACHO!", "toca", m => { const meta = 8 + m.nivel * 3, gente = []; let sacados = 0, errores = 0, colados = 0; return {
      paso() { if (m.tiempo % Math.max(14, 30 - m.nivel * 6) === 0 && gente.length < 16) gente.push({ x: -16, y: entre(56, 196), v: entre(.8, 1.5) + m.nivel * .3, facho: Math.random() < .4 }); for (const p of gente) { p.x += p.fuera ? 0 : p.v; if (p.fuera) p.y -= 5; if (p.marcado) p.marcado--; if (p.facho && !p.fuera && !p.entro && p.x > W - 44) { p.entro = true; if (++colados >= 3) m.perder(); } }
        if (m.raton.clic) { const p = gente.find(p => !p.fuera && !p.entro && dist(p, m.raton) < 16); if (p && p.facho) { p.fuera = true; if (++sacados >= meta) m.ganar(); } else if (p) { p.marcado = 20; if (++errores >= 3) m.perder(); } } for (let i = gente.length - 1; i >= 0; i--) if (gente[i].x > W + 20 || gente[i].y < -20) gente.splice(i, 1); },
      dibujar() { fondo("#5d3a1a", "#2b1a0b"); rect(W - 40, 40, 40, 170, "#111"); for (let k = 0; k < 4; k++) circ(W - 20, 60 + k * 44, 6, "#ffe14a"); for (const p of gente) { if (p.facho) { circ(p.x, p.y, 13, "#9e9e9e"); circ(p.x, p.y, 13, "#000", 2); rect(p.x - 10, p.y - 4, 20, 6, "#000"); rect(p.x - 6, p.y + 6, 12, 2, "#000"); rect(p.x - 13, p.y + 10, 26, 4, "#c62828"); } else spr("icono-sonrisa", p.x, p.y, 26); if (p.marcado) texto("✗", p.x, p.y - 18, 14, "#ff3b30"); }
        texto(sacados + "/" + meta, 34, 22, 16, "#ffe14a"); pixel("ERRORES " + "✗".repeat(errores) + " · COLADOS " + colados + "/3", 214, 22, 8, "#fff"); pixel("CLIC A LOS FACHOS GRISES, NUNCA AL PÚBLICO", W / 2, 228, 8, "#fff"); } }; }],
    ["JEFE: ¡CIERRE DE EDICIÓN!", "toca", m => { const meta = 10 + m.nivel * 4, palabras = []; let corregidas = 0, manchas = 0; for (let f = 0; f < 9; f++) { let x = 24; for (;;) { const w = 14 + az(30); if (x + w > 296) break; palabras.push({ x, y: 48 + f * 18, w }); x += w + 6; } } return {
      paso() { if (m.tiempo % Math.max(18, 44 - m.nivel * 10) === 0) { const libres = palabras.filter(p => !p.errata && !p.mancha); if (libres.length) libres[az(libres.length)].errata = 120 - m.nivel * 25; } for (const p of palabras) { if (p.ok) p.ok--; if (p.errata && --p.errata <= 0) { p.errata = 0; p.mancha = true; if (++manchas >= 4) m.perder(); } }
        if (m.raton.clic) { const p = palabras.find(p => p.errata && m.raton.x > p.x - 4 && m.raton.x < p.x + p.w + 4 && Math.abs(m.raton.y - p.y) < 9); if (p) { p.errata = 0; p.ok = 20; if (++corregidas >= meta) m.ganar(); } } },
      dibujar() { fondo("#f1f0e9", "#d8d4c7"); spr("assets/marcas/laucha-negro.webp", 60, 22, 70); pixel("Nº 66 · CIERRE: HOY", 300, 22, 8, "#000", "right"); for (const p of palabras) { if (p.mancha) { circ(p.x + p.w / 2, p.y, 9, "#111"); circ(p.x + p.w / 2 + 6, p.y + 4, 5, "#111"); } else if (p.errata) { rect(p.x, p.y - 4, p.w, 8, "#ff3b30"); borde(p.x - 3, p.y - 7, p.w + 6, 14, "#c62828", 1); } else rect(p.x, p.y - 2, p.w, 4, p.ok ? "#2e7d32" : "#333"); }
        texto(corregidas + "/" + meta, 34, 214, 16, "#c62828", "center", "#fff"); for (let k = 0; k < 4; k++) circ(250 + k * 16, 214, 6, k < manchas ? "#111" : "#bbb"); pixel("CLIC EN LAS ERRATAS ROJAS ANTES DE QUE SE MANCHEN", W / 2, 232, 8, "#000"); } }; }]
  ];
  // Imágenes que usan los microjuegos y que no son íconos de la lista
  ["ratita-patas", "gatos-espacio", "plantstudio", "mano-1", "inicio-apagar", "win-reloj-arena", "win-documentos", "icono-biopeligro", "icono-sin-gatos"].forEach(img);

  // ---- Zonas (19.8): como los escenarios de WarioWare o las mentes de MINDWAVE ----
  // Cada zona es una parte del colectivo, con su propio interludio (color, motivo, anfitrión, vidas y música)
  // y sus microjuegos. Una vuelta: 12 microjuegos (más rápido antes del 5.º y del 9.º) y el jefe de la zona.
  // Ganarle al jefe la primera vez deja la zona LIMPIA; después sube el nivel (1 → 2 → 3) y sigue hasta perder
  // las 4 vidas. En el REVOLTIJO salen todos los microjuegos, con un jefe cada 15.
  const ZONAS = [
    { id: "bmos", nombre: "BM//OS", lema: "EL ESCRITORIO DE LOS 2000", fondo: ["#008080", "#003838"], tinta: "#ffe14a", anfitrion: "win-computador", vida: "win-computador", motivo: "win-carpeta", notas: [262, 330, 392, 330],
      juegos: ["¡CIERRA!", "¡DESCARGA!", "¡CAPTCHA!", "¡BOTA!", "¡RECHAZA!", "¡VACÍA!", "¡APAGA EL PC!", "¡GUARDA!", "¡COPIA!", "¡HUYE DEL SPAM!", "¡ESCONDE!", "¡ESTIRA!", "¡ESQUIVA!", "¡ENCHUFA!", "¡ESCRIBE!", "¡TECLEA!"], jefe: "JEFE: ¡CIERRA TODAS!" },
    { id: "waren", nombre: "WARÉN FM", lema: "LA RADIO 66.6", fondo: ["#2a0b52", "#0c0018"], tinta: "#ff4fd8", anfitrion: "assets/marcas/waren-blanco.webp", vida: "win-cd", motivo: "win-cd", notas: [220, 262, 330, 392],
      juegos: ["¡SINTONIZA!", "¡ATRAPA!", "¡GIRA!", "¡PARA EL CD!", "¡SUBE!", "¡AL RITMO!", "¡PULSA!", "¡EQUILIBRA!", "¡RASGUEA!", "¡MEZCLA!", "¡SOPLA!", "¡ENFOCA!", "¡APAGA!", "¡INFLA!"], jefe: "JEFE: ¡AL AIRE!" },
    { id: "tocatas", nombre: "TOCATAS", lema: "LA ESCENA EN VIVO", fondo: ["#b98a55", "#4a2c10"], tinta: "#ff3b30", anfitrion: "caritas", vida: "icono-sonrisa", motivo: "estrella-rayos", notas: [196, 196, 233, 262],
      juegos: ["¡MOSH!", "¡ATRAPA EL AFICHE!", "¡PAGA!", "¡SELLA!", "¡TAPA!", "¡VOTA!", "¡RESPONDE!", "¡SALUDA!", "¡LLENA!", "¡APILA!", "¡CUENTA!", "¡MARCA!", "¡SEPARA!", "¡PEGA!", "¡LEVANTA!", "¡EMPUJA!"], jefe: "JEFE: ¡SACA AL FACHO!" },
    { id: "noctan", nombre: "NOCTANASIA", lema: "RATAS, BASURA Y PUNK", fondo: ["#a3120a", "#140303"], tinta: "#3dff6e", anfitrion: "assets/decoracion/sticker-rata-roja.webp", vida: "ratita-patas", motivo: "bolsa-basura", notas: [147, 147, 175, 131],
      juegos: ["¡APLASTA!", "¡SALTA!", "¡ALIMENTA!", "¡TRAGA!", "¡CORRE!", "¡AGÁCHATE!", "¡ENCUENTRA!", "¡RECICLA!", "¡PASA!", "¡ESCAPA!", "¡DUELO!", "¡PEINA!", "¡ROMPE!", "¡DISPARA!", "¡CAZA!", "¡NO TOQUES!"], jefe: "JEFE: ¡NOISE CORRE!" },
    { id: "laucha", nombre: "LAUCHA", lema: "FOTOCOPIAS Y FANZINES", fondo: ["#f1f0e9", "#c4c0b3"], tinta: "#111", claro: true, anfitrion: "assets/marcas/laucha-negro.webp", vida: "win-documentos", motivo: "texto-chino", notas: [294, 349, 440, 349],
      juegos: ["¡BORRA!", "¡SIGUE LA LÍNEA!", "¡ORDENA!", "¡LIMPIA!", "¡CONECTA!", "¡ELIGE!", "¡OLVIDA!", "¡ENCIERRA!", "¡FOTOCOPIA!", "¡CORCHETEA!", "¡ACHICA!", "¡SIGUE!", "¡APUNTA!", "¡REVIENTA!"], jefe: "JEFE: ¡CIERRE DE EDICIÓN!" }
  ];
  const REVOLTIJO = { id: "revoltijo", nombre: "REVOLTIJO", lema: "TODO MEZCLADO, SIN FIN", fondo: ["#ff3b30", "#5a0a06"], tinta: "#ffe14a", anfitrion: "smiley-hipnotico", vida: "estrella-colores", motivo: "estrella-colores", notas: [262, 311, 392, 466] };
  for (const z of [...ZONAS, REVOLTIJO]) { z.ciclo = z === REVOLTIJO ? 15 : 13; z.rapido = z === REVOLTIJO ? [6, 11] : [5, 9]; }
  const OPCIONES = [...ZONAS, REVOLTIJO];
  const porVerbo = new Map([...JUEGOS, ...JEFES].map(j => [j[0], j]));
  const zonaDe = new Map();
  for (const z of ZONAS) for (const v of [...z.juegos, z.jefe]) { if (!porVerbo.has(v)) console.error("BASURAWARE: falta el microjuego", v); zonaDe.set(v, z); }
  // Duran 8 pulsos (4,4 s a 110 por minuto) como en WarioWare; los que piden pensar, 12; los jefes, hasta 40.
  const BPM = 110, LARGOS = new Set(["¡CONECTA!", "¡ESTIRA!", "¡PAGA!", "¡MARCA!", "¡ENCIERRA!", "¡SEPARA!", "¡ORDENA!", "¡SIGUE LA LÍNEA!"]);
  const esJefe = j => j[0].startsWith("JEFE");
  const sinJefe = s => s.replace("JEFE: ", "");

  // Lo que dice la memory card: el mejor del revoltijo (lista «basuraware», como antes) y, por zona, el mejor
  // puntaje y si ya se limpió (lista «basurawareZonas», con valores como «laucha:14» o «laucha:limpia»)
  function marcas() {
    let t = {};
    try { t = JSON.parse(localStorage.getItem("bm-logros") || "{}") || {}; } catch {}
    const numeros = l => l.map(Number).filter(Number.isFinite), zonas = Array.isArray(t.basurawareZonas) ? t.basurawareZonas.map(String) : [];
    const r = { revoltijo: { mejor: Math.max(0, ...numeros(Array.isArray(t.basuraware) ? t.basuraware : [])), limpia: false } };
    for (const z of ZONAS) { const mias = zonas.filter(v => v.startsWith(z.id + ":")).map(v => v.slice(z.id.length + 1)); r[z.id] = { mejor: Math.max(0, ...numeros(mias)), limpia: mias.includes("limpia") }; }
    return r;
  }
  const anotar = (lista, valor) => document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista, valor } }));

  // ---- La música: un pulso sintetizado, que sube de tono con la velocidad (como los «Speed Up!») ----
  // Respeta el «Sonido: no» del sitio; la M la apaga solo aquí.
  let audio = null, musica = true;
  const conSonido = () => { try { return localStorage.getItem("bm-sonido") !== "no"; } catch { return true; } };
  function despertarAudio() {
    if (!conSonido()) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch { audio = null; }
  }
  function tono(frec, largo, { tipo = "square", vol = .04, cuando = 0, hasta = 0 } = {}) {
    if (!audio || !musica || audio.state !== "running" || !conSonido()) return;
    const t = audio.currentTime + cuando, o = audio.createOscillator(), a = audio.createGain();
    o.type = tipo; o.frequency.setValueAtTime(frec, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + largo);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0001, t + largo);
    o.connect(a).connect(audio.destination); o.start(t); o.stop(t + largo + .02);
  }
  const bombo = (vol = .2) => tono(150, .14, { tipo: "sine", vol, hasta: 45 });

  // ---- Piezas del interludio ----
  const tam = (s, max, base, familia = "BM Esten") => { g.font = base + "px '" + familia + "'"; return Math.min(base, Math.floor(base * max / Math.max(1, g.measureText(s).width))); };
  const letra = (s, x, y, t, c, contorno = "#000", familia = "BM Esten", al = "center") => {
    g.font = t + "px '" + familia + "', 'Arial Black', sans-serif"; g.textAlign = al; g.textBaseline = "middle";
    if (contorno) { g.lineWidth = Math.max(3, t / 6); g.strokeStyle = contorno; g.lineJoin = "round"; g.strokeText(s, x, y); }
    g.fillStyle = c; g.fillText(s, x, y);
  };
  function estallido(x, y, r1, r2, puntas, color, giro = 0) {  // la estrella de los letreros de MINDWAVE
    g.beginPath();
    for (let k = 0; k < puntas * 2; k++) { const a = giro + k * Math.PI / puntas, r = k % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = color; g.fill(); g.lineWidth = 3; g.strokeStyle = "#000"; g.stroke();
  }
  function patron(z) {  // el motivo de la zona repetido de fondo, que se corre en diagonal
    const d = quieto() ? 0 : (reloj * .4) % 56;
    g.save(); g.globalAlpha = z.claro ? .18 : .2;
    for (let y = -56; y < H + 56; y += 56) for (let x = -56; x < W + 56; x += 56) spr(z.motivo, x + d + ((y / 56) % 2 ? 28 : 0), y + d, 30, -.2);
    g.restore();
  }
  // Cómo se controla, dibujado (no con emoji): mouse o dedo, flechas y espacio
  function mando(entrada, x, y, z) {
    const tinta = z.claro ? "#111" : "#fff", fondoTecla = z.claro ? "#fff" : "#111";
    const tecla = (cx, cy, w, s) => { rect(cx - w / 2, cy - 7, w, 14, fondoTecla); borde(cx - w / 2, cy - 7, w, 14, tinta, 1.5); pixel(s, cx, cy + 1, 8, tinta); };
    const raton = cx => { if (tactil) { spr("mano-1", cx, y, 26); return; } g.fillStyle = fondoTecla; g.beginPath(); if (g.roundRect) g.roundRect(cx - 9, y - 13, 18, 26, 9); else g.rect(cx - 9, y - 13, 18, 26); g.fill(); g.strokeStyle = tinta; g.lineWidth = 2; g.stroke(); rect(cx - .5, y - 13, 1.5, 10, tinta); if (Math.floor(reloj / 15) % 2) rect(cx - 8, y - 12, 7, 8, "#ff3b30"); };
    const flechas = cx => { tecla(cx, y - 8, 14, "↑"); tecla(cx - 16, y + 8, 14, "←"); tecla(cx, y + 8, 14, "↓"); tecla(cx + 16, y + 8, 14, "→"); };
    if (entrada === "teclas") { flechas(x - 30); tecla(x + 36, y + 4, 50, "ESPACIO"); pixel("TECLADO", x + 36, y - 10, 8, tinta); }
    else if (entrada === "ambos") { raton(x - 34); pixel("O", x, y, 8, tinta); tecla(x + 36, y, 50, "ESPACIO"); pixel(tactil ? "TOCA" : "MOUSE O ESPACIO", x, y + 22, 8, tinta); }
    else { raton(x - 24); pixel(tactil ? "TOCA" : "MOUSE", x + 14, y + 1, 8, tinta); }
  }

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
    lienzo.setAttribute("aria-label", "BASURAWARE: microjuegos de 4 segundos en cinco zonas y un revoltijo. " + (tactil ? "Se juega tocando la pantalla." : "Se juega con el mouse o con las flechas y la barra espaciadora. Escape vuelve al menú; la M apaga la música."));
    const voz = document.createElement("p");
    voz.className = "solo-lector";
    voz.setAttribute("aria-live", "polite");
    caja.append(lienzo, voz);
    document.body.append(caja);
    lienzo.focus();
    g = lienzo.getContext("2d");
    g.imageSmoothingEnabled = false;
    for (const f of ["BM Esten", "Basura Pixel"]) document.fonts?.load("20px '" + f + "'").catch(() => {});
    const raton = { x: W / 2, y: H / 2, abajo: false, clic: false, movido: false };
    const teclas = { izq: 0, der: 0, arr: 0, aba: 0, boton: 0 };
    let pulso = {}, letra2 = "", escape = false;
    const MAPA = { ArrowLeft: "izq", a: "izq", A: "izq", ArrowRight: "der", d: "der", D: "der", ArrowUp: "arr", w: "arr", W: "arr", ArrowDown: "aba", s: "aba", S: "aba", " ": "boton", Enter: "boton" };
    const punto = e => { const r = lienzo.getBoundingClientRect(); raton.x = (e.clientX - r.left) / r.width * W; raton.y = (e.clientY - r.top) / r.height * H; };
    lienzo.addEventListener("pointerdown", e => { despertarAudio(); punto(e); raton.abajo = raton.clic = true; lienzo.setPointerCapture?.(e.pointerId); e.preventDefault(); });
    lienzo.addEventListener("pointermove", e => { punto(e); raton.movido = true; });
    addEventListener("pointerup", () => { raton.abajo = false; });
    addEventListener("keydown", e => {
      despertarAudio();
      const k = MAPA[e.key];
      if (k) { if (!teclas[k]) pulso[k] = true; teclas[k] = 1; e.preventDefault(); }
      if (e.key === "Escape") escape = true;
      if ((e.key === "m" || e.key === "M") && fase !== "juego") musica = !musica;
      if (e.key.length === 1 && /[a-zñ]/i.test(e.key) && !e.repeat) letra2 = e.key.toUpperCase();
    });
    addEventListener("keyup", e => { const k = MAPA[e.key]; if (k) teclas[k] = 0; });

    // 19.8: ?debug_juego=N (desde debugeardo) repite un solo microjuego, sin vidas que perder ni nada que guardar
    const q = new URLSearchParams(location.search), TODOS = [...JUEGOS, ...JEFES];
    const pedido = q.has("debug_juego") ? TODOS[Number(q.get("debug_juego"))] || porVerbo.get(q.get("debug_juego")) : null;
    const prueba = pedido ? { juego: pedido, nivel: Math.max(0, Math.min(2, Number(q.get("debug_nivel")) || 0)), velocidad: Math.max(1, Math.min(2.2, Number(q.get("debug_velocidad")) || 1)) } : null;

    let fase = "titulo", eleccion = 0, zona = REVOLTIJO, vidas = 4, puntos = 0, racha = 0, velocidad = 1, nivel = 0, ronda = 0, limpia = false;
    let juego = null, m = null, mazo = [], t0 = 0, duracion = 0, finEn = null, resultado = null, aviso = null, avisoPendiente = null, ultimoPulso = -1, explota = -1, record = marcas();
    const compas = () => 3600 / (BPM * velocidad);  // cuadros por pulso
    const decir = s => { voz.textContent = s; };
    const sonar = (n, o) => window.sonidoEfecto?.(n, o);
    const tema = () => zona === REVOLTIJO || prueba ? zonaDe.get(juego?.[0]) || REVOLTIJO : zona;
    const pulsosInterludio = () => vidas <= 0 ? 3 : 4 + (aviso ? 4 : 0);
    function sacar() {
      const pool = (zona === REVOLTIJO ? JUEGOS : zona.juegos.map(v => porVerbo.get(v))).filter(j => !tactil || j[1] !== "teclas");
      if (!mazo.length) { mazo = [...pool].sort(() => Math.random() - .5); if (mazo[mazo.length - 1] === juego && mazo.length > 1) mazo.unshift(mazo.pop()); }
      return mazo.pop();
    }
    function decidir() {  // el siguiente microjuego y el letrero que va antes (más rápido, jefe, zona limpia)
      let a = avisoPendiente; avisoPendiente = null;
      if (prueba) { juego = prueba.juego; aviso = null; return; }
      const proximo = ronda + 1;
      if (proximo === zona.ciclo) { juego = zona === REVOLTIJO ? JEFES[az(JEFES.length)] : porVerbo.get(zona.jefe); a ||= { titulo: "¡¡JEFE!!", sub: sinJefe(juego[0]) }; }
      else { if (!a && zona.rapido.includes(proximo)) { velocidad = Math.min(2.2, velocidad * 1.15); a = { titulo: "¡MÁS RÁPIDO!", sub: "" }; } juego = sacar(); }
      aviso = a;
    }
    function empezarPartida(z) {
      zona = z; vidas = 4; puntos = 0; racha = 0; velocidad = prueba ? prueba.velocidad : 1; nivel = prueba ? prueba.nivel : 0; ronda = 0; mazo = []; juego = null;
      resultado = null; avisoPendiente = null; limpia = z !== REVOLTIJO && record[z.id].limpia;
      decidir(); fase = "interludio"; t0 = reloj; ultimoPulso = -1;
    }
    function empezarJuego() {
      fase = "juego"; t0 = reloj; finEn = null; ultimoPulso = -1;
      duracion = compas() * (esJefe(juego) ? 40 : LARGOS.has(juego[0]) ? 12 : 8);
      m = { nivel, raton, teclas, pulso: {}, letra: "", t: 0, tiempo: 0, compas: compas(), ganar: () => { if (!m.fin) m.fin = "gana"; }, perder: () => { if (!m.fin) m.fin = "pierde"; } };
      try { m.juego = juego[2](m); } catch (e) { console.error(e); m.juego = { paso() { m.fin = "gana"; }, dibujar() {} }; }
      decir(juego[0]);
    }
    function terminar(gano) {
      const jefe = esJefe(juego);
      resultado = gano ? "gana" : "pierde";
      if (gano) {
        puntos++; racha++;
        if (!prueba && racha === 10) pedirLogro("nano5");  // 15.4: GUATÓN AMARILLO y FLACO MORAO piden ganar seguidos
        if (!prueba && racha === 66) pedirLogro("nano20");
        decir("¡Bien! " + puntos + (puntos === 1 ? " punto." : " puntos."));
      } else {
        if (!prueba) vidas--;
        racha = 0; explota = reloj;
        sonar("explosion", { volumen: .4 });
        decir(vidas > 0 ? "¡Perdiste una vida! Quedan " + vidas + "." : "Se acabó.");
      }
      if (prueba) { /* se repite el mismo, sin cuentas */ }
      else if (jefe && !gano && zona !== REVOLTIJO && !limpia && vidas > 0) avisoPendiente = { titulo: "¡OTRA VEZ!", sub: "HAY QUE GANARLE AL JEFE" };  // la primera vez, el jefe se repite
      else if (jefe) {
        ronda = 0;
        if (gano) vidas = Math.min(4, vidas + 1);  // ganarle al jefe devuelve una vida
        const primera = gano && zona !== REVOLTIJO && !limpia;
        if (primera) { limpia = true; anotar("basurawareZonas", zona.id + ":limpia"); }
        if (nivel < 2) { nivel++; velocidad = 1; avisoPendiente = { titulo: primera ? "¡ZONA LIMPIA!" : "¡SUBE EL NIVEL!", sub: "AHORA: NIVEL " + (nivel + 1) }; }
        else { velocidad = Math.min(2.2, velocidad * 1.15); avisoPendiente = { titulo: primera ? "¡ZONA LIMPIA!" : "¡MÁS RÁPIDO!", sub: "" }; }
      } else ronda++;
      if (vidas > 0) decidir();
      fase = "interludio"; t0 = reloj; ultimoPulso = -1;
    }
    function alFin() {
      fase = "fin"; t0 = reloj;
      if (zona === REVOLTIJO) anotar("basuraware", String(puntos));
      else if (puntos > 0) anotar("basurawareZonas", zona.id + ":" + puntos);
      record = marcas();
      decir("Fin del juego. " + puntos + " puntos. Toca o aprieta espacio para jugar otra vez; Escape, para volver al menú.");
    }
    function enPulso(b) {  // la música, en cada pulso
      const z = tema(), sube = velocidad, s = 60 / (BPM * velocidad);
      if (fase === "interludio") {
        bombo(); tono(z.notas[b % 4] * sube / 2, s * .9, { tipo: "triangle", vol: .07 }); tono(z.notas[(b + 2) % 4] * sube, s * .3, { vol: .025, cuando: s / 2 });
        if (b === 0 && resultado === "gana") [1, 1.26, 1.5, 2].forEach((r, k) => tono(z.notas[0] * 2 * r * sube, .12, { vol: .04, cuando: k * .06 }));
        if (b === 0 && resultado === "pierde") tono(330 * sube, .4, { tipo: "sawtooth", vol: .04, hasta: 90 });
      } else if (fase === "juego" && !m?.fin) {
        const quedan = Math.round((duracion / compas()) - b);
        if (quedan <= 4 && !esJefe(juego)) tono(1320, .05, { vol: .045 }); else tono(2600, .02, { vol: .015 });
        if (b % 2 === 0) bombo(.08);
      }
    }
    function paso() {
      reloj++;
      if (fase === "titulo") {
        const columnas = 3;
        if (pulso.der) eleccion = (eleccion + 1) % OPCIONES.length;
        if (pulso.izq) eleccion = (eleccion + OPCIONES.length - 1) % OPCIONES.length;
        if (pulso.aba || pulso.arr) eleccion = (eleccion + columnas) % OPCIONES.length;
        if (raton.clic) { const i = OPCIONES.findIndex((z, k) => dentro(raton, caja2(k))); if (i >= 0) { eleccion = i; empezarPartida(OPCIONES[i]); } else if (prueba) empezarPartida(REVOLTIJO); }
        else if (pulso.boton) empezarPartida(prueba ? REVOLTIJO : OPCIONES[eleccion]);
        return;
      }
      if (escape) { escape = false; fase = "titulo"; record = marcas(); decir("Menú de BASURAWARE."); return; }
      if (fase === "fin") { if ((raton.clic || pulso.boton) && reloj - t0 > 40) empezarPartida(zona); return; }
      const b = Math.floor((reloj - t0) / compas());
      if (b !== ultimoPulso) { ultimoPulso = b; enPulso(b); if (fase === "interludio" && b === pulsosInterludio() - 2 && vidas > 0) decir((aviso ? aviso.titulo + " " : "") + juego[0] + (juego[1] === "teclas" ? ". Con el teclado." : tactil ? ". Tocando." : juego[1] === "ambos" ? ". Con el mouse o el espacio." : ". Con el mouse.")); }
      if (fase === "interludio") {
        if (b >= pulsosInterludio()) vidas <= 0 ? alFin() : empezarJuego();
        return;
      }
      if (fase === "juego") {
        m.tiempo = reloj - t0; m.t = Math.min(1, m.tiempo / duracion); m.pulso = pulso; m.letra = letra2;
        if (!m.fin && m.tiempo > 6) { try { m.juego.paso(); } catch (e) { console.error(e); m.fin = "gana"; } }
        if (m.fin && finEn === null) {  // ganó o perdió antes de tiempo: se marca y se pasa en el pulso siguiente
          finEn = Math.max(m.tiempo + compas() * .6, Math.ceil(m.tiempo / compas()) * compas());
          if (m.fin === "gana") sonar("blip", { volumen: .4, velocidad: 1.4 });
        }
        if (finEn !== null && m.tiempo >= finEn) return terminar(m.fin === "gana");
        if (!m.fin && m.tiempo >= duracion) { m.fin = m.juego.sobrevive ? "gana" : "pierde"; return terminar(m.fin === "gana"); }
      }
    }
    const caja2 = k => ({ x: 8 + (k % 3) * 104, y: 46 + Math.floor(k / 3) * 82, w: 96, h: 74 });

    // ---- Dibujo de cada fase ----
    function logo(y, t = 26) {
      [..."BASURAWARE"].forEach((l, i) => letra(l, 160 + (i - 4.5) * t * .86, y + [0, -4, 2, -2, 4, -4, 0, 4, -2, 2][i] + (quieto() ? 0 : Math.sin(reloj / 12 + i) * 2), t, i < 6 ? "#ffe14a" : "#fff"));
    }
    function titulo() {
      fondo("#ff3b30", "#7a0d08");
      for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? "rgba(255,176,32,.3)" : "rgba(255,225,74,.16)"; g.beginPath(); g.moveTo(160, 120); g.arc(160, 120, 400, k * Math.PI / 6 + (quieto() ? 0 : reloj / 400), (k + 1) * Math.PI / 6 + (quieto() ? 0 : reloj / 400)); g.fill(); }
      logo(22);
      if (prueba) { estallido(160, 128, 84, 62, 14, "#ffe14a"); letra(prueba.juego[0], 160, 118, tam(prueba.juego[0], 140, 20), "#fff"); pixel("PRUEBA · NIVEL " + (prueba.nivel + 1) + " · ×" + prueba.velocidad, 160, 146, 8, "#000"); pixel("CLIC O ESPACIO: EMPEZAR", 160, 226, 8, "#fff"); return; }
      OPCIONES.forEach((z, k) => {
        const c = caja2(k), sel = k === eleccion, info = record[z.id];
        rect(c.x, c.y, c.w, c.h, z.fondo[0]); rect(c.x, c.y + c.h - 22, c.w, 22, "rgba(0,0,0,.35)");
        spr(z.anfitrion, c.x + c.w / 2, c.y + 26 + (sel && !quieto() ? Math.sin(reloj / 8) * 2 : 0), 40);
        pixel(z.nombre, c.x + c.w / 2, c.y + c.h - 15, 8, "#fff");
        pixel(info.mejor ? "MEJOR " + info.mejor : "—", c.x + c.w / 2, c.y + c.h - 5, 8, z.claro ? "#ffe14a" : z.tinta);
        if (info.limpia) { estallido(c.x + c.w - 10, c.y + 10, 12, 8, 8, "#3dff6e"); pixel("✓", c.x + c.w - 10, c.y + 11, 8, "#000"); }
        borde(c.x, c.y, c.w, c.h, sel ? "#ffe14a" : "#000", sel ? 3 : 2);
      });
      pixel(OPCIONES[eleccion].lema, 160, 214, 8, "#fff");
      if (Math.floor(reloj / 30) % 2) pixel(tactil ? "TOCA UNA ZONA PARA JUGAR" : "ELIGE CON EL MOUSE O LAS FLECHAS · ESPACIO PARA JUGAR", 160, 230, 8, "#fff");
    }
    function interludio() {
      const z = tema(), b = (reloj - t0) / compas(), total = pulsosInterludio(), claro = z.claro, tinta = claro ? "#111" : "#fff";
      fondo(z.fondo[0], z.fondo[1]); patron(z);
      g.fillStyle = claro ? "rgba(0,0,0,.08)" : "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(0, 150); g.lineTo(W, 96); g.lineTo(W, 150); g.lineTo(0, 204); g.fill();  // la franja diagonal
      for (let i = 0; i < 4; i++) i < vidas ? spr(z.vida, 26 + i * 34, 24, 28) : spr("win-x-grande", 26 + i * 34, 24, 16);
      pixel(z.nombre + " · NIVEL " + (nivel + 1) + (velocidad > 1.01 ? " · ×" + velocidad.toFixed(2) : ""), 312, 14, 8, tinta, "right");
      letra(String(puntos).padStart(2, "0"), 92, 118, 72, claro ? "#111" : "#fff", claro ? "#fff" : "#000");
      const reaccion = resultado && b < 2, salta = reaccion && resultado === "gana" && !quieto() ? -Math.abs(Math.sin(b * Math.PI)) * 16 : 0, tiembla = reaccion && resultado === "pierde" && !quieto() ? Math.sin(reloj * 1.3) * 3 : 0;
      g.save(); if (reaccion && resultado === "pierde") g.filter = "grayscale(1)"; spr(z.anfitrion, 236 + tiembla, 112 + salta, 92, reaccion && resultado === "pierde" ? .2 : 0); g.restore(); g.filter = "none";
      if (reaccion) letra(resultado === "gana" ? "¡BIEN!" : "¡NOOO!", 236, 182, 22, resultado === "gana" ? "#3dff6e" : "#ff8a80");
      if (!resultado && b < 2) letra("¿LISTX?", 236, 182, 22, z.tinta);
      if (reaccion && resultado === "pierde" && TIRA.complete && TIRA.naturalWidth) { const k = Math.min(16, Math.floor((reloj - explota) / 3)); if (k < 16) g.drawImage(TIRA, k * 79, 0, 79, 119, 236 - 40, 112 - 60, 79, 119); }
      if (aviso && b >= 2 && b < 6) {  // el letrero: «¡MÁS RÁPIDO!», «¡¡JEFE!!», «¡ZONA LIMPIA!»
        g.save(); g.translate(160, 116); g.rotate(-.06); rect(-120, -36, 240, 72, "#fff"); borde(-120, -36, 240, 72, "#000", 3); rect(-114, -30, 228, 60, z.tinta === "#111" ? "#ffe14a" : z.tinta);
        letra(aviso.titulo, 0, aviso.sub ? -6 : 0, tam(aviso.titulo, 210, 30), "#fff"); if (aviso.sub) pixel(aviso.sub, 0, 20, 8, "#000"); g.restore();
      }
      if (vidas > 0 && b >= total - 2) {  // la orden y cómo se controla, los dos últimos pulsos
        const giro = quieto() ? 0 : reloj / 90;
        estallido(160, 92, 88, 62, 16, z.tinta === "#111" ? "#ffe14a" : z.tinta, giro);
        letra(juego[0], 160, 90, tam(juego[0], 136, 30), "#fff");
        rect(70, 166, 180, 52, "#000"); borde(70, 166, 180, 52, "#fff", 2);  // la placa de cómo se controla
        mando(juego[1], 160, 184, { claro: false });
      }
      if (vidas <= 0 && b >= 2) letra("FIN", 160, 112, 40, "#fff");
    }
    function bomba(frac, quedan) {  // la mecha de WarioWare: se quema hacia la derecha y la bomba cuenta los últimos 4 pulsos
      const x0 = 20, x1 = 286, x = x0 + (x1 - x0) * frac;
      rect(x, 235, x1 - x, 3, "#d7ccc8");
      circ(x, 236, 3 + (quieto() ? 1 : Math.random() * 2), "#ffb020"); circ(x, 236, 1.5, "#fff");
      const r = quedan <= 4 && !quieto() ? 11 + (1 - ((reloj - t0) % compas()) / compas()) * 3 : 11;
      circ(302, 226, r, quedan <= 4 ? "#7a0d08" : "#111"); rect(298, 212, 8, 5, "#555");
      if (quedan <= 4) texto(String(quedan), 302, 227, 12, "#fff"); else circ(298, 222, 3, "rgba(255,255,255,.4)");
    }
    function juegoEnPantalla() {
      g.save();
      try { m.juego.dibujar(); } catch (e) { console.error(e); }
      g.restore(); g.setLineDash([]); g.globalAlpha = 1; g.filter = "none";
      const z = tema();
      if (esJefe(juego)) barra(10, 234, 300, 6, 1 - m.t, "#ffb020");
      else bomba(m.t, Math.max(1, Math.ceil((duracion - m.tiempo) / compas())));
      if (m.tiempo < compas() * 1.5 && !m.fin) { estallido(160, 22, 64, 48, 12, z.tinta === "#111" ? "#ffe14a" : z.tinta); letra(juego[0], 160, 21, tam(juego[0], 96, 16), "#fff"); }
      if (m.fin && finEn !== null) {  // el sello del resultado, apenas se sabe
        g.save(); g.translate(160, 40); g.rotate(-.12); estallido(0, 0, 44, 32, 12, m.fin === "gana" ? "#3dff6e" : "#ff3b30"); letra(m.fin === "gana" ? "¡BIEN!" : "¡NOOO!", 0, 0, 16, "#fff"); g.restore();
      }
    }
    function fin() {
      const z = zona;
      fondo(z.fondo[0], z.fondo[1]); patron(z);
      letra("FIN DEL JUEGO", 160, 52, 26, "#fff"); letra(String(puntos), 160, 112, 60, "#ffe14a");
      pixel(z.nombre + " · MEJOR: " + record[z.id].mejor, 160, 156, 8, z.claro ? "#111" : "#fff");
      if (limpia && z !== REVOLTIJO) pixel("ZONA LIMPIA ✓", 160, 172, 8, "#3dff6e");
      if (Math.floor(reloj / 30) % 2) pixel(tactil ? "TOCA PARA JUGAR OTRA VEZ" : "CLIC O ESPACIO: OTRA VEZ · ESCAPE: MENÚ", 160, 222, 8, z.claro ? "#111" : "#fff");
    }
    function dibujar() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (fase === "titulo") titulo();
      else if (fase === "interludio") interludio();
      else if (fase === "fin") fin();
      else juegoEnPantalla();
      if (!musica && fase !== "juego") pixel("♪ NO", 314, 232, 8, "#fff", "right");
    }
    let ultimo = performance.now(), acumulado = 0;
    function bucle(ahora) {
      acumulado += Math.min(100, ahora - ultimo); ultimo = ahora;
      while (acumulado >= 1000 / 60) { paso(); raton.clic = false; pulso = {}; letra2 = ""; escape = false; acumulado -= 1000 / 60; }
      dibujar();
      requestAnimationFrame(bucle);
    }
    requestAnimationFrame(bucle);
    // Para las pruebas (herramientas y debugeardo): corre un microjuego con mouse y teclas al azar
    window.BM_BASURAWARE_PRUEBA = { JUEGOS, JEFES, ZONAS, letrero: (titulo, sub = "") => { aviso = { titulo, sub }; fase = "interludio"; t0 = reloj - compas() * 3; }, correr: (i, cuadros = 120) => { juego = TODOS[i]; nivel = 2; empezarJuego(); for (let k = 0; k < cuadros && !m.fin; k++) { m.tiempo = k; m.t = k / duracion; raton.x = Math.random() * W; raton.y = Math.random() * H; raton.clic = Math.random() < .2; raton.abajo = Math.random() < .5; m.pulso = Math.random() < .2 ? { izq: true, der: true, boton: true, arr: true } : {}; m.letra = Math.random() < .2 ? "A" : ""; m.juego.paso(); m.juego.dibujar(); } fase = "titulo"; nivel = 0; return m.fin || "tiempo"; } };
  }
  window.BM_BASURAWARE = { abrir, JUEGOS, JEFES, ZONAS };
})();
