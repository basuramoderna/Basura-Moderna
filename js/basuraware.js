// ==========================================================================
// BASURAWARE (14.2; 19.8; 19.9, versión nueva): microjuegos de 4 segundos, al estilo de WarioWare y MINDWAVE.
// Página propia (basuraware.html), que el botón BASURAWARE del pie abre en otra pestaña.
//
// Menú principal: PARTIDA NORMAL (todos los microjuegos seguidos, sin fin; cada uno sale con la «mente» que lo
// hizo, como el modo sin fin de MINDWAVE), PARTIDA CUSTOM (una sola de las 6 mentes; se completa con 30
// victorias), CONFIGURACIÓN y TUTORIAL. Las 6 mentes son partes del colectivo, cada una con su paleta (todo lo
// que sale en pantalla se tramará a esos pocos colores, como las mentes de MINDWAVE), su interludio, su
// anfitrión, sus vidas, su transición y su música: BM//OS, WARÉN FM, TOCATAS, NOCTANASIA, LAUCHA y ABISAL.
//
// El flujo, a un pulso (110 por minuto, que sube con cada «¡MÁS RÁPIDO!»): interludio (puntaje, vidas y el
// anfitrión que reacciona) → si toca, letrero (más rápido, jefe, sube el nivel) → primero el control (una
// estrella con el dibujo del mouse, las teclas o el dedo) → después la orden → transición al microjuego (8
// pulsos; 12 los que piden pensar; los jefes, hasta 40) → la conclusión, que se ve en el mismo juego (el auto
// que se va o que explota) → transición al interludio de la mente siguiente. Pausa y Menú siempre en la barra.
// Lo que se guarda: en la memory card (js/logros.js, «bm-logros»), el mejor puntaje normal y, por mente, el
// mejor y si está completa; la configuración, en «bm-basuraware». Ver /privacidad.
// ==========================================================================
(() => {
  const W = 320, H = 240, D = "assets/drive/";
  const tactil = matchMedia("(pointer: coarse)").matches;
  const raizHtml = document.documentElement;
  const BASE = { musica: 2, efectos: true, filtros: true, guia: true, temblor: true };
  const config = (() => { try { return { ...BASE, ...JSON.parse(localStorage.getItem("bm-basuraware") || "{}") }; } catch { return { ...BASE }; } })();
  const guardarConfig = () => { try { localStorage.setItem("bm-basuraware", JSON.stringify(config)); } catch {} };
  const quieto = () => raizHtml.classList.contains("quieto") || (matchMedia("(prefers-reduced-motion: reduce)").matches && !raizHtml.classList.contains("movimiento-elegido"));
  const sacudir = () => config.temblor && !quieto();
  const az = n => Math.floor(Math.random() * n), entre = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const adentro = (p, poli) => { let si = false; for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) { const a = poli[i], b = poli[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) si = !si; } return si; };
  const dentro = (p, r) => !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const salida = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const rebote = p => { p = Math.min(1, Math.max(0, p)); const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const mezclar = (a, b, p) => a + (b - a) * p;
  let reloj = 0, g = null;

  // ---- Imágenes: las de la carpeta del colectivo, con un contorno negro grueso (el dibujo de MINDWAVE) ----
  const IMG = {}, CONTORNO = new Map();
  const img = nombre => IMG[nombre] ||= Object.assign(new Image(), { src: nombre.startsWith("assets/") ? nombre : D + nombre + ".webp" });
  const TIRA = img("terceros/explosion-tira");
  function contorneada(i) {
    if (CONTORNO.has(i)) return CONTORNO.get(i);
    const w = i.naturalWidth, h = i.naturalHeight, a = Math.max(2, Math.round(Math.max(w, h) / 22)), c = document.createElement("canvas");
    c.width = w + a * 2; c.height = h + a * 2;
    const x = c.getContext("2d");
    for (let k = 0; k < 12; k++) x.drawImage(i, a + Math.cos(k * Math.PI / 6) * a, a + Math.sin(k * Math.PI / 6) * a);
    x.globalCompositeOperation = "source-in"; x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = "source-over"; x.drawImage(i, a, a);
    const r = { c, a };
    CONTORNO.set(i, r);
    return r;
  }

  // ---- Dibujo básico ----
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const borde = (x, y, w, h, c, a = 2) => { g.strokeStyle = c; g.lineWidth = a; g.strokeRect(x + a / 2, y + a / 2, w - a, h - a); };
  const caja = (x, y, w, h, c, a = 2) => { rect(x, y, w, h, c); borde(x, y, w, h, "#000", a); };  // relleno con contorno
  const circ = (x, y, r, c, linea = 0) => { g.beginPath(); g.arc(x, y, Math.max(.5, r), 0, Math.PI * 2); if (linea) { g.strokeStyle = c; g.lineWidth = linea; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  const bola = (x, y, r, c, a = 2) => { circ(x, y, r, c); circ(x, y, r, "#000", a); };
  const elipse = (x, y, rx, ry, c, linea = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.5, rx), Math.max(.5, ry), 0, 0, Math.PI * 2); if (linea) { g.strokeStyle = c; g.lineWidth = linea; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  const linea = (x1, y1, x2, y2, c, a = 2) => { g.strokeStyle = c; g.lineWidth = a; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const poli = (pts, c, contorno = "#000", a = 2) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (contorno) { g.strokeStyle = contorno; g.lineWidth = a; g.lineJoin = "round"; g.stroke(); } };
  const texto = (s, x, y, tam = 12, c = "#fff", al = "center", contorno = "#000", familia = "'Arial Black', Arial, sans-serif") => {
    g.font = "900 " + tam + "px " + familia; g.textAlign = al; g.textBaseline = "middle";
    if (contorno) { g.lineWidth = Math.max(2, tam / 5); g.strokeStyle = contorno; g.lineJoin = "round"; g.strokeText(s, x, y); }
    g.fillStyle = c; g.fillText(s, x, y);
  };
  const pixel = (s, x, y, tam = 8, c = "#fff", al = "center") => { g.font = tam + "px 'Basura Pixel', monospace"; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, x, y); };
  // texto de letrero: pixelado, blanco y con contorno negro grueso, como las órdenes de MINDWAVE
  const cartel = (s, x, y, tam = 16, c = "#fff", contorno = "#000", al = "center") => {
    g.font = tam + "px 'Basura Pixel', monospace"; g.textAlign = al; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = Math.max(3, tam / 3.2); g.strokeStyle = contorno; g.strokeText(s, x, y + Math.max(1, tam / 10)); g.strokeText(s, x, y);
    g.fillStyle = c; g.fillText(s, x, y);
  };
  const ancho = (s, tam, familia = "'Basura Pixel', monospace") => { g.font = tam + "px " + familia; return g.measureText(s).width; };
  const ajustar = (s, max, base, familia) => Math.max(8, Math.min(base, Math.floor(base * max / Math.max(1, ancho(s, base, familia)))));
  const fondo = (c1, c2) => { const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, c1); f.addColorStop(1, c2); g.fillStyle = f; g.fillRect(0, 0, W, H); };
  const barra = (x, y, w, h, frac, c = "#3dff6e") => { rect(x, y, w, h, "#111"); rect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, frac)), h - 4, c); borde(x, y, w, h, "#fff", 1); };

  // ---- Tramas (texturas de fondo), hechas una vez y repetidas ----
  const TRAMAS = new Map();
  function trama(tipo, c1, c2) {
    const clave = tipo + c1 + c2;
    if (TRAMAS.has(clave)) return TRAMAS.get(clave);
    const lado = { puntos: 8, gordos: 14, rayas: 12, cuadros: 16, papel: 14, cuadricula: 16, ruido: 64, ladrillo: 40, fibra: 48, olas: 24 }[tipo] || 16;
    const c = document.createElement("canvas"); c.width = lado; c.height = tipo === "ladrillo" ? 20 : lado;
    const x = c.getContext("2d");
    x.fillStyle = c1; x.fillRect(0, 0, c.width, c.height); x.fillStyle = c2; x.strokeStyle = c2;
    if (tipo === "puntos") { x.beginPath(); x.arc(2, 2, 1.4, 0, 7); x.arc(6, 6, 1.4, 0, 7); x.fill(); }
    else if (tipo === "gordos") { x.beginPath(); x.arc(3.5, 3.5, 3, 0, 7); x.arc(10.5, 10.5, 3, 0, 7); x.fill(); }
    else if (tipo === "rayas") { x.lineWidth = 3; x.beginPath(); x.moveTo(-2, 14); x.lineTo(14, -2); x.moveTo(-2, 2); x.lineTo(2, -2); x.moveTo(10, 14); x.lineTo(14, 10); x.stroke(); }
    else if (tipo === "cuadros") { x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); }
    else if (tipo === "papel") { x.fillRect(0, lado - 1, lado, 1); }
    else if (tipo === "cuadricula") { x.fillRect(0, 0, lado, 1); x.fillRect(0, 0, 1, lado); }
    else if (tipo === "ruido") { let s = 7; for (let i = 0; i < lado * lado; i++) { s = (s * 16807) % 2147483647; if (s % 100 < 18) x.fillRect(i % lado, Math.floor(i / lado), 1, 1); } }
    else if (tipo === "fibra") { let s = 3; for (let i = 0; i < 90; i++) { s = (s * 16807) % 2147483647; const px = s % lado, py = (s >> 7) % lado; x.globalAlpha = .35; x.fillRect(px, py, 2 + s % 5, 1); } }
    else if (tipo === "ladrillo") { x.fillRect(0, 9, 40, 2); x.fillRect(19, 0, 2, 9); x.fillRect(0, 11, 1, 9); x.fillRect(39, 11, 1, 9); }
    else if (tipo === "olas") { x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= lado; i++) x.lineTo(i, 12 + Math.sin(i / lado * Math.PI * 2) * 3); x.stroke(); }
    const p = g.createPattern(c, "repeat");
    TRAMAS.set(clave, p);
    return p;
  }
  function llenar(tipo, c1, c2, dx = 0, dy = 0, alfa = 1) {
    g.save(); g.globalAlpha = alfa; g.translate(dx % 64, dy % 64); g.fillStyle = trama(tipo, c1, c2); g.fillRect(-64, -64, W + 128, H + 128); g.restore();
  }

  // ---- Sprites: imágenes de la carpeta (con contorno) o dibujos hechos aquí ----
  const DIBUJOS = {
    "bolsa-basura": (x, y, t) => { bola(x, y + t * .1, t * .42, "#1d1f22"); poli([[x - t * .12, y - t * .28], [x + t * .12, y - t * .28], [x + t * .22, y - t * .5], [x - t * .22, y - t * .5]], "#1d1f22"); circ(x - t * .15, y, t * .08, "rgba(255,255,255,.3)"); },
    lata: (x, y, t) => { caja(x - t * .22, y - t * .36, t * .44, t * .72, "#b8b5ad"); rect(x - t * .2, y - t * .08, t * .4, t * .2, "#d8231b"); },
    // la rata low-poly del sitio es una tira de 3 cuadros (quieta y las patas a cada lado): camina
    "ratita-patas": (x, y, t, giro = 0) => { const i = img("ratita-patas"); if (!i.complete || !i.naturalWidth) return circ(x, y, t / 4, "#ff372f"); const k = [0, 1, 0, 2][Math.floor(reloj / 6) % 4]; g.save(); g.translate(x, y); if (giro) g.rotate(giro); t *= 1.4; g.drawImage(i, k * 168, 0, 168, 48, -t / 2, -t * 48 / 168 / 2, t, t * 48 / 168); g.restore(); },
    paloma: (x, y, t) => { bola(x, y, t * .3, "#9e9e9e"); bola(x + t * .28, y - t * .18, t * .16, "#bdbdbd"); rect(x + t * .4, y - t * .2, t * .14, t * .06, "#ff9800"); poli([[x - t * .1, y], [x - t * .5, y - t * .3 * Math.sin(reloj / 4)], [x - t * .3, y + t * .1]], "#757575"); }
  };
  function spr(nombre, x, y, tam = 32, giro = 0, contorno = true) {
    if (DIBUJOS[nombre]) return DIBUJOS[nombre](x, y, tam, giro);
    const i = img(nombre);
    if (!i.complete || !i.naturalWidth) { circ(x, y, tam / 3, "#ff5ec4"); return; }
    const o = contorno ? contorneada(i) : { c: i, a: 0 }, esc = tam / Math.max(i.naturalWidth, i.naturalHeight);
    g.save(); g.translate(x, y); if (giro) g.rotate(giro);
    g.drawImage(o.c, -(i.naturalWidth / 2 + o.a) * esc, -(i.naturalHeight / 2 + o.a) * esc, o.c.width * esc, o.c.height * esc);
    g.restore();
  }
  // una ventanita de los 2000: barra azul, ✕ y el cuerpo gris (devuelve dónde está la ✕)
  const ventana = (x, y, w, h, titulo = "", cerrarRojo = true, lx = 14) => {
    rect(x, y, w, h, "#d4d0c8"); borde(x, y, w, h, "#000", 1); rect(x + 1, y + 1, w - 2, 1, "#fff"); rect(x + 1, y + 1, 1, h - 2, "#fff");
    const b = g.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, "#0a246a"); b.addColorStop(1, "#a6caf0");
    g.fillStyle = b; g.fillRect(x + 3, y + 3, w - 6, lx);
    pixel(titulo, x + 6, y + 3 + lx / 2 + 1, 8, "#fff", "left");
    const bx = x + w - lx - 4, by = y + 4;
    rect(bx, by, lx - 2, lx - 2, cerrarRojo ? "#e2462a" : "#d4d0c8"); borde(bx, by, lx - 2, lx - 2, "#000", 1); linea(bx + 3, by + 3, bx + lx - 5, by + lx - 5, "#fff", 2); linea(bx + lx - 5, by + 3, bx + 3, by + lx - 5, "#fff", 2);
    return { x: bx - 2, y: by - 2, w: lx + 2, h: lx + 2 };
  };
  const botonWin = (x, y, w, h, s, activo = false) => { rect(x, y, w, h, activo ? "#bfbab0" : "#d4d0c8"); rect(x, y, w, 1, "#fff"); rect(x, y, 1, h, "#fff"); rect(x, y + h - 1, w, 1, "#404040"); rect(x + w - 1, y, 1, h, "#404040"); pixel(s, x + w / 2, y + h / 2 + 1, 8, "#000"); };

  // ---- Caras (las reacciones son la mitad de MINDWAVE) ----
  function cara(x, y, r, gesto = "normal", piel = "#ffe14a") {
    bola(x, y, r, piel, Math.max(2, r / 8));
    const o = r * .36, ojo = Math.max(1.5, r * .12), boca = (a, b, abajo) => { g.strokeStyle = "#000"; g.lineWidth = Math.max(2, r / 9); g.beginPath(); g.arc(x, y + r * (abajo ? .55 : .1), r * .42, a, b); g.stroke(); };
    if (gesto === "feliz") { g.strokeStyle = "#000"; g.lineWidth = Math.max(2, r / 9); g.beginPath(); g.arc(x - o, y - r * .1, ojo * 1.4, Math.PI, 0); g.moveTo(x + o + ojo * 1.4, y - r * .1); g.arc(x + o, y - r * .1, ojo * 1.4, 0, Math.PI, true); g.stroke(); circ(x, y + r * .3, r * .36, "#000"); circ(x, y + r * .42, r * .2, "#ff5e7a"); }
    else if (gesto === "triste") { circ(x - o, y - r * .12, ojo, "#000"); circ(x + o, y - r * .12, ojo, "#000"); boca(Math.PI * 1.15, Math.PI * 1.85, true); circ(x - o, y + r * .2, ojo * .9, "#35b6ff"); }
    else if (gesto === "susto") { bola(x - o, y - r * .15, ojo * 2, "#fff", 1.5); bola(x + o, y - r * .15, ojo * 2, "#fff", 1.5); circ(x - o, y - r * .15, ojo * .8, "#000"); circ(x + o, y - r * .15, ojo * .8, "#000"); elipse(x, y + r * .45, r * .2, r * .26, "#000"); }
    else if (gesto === "muerto") { for (const s of [-1, 1]) { linea(x + s * o - ojo * 1.4, y - r * .3, x + s * o + ojo * 1.4, y, "#000", Math.max(2, r / 9)); linea(x + s * o + ojo * 1.4, y - r * .3, x + s * o - ojo * 1.4, y, "#000", Math.max(2, r / 9)); } g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(x - r * .4 + k * r * .1, y + r * .45 + (k % 2 ? 3 : -2)); g.stroke(); }
    else if (gesto === "enojo") { circ(x - o, y - r * .05, ojo, "#000"); circ(x + o, y - r * .05, ojo, "#000"); linea(x - o - ojo * 2, y - r * .38, x - o + ojo * 1.5, y - r * .2, "#000", Math.max(2, r / 8)); linea(x + o + ojo * 2, y - r * .38, x + o - ojo * 1.5, y - r * .2, "#000", Math.max(2, r / 8)); boca(Math.PI * 1.2, Math.PI * 1.8, true); }
    else if (gesto === "duerme") { linea(x - o - ojo, y - r * .1, x - o + ojo, y - r * .1, "#000", 2); linea(x + o - ojo, y - r * .1, x + o + ojo, y - r * .1, "#000", 2); circ(x, y + r * .4, r * .1, "#000"); }
    else { circ(x - o, y - r * .12, ojo, "#000"); circ(x + o, y - r * .12, ojo, "#000"); boca(Math.PI * .15, Math.PI * .85); }
  }

  // ---- Efectos para las conclusiones (p va de 0 a 1 durante los 2 pulsos del final) ----
  const estrella = (x, y, r, c, giro = 0) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = giro + k * Math.PI / 4, rr = k % 2 ? r * .4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1.5; g.stroke(); };
  function chispas(x, y, p, c = "#ffe14a", n = 10, r = 44) { const s = salida(p); for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n + .3; estrella(x + Math.cos(a) * r * s, y + Math.sin(a) * r * s, 6 * (1 - p) + 1, k % 2 ? c : "#fff", p * 4); } }
  function boom(x, y, p, t = 1) {  // la explosión de la carpeta del colectivo (Deltarune), con escombros
    for (let k = 0; k < 8; k++) { const a = k * .8 + 1, d = salida(p) * 60 * t; rect(x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 3 + p * p * 30, 6 * t, 6 * t, k % 2 ? "#333" : "#ff8a00"); }
    if (TIRA.complete && TIRA.naturalWidth) { const k = Math.min(16, Math.floor(p * 17)); if (k < 16) g.drawImage(TIRA, k * 79, 0, 79, 119, x - 40 * t, y - 72 * t, 79 * t, 119 * t); }
    else circ(x, y, 30 * t * (1 - p), "#ff8a00");
  }
  function humo(x, y, p, c = "#777") { for (let k = 0; k < 4; k++) { const q = (p + k * .2) % 1; g.globalAlpha = Math.max(0, 1 - q); bola(x + Math.sin(k * 2) * 10 * q, y - q * 40, 6 + q * 14, c, 1.5); } g.globalAlpha = 1; }
  function confeti(p, n = 36) { const cs = ["#ff3b30", "#ffe14a", "#3dff6e", "#35b6ff", "#ff4fd8", "#fff"]; for (let k = 0; k < n; k++) { const x = (k * 97) % W, y = -10 + ((p * 1.3 + (k * 37 % 100) / 100) % 1.3) * (H + 20); g.save(); g.translate(x + Math.sin(p * 9 + k) * 8, y); g.rotate(p * 8 + k); rect(-3, -2, 6, 4, cs[k % cs.length]); g.restore(); } }
  function nota(x, y, t = 10, c = "#fff") { bola(x, y, t * .35, c, 1.5); rect(x + t * .3, y - t, 2, t, "#000"); rect(x + t * .3, y - t, t * .5, 2, "#000"); }
  function notas(x, y, p, c = "#fff") { for (let k = 0; k < 3; k++) { const q = (p * 1.5 + k * .33) % 1; g.globalAlpha = 1 - q; nota(x + (k - 1) * 18 + Math.sin(q * 8) * 6, y - q * 50, 11, c); } g.globalAlpha = 1; }
  function mareo(x, y, p, r = 16) { for (let k = 0; k < 3; k++) { const a = p * 10 + k * 2.1; estrella(x + Math.cos(a) * r, y + Math.sin(a) * r * .4, 5, "#ffe14a"); } }
  function pulgar(x, y, p, c = "#ffd6a8") {  // la mano con el pulgar arriba de MINDWAVE
    const s = rebote(Math.min(1, p * 2.5)); g.save(); g.translate(x, y + (1 - s) * 80); g.scale(s, s);
    caja(-14, -6, 28, 26, c, 2.5); caja(-8, -30, 12, 28, c, 2.5); for (let k = 0; k < 3; k++) linea(-12, 2 + k * 6, 10, 2 + k * 6, "#000", 1.5); g.restore();
  }
  function velocidad(x, y, p, dir = -1) { for (let k = 0; k < 6; k++) linea(x - 30 + k * 12, y + 20 + (k % 3) * 8 * -dir, x - 30 + k * 12, y + 20 + (k % 3) * 8 * -dir + 26 * -dir * (1 - p) + 8, "rgba(255,255,255,.8)", 2); }
  function grieta(x, y, p, c = "#000") { const n = 7; for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n + .4, l = salida(p) * 90; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * .5 + 6, y + Math.sin(a) * l * .5 - 4); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  function burbuja(x, y, s, p, c = "#fff", tinta = "#000") {  // globo de diálogo
    const t = rebote(Math.min(1, p * 3)); if (t <= 0) return; g.save(); g.translate(x, y); g.scale(t, t);
    const w = Math.max(40, ancho(s, 8) + 14); caja(-w / 2, -12, w, 22, c); poli([[-6, 10], [6, 10], [-10, 20]], c); rect(-5, 8, 10, 3, c); pixel(s, 0, 0, 8, tinta); g.restore();
  }
  const oscuro = c => { const [r, v, b] = c.length === 7 ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : [255, 255, 255]; return r * .3 + v * .59 + b * .11 < 90; };
  const golpe = (s, x, y, p, c = "#ffe14a") => { const t = rebote(Math.min(1, p * 3)), w = ancho(s, 18) / 2 + 8; x = Math.max(w, Math.min(W - w, x)); g.save(); g.translate(x, y); g.scale(t, t); g.rotate(-.12); cartel(s, 0, 0, 18, c, oscuro(c) ? "#fff" : "#000"); g.restore(); };  // «¡PLAF!», «¡PUM!»

  // ---- Filtro de mente: todo se trama (Bayer 4×4) a la paleta de la mente, como en MINDWAVE ----
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .5);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function lutDe(m) {
    if (m.lut) return m.lut;
    const pal = m.paleta.map(rgb), lut = new Uint8Array(32768);
    for (let r = 0; r < 32; r++) for (let v = 0; v < 32; v++) for (let b = 0; b < 32; b++) {
      let mejor = 0, menor = Infinity;
      pal.forEach(([pr, pv, pb], k) => { const d = 3 * (r * 8 + 4 - pr) ** 2 + 4 * (v * 8 + 4 - pv) ** 2 + 2 * (b * 8 + 4 - pb) ** 2; if (d < menor) { menor = d; mejor = k; } });
      lut[r << 10 | v << 5 | b] = mejor;
    }
    m.rgb = Uint8Array.from(pal.flat());
    return m.lut = lut;
  }
  function tramar(m) {
    if (!config.filtros || !m) return;
    const lut = lutDe(m), pal = m.rgb, s = m.dither || 44, im = g.getImageData(0, 0, W, H), d = im.data;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const t = BAYER[(y & 3) * 4 + (x & 3)] * s;
      let r = d[i] + t, v = d[i + 1] + t, b = d[i + 2] + t;
      r = r < 0 ? 0 : r > 255 ? 255 : r; v = v < 0 ? 0 : v > 255 ? 255 : v; b = b < 0 ? 0 : b > 255 ? 255 : b;
      const k = lut[(r >> 3) << 10 | (v >> 3) << 5 | (b >> 3)] * 3;
      d[i] = pal[k]; d[i + 1] = pal[k + 1]; d[i + 2] = pal[k + 2];
    }
    g.putImageData(im, 0, 0);
  }

  // ---- Las 6 mentes ----
  // escena(e): el interludio. e = { b (pulsos desde que empezó), pulso (0 a 1 dentro del pulso), puntos, vidas,
  // perdida (la vida que se acaba de perder, o -1), reaccion ("gana", "pierde" o null), r (0 a 1 en los 2
  // primeros pulsos) }. Cada una con su propia forma de mostrar el puntaje, las vidas y al anfitrión.
  const bop = e => quieto() ? 0 : -Math.abs(Math.sin(e.pulso * Math.PI)) * (e.reaccion === "gana" && e.r < 1 ? 14 : 4);
  const tiembla = e => e.reaccion === "pierde" && e.r < 1 && sacudir() ? Math.sin(reloj * 1.7) * 3 : 0;
  function vidasEn(e, x, y, paso, viva, tam = 24) {
    for (let i = 0; i < 4; i++) {
      const cx = x + i * paso;
      if (i < e.vidas) viva(cx, y, tam, i);
      else if (i === e.perdida && e.r < 1) { viva(cx + (sacudir() ? Math.sin(reloj) * 2 : 0), y, tam * (1 - e.r * .5), i); boom(cx, y + 10, e.r, .45); }
      else { g.globalAlpha = .55; viva(cx, y, tam * .7, i); g.globalAlpha = 1; linea(cx - 8, y - 8, cx + 8, y + 8, "#ff3b30", 3); linea(cx + 8, y - 8, cx - 8, y + 8, "#ff3b30", 3); }
    }
  }
  function reaccionTexto(e, x, y, c = "#fff") {
    if (!e.reaccion || e.r >= 1) return;
    golpe(e.reaccion === "gana" ? "¡BIEN!" : "¡NOOO!", x, y, e.r, e.reaccion === "gana" ? "#3dff6e" : "#ff8a80");
  }
  const semilla = n => { let s = n * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };

  const MENTES = [
    { id: "bmos", nombre: "BM//OS", lema: "EL ESCRITORIO DE LOS 2000", acento: "#ffff00", tinta: "#000", transicion: "ventana", dither: 36,
      paleta: ["#000000", "#800000", "#008000", "#808000", "#000080", "#800080", "#008080", "#c0c0c0", "#808080", "#ff0000", "#00ff00", "#ffff00", "#0000ff", "#ff00ff", "#00ffff", "#ffffff"],
      vida: "win-computador",
      musica: { raiz: 261.6, onda: "square", lead: "square", bombo: "x...x...x...x...", caja: "....x.......x...", plato: "..x...x...x...x.", bajo: [0, 0, 5, 5, 7, 7, 4, 4],
        melodia: [12, null, 16, null, 19, null, 16, null, 21, null, 19, null, 16, null, 14, null, 12, null, 16, null, 19, null, 24, null, 21, 19, 16, 14, 12, null, null, null] },
      escena(e) {
        rect(0, 0, W, H, "#008080"); llenar("puntos", "#008080", "#006b6b");
        ["win-computador", "win-carpeta", "win-documentos", "win-cd"].forEach((n, k) => { spr(n, 22, 26 + k * 46, 24); pixel(["MI PC", "BASURA", "FANZINE", "66.6"][k], 22, 44 + k * 46, 8, "#fff"); });
        ventana(54, 24, 148, 118, "ronda.exe", false); rect(60, 44, 136, 92, "#000");
        g.save(); g.beginPath(); g.rect(60, 44, 136, 92); g.clip(); texto(String(e.puntos).padStart(2, "0"), 128, 92, 58, "#00ff00", "center", null, "'BM Letrero', monospace"); g.restore();
        // el anfitrión: un monitor con cara
        const y = 110 + bop(e), x = 258 + tiembla(e), pierde = e.reaccion === "pierde" && e.r < 1, gana = e.reaccion === "gana" && e.r < 1;
        caja(x - 44, y - 46, 88, 74, "#d4d0c8", 2.5); rect(x - 36, y - 38, 72, 52, pierde ? "#0000aa" : "#008080"); borde(x - 36, y - 38, 72, 52, "#000", 2); caja(x - 14, y + 28, 28, 10, "#a8a49c"); caja(x - 30, y + 38, 60, 8, "#d4d0c8");
        if (pierde) { pixel(":(", x, y - 22, 16, "#fff"); pixel("ERROR", x, y - 2, 8, "#fff"); }
        else { const ojo = gana ? 2 : 6; rect(x - 18, y - 24, 8, ojo, "#fff"); rect(x + 10, y - 24, 8, ojo, "#fff"); if (gana) { rect(x - 14, y - 6, 28, 4, "#fff"); rect(x - 18, y - 10, 4, 4, "#fff"); rect(x + 14, y - 10, 4, 4, "#fff"); } else rect(x - 10, y - 4, 20, 3, "#fff"); }
        if (gana) chispas(x, y - 12, e.r, "#ffff00");
        reaccionTexto(e, x, y + 62);
        rect(0, 222, W, 18, "#d4d0c8"); rect(0, 222, W, 1, "#fff"); botonWin(2, 224, 48, 14, "INICIO");
        vidasEn(e, 212, 231, 18, (cx, cy, t) => spr("win-computador", cx, cy, t * .6));
        pixel("6:66", 302, 231, 8, "#000");
      } },
    { id: "waren", nombre: "WARÉN FM", lema: "LA RADIO 66.6", acento: "#ff4fd8", tinta: "#fff", transicion: "circulo", dither: 40,
      paleta: ["#0c0018", "#2a0b52", "#6a2cff", "#ff4fd8", "#35f2ff", "#ffe14a", "#ffffff", "#000000"],
      vida: "win-cd",
      musica: { raiz: 220, onda: "sawtooth", lead: "sawtooth", doble: true, bombo: "x.......x.......", caja: "....x.......x...", plato: "x.x.x.x.x.x.x.x.", bajo: [0, 0, 0, 0, -4, -4, -2, -2],
        melodia: [12, 15, 19, 24, 19, 15, 12, 15, 12, 15, 19, 24, 27, 24, 19, 15, 8, 12, 15, 20, 15, 12, 8, 12, 10, 14, 17, 22, 17, 14, 10, null] },
      escena(e) {
        fondo("#0c0018", "#5a0f5a");
        const sol = g.createLinearGradient(0, 40, 0, 150); sol.addColorStop(0, "#ffe14a"); sol.addColorStop(1, "#ff4fd8");
        g.fillStyle = sol; g.beginPath(); g.arc(160, 140, 74, Math.PI, 0); g.fill(); for (let k = 0; k < 6; k++) rect(80, 96 + k * 8, 160, 2 + k, "#3a0b4a");
        rect(0, 140, W, 100, "#0c0018"); const f = quieto() ? 0 : (reloj / compasActual()) % 1;
        for (let k = 0; k < 9; k++) { const y = 140 + Math.pow((k + f) / 9, 2) * 100; linea(0, y, W, y, "#ff4fd8", 1); }
        for (let k = -8; k <= 8; k++) linea(160 + k * 10, 140, 160 + k * 70, 240, "#ff4fd8", 1);
        caja(16, 24, 130, 70, "#111", 3); rect(22, 30, 118, 58, "#06101a"); texto(String(e.puntos).padStart(2, "0"), 81, 60, 46, "#35f2ff", "center", null, "'BM Segmentos', monospace"); pixel("66.6 FM", 81, 84, 8, "#ff4fd8");
        const s = 1 + (quieto() ? 0 : Math.max(0, 1 - e.pulso * 3) * .12);
        g.save(); g.translate(246 + tiembla(e), 78 + bop(e)); g.scale(s, s); if (e.reaccion === "pierde" && e.r < 1) g.globalAlpha = .4; spr("assets/marcas/waren-blanco.webp", 0, 0, 86); g.restore();
        if (e.reaccion === "gana" && e.r < 1) notas(246, 60, e.r, "#35f2ff");
        if (e.reaccion === "pierde" && e.r < 1) for (let k = 0; k < 40; k++) rect(196 + Math.random() * 100, 36 + Math.random() * 90, 3, 2, "#fff");
        for (let k = 0; k < 16; k++) { const h = 8 + Math.abs(Math.sin(k * 1.7 + reloj / 9)) * 26 * (1 - e.pulso * .6); rect(16 + k * 18, 222 - h, 12, h, k % 2 ? "#35f2ff" : "#ff4fd8"); }
        reaccionTexto(e, 246, 138);
        vidasEn(e, 172, 22, 20, (cx, cy, t) => spr("win-cd", cx, cy, t * .8, quieto() ? 0 : reloj / 20));
      } },
    { id: "tocatas", nombre: "TOCATAS", lema: "LA ESCENA EN VIVO", acento: "#ff3b30", tinta: "#fff", transicion: "papel", dither: 46,
      paleta: ["#1a1410", "#f1e6d0", "#b98a55", "#7a4e22", "#ff3b30", "#2e5bd6", "#ffe14a", "#3db36e"],
      vida: "icono-sonrisa",
      musica: { raiz: 164.8, onda: "sawtooth", lead: "sawtooth", acordes: true, bombo: "x...x...x...x...", caja: "..x...x...x...x.", plato: "xxxxxxxxxxxxxxxx", bajo: [0, 0, 5, 5, 7, 7, 5, 3],
        melodia: [12, null, 12, null, 15, null, 12, null, 17, null, 15, null, 12, null, 10, null, 12, null, 12, null, 15, null, 17, null, 19, null, 17, null, 15, 12, null, null] },
      escena(e) {
        rect(0, 0, W, H, "#b98a55"); llenar("fibra", "#b98a55", "#7a4e22");
        const r = semilla(4); for (let k = 0; k < 5; k++) { const x = r() * 260 + 30, y = r() * 120 + 20, a = r() - .5; g.save(); g.translate(x, y); g.rotate(a * .4); caja(-34, -24, 68, 48, ["#f1e6d0", "#ffe14a", "#f1e6d0", "#2e5bd6", "#f1e6d0"][k]); pixel(["TOCATA", "SÁBADO", "SIN FACHOS", "PUNK", "DIY"][k], 0, -6, 8, "#1a1410"); pixel("APORTE", 0, 8, 8, "#ff3b30"); rect(-10, -30, 20, 9, "rgba(255,255,220,.75)"); g.restore(); }
        String(e.puntos).padStart(2, "0").split("").forEach((d, k) => { const x = 62 + k * 62, y = 100 + (quieto() ? 0 : Math.sin(reloj / 10 + k) * 3); g.save(); g.translate(x, y); g.rotate(k ? .1 : -.12); caja(-28, -38, 56, 76, k ? "#ffe14a" : "#f1e6d0", 2.5); texto(d, 0, 2, 60, k ? "#ff3b30" : "#1a1410", "center", null, k ? "'BM Esten', sans-serif" : "'BM Maquina', monospace"); rect(-12, -44, 24, 10, "rgba(255,255,220,.8)"); g.restore(); });
        spr("caritas", 246 + tiembla(e), 96 + bop(e), 92, e.reaccion === "pierde" && e.r < 1 ? .3 : 0);
        if (e.reaccion === "gana" && e.r < 1) confeti(e.r, 24);
        for (let k = 0; k < 12; k++) { const salto = quieto() ? 0 : ((k + Math.floor(reloj / compasActual())) % 2) * 6; bola(14 + k * 27, 214 - salto, 13, "#1a1410", 1); rect(4 + k * 27, 222 - salto, 20, 30, "#1a1410"); if (k % 3 === 0) linea(14 + k * 27 + 6, 206 - salto, 24 + k * 27, 186 - salto, "#1a1410", 5); }
        reaccionTexto(e, 246, 150);
        vidasEn(e, 172, 22, 22, (cx, cy, t) => spr("icono-sonrisa", cx, cy, t));
      } },
    { id: "noctan", nombre: "NOCTANASIA", lema: "RATAS, BASURA Y PUNK", acento: "#3dff6e", tinta: "#000", transicion: "nube", dither: 52,
      paleta: ["#0b0606", "#5a0a06", "#e3241b", "#ff8a80", "#3dff6e", "#f1f0e9", "#7a7470"],
      vida: "ratita-patas",
      musica: { raiz: 146.8, onda: "sawtooth", lead: "square", bombo: "x.x...x.x.x...x.", caja: "....x.......x...", plato: "x.x.x.x.x.x.x.x.", bajo: [0, 0, 1, 1, 0, 0, -2, -1],
        melodia: [12, null, 13, null, 18, null, null, 12, 12, null, 13, null, 10, null, null, null, 12, null, 13, null, 18, null, 19, null, 18, 13, 12, null, 7, null, null, null] },
      escena(e) {
        rect(0, 0, W, H, "#a3120a"); llenar("ruido", "#a3120a", "#5a0a06");
        const r = semilla(Math.floor(reloj / 8)); g.strokeStyle = "#0b0606"; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - .5) * 60; y += (r() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
        for (let k = 0; k < 9; k++) spr("bolsa-basura", 18 + k * 36, 222 - (k % 2) * 8, 40);
        texto(String(e.puntos).padStart(2, "0"), 104, 106, 92, "#3dff6e", "center", "#0b0606", "'BM Chorreo', sans-serif");
        const gana = e.reaccion === "gana" && e.r < 1;
        spr("assets/decoracion/sticker-rata-roja.webp", 244 + tiembla(e), 96 + bop(e), 104, quieto() ? 0 : Math.sin(reloj / 8) * .08 + (gana ? Math.sin(e.r * 20) * .2 : 0));
        if (e.reaccion === "pierde" && e.r < 1) { mareo(244, 50, e.r, 24); }
        if (gana) chispas(244, 96, e.r, "#3dff6e", 12, 60);
        reaccionTexto(e, 244, 160);
        vidasEn(e, 30, 22, 40, (cx, cy, t) => spr("ratita-patas", cx, cy, t * 1.6));
      } },
    { id: "laucha", nombre: "LAUCHA", lema: "FOTOCOPIAS Y FANZINES", acento: "#e3241b", tinta: "#fff", transicion: "luz", dither: 90,
      paleta: ["#111111", "#f1f0e9", "#e3241b"],
      vida: "win-documentos",
      musica: { raiz: 196, onda: "triangle", lead: "triangle", polvo: true, bombo: "x......x..x.....", caja: "....x.......x...", plato: "x.x.x.x.x.x.x.x.", bajo: [0, 0, 3, 3, 5, 5, 3, -2],
        melodia: [12, null, null, 15, null, null, 17, null, 19, null, null, 17, null, 15, null, null, 12, null, null, 10, null, null, 12, null, 15, null, 12, null, null, null, null, null] },
      escena(e) {
        rect(0, 0, W, H, "#f1f0e9"); llenar("ruido", "#f1f0e9", "#111", 0, 0, .5);
        rect(0, 0, W, 10, "#111"); rect(0, H - 10, W, 10, "#111"); rect(0, 0, 8, H, "#111"); llenar("ruido", "rgba(0,0,0,0)", "#111", reloj, 0, .3);
        const r = semilla(Math.floor(reloj / 8)); for (let k = 0; k < 5; k++) estrella(30 + r() * 260, 30 + r() * 180, 6 + r() * 6, "#f1f0e9", r() * 6);
        texto(String(e.puntos).padStart(2, "0"), 100, 112, 96, "#111", "center", null, "'BM Maquina', monospace");
        rect(40, 160, 120, 3, "#111");
        const w = quieto() ? 0 : (r() - .5) * 2;
        g.save(); g.translate(240 + w + tiembla(e), 90 + bop(e)); g.rotate(-.06 + w * .02); spr("assets/marcas/laucha-negro.webp", 0, 0, 110, 0, false); g.restore();
        g.save(); g.translate(236, 168); g.rotate(-.18); borde(-62, -14, 124, 28, "#e3241b", 3); pixel("PRUEBA DE IMPRENTA", 0, 1, 8, "#e3241b"); g.restore();
        if (e.reaccion === "pierde" && e.r < 1) { g.strokeStyle = "#111"; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 30; k++) g.lineTo(200 + r() * 90, 40 + r() * 100); g.stroke(); }
        if (e.reaccion === "gana" && e.r < 1) chispas(240, 90, e.r, "#e3241b");
        reaccionTexto(e, 240, 206);
        vidasEn(e, 28, 26, 26, (cx, cy) => { caja(cx - 8, cy - 11, 16, 22, "#f1f0e9", 1.5); for (let k = 0; k < 3; k++) rect(cx - 5, cy - 6 + k * 5, 10, 1.5, "#111"); });
      } },
    { id: "abisal", nombre: "ABISAL", lema: "LO MÁS HONDO DEL MAR", acento: "#3fd6c9", tinta: "#020b12", transicion: "sonar", dither: 40,
      paleta: ["#020b12", "#06303a", "#0b6b78", "#3fd6c9", "#c9fff7", "#ffd21f", "#ff6b4a"],
      vida: "pez",
      musica: { raiz: 130.8, onda: "sine", lead: "sine", eco: true, bombo: "x.......x.......", caja: "............x...", plato: "......x.......x.", bajo: [0, 0, 0, 0, 2, 2, 4, 4],
        melodia: [24, null, null, null, 30, null, null, null, 28, null, null, null, 34, null, null, null, 24, null, null, 26, null, null, 28, null, 30, null, null, null, null, null, null, null] },
      escena(e) {
        fondo("#0b6b78", "#020b12");
        g.globalAlpha = .1; for (let k = 0; k < 5; k++) poli([[40 + k * 70, 0], [70 + k * 70, 0], [20 + k * 80, H], [-20 + k * 80, H]], "#c9fff7", null); g.globalAlpha = 1;
        const hx = 244, hy = 104 + bop(e);
        for (let k = 0; k < 3; k++) { const q = ((e.pulso + k / 3) % 1); g.globalAlpha = 1 - q; circ(hx, hy, 20 + q * 90, "#3fd6c9", 2); } g.globalAlpha = 1;
        for (let k = 0; k < 14; k++) { const y = (H + 20) - ((reloj * (.4 + (k % 4) * .2) + k * 40) % (H + 40)); circ((k * 53) % W, y, 2 + k % 3, "#c9fff7", 1); }
        poli([[0, 214], [60, 200], [120, 216], [200, 198], [260, 212], [320, 202], [320, 240], [0, 240]], "#020b12", null);
        texto(String(e.puntos).padStart(2, "0"), 96, 106, 82, "#3fd6c9", "center", "#020b12", "'BM Glitch', sans-serif");
        const pierde = e.reaccion === "pierde" && e.r < 1;
        g.save(); if (pierde) g.globalAlpha = .5; spr("pez", hx + tiembla(e) + (quieto() ? 0 : Math.sin(reloj / 14) * 6), hy, 96, pierde ? Math.PI : -.1); g.restore();
        circ(hx + 52, hy - 30, 6 + (quieto() ? 0 : Math.sin(reloj / 5) * 2), "#ffd21f"); linea(hx + 30, hy - 14, hx + 52, hy - 30, "#c9fff7", 1.5);
        if (e.reaccion === "gana" && e.r < 1) chispas(hx, hy, e.r, "#ffd21f");
        reaccionTexto(e, hx, 170);
        vidasEn(e, 26, 24, 30, (cx, cy, t) => spr("pez", cx, cy, t));
      } }
  ];
  const MENTE = Object.fromEntries(MENTES.map(m => [m.id, m]));
  let compasActual = () => 3600 / 110;  // la cambia la partida (cuadros por pulso)

  // El letrero entre microjuegos («¡MÁS RÁPIDO!», «¡¡JEFE!!»…), con la forma de cada mente
  function letrero(m, aviso, p) {
    const t = rebote(Math.min(1, p * 2)), sub = aviso.sub || "";
    g.save(); g.translate(160, 116); g.scale(t, t); g.rotate(-.05);
    if (m.id === "bmos") { ventana(-120, -50, 240, 100, "aviso.exe", false); spr("win-alerta", -86, 6, 34); cartel(aviso.titulo, 18, -2, ajustar(aviso.titulo, 160, 20), "#fff"); if (sub) pixel(sub, 18, 24, 8, "#000"); }
    else if (m.id === "waren") { g.shadowColor = "#ff4fd8"; g.shadowBlur = 14; borde(-124, -44, 248, 88, "#ff4fd8", 4); g.shadowBlur = 0; rect(-118, -38, 236, 76, "rgba(12,0,24,.85)"); cartel(aviso.titulo, 0, -4, ajustar(aviso.titulo, 210, 22), "#35f2ff", "#2a0b52"); if (sub) pixel(sub, 0, 24, 8, "#ff4fd8"); }
    else if (m.id === "tocatas") { caja(-120, -50, 240, 100, "#ffe14a", 3); rect(-40, -58, 80, 14, "rgba(255,255,220,.85)"); cartel(aviso.titulo, 0, -6, ajustar(aviso.titulo, 210, 22), "#ff3b30", "#1a1410"); if (sub) pixel(sub, 0, 24, 8, "#1a1410"); }
    else if (m.id === "noctan") { g.rotate(-.08); poli([[-140, -26], [130, -34], [140, 26], [-132, 34]], "#0b0606", null); texto(aviso.titulo, 0, -4, ajustar(aviso.titulo, 240, 34, "'BM Chorreo', sans-serif"), "#3dff6e", "center", "#0b0606", "'BM Chorreo', sans-serif"); if (sub) cartel(sub, 0, 30, 8, "#fff"); }
    else if (m.id === "laucha") { caja(-116, -48, 232, 96, "#f1f0e9", 3); borde(-108, -40, 216, 80, "#e3241b", 3); texto(aviso.titulo, 0, -4, ajustar(aviso.titulo, 190, 22, "'BM Maquina', monospace"), "#e3241b", "center", null, "'BM Maquina', monospace"); if (sub) pixel(sub, 0, 24, 8, "#111"); }
    else { bola(0, 0, 62, "#06303a", 3); circ(0, 0, 44, "#3fd6c9", 1); circ(0, 0, 24, "#3fd6c9", 1); cartel(aviso.titulo, 0, -4, ajustar(aviso.titulo, 200, 20), "#ffd21f", "#020b12"); if (sub) pixel(sub, 0, 22, 8, "#c9fff7"); }
    g.restore();
  }
  // Las transiciones: la forma con que se abre la escena siguiente
  function mascara(tipo, p) {
    const q = salida(p); g.beginPath();
    if (tipo === "ventana") { const w = W * q, h = H * q; g.rect(160 - w / 2, 120 - h / 2, w, h); }
    else if (tipo === "papel") { const x = q * (W + 60) - 30; g.moveTo(-10, -10); for (let y = -10; y <= H + 10; y += 12) g.lineTo(x + ((y / 12) % 2 ? 14 : -10), y); g.lineTo(-10, H + 10); }
    else if (tipo === "nube") { const r = q * 230; for (let k = 0; k <= 24; k++) { const a = k * Math.PI / 12, rr = r + (k % 2 ? 14 : 0) * q; g.lineTo(160 + Math.cos(a) * rr, 120 + Math.sin(a) * rr); } }
    else if (tipo === "luz") g.rect(0, 0, W, H * q);
    else g.arc(160, 120, Math.max(1, q * 210), 0, Math.PI * 2);
    g.closePath();
  }
  function bordeMascara(tipo, p, c) { if (p >= 1) return; g.save(); mascara(tipo, p); g.strokeStyle = c; g.lineWidth = tipo === "luz" ? 0 : 6; if (tipo !== "luz") g.stroke(); else { rect(0, H * salida(p) - 6, W, 10, "#fff"); } g.restore(); }

  // ---- Microjuegos ----
  // Cada uno: [verbo, entrada ("toca", "teclas" o "ambos"), mente, crear(m)] y crear devuelve
  // { paso(), dibujar(), sobrevive? }. m: nivel (0, 1, 2), raton {x, y, abajo, clic, movido}, teclas {izq, der,
  // arr, aba, boton}, pulso (teclas apretadas en este cuadro), letra, t (0 a 1 del tiempo), tiempo (cuadros),
  // compas (cuadros por pulso), ganar(), perder(). Al terminar, m.fin ("gana" o "pierde") y m.post (0 a 1):
  // dibujar() sigue llamándose durante los 2 pulsos de la conclusión, y cada juego muestra la suya.
  // «sobrevive»: gana si se acaba el tiempo.
  const fin = m => ({ q: m.post || 0, gana: m.fin === "gana", pierde: m.fin === "pierde" });
  const flecha = (x, y, dir, c = "#ffe14a", t = 14) => { const a = { arr: -Math.PI / 2, aba: Math.PI / 2, izq: Math.PI, der: 0 }[dir]; g.save(); g.translate(x, y); g.rotate(a); poli([[t, 0], [0, -t * .8], [0, -t * .35], [-t, -t * .35], [-t, t * .35], [0, t * .35], [0, t * .8]], c); g.restore(); };
  const cursorWin = (x, y) => poli([[x, y], [x, y + 16], [x + 4, y + 12], [x + 7, y + 19], [x + 10, y + 18], [x + 7, y + 11], [x + 12, y + 11]], "#fff", "#000", 1.5);

  // BM//OS: el escritorio de los 2000
  const escritorio = () => { rect(0, 0, W, H, "#008080"); llenar("puntos", "#008080", "#007070"); };
  function papelera(x, y, llena, giro = 0, t = 1) {
    g.save(); g.translate(x, y); g.rotate(giro); g.scale(t, t);
    poli([[-16, -18], [16, -18], [12, 20], [-12, 20]], "#c0c0c0"); for (let k = -8; k <= 8; k += 8) linea(k, -14, k * .8, 17, "#808080", 1.5);
    if (llena) { bola(-6, -20, 6, "#fff", 1.5); bola(5, -22, 7, "#ffffcc", 1.5); bola(0, -26, 5, "#fff", 1.5); }
    caja(-19, -22, 38, 5, "#d4d0c8", 1.5); g.restore();
  }
  const galleta = (x, y, r) => { bola(x, y, r, "#c68642", 1.5); for (let k = 0; k < 4; k++) circ(x + Math.cos(k * 1.7) * r * .5, y + Math.sin(k * 1.7) * r * .5, Math.max(1, r * .16), "#3b2314"); };
  function jefeOficina(x, y, gesto) { caja(x - 14, y, 28, 52, "#2b2b3a"); poli([[x - 3, y + 2], [x + 3, y + 2], [x + 2, y + 30], [x, y + 34], [x - 2, y + 30]], "#c00000", "#000", 1); cara(x, y - 12, 14, gesto, "#f2c6a0"); rect(x - 14, y - 26, 28, 6, "#3a2a1a"); }

  const JUEGOS = [
    ["¡CIERRA!", "toca", "bmos", m => { let p = { x: entre(20, 170), y: entre(30, 120) }, saltos = m.nivel, x = null; return {
      paso() { if (m.raton.clic && x && dentro(m.raton, x)) { if (saltos-- > 0) p = { x: entre(20, 170), y: entre(30, 120) }; else m.ganar(); } },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        if (pierde) for (let k = 0; k <= Math.floor(q * 7); k++) { ventana(p.x + k * 14 - 40, p.y + k * 12 - 14, 130, 76, "virus(" + (k + 2) + ").exe"); spr("icono-biopeligro", p.x + k * 14 - 14, p.y + k * 12 + 34, 26); }
        const s = gana ? 1 - salida(q) : 1;
        if (s > .03 && !pierde) { g.save(); g.translate(p.x + 65, p.y + 38); g.scale(s, s); g.translate(-65, -38); const r = ventana(0, 0, 130, 76, "virus.exe", true, 18); if (!m.fin) x = { x: r.x + p.x, y: r.y + p.y, w: r.w, h: r.h }; spr("icono-biopeligro", 26, 48, 32); pixel("TU PC TIENE", 86, 40, 8, "#000"); pixel("1.337 VIRUS", 86, 54, 8, "#c00"); g.restore(); }
        if (gana) { chispas(p.x + 118, p.y + 12, q, "#ffff00"); golpe("¡CERRADO!", 160, 200, q, "#00ff00"); }
        if (!m.fin && saltos >= 0) pixel("CIERRA CON LA X ROJA", 160, 224, 8, "#fff");
      } }; }],
    ["¡DESCARGA!", "toca", "bmos", m => { let p = 0; return {
      paso() { if (m.raton.clic || m.pulso.boton) p += .07 - m.nivel * .012; p = Math.max(0, p - .002); if (p >= 1) m.ganar(); },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        if (gana) { const t = rebote(q * 2); spr("win-carpeta", 160, 104, 76 * t); pixel("basura.zip", 160, 148, 8, "#fff"); chispas(160, 104, q, "#ffff00", 12, 74); return; }
        const y = pierde && sacudir() ? Math.sin(reloj) * 2 : 0;
        ventana(30, 52 + y, 260, 130, "descargando basura.zip", false); spr("globo-web", 66, 102 + y, 36); spr("win-carpeta", 254, 102 + y, 36);
        if (!pierde) for (let k = 0; k < 3; k++) { const f = ((reloj / 40) * (1 + p * 3) + k / 3) % 1; spr("win-documentos", 84 + f * 152, 102 - Math.sin(f * Math.PI) * 26, 16); }
        rect(46, 140 + y, 228, 18, "#fff"); borde(46, 140 + y, 228, 18, "#808080", 1); for (let k = 0; k < Math.floor(Math.min(1, p) * 18); k++) rect(49 + k * 12.5, 143 + y, 10, 12, pierde ? "#ff0000" : "#000080");
        pixel(pierde ? "ERROR 666: BASURA CORRUPTA" : Math.floor(Math.min(1, p) * 100) + " % · CLIC CLIC CLIC", 160, 170 + y, 8, pierde ? "#c00" : "#000");
        if (pierde) spr("win-error", 160, 104, 40 + rebote(q * 2) * 20);
      } }; }],
    ["¡CAPTCHA!", "toca", "bmos", m => { const c = { x: entre(60, 190), y: entre(70, 150) }; return {
      paso() { c.x += Math.sin(m.tiempo / 9) * (.5 + m.nivel * .8); if (m.raton.clic) dentro(m.raton, { x: c.x - 4, y: c.y - 4, w: 26, h: 26 }) ? m.ganar() : m.perder(); },
      dibujar() { escritorio(); ventana(14, 20, 292, 196, "¿eres humanx?", false); rect(20, 40, 280, 170, "#fff"); const { q, gana, pierde } = fin(m);
        caja(c.x - 10, c.y - 12, 172, 42, "#f9f9f9", 1); rect(c.x, c.y, 18, 18, pierde ? "#ff0000" : "#fff"); borde(c.x, c.y, 18, 18, "#555", 2); pixel("NO SOY UNA RATA", c.x + 26, c.y + 9, 8, "#222", "left");
        if (gana) { g.strokeStyle = "#008000"; g.lineWidth = 4; g.beginPath(); g.moveTo(c.x + 2, c.y + 9); g.lineTo(c.x + 7, c.y + 15); const f = Math.min(1, q * 4); g.lineTo(c.x + 7 + f * 14, c.y + 15 - f * 20); g.stroke(); golpe("¡ERES HUMANX!", 160, 186, q, "#00ff00"); }
        if (pierde) { spr("ratita-patas", c.x + 9, c.y - 26 * salida(q * 2), 90); golpe("¡ERES UNA RATA!", 160, 186, q, "#ff0000"); }
      } }; }],
    ["¡BOTA!", "toca", "bmos", m => { const a = { x: 60, y: 120 }, p = { x: 250, y: 120 }; let agarrado = false; return {
      paso() { if (m.raton.clic && dist(m.raton, a) < 22) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) { a.x = m.raton.x; a.y = m.raton.y; } if (dist(a, p) < 24) m.ganar(); },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        papelera(p.x, p.y, gana, gana && q < .5 ? Math.sin(q * 30) * .15 : 0, 1.3); pixel("PAPELERA", p.x, p.y + 36, 8, "#fff");
        if (gana) { g.globalAlpha = Math.max(0, 1 - q * 2); spr("win-documentos", p.x, p.y - 10 + q * 20, 32 * (1 - q)); g.globalAlpha = 1; chispas(p.x, p.y - 20, q, "#ffff00"); golpe("¡A LA BASURA!", 160, 200, q, "#00ff00"); return; }
        const n = pierde ? 1 + Math.floor(q * 5) : 1;
        for (let k = 0; k < n; k++) { spr("win-documentos", a.x + k * 24, a.y + k * 10, 32); pixel(k ? "tarea(" + (k + 1) + ").doc" : "tarea.doc", a.x + k * 24, a.y + 24 + k * 10, 8, "#fff"); }
        if (!m.fin) { g.setLineDash([4, 4]); linea(a.x + 20, a.y, p.x - 26, p.y, "rgba(255,255,255,.4)", 1); g.setLineDash([]); pixel("ARRASTRA LA TAREA A LA PAPELERA", 160, 214, 8, "#fff"); }
      } }; }],
    ["¡RECHAZA!", "toca", "bmos", m => { const n = 4 + m.nivel * 3, botones = Array.from({ length: n }, (_, i) => ({ x: entre(20, 230), y: entre(64, 186), bueno: i === 0 })); return {
      paso() { if (m.raton.clic) { const b = [...botones].reverse().find(b => dentro(m.raton, { x: b.x, y: b.y, w: b.bueno ? 54 : 70, h: b.bueno ? 14 : 22 })); if (b) b.bueno ? m.ganar() : m.perder(); } },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        ventana(6, 6, 308, 214, "internet explorador", false); rect(12, 26, 296, 188, "#fff");
        g.save(); g.translate(0, gana ? salida(q) * 220 : 0); rect(12, 30, 296, 24, "#ffffcc"); pixel("¿ACEPTAS LAS COOKIES?", 160, 42, 8, "#000"); galleta(34, 42, 9); galleta(286, 42, 9);
        for (const b of botones) if (b.bueno) { rect(b.x, b.y, 54, 14, "#e8e8e8"); pixel("rechazar", b.x + 27, b.y + 7, 8, "#888"); } else { caja(b.x, b.y, 70, 22, "#008000", 1); pixel("ACEPTAR", b.x + 35, b.y + 11, 8, "#fff"); }
        g.restore();
        if (gana) { for (let k = 0; k < 8; k++) galleta(160 + Math.cos(k * .8) * q * 90, 110 + Math.sin(k * .8) * q * 60 + q * q * 50, 5); golpe("¡SIN COOKIES!", 160, 110, q, "#00ff00"); }
        if (pierde) for (let k = 0; k < Math.floor(q * 70); k++) galleta((k * 47) % 300 + 10, ((k * 31) % 190) + 26, 14);
      } }; }],
    ["¡VACÍA!", "toca", "bmos", m => { let paso = 0; return {
      paso() { if (!m.raton.clic) return; if (paso === 0 && dentro(m.raton, { x: 104, y: 150, w: 112, h: 26 })) paso = 1; else if (paso === 1 && dentro(m.raton, { x: 100, y: 160, w: 56, h: 22 })) m.ganar(); else if (paso === 1 && dentro(m.raton, { x: 164, y: 160, w: 56, h: 22 })) m.perder(); },
      dibujar() { escritorio(); const { q, gana } = fin(m);
        if (m.fin) { papelera(160, 104, !gana, sacudir() ? Math.sin(reloj) * .1 : 0, 1.8); for (let k = 0; k < 12; k++) { const a = k * .52, d = salida(q) * (gana ? 150 : 70); spr("win-documentos", 160 + Math.cos(a) * d, 92 + Math.sin(a) * d, 16, a + q * 4); } golpe(gana ? "¡VACÍA!" : "¡666 ARCHIVOS!", 160, 196, q, gana ? "#00ff00" : "#ff0000"); return; }
        if (!paso) { papelera(160, 96, true, 0, 1.8); botonWin(104, 150, 112, 26, "VACIAR PAPELERA"); }
        else { ventana(76, 96, 168, 96, "papelera"); spr("win-alerta", 100, 134, 26); pixel("¿BORRAR 666", 180, 126, 8, "#000"); pixel("ARCHIVOS?", 180, 140, 8, "#000"); botonWin(100, 160, 56, 22, "SÍ"); botonWin(164, 160, 56, 22, "NO"); }
      } }; }],
    ["¡APAGA EL PC!", "toca", "bmos", m => { let menu = false; return {
      paso() { if (!m.raton.clic) return; if (!menu && dentro(m.raton, { x: 0, y: 200, w: 64, h: 22 })) menu = true; else if (menu && dentro(m.raton, { x: 0, y: 166, w: 120, h: 30 })) m.ganar(); else if (menu) m.perder(); },
      dibujar() { const { q, gana, pierde } = fin(m);
        if (gana) { rect(0, 0, W, H, "#000"); const h = Math.max(2, H * (1 - salida(q * 1.6))), w = q > .62 ? W * (1 - salida((q - .62) * 2.6)) : W; rect(160 - w / 2, 120 - h / 2, w, h, "#c0ffff"); if (q > .85) pixel("Z z z", 200, 96, 8, "#fff"); return; }
        if (pierde) { rect(0, 0, W, H, "#0000aa"); cartel(":(", 40, 60, 40, "#fff", "#0000aa", "left"); pixel("TU PC TUVO UN PROBLEMA", 40, 110, 8, "#fff", "left"); pixel("Y NO SE VA A APAGAR NUNCA.", 40, 124, 8, "#fff", "left"); pixel(Math.floor(q * 100) + " % completado", 40, 150, 8, "#fff", "left"); return; }
        escritorio(); spr("win-computador", 40, 40, 28); pixel("MI PC", 40, 60, 8, "#fff");
        rect(0, 200, W, 22, "#d4d0c8"); rect(0, 200, W, 1, "#fff"); caja(2, 202, 60, 18, menu ? "#2e8b2e" : "#3dbb3d", 1); pixel("INICIO", 32, 211, 8, "#fff");
        if (menu) { rect(0, 94, 120, 106, "#d4d0c8"); borde(0, 94, 120, 106, "#000", 1); rect(0, 94, 16, 106, "#0a246a"); pixel("Programas", 22, 108, 8, "#000", "left"); pixel("Basura", 22, 126, 8, "#000", "left"); pixel("Ejecutar…", 22, 144, 8, "#000", "left"); rect(16, 166, 102, 30, "#0a246a"); spr("inicio-apagar", 30, 181, 18); pixel("APAGAR", 44, 181, 8, "#fff", "left"); }
        else if (Math.floor(reloj / 20) % 2) flecha(32, 184, "aba", "#ffff00", 10);
      } }; }],
    ["¡GUARDA!", "toca", "bmos", m => { const iconos = ["win-carpeta", "win-cd", "email", "win-computador", "win-llave", "escritorio-disco"].sort(() => Math.random() - .5), bueno = iconos.indexOf("escritorio-disco"); let elegido = -1; return {
      paso() { if (m.raton.clic) { const i = Math.floor((m.raton.x - 25) / 46); if (m.raton.y > 86 && m.raton.y < 154 && i >= 0 && i < 6) { elegido = i; i === bueno ? m.ganar() : m.perder(); } } },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        ventana(14, 40, 292, 144, "guardar como…", false); pixel("GUARDA EL FANZINE EN EL DISQUETE", 160, 70, 8, "#000");
        iconos.forEach((n, i) => { const sel = i === elegido; if (sel) rect(26 + i * 46, 92, 44, 56, gana ? "#000080" : "#ff0000"); spr(n, 48 + i * 46, 120, sel && m.fin ? 36 + rebote(q * 2) * 12 : 36); });
        if (gana) { barra(60, 160, 200, 14, q, "#000080"); golpe("¡GUARDADO!", 160, 208, q, "#00ff00"); }
        if (pierde) { for (let k = 0; k < 8; k++) spr("win-documentos", 160 + Math.cos(k) * q * 150, 120 + Math.sin(k * 1.3) * q * 90, 18, q * 6); golpe("¡SE PERDIÓ TODO!", 160, 208, q, "#ff0000"); }
      } }; }],
    ["¡COPIA!", "toca", "bmos", m => { let copiado = false; return {
      paso() { if (!m.raton.clic) return; if (!copiado && dentro(m.raton, { x: 30, y: 186, w: 110, h: 28 })) copiado = true; else if (copiado && dentro(m.raton, { x: 180, y: 186, w: 110, h: 28 })) m.ganar(); else if (dentro(m.raton, { x: 180, y: 186, w: 110, h: 28 })) m.perder(); },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        caja(30, 34, 110, 140, "#fff", 1); for (let k = 0; k < 7; k++) rect(40, 50 + k * 16, 90, 5, "#333");
        if (copiado && !m.fin) { g.setLineDash([5, 4]); g.lineDashOffset = -reloj / 2; borde(26, 30, 118, 148, "#000", 2); g.setLineDash([]); }
        g.save(); if (gana) { g.translate(salida(Math.max(0, q - .5) * 2) * 200, -salida(Math.max(0, q - .5) * 2) * 160); }
        caja(180, 34, 110, 140, "#fff", 1); const n = gana ? Math.min(7, Math.floor(q * 16)) : 0; for (let k = 0; k < n; k++) rect(190, 50 + k * 16, 90, 5, "#333"); g.restore();
        if (pierde) { linea(196, 60, 274, 150, "#ff0000", 6); linea(274, 60, 196, 150, "#ff0000", 6); golpe("¡NADA QUE PEGAR!", 160, 104, q, "#ff0000"); }
        botonWin(30, 186, 110, 28, "1. COPIAR", copiado); botonWin(180, 186, 110, 28, "2. PEGAR");
      } }; }],
    ["¡HUYE DEL SPAM!", "toca", "bmos", m => { const correos = []; return { sobrevive: true,
      paso() { if (m.tiempo % Math.max(8, 20 - m.nivel * 5) === 0) { const a = entre(0, 6.28); correos.push({ x: 160 + Math.cos(a) * 200, y: 120 + Math.sin(a) * 160 }); } for (const c of correos) { const a = Math.atan2(m.raton.y - c.y, m.raton.x - c.x); c.x += Math.cos(a) * 1.6; c.y += Math.sin(a) * 1.6; if (dist(c, m.raton) < 12 && m.tiempo > 20) m.perder(); } },
      dibujar() { escritorio(); ventana(4, 4, 312, 216, "bandeja de entrada (9.999)", false); rect(10, 24, 300, 190, "#fff"); const { q, gana, pierde } = fin(m);
        for (const c of correos) { if (gana) { g.globalAlpha = Math.max(0, 1 - q * 1.5); spr("email", c.x, c.y - q * 20, 22); g.globalAlpha = 1; humo(c.x, c.y, q, "#c0c0c0"); } else if (pierde) spr("email", mezclar(c.x, m.raton.x, salida(q)), mezclar(c.y, m.raton.y, salida(q)), 22, q * 3); else spr("email", c.x, c.y, 22); }
        cursorWin(m.raton.x, m.raton.y);
        if (gana) golpe("¡BANDEJA LIMPIA!", 160, 120, q, "#00ff00"); else if (pierde) golpe("¡SPAM!", m.raton.x, m.raton.y - 30, q, "#ff0000"); else pixel("QUE NO TE TOQUEN LOS CORREOS", 160, 206, 8, "#000");
      } }; }],
    ["¡ESCONDE!", "toca", "bmos", m => { const jefe = { x: -40 }; let escondido = false; return {
      paso() { jefe.x += 1.8 + m.nivel * .6; if (m.raton.clic && dentro(m.raton, { x: 216, y: 192, w: 96, h: 28 })) escondido = true; if (jefe.x > 120) escondido ? m.ganar() : m.perder(); },
      dibujar() { rect(0, 0, W, H, "#c0c0c0"); llenar("cuadricula", "#c0c0c0", "#b0b0b0"); const { q, gana, pierde } = fin(m);
        if (!escondido) { ventana(30, 26, 260, 150, "juegos.exe"); rect(36, 46, 248, 124, "#000"); spr("cabeza-alien", 160, 104, 70); pixel("¡NIVEL 99!", 160, 154, 8, "#00ff00"); }
        else { ventana(30, 26, 260, 150, "planilla.xls", false); rect(36, 46, 248, 124, "#fff"); for (let k = 0; k < 7; k++) rect(36, 60 + k * 16, 248, 1, "#808080"); for (let k = 1; k < 4; k++) rect(36 + k * 62, 46, 1, 124, "#808080"); }
        if (!m.fin) botonWin(216, 192, 96, 28, "MINIMIZAR");
        const jx = jefe.x + (gana ? q * 240 : 0);
        jefeOficina(jx, 150, pierde ? "enojo" : gana ? "feliz" : "normal");
        if (pierde) { humo(jx, 116, q, "#808080"); burbuja("¡DESPEDIDX!", jx + 40, 112, q, "#fff"); }
        if (gana) burbuja("QUÉ PRODUCTIVX", Math.min(250, jx), 112, q, "#fff");
      } }; }],
    ["¡ESTIRA!", "toca", "bmos", m => { const meta = { w: entre(140, 240), h: entre(90, 150) }; let w = 80, h = 60, agarrado = false; return {
      paso() { const esquina = { x: 40 + w, y: 40 + h }; if (m.raton.clic && dist(m.raton, esquina) < 18) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) { w = Math.max(30, Math.min(270, m.raton.x - 40)); h = Math.max(30, Math.min(176, m.raton.y - 40)); } if (!agarrado && Math.abs(w - meta.w) < 12 && Math.abs(h - meta.h) < 12) m.ganar(); },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        g.setLineDash([4, 4]); borde(40, 40, meta.w, meta.h, "#fff", 2); g.setLineDash([]);
        g.save(); if (pierde) { g.translate(40 + w / 2, 40 + h / 2 + q * q * 220); g.rotate(q * .8); g.translate(-(40 + w / 2), -(40 + h / 2)); }
        ventana(40, 40, w, h, "estirable"); if (gana) rect(42, 58, w - 4, h - 20, "rgba(0,255,0,.35)"); if (pierde) grieta(40 + w / 2, 40 + h / 2, q * 2);
        if (!m.fin) { caja(40 + w - 10, 40 + h - 10, 12, 12, "#ffff00", 1); flecha(40 + w + 8, 40 + h + 8, "der", "#ffff00", 7); }
        g.restore();
        if (gana) { for (const [x, y] of [[40, 40], [40 + w, 40], [40, 40 + h], [40 + w, 40 + h]]) chispas(x, y, q, "#ffff00", 6, 20); golpe("¡CALZA!", 160, 210, q, "#00ff00"); }
        if (!m.fin) pixel("ARRASTRA LA ESQUINA AMARILLA HASTA LA RAYA", 160, 228, 8, "#fff");
      } }; }],
    ["¡ESQUIVA!", "teclas", "bmos", m => { let x = W / 2; const cosas = []; return { sobrevive: true,
      paso() { x += (m.teclas.der - m.teclas.izq) * 3.2; x = Math.max(14, Math.min(W - 14, x)); if (Math.random() < .05 + m.nivel * .03) cosas.push({ x: entre(10, 310), y: -14, v: entre(2, 3.4) }); for (const c of cosas) { c.y += c.v; if (Math.abs(c.x - x) < 20 && Math.abs(c.y - 204) < 14) m.perder(); } },
      dibujar() { escritorio(); const { q, gana, pierde } = fin(m);
        for (const c of cosas) ventana(c.x - 20, c.y - 11, 40, 22, "!");
        if (pierde) { spr("win-computador", x, 210, 30, q * 2); boom(x, 210, q); }
        else { spr("win-computador", x, 208 + (gana && !quieto() ? -Math.abs(Math.sin(q * 12)) * 16 : 0), 30); if (gana) notas(x, 186, q, "#ffff00"); }
      } }; }],
    ["¡ENCHUFA!", "toca", "bmos", m => { const p = { x: 70, y: 150 }, enchufe = { x: entre(200, 290), y: entre(120, 200) }; let agarrado = false; return {
      paso() { if (m.raton.clic && dist(m.raton, p) < 20) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) Object.assign(p, { x: m.raton.x, y: m.raton.y }); if (dist(p, enchufe) < 12) { Object.assign(p, enchufe); m.ganar(); } },
      dibujar() { rect(0, 0, W, H, "#ffffcc"); llenar("rayas", "#ffffcc", "#f5f0b8"); const { q, gana, pierde } = fin(m);
        caja(14, 14, 76, 60, "#d4d0c8", 2); rect(20, 20, 64, 46, gana ? "#008080" : "#202020"); caja(40, 74, 24, 8, "#c0c0c0", 1);
        if (gana) cara(52, 43, 16, "feliz", "#ffff00");
        g.strokeStyle = "#000"; g.lineWidth = 4; g.beginPath(); g.moveTo(52, 82); g.quadraticCurveTo(p.x - 40, p.y + 60, p.x, p.y); g.stroke();
        caja(enchufe.x - 14, enchufe.y - 18, 28, 36, "#fff", 2); rect(enchufe.x - 6, enchufe.y - 6, 3, 10, "#333"); rect(enchufe.x + 3, enchufe.y - 6, 3, 10, "#333");
        const py = pierde ? p.y + q * q * 80 : p.y; caja(p.x - 10, py - 10, 20, 20, "#333", 2);
        if (gana) chispas(enchufe.x, enchufe.y, q, "#ffff00", 8, 30);
        if (pierde) { humo(p.x, py, q); golpe("¡SIN LUZ!", 160, 110, q, "#ff0000"); }
        if (!m.fin) pixel("ARRASTRA EL ENCHUFE AL ENCHUFE", 160, 228, 8, "#000");
      } }; }],
    ["¡ESCRIBE!", "teclas", "bmos", m => { const letras = "ABCDEFGHIJKLMNOPRSTUVWXYZ", p = Array.from({ length: 1 + m.nivel }, () => letras[az(letras.length)]); let i = 0; return {
      paso() { if (m.letra) { if (m.letra === p[i]) { if (++i === p.length) m.ganar(); } else m.perder(); } },
      dibujar() { escritorio(); ventana(40, 50, 240, 130, "chat.exe"); rect(46, 70, 228, 104, "#fff"); const { q, gana, pierde } = fin(m);
        p.forEach((l, k) => texto(l, 160 + (k - (p.length - 1) / 2) * 40, 118, 34, pierde ? "#ff0000" : k < i ? "#008000" : "#000080", "center", "#fff"));
        if (gana) burbuja("¡ENVIADO!", 160, 66 - salida(q) * 40, q, "#00ff00");
        if (pierde) burbuja("ksjdfhg", 160, 66, q, "#ff8080");
        if (!m.fin) pixel("ESCRIBE ESAS LETRAS", 160, 160, 8, "#000");
      } }; }],
    ["¡TECLEA!", "teclas", "bmos", m => { let p = 0; return {
      paso() { if (m.letra) p += .045 - m.nivel * .008; if (p >= 1) m.ganar(); },
      dibujar() { rect(0, 0, W, H, "#000"); const { q, gana, pierde } = fin(m); const lineas = Math.floor(Math.min(1, p) * 12);
        for (let k = 0; k < lineas; k++) rect(20, 24 + k * 13, 60 + ((k * 73) % 220), 6, "#00ff00");
        if (!m.fin) { barra(20, 206, 280, 14, p, "#00ff00"); pixel("APRIETA LETRAS SIN PARAR: ESTÁS HACKEANDO", 160, 194, 8, "#00ff00"); }
        if (gana) { const t = rebote(q * 2); g.save(); g.translate(160, 120); g.scale(t, t); ventana(-100, -36, 200, 72, "sistema", false); cartel("ACCESO CONCEDIDO", 0, 6, 12, "#00ff00"); g.restore(); }
        if (pierde) { const prende = Math.floor(reloj / 20) % 2; ventana(60, 84, 200, 72, "sistema"); cartel("ACCESO DENEGADO", 160, 126, 12, prende ? "#ff0000" : "#fff"); }
      } }; }],
    ["¡DESACTIVA!", "toca", "bmos", m => { const colores = ["#ff0000", "#0000ff", "#ffff00", "#00ff00"], nombres = ["ROJO", "AZUL", "AMARILLO", "VERDE"], cables = colores.slice(0, 3 + (m.nivel > 1 ? 1 : 0)), malo = az(cables.length); let cortado = -1; return {
      paso() { if (m.raton.clic && m.raton.y > 100 && m.raton.y < 200) { const i = Math.floor((m.raton.x - 60) / (200 / cables.length)); if (i >= 0 && i < cables.length) { cortado = i; i === malo ? m.ganar() : m.perder(); } } },
      dibujar() { rect(0, 0, W, H, "#202020"); llenar("rayas", "#202020", "#2a2a2a"); const { q, gana, pierde } = fin(m);
        caja(50, 30, 220, 70, "#808000", 3); rect(66, 42, 188, 46, "#000"); texto(gana ? "--:--" : "0:0" + Math.max(0, Math.ceil(4 - m.t * 4)), 160, 66, 30, gana ? "#00ff00" : "#ff0000", "center", null, "'BM Segmentos', monospace");
        cables.forEach((c, i) => { const x = 60 + (i + .5) * (200 / cables.length) - 5; if (i === cortado) { rect(x, 100, 10, 46 - (gana ? q * 10 : 0), c); rect(x, 160 + (gana ? q * 10 : 0), 10, 40, c); borde(x, 100, 10, 46, "#000", 1); } else { rect(x, 100, 10, 100, c); borde(x, 100, 10, 100, "#000", 1); } });
        if (gana) { chispas(60 + (cortado + .5) * (200 / cables.length), 150, q, "#ffff00"); golpe("¡DESACTIVADA!", 160, 214, q, "#00ff00"); }
        else if (pierde) boom(160, 90, q, 1.6);
        else pixel("CORTA EL " + nombres[malo], 160, 216, 8, "#fff");
      } }; }],

    // WARÉN FM: la radio, en neón
  ];
  const neon = (piso = 150) => { fondo("#0c0018", "#4a0f5a"); rect(0, piso, W, H - piso, "#0c0018"); for (let k = 0; k < 7; k++) { const y = piso + Math.pow(k / 7, 2) * (H - piso); linea(0, y, W, y, "#6a2cff", 1); } for (let k = -6; k <= 6; k++) linea(160 + k * 12, piso, 160 + k * 60, H, "#6a2cff", 1); };
  const brillo = (fn, c = "#ff4fd8", b = 12) => { g.save(); g.shadowColor = c; g.shadowBlur = b; fn(); g.restore(); };
  function parlante(x, y, r, empuje = 0) { caja(x - r, y - r * 1.4, r * 2, r * 2.8, "#1a0b2a", 2.5); bola(x, y + r * .4, r * .8 + empuje, "#2a0b52", 2); bola(x, y + r * .4, r * .32 + empuje * .5, "#6a2cff", 2); bola(x, y - r * .8, r * .3, "#2a0b52", 2); }
  JUEGOS.push(
    ["¡SINTONIZA!", "teclas", "waren", m => { let aguja = entre(20, 300); const meta = entre(60, 260), ancho = 26 - m.nivel * 6; let quieta = 0; return {
      paso() { aguja += (m.teclas.der - m.teclas.izq) * (2.4 + m.nivel); aguja = Math.max(14, Math.min(306, aguja)); quieta = Math.abs(aguja - meta) < ancho / 2 ? quieta + 1 : 0; if (quieta > 25) m.ganar(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m); const cerca = Math.max(0, 1 - Math.abs(aguja - meta) / 120);
        caja(8, 60, 304, 110, "#2a0b52", 3); rect(18, 72, 284, 50, "#0c0018"); for (let x = 22; x < 300; x += 8) rect(x, 78, 1, x % 32 < 8 ? 18 : 10, "#35f2ff");
        brillo(() => rect(meta - ancho / 2, 74, ancho, 46, "rgba(255,79,216,.35)")); pixel("66.6", meta, 112, 8, "#ff4fd8"); rect(aguja - 1, 70, 3, 54, "#ffe14a");
        for (let k = 0; k < 5; k++) rect(30 + k * 14, 150 - k * 4, 10, 8 + k * 4, k / 5 < cerca ? "#3dff6e" : "#2a0b52"); pixel("SEÑAL", 58, 160, 8, "#fff");
        parlante(250, 142, 14, gana ? Math.sin(q * 30) * 3 : 0);
        if (!gana) { g.globalAlpha = pierde ? 1 : (1 - cerca) * .6; for (let k = 0; k < (pierde ? 260 : 40); k++) rect(Math.random() * W, Math.random() * (pierde ? H : 60), 2, 2, "#fff"); g.globalAlpha = 1; }
        if (gana) notas(250, 110, q, "#35f2ff"); if (pierde) golpe("SIN SEÑAL", 160, 120, q, "#fff");
        if (!m.fin) { flecha(30, 206, "izq", "#35f2ff", 10); flecha(290, 206, "der", "#35f2ff", 10); pixel("PARA LA AGUJA EN LA 66.6", 160, 206, 8, "#fff"); }
      } }; }],
    ["¡ATRAPA!", "teclas", "waren", m => { const cd = { x: entre(30, 290), y: -10 }; let b = W / 2; return {
      paso() { b += (m.teclas.der - m.teclas.izq) * 4; b = Math.max(30, Math.min(W - 30, b)); cd.y += 1.6 + m.nivel * .8; if (cd.y > 190 && Math.abs(cd.x - b) < 26) m.ganar(); else if (cd.y > 204) m.perder(); },
      dibujar() { neon(170); const { q, gana, pierde } = fin(m);
        caja(b - 34, 196, 68, 22, "#c0c0d0", 2.5); rect(b - 28, 200, 56, 6, "#111"); circ(b + 22, 211, 3, gana ? "#3dff6e" : "#ff4fd8");
        if (gana) { spr("win-cd", b, 196 - 4 * (1 - salida(q)), 30, reloj / 3); notas(b, 180, q, "#35f2ff"); golpe("¡PLAY!", b, 150, q, "#35f2ff"); }
        else if (pierde) { for (let k = 0; k < 6; k++) { const a = k * 1.05; poli([[cd.x + Math.cos(a) * q * 60, 210 + Math.sin(a) * q * 30 - q * 20], [cd.x + Math.cos(a) * q * 60 + 10, 216 + Math.sin(a) * q * 30 - q * 20], [cd.x + Math.cos(a) * q * 60, 222 + Math.sin(a) * q * 30 - q * 20]], "#c9fff7", "#000", 1); } golpe("¡CRAC!", cd.x, 170, q, "#ff4fd8"); }
        else { spr("win-cd", cd.x, cd.y, 30, m.tiempo / 9); g.setLineDash([3, 4]); linea(cd.x, cd.y + 18, cd.x, 192, "rgba(53,242,255,.35)", 1); g.setLineDash([]); }
      } }; }],
    ["¡GIRA!", "toca", "waren", m => { let suma = 0, antes = null; const meta = Math.PI * 2 * (1 + m.nivel * .5); return {
      paso() { const a = Math.atan2(m.raton.y - 112, m.raton.x - 160); if (antes !== null && dist(m.raton, { x: 160, y: 112 }) > 20) { let d = a - antes; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; suma += d; } antes = a; if (Math.abs(suma) > meta) m.ganar(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        brillo(() => circ(160, 112, 74, "#35f2ff", 2), "#35f2ff");
        if (gana) { spr("win-cd", 160 + q * 40, 112 - salida(q) * 180, 110 * (1 - q * .5), suma + q * 40); for (let k = 0; k < 5; k++) circ(160 + q * 40 * (1 - k * .15), 112 - salida(q) * 180 * (1 - k * .15) + 30, 6 - k, "#ff4fd8"); return; }
        spr("win-cd", 160, 112, 110, suma); if (pierde) { linea(110, 80, 210, 140, "#fff", 2); linea(120, 140, 200, 86, "#fff", 2); golpe("¡SCRATCH!", 160, 112, q, "#ff4fd8"); }
        const f = Math.min(1, Math.abs(suma) / meta); g.strokeStyle = "#ffe14a"; g.lineWidth = 5; g.beginPath(); g.arc(160, 112, 84, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.stroke();
        if (!m.fin) pixel("DALE VUELTAS AL CD CON EL MOUSE", 160, 216, 8, "#fff");
      } }; }],
    ["¡PARA EL CD!", "ambos", "waren", m => { let a = entre(0, 6); const v = .08 + m.nivel * .04; return {
      paso() { a += v; if (m.pulso.boton || m.raton.clic) { const r = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); r < .45 || r > Math.PI * 2 - .45 ? m.ganar() : m.perder(); } },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        spr("win-cd", 160, 116, 130, a); g.save(); g.translate(160, 116); g.rotate(a); poli([[0, -58], [-9, -40], [9, -40]], "#ff4fd8"); g.restore(); poli([[160, 30], [151, 14], [169, 14]], "#3dff6e");
        if (gana) { brillo(() => { caja(124, 190, 72, 26, "#3dff6e", 2); cartel("PLAY", 160, 203, 12, "#fff"); }, "#3dff6e"); notas(160, 70, q, "#35f2ff"); }
        if (pierde) { grieta(160, 116, q, "#fff"); golpe("¡SE SALTÓ!", 160, 210, q, "#ff4fd8"); }
        if (!m.fin) pixel("CUANDO SE JUNTEN LAS FLECHAS", 160, 214, 8, "#fff");
      } }; }],
    ["¡SUBE!", "toca", "waren", m => { let v = 10, agarrado = false; return {
      paso() { const p = { x: 40 + v * 2.4, y: 150 }; if (m.raton.clic && dist(m.raton, p) < 18) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) v = Math.max(0, Math.min(100, (m.raton.x - 40) / 2.4)); if (v >= 98) m.ganar(); },
      dibujar() { neon(180); const { q, gana, pierde } = fin(m); const emp = gana ? Math.sin(q * 40) * 6 : (v / 100) * Math.sin(reloj / 2) * 2;
        parlante(70, 82, 30, emp); parlante(250, 82, 30, emp);
        if (gana) { for (let k = 0; k < 3; k++) { const r = ((q * 2 + k / 3) % 1) * 160; g.globalAlpha = 1 - r / 160; circ(160, 90, r, "#35f2ff", 3); } g.globalAlpha = 1; golpe("¡A TODO VOLUMEN!", 160, 30, q, "#ffe14a"); }
        if (pierde) { cara(160, 80, 22, "duerme", "#c9b8ff"); pixel("Z z z", 196, 52, 8, "#fff"); }
        rect(40, 146, 240, 8, "#2a0b52"); brillo(() => rect(40, 146, v * 2.4, 8, "#ff4fd8")); bola(40 + v * 2.4, 150, 12, "#fff", 2);
        texto(Math.round(v) + "", 160, 182, 18, "#ffe14a"); if (!m.fin) pixel("ARRASTRA LA PERILLA HASTA EL FONDO", 160, 210, 8, "#fff");
      } }; }],
    ["¡AL RITMO!", "ambos", "waren", m => { const golpes = [.35, .7]; let i = 0; return {
      paso() { if (m.pulso.boton || m.raton.clic) { if (Math.abs(m.t - golpes[i]) < .08 - m.nivel * .015) { if (++i === golpes.length) m.ganar(); } else m.perder(); } if (i < golpes.length && m.t > golpes[i] + .1) m.perder(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        if (!m.fin) golpes.forEach((t, k) => { if (k < i) return; const r = 20 + (t - m.t) * 220; if (r > 20) circ(160, 110, r, "#ff4fd8", 3); });
        brillo(() => circ(160, 110, 20, i ? "#3dff6e" : "#35f2ff", 4), "#35f2ff");
        if (gana) { const pose = Math.floor(q * 6) % 2; bola(160, 86, 10, "#ffe14a"); linea(160, 96, 160, 130, "#ffe14a", 4); linea(160, 104, pose ? 138 : 182, pose ? 84 : 92, "#ffe14a", 4); linea(160, 104, pose ? 182 : 138, 116, "#ffe14a", 4); linea(160, 130, 146, 152, "#ffe14a", 4); linea(160, 130, 176, 150, "#ffe14a", 4); for (let k = 0; k < 4; k++) poli([[160, 0], [100 + k * 40, 240], [116 + k * 40, 240]], "rgba(255,79,216,.15)", null); }
        if (pierde) { linea(40, 70, 280, 150, "#fff", 3); golpe("¡FUERA DE TIEMPO!", 160, 190, q, "#ff4fd8"); }
        if (!m.fin) pixel("CLIC O ESPACIO CUANDO EL ANILLO TOQUE EL CENTRO", 160, 206, 8, "#fff");
      } }; }],
    ["¡PULSA!", "teclas", "waren", m => { const dirs = ["arr", "aba", "izq", "der"], p = Array.from({ length: 2 + m.nivel }, () => dirs[az(4)]); let i = 0; return {
      paso() { const k = dirs.find(d => m.pulso[d]); if (k) { if (k === p[i]) { if (++i === p.length) m.ganar(); } else m.perder(); } },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        p.forEach((d, k) => { const x = 160 + (k - (p.length - 1) / 2) * 52, y = pierde ? 110 + q * q * 200 * (1 + k * .3) : 110; const c = k < i ? "#3dff6e" : "#ff4fd8"; brillo(() => flecha(x, y, d, gana ? ["#ff3b30", "#ffe14a", "#3dff6e", "#35f2ff"][k % 4] : c, 20), c); if (gana) chispas(x, y, q, "#ffe14a", 6, 26); });
        if (!m.fin) pixel("APRIETA LAS FLECHAS EN ORDEN", 160, 190, 8, "#fff");
      } }; }],
    ["¡EQUILIBRA!", "teclas", "waren", m => { let a = 0, v = 0; return { sobrevive: true,
      paso() { v += (Math.random() - .5) * .02 + a * .012 * (1 + m.nivel * .5); v -= (m.teclas.der - m.teclas.izq) * .01; v *= .98; a += v; if (Math.abs(a) > 1) m.perder(); },
      dibujar() { neon(200); const { q, gana, pierde } = fin(m); const caida = pierde ? Math.min(1.6, Math.abs(a) + q * 1.2) * Math.sign(a) : a;
        g.save(); g.translate(160, 200); g.rotate(caida); rect(-4, -120, 8, 120, "#c0c0d0"); borde(-4, -120, 8, 120, "#000", 1.5); if (!pierde || q < .3) spr("win-cd", 0, -130, 34, gana ? reloj / 2 : 0); g.restore(); caja(130, 200, 60, 10, "#6a2cff");
        if (gana) chispas(160, 70, q, "#35f2ff"); if (pierde && q >= .3) { const x = 160 + Math.sign(a) * 120, y = 70 + (q - .3) * 200; spr("win-cd", x, Math.min(206, y), 34, q * 9); if (y > 200) golpe("¡CRAC!", x, 180, (q - .3) * 2, "#ff4fd8"); }
        if (!m.fin) { flecha(40, 120, "izq", "#35f2ff", 12); flecha(280, 120, "der", "#35f2ff", 12); pixel("QUE NO SE CAIGA EL CD", 160, 226, 8, "#fff"); }
      } }; }],
    ["¡RASGUEA!", "toca", "waren", m => { const meta = 2 + m.nivel; let hechos = 0, cruzadas = new Set(), antes = null, vibra = 0; return {
      paso() { if (m.raton.abajo && antes !== null && m.raton.x > 80 && m.raton.x < 240) for (let k = 0; k < 6; k++) { const y = 70 + k * 18; if (antes < y && m.raton.y >= y) cruzadas.add(k); } if (cruzadas.size === 6) { hechos++; cruzadas = new Set(); vibra = 14; if (hechos >= meta) m.ganar(); } if (!m.raton.abajo) cruzadas = new Set(); antes = m.raton.abajo ? m.raton.y : null; vibra = Math.max(0, vibra - 1); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        bola(160, 128, 92, "#ff4fd8", 3); bola(160, 118, 28, "#0c0018", 2); rect(70, 160, 180, 10, "#2a0b52");
        for (let k = 0; k < 6; k++) { const y = 70 + k * 18, o = quieto() ? 0 : Math.sin(reloj * 1.7 + k) * (vibra + (gana ? 12 * (1 - q) : 0)) / 5; if (pierde && k === 2) { linea(80, y, 140, y + 30 * q, "#ffe9b0", 2); linea(240, y, 190, y - 20 * q, "#ffe9b0", 2); continue; } g.strokeStyle = cruzadas.has(k) ? "#3dff6e" : "#ffe9b0"; g.lineWidth = 1 + k * .4; g.beginPath(); g.moveTo(80, y); g.quadraticCurveTo(160, y + o, 240, y); g.stroke(); }
        if (gana) { for (let k = 0; k < 3; k++) { const x0 = 100 + k * 60; poli([[x0, 20], [x0 + 12, 46], [x0 + 2, 46], [x0 + 16, 74], [x0 - 6, 40], [x0 + 4, 40]], "#ffe14a"); } notas(160, 60, q, "#35f2ff"); }
        if (pierde) golpe("¡PLONK!", 160, 40, q, "#ffe9b0");
        if (!m.fin) { flecha(276, 116, "aba", "#ffe14a", 16); texto(hechos + "/" + meta, 36, 30, 16, "#ffe14a"); pixel("ARRASTRA HACIA ABAJO POR LAS SEIS CUERDAS", 160, 226, 8, "#fff"); }
      } }; }],
    ["¡MEZCLA!", "toca", "waren", m => { let f = .5, agarrado = false, fuera = 0, centro = .5; const ancho = .26 - m.nivel * .05; return { sobrevive: true,
      paso() { centro = .5 + Math.sin(m.tiempo / (44 - m.nivel * 9)) * .34; const kx = 60 + f * 200; if (m.raton.clic && Math.abs(m.raton.x - kx) < 18 && Math.abs(m.raton.y - 150) < 24) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado || (tactil && m.raton.abajo)) f = Math.max(0, Math.min(1, (m.raton.x - 60) / 200)); if (m.tiempo > 30) { fuera = Math.abs(f - centro) > ancho / 2 ? fuera + 1 : 0; if (fuera > 20) m.perder(); } },
      dibujar() { neon(); const { q, gana, pierde } = fin(m); const gira = pierde ? 0 : quieto() ? 0 : m.tiempo / 10;
        caja(8, 30, 304, 160, "#1a0b2a", 3); spr("win-cd", 64, 84, 74, gira); spr("win-cd", 256, 84, 74, -gira);
        rect(60, 146, 200, 8, "#333"); rect(60 + (centro - ancho / 2) * 200, 138, ancho * 200, 24, "rgba(61,255,110,.45)"); caja(60 + f * 200 - 8, 132, 16, 36, "#ff4fd8");
        if (gana) for (let k = 0; k < 10; k++) { const y = 210 - Math.abs(Math.sin(q * 12 + k)) * 16; bola(20 + k * 31, y, 9, "#1a0b2a", 1.5); linea(20 + k * 31, y, 14 + k * 31, y - 22, "#1a0b2a", 4); }
        if (pierde) { linea(30, 84, 100, 70, "#fff", 2); golpe("¡SE CORTÓ!", 160, 210, q, "#ff4fd8"); }
        if (!m.fin) pixel("MANTÉN EL FADER EN LO VERDE", 160, 208, 8, "#fff");
      } }; }],
    ["¡SOPLA!", "toca", "waren", m => { let polvo = 1; return {
      paso() { if (m.raton.clic || m.pulso.boton) polvo -= .1 - m.nivel * .02; if (polvo <= 0) m.ganar(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        bola(160, 112, 76, "#111", 3); for (let r = 20; r < 74; r += 6) circ(160, 112, r, "#2a2a2a", 1); bola(160, 112, 24, "#ff4fd8", 2); pixel("66.6", 160, 112, 8, "#000");
        if (gana) { brillo(() => { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(160, 112, 60, -1, -.4); g.stroke(); }, "#fff"); notas(160, 40, q, "#35f2ff"); golpe("¡RELUCE!", 160, 206, q, "#35f2ff"); return; }
        const n = pierde ? 200 : Math.max(0, polvo) * 120; for (let k = 0; k < n; k++) circ(160 + Math.cos(k * 2.4) * ((k * 13) % 72), 112 + Math.sin(k * 2.4) * ((k * 13) % 72), 2, "rgba(190,170,130,.9)");
        if (pierde) humo(160, 100, q, "#a89878"); else pixel("CLIC CLIC: SOPLA EL POLVO DEL VINILO", 160, 212, 8, "#fff");
      } }; }],
    ["¡ENFOCA!", "ambos", "waren", m => { const nitido = entre(.35, .75); return {
      paso() { if (m.pulso.boton || m.raton.clic) Math.abs(m.t - nitido) < .09 - m.nivel * .02 ? m.ganar() : m.perder(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        caja(40, 24, 240, 170, "#2a0b52", 4); rect(54, 36, 212, 138, "#000");
        g.save(); g.beginPath(); g.rect(54, 36, 212, 138); g.clip();
        if (pierde) { for (let k = 0; k < 7; k++) rect(54 + k * 30.3, 36, 31, 100, ["#fff", "#ffe14a", "#35f2ff", "#3dff6e", "#ff4fd8", "#ff3b30", "#2e5bd6"][k]); for (let k = 0; k < 300; k++) rect(54 + Math.random() * 212, 136 + Math.random() * 38, 2, 2, "#fff"); }
        else { const borroso = gana ? 0 : Math.min(8, Math.abs(m.t - nitido) * 40); g.filter = "blur(" + borroso + "px)"; spr("assets/marcas/waren-blanco.webp", 160, 104, 120, 0, false); g.filter = "none"; }
        g.restore();
        if (gana) { circ(76, 52, 6, Math.floor(q * 6) % 2 ? "#ff3b30" : "#ff8a80"); pixel("EN VIVO", 110, 52, 8, "#fff"); chispas(160, 104, q, "#35f2ff"); }
        if (pierde) golpe("SIN SEÑAL", 160, 104, q, "#fff");
        if (!m.fin) pixel("CLIC O ESPACIO CUANDO SE VEA NÍTIDO", 160, 210, 8, "#fff");
      } }; }],
    ["¡APAGA!", "toca", "waren", m => { const alarma = { x: entre(50, 270), y: entre(60, 170) }; return {
      paso() { if (m.nivel) alarma.x += Math.sin(m.tiempo / 7) * 2; if (m.raton.clic) dist(m.raton, alarma) < 24 ? m.ganar() : m.perder(); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m); const s = quieto() || gana ? 0 : Math.sin(reloj * (pierde ? 2 : 1)) * (pierde ? 6 : 3);
        const x = alarma.x + s, y = alarma.y - (pierde ? Math.abs(Math.sin(q * 20)) * 20 : 0);
        bola(x, y, 24, "#ff4fd8", 3); bola(x, y, 18, "#fff", 2); linea(x, y, x, y - 12, "#000", 2); linea(x, y, x + 9, y, "#000", 2); bola(x - 16, y - 22, 7, "#ffe14a", 2); bola(x + 16, y - 22, 7, "#ffe14a", 2); linea(x - 14, y + 20, x - 20, y + 30, "#000", 3); linea(x + 14, y + 20, x + 20, y + 30, "#000", 3);
        if (gana) { cara(x, y, 18, "duerme", "#fff"); pixel("Z z z", x + 30, y - 30 - q * 20, 8, "#fff"); }
        else cartel("¡RIIING!", x, y - 44, pierde ? 12 + q * 10 : 10, "#ffe14a");
        if (!m.fin) pixel("APAGA LA ALARMA", 160, 220, 8, "#fff");
      } }; }]
  );

  // TOCATAS: afiches fotocopiados y pegados sobre cartón
  const kraft = () => { rect(0, 0, W, H, "#b98a55"); llenar("fibra", "#b98a55", "#7a4e22"); };
  const cinta = (x, y, a = 0, w = 22) => { g.save(); g.translate(x, y); g.rotate(a); rect(-w / 2, -5, w, 10, "rgba(255,255,220,.8)"); g.restore(); };
  const afiche = (x, y, a = 0, s = 1, texto1 = "TOCATA") => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); caja(-24, -32, 48, 64, "#f1e6d0", 2); rect(-20, -28, 40, 30, "#ff3b30"); spr("caritas", 0, -13, 26); pixel(texto1, 0, 12, 8, "#1a1410"); pixel("SÁB 22H", 0, 23, 8, "#2e5bd6"); g.restore(); };
  const persona = (x, y, s = 1, c = "#1a1410", brazos = 0) => { bola(x, y - 22 * s, 9 * s, c, 1); rect(x - 9 * s, y - 13 * s, 18 * s, 26 * s, c); if (brazos) { linea(x - 8 * s, y - 10 * s, x - 18 * s, y - 30 * s, c, 4 * s); linea(x + 8 * s, y - 10 * s, x + 18 * s, y - 30 * s, c, 4 * s); } };
  const amp = (x, y, s = 1, ola = 0) => { g.save(); g.translate(x, y); g.scale(s, s); caja(-24, -20, 48, 40, "#1a1410", 2.5); rect(-20, -16, 40, 6, "#7a4e22"); bola(0, 5, 11 + ola, "#333", 2); bola(0, 5, 4, "#777", 1.5); pixel("BM", 14, -12, 8, "#ffe14a"); g.restore(); };
  JUEGOS.push(
    ["¡MOSH!", "teclas", "tocatas", m => { let p = 0, ultimo = ""; return {
      paso() { for (const k of ["izq", "der"]) if (m.pulso[k] && k !== ultimo) { p += .08 - m.nivel * .015; ultimo = k; } p = Math.max(0, p - .003); if (p >= 1) m.ganar(); },
      dibujar() { kraft(); afiche(60, 50, -.1); afiche(270, 46, .12, 1, "PUNK"); const { q, gana, pierde } = fin(m);
        for (let k = 0; k < 11; k++) persona(14 + k * 30, 220 - (quieto() ? 0 : Math.abs(Math.sin(reloj / 6 + k)) * 6 * (.4 + p)), 1, "#1a1410", k % 3 === 0);
        const lado = ultimo === "izq" ? -12 : 12;
        if (gana) { const x = 160 + salida(q) * 120, y = 140 - Math.sin(q * Math.PI) * 30; g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); persona(0, 0, 1.3, "#ff3b30", 1); g.restore(); golpe("¡STAGE DIVE!", 160, 40, q, "#ffe14a"); }
        else if (pierde) { g.save(); g.translate(160, 200); g.rotate(Math.PI / 2 * salida(q)); persona(0, 0, 1.3, "#ff3b30"); g.restore(); mareo(170, 170, q); }
        else persona(160 + lado, 178, 1.3, "#ff3b30", 1);
        if (!m.fin) { barra(40, 96, 240, 16, p, "#ff3b30"); flecha(28, 104, "izq", "#ffe14a", 9); flecha(292, 104, "der", "#ffe14a", 9); pixel("← → ← →: EMPUJA EN EL MOSH", 160, 122, 8, "#1a1410"); }
      } }; }],
    ["¡ATRAPA EL AFICHE!", "toca", "tocatas", m => { const a = { x: entre(40, 280), y: -40, v: 1.2 + m.nivel * .6, giro: 0 }; return {
      paso() { a.y += a.v; a.x += Math.sin(m.tiempo / 12) * 1.5; a.giro += .04; if (m.raton.clic && Math.abs(m.raton.x - a.x) < 28 && Math.abs(m.raton.y - a.y) < 34) m.ganar(); if (a.y > 196) m.perder(); },
      dibujar() { rect(0, 0, W, H, "#7a7470"); llenar("ladrillo", "#8a5a3a", "#5a3a24"); rect(0, 200, W, 40, "#3a3430"); const { q, gana, pierde } = fin(m);
        if (gana) { afiche(a.x, a.y, 0, 1 + rebote(q * 2) * .1); cinta(a.x - 20, a.y - 32, -.4); cinta(a.x + 20, a.y - 32, .4); chispas(a.x, a.y, q, "#ffe14a"); return; }
        if (pierde) { elipse(a.x, 214, 40, 8, "#4a6a8a"); g.save(); g.translate(a.x, 210); g.scale(1, .35); afiche(0, 0, .3); g.restore(); golpe("¡AL CHARCO!", 160, 100, q, "#ff3b30"); return; }
        afiche(a.x, a.y, Math.sin(a.giro) * .4);
        pixel("ATRÁPALO ANTES DE QUE CAIGA", 160, 220, 8, "#f1e6d0");
      } }; }],
    ["¡PAGA!", "toca", "tocatas", m => { const precio = [600, 800, 1000][az(3)], monedas = [100, 500, 100, 200, 500, 100]; let suma = 0; return {
      paso() { if (m.raton.clic && m.raton.y > 160) { const i = Math.floor((m.raton.x - 10) / 50); if (i >= 0 && i < 6) { suma += monedas[i]; if (suma === precio) m.ganar(); else if (suma > precio) m.perder(); } } },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        caja(60, 20, 200, 84, "#f1e6d0", 2.5); pixel("PUERTA · APORTE", 160, 36, 8, "#1a1410"); texto("$" + precio, 160, 58, 22, "#1a1410", "center", null); texto("$" + suma, 160, 86, 18, suma > precio ? "#ff3b30" : "#3db36e", "center", null);
        if (gana) { const y = 104 + salida(q) * 50; caja(110, 100, 100, y - 100, "#ffe14a", 2); pixel("ENTRADA", 160, y - 24, 8, "#1a1410"); pixel("Nº 066", 160, y - 12, 8, "#ff3b30"); golpe("¡ADENTRO!", 160, 214, q, "#3db36e"); return; }
        monedas.forEach((v, i) => { const x = 35 + i * 50, y = pierde ? 190 + Math.sin(i * 2) * q * 40 - q * 30 : 190; bola(x + (pierde ? Math.cos(i * 2) * q * 40 : 0), y, 20, v === 500 ? "#d8a83a" : "#b8b5ad", 2.5); pixel(String(v), x + (pierde ? Math.cos(i * 2) * q * 40 : 0), y, 8, "#1a1410"); });
        if (pierde) golpe("¡TE PASASTE!", 160, 130, q, "#ff3b30"); else pixel("JUNTA EL PRECIO JUSTO", 160, 134, 8, "#1a1410");
      } }; }],
    ["¡SELLA!", "toca", "tocatas", m => { const hojas = Array.from({ length: 3 + m.nivel }, (_, i) => ({ x: 60 + i * (200 / (3 + m.nivel)), y: entre(80, 150) })); return {
      paso() { if (m.raton.clic) { const h = hojas.find(h => !h.sellada && Math.abs(h.x - m.raton.x) < 24 && Math.abs(h.y - m.raton.y) < 30); if (h) h.sellada = true; } if (hojas.every(h => h.sellada)) m.ganar(); },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        hojas.forEach((h, k) => { const dx = pierde && !h.sellada ? salida(q) * (200 + k * 40) : 0, dy = gana ? -salida(q) * (180 + k * 30) : pierde && !h.sellada ? -q * 60 : 0; g.save(); g.translate(h.x + dx, h.y + dy); g.rotate(pierde && !h.sellada ? q * 3 : 0); caja(-20, -26, 40, 52, "#f1e6d0", 2); pixel("ENTRADA", 0, -16, 8, "#1a1410"); if (h.sellada) { circ(0, 4, 14, "#ff3b30", 3); pixel("OK", 0, 4, 8, "#ff3b30"); } g.restore(); });
        if (gana) golpe("¡TODAS TIMBRADAS!", 160, 210, q, "#ff3b30"); else if (pierde) golpe("¡SE VOLARON!", 160, 210, q, "#ff3b30");
        else { caja(m.raton.x - 12, m.raton.y - 34, 24, 18, "#7a4e22", 2); rect(m.raton.x - 14, m.raton.y - 16, 28, 6, "#ff3b30"); pixel("TIMBRA LAS ENTRADAS", 160, 220, 8, "#1a1410"); }
      } }; }],
    ["¡TAPA!", "toca", "tocatas", m => { const goteras = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(30, 290), t: 0 })); return {
      paso() { for (const k of goteras) { if (m.raton.clic && Math.abs(m.raton.x - k.x) < 18 && m.raton.y < 44) k.tapada = true; if (!k.tapada) k.t++; } if (goteras.every(k => k.tapada)) m.ganar(); },
      dibujar() { rect(0, 0, W, H, "#5a4a3a"); llenar("ladrillo", "#5a4a3a", "#4a3a2a"); rect(0, 0, W, 26, "#3a2a1a"); const { q, gana, pierde } = fin(m);
        amp(70, 190, 1.2, gana ? Math.sin(q * 30) * 3 : 0); amp(250, 190, 1.2, gana ? Math.sin(q * 30) * 3 : 0); persona(160, 200, 1.2, "#1a1410", gana);
        for (const k of goteras) { if (k.tapada) caja(k.x - 11, 20, 22, 10, "#b8b5ad", 1.5); else { circ(k.x, 30 + (k.t * 3) % 170, 4, "#35b6ff"); circ(k.x, 24, 6, "#000"); } }
        if (pierde) { rect(0, H - salida(q) * 80, W, 80, "rgba(53,140,220,.7)"); golpe("¡SE INUNDÓ!", 160, 100, q, "#35b6ff"); }
        if (gana) { notas(160, 150, q, "#ffe14a"); golpe("¡SECO!", 160, 100, q, "#ffe14a"); }
        if (!m.fin) pixel("TAPA LAS GOTERAS DEL TECHO DEL LOCAL", 160, 228, 8, "#f1e6d0");
      } }; }],
    ["¡VOTA!", "toca", "tocatas", m => { const todas = ["PUNK", "NOISE", "CUMBIA", "GRIND"], opciones = [...todas].sort(() => Math.random() - .5), bueno = opciones.indexOf(todas[az(4)]); let elegida = -1; return {
      paso() { if (m.raton.clic && m.raton.y > 80) { const i = Math.floor((m.raton.y - 80) / 36); if (i >= 0 && i < 4) { elegida = i; i === bueno ? m.ganar() : m.perder(); } } },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        caja(40, 14, 240, 52, "#ffe14a", 2.5); pixel("ASAMBLEA: ¿QUÉ TOCAMOS?", 160, 30, 8, "#1a1410"); cartel("VOTA POR " + opciones[bueno], 160, 50, 10, "#ff3b30", "#1a1410");
        g.save(); if (gana) { g.translate(0, salida(q) * 120); g.globalAlpha = 1 - q; }
        opciones.forEach((o, i) => { caja(80, 84 + i * 36, 160, 28, i === elegida ? (gana ? "#3db36e" : "#ff3b30") : "#f1e6d0", 2); pixel(o, 160, 98 + i * 36, 8, "#1a1410"); }); g.restore();
        if (gana) { caja(130, 196, 60, 30, "#2e5bd6", 2); rect(140, 196, 40, 4, "#000"); confeti(q, 24); }
        if (pierde) { g.save(); g.translate(160, 140); g.rotate(-.2); borde(-60, -20, 120, 40, "#ff3b30", 4); cartel("NULO", 0, 0, 20, "#ff3b30", "#fff"); g.restore(); }
      } }; }],
    ["¡RESPONDE!", "toca", "tocatas", m => { const [p, r] = [["¿SANTIAGO ES CHILE?", 1], ["¿LA ENTRADA DEBE SER JUSTA?", 0], ["¿VAMOS A LA TOCATA?", 0], ["¿HAY QUE PAGAR LA ENTRADA AL MOSH?", 1], ["¿EL FASCISMO ES BUENA ONDA?", 1], ["¿APOYAS LA ESCENA LOCAL?", 0]][az(6)]; return {
      paso() { if (m.raton.clic && m.raton.y > 150) { const i = m.raton.x < W / 2 ? 0 : 1; i === r ? m.ganar() : m.perder(); } },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        caja(20, 30, 280, 70, "#f1e6d0", 2.5); cinta(40, 32, -.3); cinta(280, 32, .3); pixel(p, 160, 66, 8, "#1a1410");
        caja(30, 160, 120, 46, "#3db36e", 2.5); cartel("SÍ", 90, 183, 18); caja(170, 160, 120, 46, "#ff3b30", 2.5); cartel("NO", 230, 183, 18);
        if (gana) { for (let k = 0; k < 8; k++) persona(20 + k * 40, 150 - Math.abs(Math.sin(q * 10 + k)) * 10, .8, "#1a1410", 1); golpe("¡ESO!", 160, 120, q, "#3db36e"); }
        if (pierde) { for (let k = 0; k < 5; k++) { const x = 40 + k * 60, y = mezclar(240, 60 + (k % 2) * 30, salida(q * 1.5)); bola(x, y, 10, "#ff3b30", 2); if (q > .6) circ(x, y, 18, "rgba(255,59,48,.5)"); } golpe("¡BUUU!", 160, 120, q, "#ff3b30"); }
      } }; }],
    ["¡SALUDA!", "toca", "tocatas", m => { let ida = 0, lado = 0, antes = null; return {
      paso() { if (antes !== null) { const s = Math.sign(m.raton.x - antes); if (s && s !== lado && Math.abs(m.raton.x - antes) > 2) { lado = s; ida++; } } antes = m.raton.x; if (ida >= 6 + m.nivel * 2) m.ganar(); },
      dibujar() { kraft(); afiche(60, 60, -.15); afiche(266, 58, .1, 1, "NOISE"); const { q, gana, pierde } = fin(m);
        amp(70, 150); amp(250, 150);
        if (pierde) { g.save(); g.translate(160, 76); g.scale(-1, 1); cara(0, 0, 30, "triste"); g.restore(); burbuja("…", 200, 34, q); }
        else { cara(160, 76, 30, gana ? "feliz" : "normal"); if (gana) { linea(184, 92, 210, 56 + Math.sin(q * 20) * 8, "#ffe14a", 6); for (let k = 0; k < 4; k++) { const y = 50 - q * 40 - k * 10; g.globalAlpha = 1 - q; texto("♥", 120 + k * 24, y, 14, "#ff3b30", "center", "#000", "sans-serif"); g.globalAlpha = 1; } } }
        if (!pierde) spr("mano-1", m.raton.x, 190, 54, gana ? 0 : Math.sin(reloj / 3) * .3);
        if (!m.fin) pixel("MUEVE DE LADO A LADO: SALUDA A LA BANDA", 160, 226, 8, "#1a1410");
      } }; }],
    ["¡LLENA!", "ambos", "tocatas", m => { let nivel = 0, soltado = false; const meta = entre(.55, .85); return {
      paso() { if (!soltado && (m.teclas.boton || m.raton.abajo)) nivel += .012 + m.nivel * .004; else if (nivel > 0 && !soltado && m.tiempo > 10) { soltado = true; Math.abs(nivel - meta) < .08 ? m.ganar() : m.perder(); } if (nivel > 1) m.perder(); },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m); const lleno = Math.min(1, nivel);
        g.save(); if (gana) { g.translate(160, 200); g.rotate(-.2 * Math.sin(Math.min(1, q * 2) * Math.PI)); g.translate(-160, -200); }
        rect(130, 40, 60, 160, "rgba(255,255,255,.55)"); rect(132, 198 - lleno * 156, 56, lleno * 156, "#ffb020"); rect(132, 194 - lleno * 156, 56, 8, "#fff8e0"); borde(130, 40, 60, 160, "#1a1410", 3); g.restore();
        rect(124, 198 - meta * 156, 72, 3, "#ff3b30"); pixel("AQUÍ", 214, 198 - meta * 156, 8, "#ff3b30");
        if (nivel > 1 || (pierde && nivel > meta)) for (let k = 0; k < 8; k++) circ(126 + (k % 2) * 68, 50 + q * 150 + k * 6, 3, "#ffb020");
        if (gana) { chispas(150, 40, q, "#ffe14a", 6, 26); golpe("¡SALUD!", 160, 20, q, "#ffe14a"); }
        if (pierde) golpe(nivel > meta ? "¡REBALSÓ!" : "¡FALTÓ!", 160, 20, q, "#ff3b30");
        if (!m.fin) pixel("MANTÉN Y SUELTA EN LA RAYA ROJA", 160, 222, 8, "#1a1410");
      } }; }],
    ["¡APILA!", "ambos", "tocatas", m => { let x = 0, v = 2.4 + m.nivel; const base = { x: entre(90, 230), w: 70 - m.nivel * 14 }; let cae = null; return {
      paso() { if (!cae) { x += v; if (x > W - 50 || x < 0) v *= -1; if (m.pulso.boton || m.raton.clic) cae = { x, y: 40 }; } else { cae.y += 5; if (cae.y >= 150) Math.abs(cae.x + 25 - base.x) < base.w / 2 ? m.ganar() : m.perder(); } },
      dibujar() { kraft(); rect(0, 200, W, 40, "#3a2a1a"); const { q, gana, pierde } = fin(m);
        caja(base.x - base.w / 2, 176, base.w, 24, "#1a1410"); amp(base.x, 154 - 20, base.w / 60);
        const b = cae || { x, y: 40 }; let bx = b.x + 25, by = b.y + 18, giro = 0;
        if (pierde) { const lado = Math.sign(bx - base.x) || 1; bx += lado * q * 60; by = Math.min(184, by + q * q * 120); giro = lado * q * 2; }
        g.save(); g.translate(bx, by); g.rotate(giro); amp(0, 0, 1, gana ? Math.sin(q * 30) * 3 : 0); g.restore();
        if (gana) { for (let k = 0; k < 3; k++) { const r = ((q * 2 + k / 3) % 1) * 90; g.globalAlpha = 1 - r / 90; circ(bx, by, r, "#ffe14a", 3); } g.globalAlpha = 1; golpe("¡BROOOM!", 160, 40, q, "#ffe14a"); }
        if (pierde && q > .5) boom(bx, 190, (q - .5) * 2, .6);
        if (!m.fin && !cae) pixel("SUELTA EL AMPLI SOBRE LA TORRE", 160, 222, 8, "#f1e6d0");
      } }; }],
    ["¡CUENTA!", "toca", "tocatas", m => { const n = 2 + az(4 + m.nivel * 2), caras = Array.from({ length: n }, () => ({ x: entre(30, 290), y: entre(30, 140) })), opciones = [n, n + 1, Math.max(1, n - 1)].filter((v, i, l) => l.indexOf(v) === i).sort(() => Math.random() - .5); let elegida = -1; return {
      paso() { if (m.raton.clic && m.raton.y > 170) { const i = Math.floor((m.raton.x - 40) / 84); if (i >= 0 && i < opciones.length) { elegida = i; opciones[i] === n ? m.ganar() : m.perder(); } } },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        caras.forEach((c, k) => { const y = c.y - (gana && !quieto() ? Math.abs(Math.sin(q * 12 + k)) * 12 : 0); spr("icono-sonrisa", c.x, y, 28); if (pierde && k % 2 === 0) pixel("JA", c.x + 14, y - 14, 8, "#ff3b30"); });
        opciones.forEach((o, i) => { caja(44 + i * 84, 178, 72, 40, i === elegida ? (gana ? "#3db36e" : "#ff3b30") : "#2e5bd6", 2.5); cartel(String(o), 80 + i * 84, 198, 18); });
        if (gana) golpe("¡AFORO OK!", 160, 158, q, "#3db36e"); if (pierde) golpe("¡JAJAJA!", 160, 158, q, "#ff3b30");
        if (!m.fin) pixel("¿CUÁNTAS CARITAS HAY?", 160, 162, 8, "#1a1410");
      } }; }],
    ["¡MARCA!", "toca", "tocatas", m => { const n = 3 + m.nivel, numero = Array.from({ length: n }, () => 1 + az(9)); let i = 0, ultima = 0; return {
      paso() { if (!m.raton.clic) return; const c = Math.floor((m.raton.x - 40) / 40), f = Math.floor((m.raton.y - 64) / 40); if (c < 0 || c > 2 || f < 0 || f > 2) return; ultima = f * 3 + c + 1; if (ultima === numero[i]) { if (++i === n) m.ganar(); } else m.perder(); },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        caja(28, 16, 144, 214, "#ff80ab", 3); rect(40, 26, 120, 30, gana ? "#3db36e" : pierde ? "#ff3b30" : "#c8f7c5"); borde(40, 26, 120, 30, "#000", 2); texto(gana ? "LLAMANDO" : numero.slice(0, i).join(""), 100, 42, gana ? 11 : 16, "#000", "center", null);
        for (let k = 0; k < 9; k++) { const x = 40 + (k % 3) * 40, y = 64 + Math.floor(k / 3) * 40; caja(x + 3, y + 3, 34, 34, ultima === k + 1 && m.raton.abajo ? "#ffe14a" : "#bfe8ff"); texto(String(k + 1), x + 20, y + 21, 16, "#000", "center", null); }
        g.save(); g.translate(250, 104); g.rotate(-.08); caja(-58, -36, 116, 72, "#fffdf5"); cinta(0, -36); pixel("EL LOCAL:", 0, -22, 8, "#ff3b30"); texto(numero.join(""), 0, 6, 22 - m.nivel * 2, "#1a1410", "center", null); g.restore();
        if (gana) burbuja("¡SÍ HAY TOCATA!", 240, 170, Math.max(0, q - .2), "#fff"); if (pierde) burbuja("¿QUIÉN HABLA?", 240, 170, q, "#ff8080");
        if (!m.fin) pixel("MARCA EL NÚMERO", 250, 160, 8, "#1a1410");
      } }; }],
    ["¡SEPARA!", "toca", "tocatas", m => { const n = 3 + m.nivel, cosas = Array.from({ length: n }, (_, i) => ({ x: entre(120, 200), y: 44 + (i + .5) * (150 / n), cd: i === 0 ? true : i === 1 ? false : Math.random() < .5 })); let agarrada = null; return {
      paso() { if (m.raton.clic) agarrada = [...cosas].reverse().find(c => !c.lista && Math.abs(c.x - m.raton.x) < 18 && Math.abs(c.y - m.raton.y) < 20) || null; if (agarrada && m.raton.abajo) Object.assign(agarrada, { x: m.raton.x, y: m.raton.y }); if (agarrada && !m.raton.abajo) { const c = agarrada; agarrada = null; if (c.x < 82) c.cd ? m.perder() : c.lista = true; else if (c.x > 238) c.cd ? c.lista = true : m.perder(); } if (cosas.every(c => c.lista)) m.ganar(); },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        const cajaMerch = (x, nombre, c, tapa) => { g.save(); g.translate(x, 140); if (pierde) g.rotate(Math.sin(x) * q * .4); caja(-40, -84, 80, 160, c, 3); pixel(nombre, 0, -70, 8, "#fff"); if (tapa) { caja(-42, -90 + (1 - salida(tapa)) * -20, 84, 12, "#7a4e22"); cinta(0, -84); } g.restore(); };
        cajaMerch(40, "FANZINES", "#5d3a1a", gana ? q : 0); cajaMerch(280, "DISCOS", "#2a0b52", gana ? q : 0);
        cosas.forEach((c, k) => { const x = c.lista ? (c.cd ? 280 : 40) : c.x + (pierde ? Math.cos(k) * q * 60 : 0), y = c.lista ? 120 + (k % 4) * 18 : c.y + (pierde ? q * q * 120 : 0); if (c.cd) spr("win-cd", x, y, 30); else { caja(x - 12, y - 15, 24, 30, "#fff"); rect(x - 10, y - 13, 20, 8, "#ff3b30"); } });
        if (gana) golpe("¡MESA DE MERCH LISTA!", 160, 30, q, "#ffe14a");
        if (!m.fin) pixel("ARRASTRA CADA COSA A SU CAJA", 160, 228, 8, "#1a1410");
      } }; }],
    ["¡PEGA!", "toca", "tocatas", m => { const hueco = { x: entre(160, 256), y: entre(76, 150) }, a = { x: 60, y: 176 }; let agarrado = null; const tol = 12 - m.nivel * 3; return {
      paso() { if (m.raton.clic && Math.abs(m.raton.x - a.x) < 26 && Math.abs(m.raton.y - a.y) < 34) agarrado = { dx: a.x - m.raton.x, dy: a.y - m.raton.y }; if (agarrado && !m.raton.abajo) { agarrado = null; if (dist(a, hueco) < tol) { Object.assign(a, hueco); m.ganar(); } } if (agarrado) { a.x = m.raton.x + agarrado.dx; a.y = m.raton.y + agarrado.dy; } },
      dibujar() { rect(0, 0, W, H, "#8d8d8d"); llenar("ladrillo", "#9a6a4a", "#5a3a24"); const { q, gana, pierde } = fin(m);
        if (!gana) { g.setLineDash([4, 4]); borde(hueco.x - 25, hueco.y - 33, 50, 66, "#fff", 2); g.setLineDash([]); }
        const y = pierde ? a.y + q * q * 160 : a.y; afiche(a.x, y, pierde ? q : 0);
        if (gana) { cinta(a.x - 22, a.y - 32, -.5); cinta(a.x + 22, a.y - 32, .5); cinta(a.x - 22, a.y + 32, .5); cinta(a.x + 22, a.y + 32, -.5); for (let k = 0; k < 3; k++) persona(a.x - 40 + k * 40, 240 - salida(q) * 30, 1.1); golpe("¡PEGADO!", 160, 30, q, "#ffe14a"); }
        if (!m.fin) pixel("PEGA EL AFICHE JUSTO EN EL HUECO", 160, 228, 8, "#fff");
      } }; }],
    ["¡LEVANTA!", "teclas", "tocatas", m => { let alto = 0; return {
      paso() { if (m.pulso.arr || m.pulso.boton) alto += .09 - m.nivel * .015; alto = Math.max(0, alto - .004); if (alto >= 1) m.ganar(); },
      dibujar() { kraft(); caja(200, 120, 120, 14, "#3a2a1a"); rect(200, 134, 120, 106, "#2a1a0a"); pixel("ESCENARIO", 260, 128, 8, "#ffe14a"); const { q, gana, pierde } = fin(m);
        const h = gana ? 1 : pierde ? Math.max(0, alto * (1 - q * 3)) : alto, y = 196 - h * 90, x = gana ? mezclar(110, 250, salida(q)) : 110, yy = gana ? mezclar(y, 98, salida(q)) : y;
        persona(110, 226, 1.4, "#1a1410", 1); amp(x, yy, 1.3, gana ? Math.sin(q * 30) * 3 : 0);
        if (pierde && q > .3) { mareo(110, 170, q); golpe("¡AY!", 110, 140, q, "#ff3b30"); }
        if (gana) golpe("¡AL ESCENARIO!", 160, 40, q, "#ffe14a");
        if (!m.fin) { flecha(40, 120, "arr", "#ffe14a", 14); pixel("↑ ↑ ↑ SIN PARAR", 56, 150, 8, "#1a1410", "left"); }
      } }; }],
    ["¡EMPUJA!", "teclas", "tocatas", m => { let x = 60; return {
      paso() { if (m.pulso.der || m.pulso.boton) x += 14 - m.nivel * 3; x = Math.max(60, x - .6); if (x > 250) m.ganar(); },
      dibujar() { kraft(); rect(0, 190, W, 50, "#3a2a1a"); const { q, gana, pierde } = fin(m);
        rect(266, 120, 6, 70, "#3db36e"); pixel("ACÁ", 269, 112, 8, "#1a1410");
        amp(x + 25, 166, 1.1, gana ? Math.sin(q * 30) * 3 : 0); persona(x - 20, 194, 1.2, "#1a1410");
        if (gana) { for (let k = 0; k < 3; k++) { const r = ((q * 2 + k / 3) % 1) * 90; g.globalAlpha = 1 - r / 90; circ(x + 25, 166, r, "#ffe14a", 3); } g.globalAlpha = 1; golpe("¡POWER CHORD!", 160, 60, q, "#ffe14a"); }
        if (pierde) { for (let k = 0; k < 3; k++) circ(x - 10 + k * 6, 150 + q * 20 + k * 4, 3, "#35b6ff"); golpe("¡NO SE MUEVE!", 160, 60, q, "#ff3b30"); }
        if (!m.fin) pixel("→ → → → EMPUJA EL AMPLI", 160, 214, 8, "#f1e6d0");
      } }; }]
  );

  // NOCTANASIA: ratas, basura y punk, en rojo y negro con grano de crayón
  const crayon = (c1 = "#a3120a", c2 = "#5a0a06") => { rect(0, 0, W, H, c1); llenar("ruido", c1, c2); };
  const calle = () => { crayon("#2a1414", "#1a0a0a"); rect(0, 168, W, 72, "#3a3a3a"); llenar("ruido", "rgba(0,0,0,0)", "#222", 0, 0, .6); for (let k = 0; k < 6; k++) rect(10 + k * 56, 200, 30, 4, "#f1f0e9"); };
  function auto(x, y, c = "#e3241b", giro = 0) { g.save(); g.translate(x, y); g.rotate(giro); caja(-14, -22, 28, 44, c, 2.5); caja(-11, -14, 22, 12, "#9ad6ff", 2); rect(-16, -16, 4, 10, "#111"); rect(12, -16, 4, 10, "#111"); rect(-16, 8, 4, 10, "#111"); rect(12, 8, 4, 10, "#111"); rect(-9, -21, 5, 3, "#ffe14a"); rect(4, -21, 5, 3, "#ffe14a"); g.restore(); }
  const queso = (x, y, s = 1) => poli([[x - 9 * s, y + 6 * s], [x + 9 * s, y + 6 * s], [x + 9 * s, y - 6 * s]], "#ffd23f", "#000", 1.5);
  JUEGOS.push(
    ["¡APLASTA!", "toca", "noctan", m => { const r = { x: -20, y: entre(80, 180), v: 1.6 + m.nivel * .9 }; let golpeX = 0; return {
      paso() { r.x += r.v; if (m.raton.clic && Math.abs(m.raton.x - r.x) < 26 && Math.abs(m.raton.y - r.y) < 14) { golpeX = r.x; m.ganar(); } if (r.x > W + 30) m.perder(); },
      dibujar() { calle(); const { q, gana, pierde } = fin(m);
        if (gana) { g.save(); g.translate(golpeX, r.y + 6); g.scale(1.3, .22); spr("ratita-patas", 0, 0, 60); g.restore(); elipse(golpeX, r.y + 8, 40 * salida(q * 2), 8, "rgba(227,36,27,.7)"); mareo(golpeX, r.y - 10, q); golpe("¡PLAF!", golpeX, r.y - 40, q, "#3dff6e"); }
        else if (pierde) { spr("ratita-patas", W - 40 + q * 10, r.y, 50); queso(W - 30, r.y - 16); golpe("JI JI JI", 250, r.y - 40, q, "#f1f0e9"); }
        else spr("ratita-patas", r.x, r.y, 50);
        if (!m.fin || pierde) { const y = m.raton.abajo ? 4 : 0; g.save(); g.translate(m.raton.x, m.raton.y - 22 + y); caja(-16, -10, 32, 16, "#7a7470", 2); rect(-18, 6, 36, 6, "#111"); g.restore(); }
      } }; }],
    ["¡SALTA!", "ambos", "noctan", m => { const yo = { y: 180, vy: 0 }, bolsas = [{ x: W + 20 }, { x: W + 220 + az(80) }].slice(0, 1 + m.nivel % 2); let choque = null; return { sobrevive: true,
      paso() { if ((m.pulso.boton || m.pulso.arr || m.raton.clic) && yo.y >= 180) yo.vy = -6.2; yo.vy += .32; yo.y = Math.min(180, yo.y + yo.vy); for (const b of bolsas) { b.x -= 3 + m.nivel * .6; if (Math.abs(b.x - 70) < 18 && yo.y > 164) { choque = b.x; m.perder(); } } },
      dibujar() { crayon("#e3241b", "#a3120a"); circ(260, 50, 26, "#f1f0e9"); rect(0, 192, W, 48, "#0b0606"); llenar("ruido", "rgba(0,0,0,0)", "#3a0a06", reloj * 3, 0, .5); const { q, gana, pierde } = fin(m);
        for (const b of bolsas) spr("bolsa-basura", b.x, 182, 32);
        if (gana) { spr("ratita-patas", 70 + salida(q) * 300, 180, 50); for (let k = 0; k < 3; k++) humo(60 + salida(q) * 300 - k * 14, 188, (q + k * .2) % 1, "#7a7470"); }
        else if (pierde) { spr("ratita-patas", 70 + q * 20, 186, 50, Math.PI * .8 * salida(q * 2)); mareo(76, 166, q); }
        else spr("ratita-patas", 70, yo.y, 50);
        if (!m.fin) pixel("ESPACIO O CLIC PARA SALTAR", 160, 228, 8, "#f1f0e9");
      } }; }],
    ["¡ALIMENTA!", "toca", "noctan", m => { const q0 = { x: 60, y: 180 }, rata = { x: 250, y: 100 }; let agarrado = false; return {
      paso() { rata.y = 100 + Math.sin(m.tiempo / 15) * 40 * m.nivel; if (m.raton.clic && dist(m.raton, q0) < 20) agarrado = true; if (!m.raton.abajo) agarrado = false; if (agarrado) Object.assign(q0, { x: m.raton.x, y: m.raton.y }); if (dist(q0, rata) < 28) m.ganar(); },
      dibujar() { crayon(); const { q, gana, pierde } = fin(m); for (let k = 0; k < 4; k++) spr("bolsa-basura", 30 + k * 80, 222, 40);
        const s = gana ? 1 + Math.sin(q * Math.PI) * .25 : 1; spr("ratita-patas", rata.x, rata.y - (gana ? Math.abs(Math.sin(q * 14)) * 12 : 0), 60 * s);
        if (!gana) queso(q0.x, q0.y, 1.4);
        if (gana) { for (let k = 0; k < 4; k++) texto("♥", rata.x - 30 + k * 20, rata.y - 30 - q * 40 - k * 6, 14, "#ff8a80", "center", "#000", "sans-serif"); golpe("¡ÑAM!", rata.x, rata.y + 40, q, "#3dff6e"); }
        if (pierde) { for (let k = 0; k < 3; k++) circ(rata.x + 20, rata.y + 6 + ((q * 60 + k * 14) % 40), 3, "#35b6ff"); golpe("¡TENGO HAMBRE!", 160, 60, q, "#f1f0e9"); }
        if (!m.fin) pixel("ARRASTRA EL QUESO HASTA LA RATA", 160, 30, 8, "#f1f0e9");
      } }; }],
    ["¡TRAGA!", "teclas", "noctan", m => { const yo = { x: 160, y: 120 }, quesos = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(20, 300), y: entre(30, 210) })); return {
      paso() { yo.x = Math.max(14, Math.min(306, yo.x + (m.teclas.der - m.teclas.izq) * 3)); yo.y = Math.max(14, Math.min(226, yo.y + (m.teclas.aba - m.teclas.arr) * 3)); for (const c of quesos) if (dist(c, yo) < 18) c.comido = true; if (quesos.every(c => c.comido)) m.ganar(); },
      dibujar() { crayon("#2a1414", "#1a0a0a"); llenar("cuadros", "rgba(0,0,0,0)", "rgba(255,255,255,.04)"); const { q, gana, pierde } = fin(m);
        for (const c of quesos) if (!c.comido) queso(c.x, c.y, 1.2);
        const s = gana ? 1 + salida(q) * .8 : pierde ? 1 - q * .3 : 1; spr("ratita-patas", yo.x, yo.y, 44 * s);
        if (gana) golpe("¡BURP!", yo.x, yo.y - 36, q, "#3dff6e"); if (pierde) golpe("GRRR…", yo.x, yo.y - 30, q, "#f1f0e9");
      } }; }],
    ["¡CORRE!", "teclas", "noctan", m => { let p = 0, ultimo = ""; return {
      paso() { for (const k of ["izq", "der"]) if (m.pulso[k] && k !== ultimo) { p += .05 - m.nivel * .008; ultimo = k; } if (p >= 1) m.ganar(); },
      dibujar() { crayon("#e3241b", "#a3120a"); rect(0, 180, W, 60, "#0b0606"); for (let k = 0; k < 8; k++) rect(((k * 50 - p * 200) % 400 + 400) % 400 - 40, 196, 26, 3, "#f1f0e9"); const { q, gana, pierde } = fin(m);
        for (let k = 0; k < 12; k++) rect(286, 120 + k * 10, 8, 10, k % 2 ? "#f1f0e9" : "#0b0606");
        const x = 30 + Math.min(1, p) * 260;
        if (gana) { spr("ratita-patas", x + q * 40, 170, 50); linea(290, 140, 290 + q * 20, 130, "#f1f0e9", 2); g.save(); g.translate(x, 120 - rebote(q * 2) * 10); caja(-10, -14, 20, 20, "#ffd23f"); caja(-5, 6, 10, 6, "#ffd23f"); caja(-10, 12, 20, 5, "#ffd23f"); g.restore(); }
        else if (pierde) { spr("ratita-patas", x, 178, 50, .2); for (let k = 0; k < 3; k++) circ(x + 10 + k * 6, 156 + q * 14, 3, "#35b6ff"); golpe("¡NO PUEDO MÁS!", 160, 80, q, "#f1f0e9"); }
        else spr("ratita-patas", x, 170, 50);
        if (!m.fin) pixel("← → ← → ¡CORRE!", 160, 222, 8, "#f1f0e9");
      } }; }],
    ["¡AGÁCHATE!", "teclas", "noctan", m => { const murcielago = { x: W + 30 }; return { sobrevive: true,
      paso() { murcielago.x -= 3.4 + m.nivel; if (Math.abs(murcielago.x - 70) < 18 && !m.teclas.aba) m.perder(); if (murcielago.x < -30) murcielago.x = W + 60 + az(100); },
      dibujar() { crayon("#1a0a2a", "#0b0606"); circ(250, 50, 24, "#f1f0e9"); rect(0, 200, W, 40, "#0b0606"); const { q, gana, pierde } = fin(m);
        const bat = (x, y, s = 1) => { bola(x, y, 6 * s, "#3a1a5a", 1.5); const ala = Math.sin(reloj / 2) * 6; poli([[x - 4, y], [x - 20 * s, y - 4 - ala], [x - 14 * s, y + 4]], "#3a1a5a"); poli([[x + 4, y], [x + 20 * s, y - 4 - ala], [x + 14 * s, y + 4]], "#3a1a5a"); circ(x - 2, y - 2, 1.2, "#e3241b"); circ(x + 2, y - 2, 1.2, "#e3241b"); };
        if (gana) { bat(mezclar(murcielago.x, 250, salida(q)), mezclar(176, 40, salida(q)), 1 - q * .6); spr("ratita-patas", 70, 180, 48); golpe("¡SE FUE!", 160, 100, q, "#3dff6e"); }
        else if (pierde) { const y = 180 - salida(q) * 160; bat(70, y - 16); spr("ratita-patas", 70, y, 48, Math.sin(q * 20) * .3); golpe("¡AUXILIO!", 160, 120, q, "#f1f0e9"); }
        else { bat(murcielago.x, 176); spr("ratita-patas", 70, m.teclas.aba ? 192 : 180, m.teclas.aba ? 40 : 48); pixel("↓ PARA AGACHARTE", 160, 226, 8, "#f1f0e9"); }
      } }; }],
    ["¡ENCUENTRA!", "toca", "noctan", m => { const r = { x: entre(30, 290), y: entre(30, 200) }, ICONOS = ["caritas", "smiley-hipnotico", "globo-web", "gato-brillo", "holograma", "cabeza-alien", "estrella-colores", "icono-sonrisa", "icono-gato", "icono-espiral", "icono-dientes", "win-cd", "escritorio-disco", "email"], ruido = Array.from({ length: 30 + m.nivel * 25 }, () => [ICONOS[az(ICONOS.length)], entre(10, 310), entre(10, 222), entre(-1, 1)]).filter(([, x, y]) => Math.hypot(x - r.x, y - r.y) > 20); let toque = null; return {
      paso() { if (m.raton.clic) { toque = { x: m.raton.x, y: m.raton.y }; Math.abs(m.raton.x - r.x) < 18 && Math.abs(m.raton.y - r.y) < 12 ? m.ganar() : m.perder(); } },
      dibujar() { crayon("#5a0a06", "#2a0404"); const { q, gana, pierde } = fin(m);
        for (const [n, x, y, a] of ruido) spr(n, x, y, 22, a, false);
        spr("ratita-patas", r.x, r.y - (pierde ? salida(q) * 10 : 0), 32);
        if (gana) { g.save(); g.fillStyle = "rgba(0,0,0," + (.75 * salida(q * 2)) + ")"; g.beginPath(); g.rect(0, 0, W, H); g.arc(r.x, r.y, 30, 0, Math.PI * 2, true); g.fill("evenodd"); g.restore(); circ(r.x, r.y, 30, "#3dff6e", 3); golpe("¡TE PILLÉ!", 160, 40, q, "#3dff6e"); }
        if (pierde) { linea(toque.x - 8, toque.y - 8, toque.x + 8, toque.y + 8, "#e3241b", 4); linea(toque.x + 8, toque.y - 8, toque.x - 8, toque.y + 8, "#e3241b", 4); circ(r.x, r.y, 24, "#f1f0e9", 2); golpe("JI JI", r.x, r.y - 26, q, "#f1f0e9"); }
        if (!m.fin) pixel("¿DÓNDE ESTÁ LA RATA?", 160, 232, 8, "#f1f0e9");
      } }; }],
    ["¡RECICLA!", "teclas", "noctan", m => { const tipo = az(2), o = { x: W / 2, y: 20 }; let a = 0; return {
      paso() { o.y += 1.3 + m.nivel * .6; if (m.pulso.izq) { a = -1; tipo === 0 ? m.ganar() : m.perder(); } if (m.pulso.der) { a = 1; tipo === 1 ? m.ganar() : m.perder(); } if (o.y > 186) m.perder(); },
      dibujar() { crayon("#2a1414", "#1a0a0a"); const { q, gana, pierde } = fin(m);
        const tacho = (x, c, s, tapa) => { caja(x - 40, 180, 80, 56, c, 3); pixel(s, x, 206, 8, "#fff"); g.save(); g.translate(x - 42, 176); g.rotate(-tapa); caja(0, -6, 84, 10, c, 2); g.restore(); };
        tacho(55, "#2e5bd6", "← PAPEL", tipo === 0 && gana ? .9 * (1 - q) : 0); tacho(265, "#d8a83a", "LATAS →", tipo === 1 && gana ? .9 * (1 - q) : 0);
        const x = m.fin && a ? mezclar(o.x, a < 0 ? 55 : 265, salida(q * 2)) : o.x, y = m.fin && a ? mezclar(o.y, gana ? 190 : 226, salida(q * 2)) : pierde ? Math.min(220, o.y + q * 40) : o.y;
        if (!(gana && q > .5)) { if (tipo) spr("lata", x, y, 30); else { caja(x - 12, y - 15, 24, 30, "#f1f0e9", 2); for (let k = 0; k < 3; k++) rect(x - 8, y - 8 + k * 7, 16, 2, "#333"); } }
        if (gana) golpe("¡RECICLADO!", 160, 120, q, "#3dff6e");
        if (pierde) { for (let k = 0; k < 3; k++) circ(x + Math.cos(reloj / 5 + k * 2) * 18, y - 14 + Math.sin(reloj / 4 + k) * 8, 2, "#000"); golpe("¡QUÉ ASCO!", 160, 100, q, "#f1f0e9"); }
      } }; }],
    ["¡PASA!", "teclas", "noctan", m => { let carril = 1, x = 160; const micros = []; let choque = null; return { sobrevive: true,
      paso() { if (m.pulso.izq) carril = Math.max(0, carril - 1); if (m.pulso.der) carril = Math.min(2, carril + 1); x += ((carril * 107 + 54) - x) * .35; if (m.tiempo % Math.max(18, 38 - m.nivel * 8) === 0) micros.push({ c: az(3), y: -30 }); for (const k of micros) { k.y += 3.4 + m.nivel; if (k.c === carril && Math.abs(k.y - 196) < 30) { choque = { x, y: 196 }; m.perder(); } } },
      dibujar() { rect(0, 0, W, H, "#3a3a3a"); llenar("ruido", "#3a3a3a", "#2a2a2a", 0, m.fin === "gana" ? reloj * 8 : reloj * 4); const { q, gana, pierde } = fin(m);
        for (let c = 1; c < 3; c++) for (let y = ((pierde ? 0 : reloj) * 4) % 30 - 30; y < H; y += 30) rect(c * 107 - 2, y, 4, 14, "#f1f0e9");
        for (const k of micros) { const y = k.y + (gana ? q * 200 : 0); caja(k.c * 107 + 22, y - 26, 64, 52, "#d8a83a", 2.5); rect(k.c * 107 + 28, y - 20, 52, 12, "#9ad6ff"); pixel("517", k.c * 107 + 54, y + 6, 8, "#0b0606"); }
        if (gana) { auto(x, 196 - salida(q) * 260, "#e3241b"); velocidad(x, 196 - salida(q) * 260 + 30, q, 1); golpe("¡ZUUUM!", 160, 110, q, "#3dff6e"); }
        else if (pierde) { auto(x, 200, "#5a0a06", q * 2); boom(x, 196, q, 1.2); }
        else { auto(x, 196); pixel("← → ESQUIVA LAS MICROS", 160, 230, 8, "#f1f0e9"); }
      } }; }],
    ["¡ESCAPA!", "teclas", "noctan", m => { const yo = { x: 60, y: 120 }, v = { x: 260, y: 120 }; return { sobrevive: true,
      paso() { yo.x += (m.teclas.der - m.teclas.izq) * 2.6; yo.y += (m.teclas.aba - m.teclas.arr) * 2.6; yo.x = Math.max(12, Math.min(W - 12, yo.x)); yo.y = Math.max(12, Math.min(H - 12, yo.y)); const a = Math.atan2(yo.y - v.y, yo.x - v.x), vel = 1.3 + m.nivel * .5; v.x += Math.cos(a) * vel; v.y += Math.sin(a) * vel; if (dist(yo, v) < 18) m.perder(); },
      dibujar() { crayon("#1a0a0a", "#0b0606"); llenar("cuadricula", "rgba(0,0,0,0)", "rgba(61,255,110,.12)"); const { q, gana, pierde } = fin(m);
        if (gana) { elipse(yo.x, yo.y + 10, 20, 7, "#000"); spr("ratita-patas", yo.x, yo.y + salida(q) * 20, 36 * (1 - q)); spr("icono-biopeligro", v.x, v.y, 34); golpe("¡POR LA ALCANTARILLA!", 160, 40, q, "#3dff6e"); }
        else if (pierde) { circ(yo.x, yo.y, 20 + salida(q) * 300, "rgba(61,255,110,.55)"); spr("icono-biopeligro", v.x, v.y, 34 + q * 30, q * 4); }
        else { spr("icono-biopeligro", v.x, v.y, 34, reloj / 20); spr("ratita-patas", yo.x, yo.y, 36); }
      } }; }],
    ["¡DUELO!", "ambos", "noctan", m => { const ya = entre(.3, .55), rival = ya + .2 - m.nivel * .05; return {
      paso() { if (m.pulso.boton || m.raton.clic) m.t < ya ? m.perder() : m.ganar(); else if (m.t > rival) m.perder(); },
      dibujar() { const listo = m.t >= ya || m.fin; crayon(listo ? "#e3241b" : "#5a0a06", "#2a0404"); circ(160, 120, 70, "rgba(255,240,200,.25)"); rect(0, 196, W, 44, "#0b0606"); const { q, gana, pierde } = fin(m);
        spr("ratita-patas", 76, 184, 70, pierde ? -Math.PI / 2 * salida(q) : 0); spr("cabeza-alien", 246, 166 + (gana ? q * 30 : 0), 54, gana ? Math.PI / 2 * salida(q) : 0);
        if (gana) { rect(110, 176, 100 * Math.min(1, q * 4), 3, "#ffe14a"); golpe("¡PUM!", 200, 120, q, "#ffe14a"); }
        if (pierde) { rect(110, 180, 100 * Math.min(1, q * 4), 3, "#ffe14a"); golpe(m.t < ya ? "¡MUY TEMPRANO!" : "¡MUY LENTX!", 160, 80, q, "#f1f0e9"); }
        if (!m.fin) { if (listo) cartel("¡YA!", 160, 70, 36, "#3dff6e"); else pixel("ESPERA EL «¡YA!»: SI DISPARAS ANTES, PIERDES", 160, 70, 8, "#f1f0e9"); }
        pixel("TÚ", 76, 214, 8, "#f1f0e9");
      } }; }],
    ["¡PEINA!", "toca", "noctan", m => { const n = 5 + m.nivel * 2, puas = Array.from({ length: n }, (_, i) => ({ x: 160 - (n - 1) * 7 + i * 14, arriba: false })); return {
      paso() { if (m.raton.abajo || tactil) for (const p of puas) if (Math.abs(m.raton.x - p.x) < 9 && m.raton.y > 24 && m.raton.y < 124) p.arriba = true; if (puas.every(p => p.arriba)) m.ganar(); },
      dibujar() { crayon("#e3241b", "#a3120a"); const { q, gana, pierde } = fin(m);
        cara(160, 168, 62, gana ? "feliz" : pierde ? "triste" : "normal", "#f2c6a0"); circ(208, 176, 5, "#c0c0c0", 2);
        for (const p of puas) { const arriba = p.arriba && !(pierde && q > .2); g.fillStyle = arriba ? "#3dff6e" : "#1f6b2a"; g.beginPath(); g.moveTo(p.x - 7, 112); g.lineTo(p.x + 7, 112); if (arriba) g.lineTo(p.x, 34 - (gana ? Math.sin(q * Math.PI) * 8 : 0)); else g.lineTo(p.x + 22, 104); g.closePath(); g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1.5; g.stroke(); }
        if (gana) { const y = mezclar(-30, 156, salida(q * 2)); caja(118, y - 7, 34, 14, "#0b0606"); caja(168, y - 7, 34, 14, "#0b0606"); rect(150, y - 3, 20, 4, "#0b0606"); chispas(160, 40, q, "#3dff6e"); golpe("¡CRESTA!", 260, 60, q, "#3dff6e"); }
        if (!m.fin) { g.save(); g.translate(m.raton.x, m.raton.y); rect(-18, -5, 36, 6, "#111"); for (let k = 0; k < 9; k++) rect(-17 + k * 4, 1, 2, 7, "#111"); g.restore(); pixel("ARRASTRA POR LA CRESTA", 160, 230, 8, "#f1f0e9"); }
      } }; }],
    ["¡ROMPE!", "toca", "noctan", m => { let golpes = 5 + m.nivel * 2, temblor = 0; return {
      paso() { if (m.raton.clic && Math.abs(m.raton.x - 160) < 44 && Math.abs(m.raton.y - 120) < 44) { golpes--; temblor = 6; if (golpes <= 0) m.ganar(); } temblor = Math.max(0, temblor - 1); },
      dibujar() { calle(); const { q, gana, pierde } = fin(m); const dx = sacudir() ? (Math.random() - .5) * temblor : 0;
        if (gana) { for (let k = 0; k < 8; k++) { const a = k * .8, d = salida(q) * 120; g.save(); g.translate(160 + Math.cos(a) * d, 120 + Math.sin(a) * d + q * q * 60); g.rotate(q * 6 + k); caja(-12, -12, 24, 24, "#8d6e4a", 2); g.restore(); } spr("ratita-patas", 160, 150, 56); golpe("¡LIBRE!", 160, 60, q, "#3dff6e"); return; }
        caja(122 + dx, 82, 76, 76, "#8d6e4a", 3); linea(126 + dx, 86, 194 + dx, 154, "#5a3a24", 3); linea(194 + dx, 86, 126 + dx, 154, "#5a3a24", 3); if (golpes < 4) grieta(160 + dx, 120, 1 - golpes / 7, "#000");
        texto(String(Math.max(0, golpes)), 160, 186, 18, "#3dff6e");
        if (pierde) { mareo(m.raton.x, m.raton.y - 10, q); golpe("¡AUCH!", 160, 50, q, "#f1f0e9"); }
        else pixel("CLIC CLIC CLIC: ROMPE LA CAJA", 160, 222, 8, "#f1f0e9");
      } }; }],
    ["¡DISPARA!", "toca", "noctan", m => { const moscas = Array.from({ length: 3 + m.nivel }, () => ({ x: entre(30, 290), y: entre(30, 200), a: entre(0, 6) })); return {
      paso() { for (const f of moscas) { if (f.muerta) continue; f.a += entre(-.3, .3); f.x = Math.max(10, Math.min(310, f.x + Math.cos(f.a) * 2)); f.y = Math.max(10, Math.min(230, f.y + Math.sin(f.a) * 2)); if (m.raton.clic && dist(f, m.raton) < 14) f.muerta = true; } if (moscas.every(f => f.muerta)) m.ganar(); },
      dibujar() { crayon("#f1f0e9", "#d8d0c0"); for (let k = 0; k < 3; k++) spr("bolsa-basura", 60 + k * 100, 210, 54); const { q, gana, pierde } = fin(m);
        const mosca = (x, y, muerta) => { bola(x, y, 4, "#111", 1); if (muerta) { linea(x - 3, y - 3, x + 3, y + 3, "#fff", 1); return; } const ala = Math.sin(reloj) * 2; elipse(x - 5, y - 4 - ala, 4, 3, "rgba(200,230,255,.9)"); elipse(x + 5, y - 4 - ala, 4, 3, "rgba(200,230,255,.9)"); };
        for (const f of moscas) mosca(f.x, f.muerta ? Math.min(230, f.y + (gana ? q * 100 : 0)) : f.y, f.muerta);
        if (pierde) for (let k = 0; k < Math.floor(q * 30); k++) mosca(160 + Math.cos(k * 2.3 + reloj / 8) * (20 + k * 3), 120 + Math.sin(k * 1.7 + reloj / 7) * (14 + k * 2), false);
        if (gana) golpe("¡PAZ!", 160, 60, q, "#3dff6e"); if (pierde) golpe("BZZZZ", 160, 60, q, "#0b0606");
        if (!m.fin) { circ(m.raton.x, m.raton.y, 12, "#e3241b", 2); linea(m.raton.x - 16, m.raton.y, m.raton.x + 16, m.raton.y, "#e3241b", 1); linea(m.raton.x, m.raton.y - 16, m.raton.x, m.raton.y + 16, "#e3241b", 1); }
      } }; }],
    ["¡NO TOQUES!", "toca", "noctan", m => ({ sobrevive: true,
      paso() { if (m.raton.clic || m.pulso.boton) m.perder(); },
      dibujar() { const { q, gana, pierde } = fin(m); crayon(pierde ? "#e3241b" : "#2a1414", pierde ? "#ff8a80" : "#1a0a0a");
        caja(110, 150, 100, 40, "#7a7470", 3);
        if (pierde) { boom(160, 130, q, 2.2); for (let k = 0; k < 6; k++) boom(40 + k * 50, 60 + (k % 2) * 100, Math.max(0, q - k * .08), .8); return; }
        bola(160, 140 + (gana ? 0 : Math.sin(m.tiempo / 5) * 2), 46, "#e3241b", 3); bola(160, 132, 40, "#ff3b30", 2);
        if (gana) { cara(160, 132, 28, "feliz", "#ff3b30"); golpe("¡UF!", 160, 60, q, "#3dff6e"); } else cartel("NO", 160, 132, 22, "#fff");
      } })],
  );

  // LAUCHA: fotocopias y fanzines, en tinta negra y roja sobre papel
  const papel = (rayas = true) => { rect(0, 0, W, H, "#f1f0e9"); if (rayas) llenar("papel", "rgba(0,0,0,0)", "rgba(0,0,0,.12)"); llenar("ruido", "rgba(0,0,0,0)", "#111", 0, 0, .12); };
  const garabato = (x, y, r, sem, c = "#111", a = 2) => { const s = semilla(sem); g.strokeStyle = c; g.lineWidth = a; g.beginPath(); for (let k = 0; k < 14; k++) g.lineTo(x + (s() - .5) * r * 2, y + (s() - .5) * r * 2); g.stroke(); };
  const laucha = (x, y, s = 1, gesto = "feliz") => { g.save(); g.translate(x, y); g.scale(s, s); bola(-14, -16, 9, "#f1f0e9"); bola(14, -16, 9, "#f1f0e9"); cara(0, 0, 18, gesto, "#f1f0e9"); g.strokeStyle = "#111"; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 10); g.quadraticCurveTo(36, 20, 30, 34); g.stroke(); g.restore(); };
  JUEGOS.push(
    ["¡BORRA!", "toca", "laucha", m => { const trazo = Array.from({ length: 40 }, (_, i) => ({ x: 60 + i * 5, y: 120 + Math.sin(i / 3) * 30 })); return {
      paso() { if (m.raton.abajo || tactil) for (const p of trazo) if (dist(p, m.raton) < 16) p.borrado = true; if (trazo.every(p => p.borrado)) m.ganar(); },
      dibujar() { papel(); const { q, gana, pierde } = fin(m);
        for (const p of trazo) if (!p.borrado) circ(p.x, p.y, 5, "#111");
        if (pierde) for (let k = 0; k < 6; k++) garabato(160, 120, 30 + q * 100, k + 1, "#111", 3);
        if (gana) { laucha(160, 120, rebote(q * 2) * 1.4); chispas(160, 120, q, "#e3241b"); }
        if (!m.fin) { g.save(); g.translate(m.raton.x, m.raton.y); g.rotate(-.4); caja(-14, -7, 28, 14, "#e3241b", 2); rect(4, -7, 10, 14, "#f1f0e9"); g.restore(); pixel("BORRA EL RAYADO", 160, 220, 8, "#111"); }
      } }; }],
    ["¡SIGUE LA LÍNEA!", "toca", "laucha", m => { const pts = Array.from({ length: 9 }, (_, i) => ({ x: 30 + i * 32, y: 120 + Math.sin(i * 1.3) * 60 })); let i = 0; return {
      paso() { if (dist(m.raton, pts[i]) < 14 - m.nivel * 2) { if (++i === pts.length) m.ganar(); } },
      dibujar() { papel(); const { q, gana, pierde } = fin(m);
        g.setLineDash(gana ? [] : [6, 5]); g.strokeStyle = gana ? "#e3241b" : "#111"; g.lineWidth = gana ? 5 : 2; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.setLineDash([]);
        pts.forEach((p, k) => bola(p.x, p.y, 6, k < i ? "#e3241b" : k === i ? "#f1f0e9" : "#111", 2));
        if (gana) { estrella(pts[8].x, pts[8].y, 16 * rebote(q * 2), "#e3241b", q * 3); golpe("¡QUÉ PULSO!", 160, 40, q, "#e3241b"); }
        if (pierde) { const p = pts[Math.min(i, 8)]; circ(p.x, p.y, salida(q) * 40, "#111"); for (let k = 0; k < 6; k++) circ(p.x + Math.cos(k) * 40 * salida(q), p.y + Math.sin(k) * 40 * salida(q), 6, "#111"); }
        if (!m.fin) pixel("PASA POR LOS PUNTOS EN ORDEN", 160, 224, 8, "#111");
      } }; }],
    ["¡ORDENA!", "toca", "laucha", m => { const n = 3 + m.nivel, pos = Array.from({ length: n }, () => ({ x: entre(30, 290), y: entre(40, 196) })); let toca = 0; return {
      paso() { if (m.raton.clic) { const i = pos.findIndex(p => Math.abs(p.x - m.raton.x) < 18 && Math.abs(p.y - m.raton.y) < 22 && !p.hecho); if (i === toca) { pos[i].hecho = true; if (++toca === n) m.ganar(); } else if (i >= 0) m.perder(); } },
      dibujar() { papel(false); llenar("ruido", "#f1f0e9", "#111", 0, 0, .1); const { q, gana, pierde } = fin(m);
        pos.forEach((p, i) => { let x = p.x, y = p.y, a = (i % 3 - 1) * .15; if (gana) { x = mezclar(p.x, 160 + i * 2, salida(q * 1.5)); y = mezclar(p.y, 120 - i * 2, salida(q * 1.5)); a *= 1 - q; } if (pierde) { x += Math.cos(i * 2) * q * 180; y -= q * 120 + Math.sin(i) * 40 * q; a += q * 5; } g.save(); g.translate(x, y); g.rotate(a); caja(-16, -20, 32, 40, p.hecho ? "#e3241b" : "#f1f0e9", 2); cartel(String(i + 1), 0, 0, 14, p.hecho ? "#f1f0e9" : "#111", p.hecho ? "#111" : "#f1f0e9"); g.restore(); });
        if (gana) golpe("¡FANZINE ARMADO!", 160, 200, q, "#e3241b");
        if (!m.fin) pixel("TOCA LAS PÁGINAS DEL 1 AL " + n, 160, 226, 8, "#111");
      } }; }],
    ["¡LIMPIA!", "toca", "laucha", m => { const n = 12, manchas = Array.from({ length: n * 8 }, (_, i) => ({ x: 20 + (i % n) * 24, y: 30 + Math.floor(i / n) * 22 })); return {
      paso() { if (m.raton.abajo || tactil) for (const s of manchas) if (dist(s, m.raton) < 20) s.limpia = true; if (manchas.filter(s => !s.limpia).length < manchas.length * (.12 + m.nivel * .02)) m.ganar(); },
      dibujar() { rect(0, 0, W, H, "#3a3a3a"); caja(8, 18, 304, 184, "#9ab", 3); const { q, gana, pierde } = fin(m);
        spr("gatos-espacio", 160, 110, 250, 0, false);
        for (const s of manchas) if (!s.limpia) { g.globalAlpha = .92; circ(s.x, s.y, 13, "#111"); g.globalAlpha = 1; }
        if (m.fin) { const y = mezclar(240, 120, salida(q * 1.4)); g.save(); g.translate(160, y); caja(-70, -50, 140, 100, "#f1f0e9", 2); g.beginPath(); g.rect(-64, -44, 128, 88); g.clip(); spr("gatos-espacio", 0, 0, 120, 0, false); if (pierde) for (let k = 0; k < 20; k++) circ((k * 37) % 128 - 64, (k * 23) % 88 - 44, 8, "#111"); g.restore(); golpe(gana ? "¡COPIA LIMPIA!" : "¡COPIA SUCIA!", 160, 214, q, gana ? "#e3241b" : "#111"); }
        else pixel("ARRASTRA: LIMPIA EL VIDRIO DE LA FOTOCOPIADORA", 160, 218, 8, "#f1f0e9");
      } }; }],
    ["¡CONECTA!", "toca", "laucha", m => { const pares = ["icono-gato", "win-cd", "pez", "icono-sonrisa"].slice(0, 2 + m.nivel); const cartas = [...pares, ...pares].sort(() => Math.random() - .5).map((n, i) => ({ n, x: 40 + (i % 4) * 80, y: 70 + Math.floor(i / 4) * 80 })); let elegida = null; return {
      paso() { if (!m.raton.clic) return; const c = cartas.find(c => !c.hecha && Math.abs(c.x - m.raton.x) < 30 && Math.abs(c.y - m.raton.y) < 30); if (!c || c === elegida) return; if (!elegida) elegida = c; else if (elegida.n === c.n) { c.hecha = elegida.hecha = true; elegida = null; if (cartas.every(k => k.hecha)) m.ganar(); } else m.perder(); },
      dibujar() { papel(false); llenar("puntos", "#f1f0e9", "#d8d6cc"); const { q, gana, pierde } = fin(m);
        cartas.forEach((c, k) => { let x = c.x, y = c.y, a = 0; if (gana) { y -= salida(Math.max(0, q - k * .05)) * 260; a = q * 3; } if (pierde) { x += Math.cos(k * 1.9) * q * 120; y += Math.sin(k * 1.3) * q * 80; a = q * (k % 2 ? 4 : -4); } g.save(); g.translate(x, y); g.rotate(a); caja(-28, -28, 56, 56, c.hecha ? "#e3241b" : c === elegida ? "#111" : "#f1f0e9", 2); spr(c.n, 0, 0, 40); g.restore(); });
        if (gana) golpe("¡TODAS!", 160, 120, q, "#e3241b");
        if (!m.fin) pixel("JUNTA LOS PARES IGUALES", 160, 226, 8, "#111");
      } }; }],
    ["¡ELIGE!", "toca", "laucha", m => { const lado = 3 + m.nivel, malo = az(lado * lado), [a, b] = [["icono-sonrisa", "icono-dientes"], ["win-cd", "escritorio-disco"], ["icono-gato", "icono-sin-gatos"]][az(3)], tam = 150 / lado; let elegido = -1; return {
      paso() { if (m.raton.clic) { const c = Math.floor((m.raton.x - 85) / tam), f = Math.floor((m.raton.y - 40) / tam); if (c >= 0 && c < lado && f >= 0 && f < lado) { elegido = f * lado + c; elegido === malo ? m.ganar() : m.perder(); } } },
      dibujar() { papel(false); const { q, gana, pierde } = fin(m);
        for (let i = 0; i < lado * lado; i++) { const x = 85 + (i % lado + .5) * tam, y = 40 + (Math.floor(i / lado) + .5) * tam; const esElMalo = i === malo; if (gana && !esElMalo) g.globalAlpha = 1 - q * .8; spr(esElMalo ? b : a, x, y - (pierde && !quieto() ? Math.abs(Math.sin(q * 14 + i)) * 6 : 0), tam * .8 * (gana && esElMalo ? 1 + rebote(q * 2) * .6 : 1)); g.globalAlpha = 1; if (esElMalo && gana) circ(x, y, tam * .6, "#e3241b", 3); }
        if (pierde) { const x = 85 + (elegido % lado + .5) * tam, y = 40 + (Math.floor(elegido / lado) + .5) * tam; linea(x - 12, y - 12, x + 12, y + 12, "#e3241b", 4); linea(x + 12, y - 12, x - 12, y + 12, "#e3241b", 4); golpe("¡JAJAJA!", 160, 214, q, "#111"); }
        if (gana) golpe("¡ESE!", 160, 214, q, "#e3241b");
        if (!m.fin) pixel("TOCA EL QUE ES DISTINTO", 160, 218, 8, "#111");
      } }; }],
    ["¡OLVIDA!", "toca", "laucha", m => { const frase = ["MI EX", "LA CONTRASEÑA", "EL IMPUESTO", "LA PRUEBA"][az(4)]; let borrado = 0; return {
      paso() { if (m.raton.clic && dentro(m.raton, { x: 104, y: 150, w: 112, h: 32 })) borrado += .34 - m.nivel * .05; if (borrado >= 1) m.ganar(); },
      dibujar() { papel(); const { q, gana, pierde } = fin(m);
        if (gana) { for (let k = 0; k < 6; k++) { const x = 100 + k * 24 + q * 80, y = 100 - q * 90 - Math.sin(k) * 20; g.strokeStyle = "#111"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x, y + 4); g.lineTo(x + 6, y); g.stroke(); } golpe("¡OLVIDADO!", 160, 200, q, "#e3241b"); return; }
        g.globalAlpha = pierde ? 1 : Math.max(0, 1 - borrado); texto(frase, 160, 100, pierde ? 20 + q * 14 : 20, pierde ? "#e3241b" : "#111", "center", null, "'BM Maquina', monospace"); g.globalAlpha = 1;
        if (!m.fin) { caja(104, 150, 112, 32, "#111", 2); pixel("SUPRIMIR", 160, 166, 8, "#f1f0e9"); }
        if (pierde) golpe("¡NO SE OLVIDA!", 160, 180, q, "#111");
      } }; }],
    ["¡ENCIERRA!", "toca", "laucha", m => { const blanco = { x: entre(90, 230), y: entre(70, 170) }, otros = Array.from({ length: 3 + m.nivel * 2 }, () => ({ x: entre(24, 296), y: entre(24, 206) })).filter(o => dist(o, blanco) > 50 - m.nivel * 6); let trazo = [], ultimo = []; return {
      paso() { if (m.raton.abajo) { const u = trazo[trazo.length - 1]; if (!u || dist(u, m.raton) > 3) trazo.push({ x: m.raton.x, y: m.raton.y }); return; } if (trazo.length > 10) { ultimo = trazo; const vale = dist(trazo[0], trazo[trazo.length - 1]) < 44 && adentro(blanco, trazo) && !otros.some(o => adentro(o, trazo)); vale ? m.ganar() : m.perder(); } trazo = []; },
      dibujar() { papel(); const { q, gana, pierde } = fin(m);
        for (const o of otros) spr("icono-sonrisa", o.x, o.y, 22);
        laucha(blanco.x, blanco.y, .8, pierde ? "susto" : gana ? "feliz" : "normal");
        const t = m.fin ? ultimo : trazo; g.strokeStyle = "#e3241b"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); t.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); if (gana) g.closePath(); g.stroke();
        if (gana) { for (let k = 0; k < 4; k++) texto("♥", blanco.x - 20 + k * 14, blanco.y - 30 - q * 30, 12, "#e3241b", "center", "#111", "sans-serif"); golpe("¡ENCERRADA!", 160, 220, q, "#e3241b"); }
        if (pierde) { linea(60, 40, 260, 200, "#111", 6); linea(260, 40, 60, 200, "#111", 6); }
        if (!m.fin) pixel("DIBUJA UN CÍRCULO SOLO ALREDEDOR DE LA LAUCHA", 160, 230, 8, "#111");
      } }; }],
    ["¡FOTOCOPIA!", "ambos", "laucha", m => { let x = 50, v = 2.2 + m.nivel * 1.1; const ancho = 18 - m.nivel * 4; return {
      paso() { x += v; if (x > 190 || x < 50) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - 130) < ancho / 2 ? m.ganar() : m.perder(); },
      dibujar() { papel(false); const { q, gana, pierde } = fin(m);
        caja(30, 50, 260, 140, "#3a3a3a", 3); rect(44, 62, 232, 100, "#7a8a90"); g.setLineDash([4, 3]); borde(130 - ancho / 2, 66, 80 + ancho, 92, "#e3241b", 2); g.setLineDash([]);
        caja(x, 72, 80, 82, "#f1f0e9", 1); laucha(x + 40, 114, .7);
        caja(40, 176, 240, 14, "#222", 2);
        if (gana) { const y = 176 + salida(q) * 40; caja(110, y, 100, 60, "#f1f0e9", 2); laucha(160, y + 28, .6); golpe("¡COPIA!", 160, 30, q, "#e3241b"); }
        if (pierde) { humo(160, 60, q, "#555"); g.save(); g.translate(160, 186); g.rotate(q * .4); garabato(0, 0, 24, 9, "#111", 3); g.restore(); golpe("¡ATASCO!", 160, 30, q, "#111"); }
        if (!m.fin) pixel("APRIETA CUANDO LA HOJA CALCE EN LO ROJO", 160, 34, 8, "#111");
      } }; }],
    ["¡CORCHETEA!", "toca", "laucha", m => { const n = 2 + m.nivel, marcas = Array.from({ length: n }, (_, i) => ({ y: 50 + (i + .5) * (150 / n) })); let error = null; return {
      paso() { if (!m.raton.clic) return; const k = marcas.find(k => !k.hecha && Math.abs(m.raton.y - k.y) < 10 - m.nivel * 2 && Math.abs(m.raton.x - 160) < 14); if (k) { k.hecha = true; if (marcas.every(k => k.hecha)) m.ganar(); } else if (Math.abs(m.raton.x - 160) < 40) { error = { x: m.raton.x, y: m.raton.y }; m.perder(); } },
      dibujar() { rect(0, 0, W, H, "#2b2b2b"); llenar("ruido", "#2b2b2b", "#111"); const { q, gana, pierde } = fin(m);
        const cierre = gana ? salida(q * 1.5) : 0; g.save(); if (gana && q > .6) g.translate((q - .6) * 500, -(q - .6) * 300);
        caja(70 + cierre * 90, 40, 180 - cierre * 90, 160, "#f1f0e9", 2); rect(159, 40, 2, 160, "#aaa"); for (let k = 0; k < 11; k++) { rect(82 + cierre * 80, 54 + k * 13, 64 * (1 - cierre), 3, "#888"); rect(174, 54 + k * 13, 64, 3, "#888"); }
        for (const k of marcas) if (k.hecha) caja(156, k.y - 7, 8, 14, "#9e9e9e", 1); else if (!gana) { rect(148, k.y - 1, 24, 3, "#e3241b"); rect(158, k.y - 6, 4, 12, "#e3241b"); }
        g.restore();
        if (gana) golpe("¡A REPARTIR!", 160, 214, q, "#e3241b");
        if (pierde) { circ(error.x, error.y, 4 + q * 4, "#e3241b"); golpe("¡AY!", error.x, error.y - 30, q, "#e3241b"); }
        if (!m.fin) { if (m.raton.movido || m.raton.abajo) caja(m.raton.x - 20, m.raton.y - 26, 40, 14, "#555", 2); pixel("CORCHETEA EN LAS CRUCES ROJAS", 160, 222, 8, "#f1f0e9"); }
      } }; }],
    ["¡ACHICA!", "toca", "laucha", m => { let r = 90; return {
      paso() { if (m.raton.clic && dist(m.raton, { x: 160, y: 116 }) < r) r -= 12 - m.nivel * 2; r = Math.min(100, r + .15); if (r < 20) m.ganar(); },
      dibujar() { papel(false); const { q, gana, pierde } = fin(m); const rr = pierde ? r + salida(q) * 140 : r;
        caja(250, 14, 62, 30, "#111", 2); texto(Math.round(rr / 90 * 100) + "%", 281, 30, 12, "#e3241b", "center", null, "'BM Segmentos', monospace");
        laucha(160, 116, rr / 26, pierde ? "susto" : "feliz");
        if (gana) { chispas(160, 116, q, "#e3241b"); golpe("¡REDUCIDA!", 160, 200, q, "#e3241b"); }
        if (pierde) golpe("¡NO CABE!", 160, 200, q, "#111");
        if (!m.fin) pixel("CLIC CLIC: REDUCE LA LAUCHA AL 25%", 160, 226, 8, "#111");
      } }; }],
    ["¡RIEGA!", "ambos", "laucha", m => { let agua = 0; return {
      paso() { if (m.teclas.boton || m.raton.abajo) agua += .014 - m.nivel * .002; if (agua >= 1) m.ganar(); },
      dibujar() { papel(); const { q, gana, pierde } = fin(m); const riega = !m.fin && (m.teclas.boton || m.raton.abajo);
        caja(120, 170, 80, 46, "#e3241b", 2.5); g.save(); g.translate(160, 170); if (pierde) g.rotate(.5 * salida(q)); linea(0, 0, 0, -70, "#111", 4); for (let k = 0; k < 3; k++) { elipse(-16, -20 - k * 18, 14, 6, "#f1f0e9", 0); elipse(-16, -20 - k * 18, 14, 6, "#111", 2); elipse(16, -28 - k * 18, 14, 6, "#f1f0e9", 0); elipse(16, -28 - k * 18, 14, 6, "#111", 2); }
        if (gana) { const s = rebote(q * 2); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; bola(Math.cos(a) * 14 * s, -76 + Math.sin(a) * 14 * s, 8 * s, "#e3241b", 2); } bola(0, -76, 8 * s, "#f1f0e9", 2); }
        g.restore();
        g.save(); g.translate(220, 60); g.rotate(riega ? .5 : 0); caja(-24, -14, 40, 28, "#f1f0e9", 2.5); linea(16, -6, 36, -20, "#111", 4); g.restore();
        if (riega) for (let k = 0; k < 6; k++) circ(196 - k * 8, 80 + (reloj * 3 + k * 9) % 70, 2, "#111");
        if (pierde) golpe("SE SECÓ…", 160, 40, q, "#111"); if (gana) golpe("¡FLORECIÓ!", 160, 30, q, "#e3241b");
        if (!m.fin) barra(60, 206, 200, 10, agua, "#111");
      } }; }]
  );

  // ABISAL: lo más hondo del mar, con burbujas, sonar y bichos que brillan
  const mar = (claro = "#0b6b78", hondo = "#020b12", fondoMar = true) => { fondo(claro, hondo); g.globalAlpha = .08; for (let k = 0; k < 4; k++) poli([[30 + k * 80, 0], [60 + k * 80, 0], [10 + k * 90, H], [-30 + k * 90, H]], "#c9fff7", null); g.globalAlpha = 1; for (let k = 0; k < 10; k++) circ((k * 61) % W, (H + 10) - ((reloj * (.3 + (k % 3) * .2) + k * 50) % (H + 20)), 1.5 + k % 2, "#c9fff7", 1); if (fondoMar) poli([[0, 222], [80, 210], [160, 224], [240, 208], [320, 220], [320, 240], [0, 240]], "#06303a", null); };
  const pezRaro = (x, y, s = 1, c = "#ff6b4a", giro = 0) => { g.save(); g.translate(x, y); g.rotate(giro); g.scale(s, s); poli([[14, 0], [26, -10], [26, 10]], c); elipse(0, 0, 18, 11, c); elipse(0, 0, 18, 11, "#000", 2); bola(-8, -2, 3, "#fff", 1); circ(-8, -2, 1.2, "#000"); g.restore(); };
  const submarino = (x, y, giro = 0) => { g.save(); g.translate(x, y); g.rotate(giro); elipse(0, 0, 26, 14, "#ffd21f"); elipse(0, 0, 26, 14, "#000", 2.5); caja(-6, -22, 14, 10, "#ffd21f"); bola(-8, 0, 5, "#9ad6ff", 2); bola(8, 0, 5, "#9ad6ff", 2); rect(24, -3, 6, 6, "#555"); g.restore(); };
  const cofre = (x, y, abierto = 0) => { caja(x - 18, y - 8, 36, 22, "#8d5a2a", 2); g.save(); g.translate(x - 18, y - 8); g.rotate(-abierto); caja(0, -10, 36, 10, "#a86a32", 2); g.restore(); rect(x - 3, y - 6, 6, 8, "#ffd21f"); if (abierto) for (let k = 0; k < 5; k++) circ(x - 10 + k * 5, y - 10 - abierto * 8, 3, "#ffd21f"); };
  JUEGOS.push(
    ["¡PESCA!", "ambos", "abisal", m => { let x = 40, v = 2 + m.nivel; return {
      paso() { x += v; if (x > 280 || x < 40) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - 160) < 14 ? m.ganar() : m.perder(); },
      dibujar() { mar(); const { q, gana, pierde } = fin(m);
        rect(0, 0, W, 26, "#3fd6c9"); caja(130, 6, 60, 14, "#8d5a2a"); rect(158, 20, 2, gana ? 132 - salida(q) * 150 : 132, "#c9fff7");
        if (gana) { const y = 152 - salida(q) * 170; g.strokeStyle = "#c9fff7"; g.lineWidth = 2; g.beginPath(); g.arc(160, y + 8, 5, 0, Math.PI); g.stroke(); pezRaro(160, y + 20, 1.2, "#ff6b4a", -Math.PI / 2); if (q > .5) for (let k = 0; k < 8; k++) circ(160 + Math.cos(k) * 30 * q, 24 - Math.abs(Math.sin(k)) * 20 * q, 3, "#c9fff7"); return; }
        g.strokeStyle = "#c9fff7"; g.lineWidth = 2; g.beginPath(); g.arc(160, 160, 5, 0, Math.PI); g.stroke();
        if (pierde) { pezRaro(x + (v > 0 ? 1 : -1) * salida(q) * 200, 168, 1.2, "#ff6b4a", v > 0 ? Math.PI : 0); golpe("¡SE ESCAPÓ!", 160, 100, q, "#ffd21f"); }
        else pezRaro(x, 168, 1.2, "#ff6b4a", v > 0 ? Math.PI : 0);
        if (!m.fin) pixel("ESPACIO O CLIC CUANDO EL PEZ PASE BAJO EL ANZUELO", 160, 232, 8, "#c9fff7");
      } }; }],
    ["¡SURFEA!", "teclas", "abisal", m => { let y = 120; const ola = t => 120 + Math.sin(t / (22 - m.nivel * 4)) * 60; return { sobrevive: true,
      paso() { y += (m.teclas.aba - m.teclas.arr) * 2.6; if (Math.abs(y - ola(m.tiempo)) > 34) m.perder(); },
      dibujar() { mar("#3fd6c9", "#06303a", false); const { q, gana, pierde } = fin(m); const o = ola(m.tiempo);
        rect(0, o - 34, W, 68, "rgba(201,255,247,.25)"); g.strokeStyle = "#c9fff7"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, o - 34 + Math.sin(x / 20 + reloj / 6) * 4); g.stroke();
        if (gana) { const t = salida(q); pezRaro(90 + t * 120, y - Math.sin(t * Math.PI) * 80, 1.6, "#ffd21f", -t * Math.PI * 2); chispas(160, 60, q, "#ffd21f"); }
        else if (pierde) { pezRaro(90, y, 1.6, "#ffd21f", q * 12); for (let k = 0; k < 3; k++) circ(90, y, 20 + k * 12 + q * 20, "#c9fff7", 1.5); golpe("¡REVOLCÓN!", 160, 40, q, "#ffd21f"); }
        else { pezRaro(90, y, 1.6, "#ffd21f"); pixel("↑ ↓ QUÉDATE EN LA OLA", 160, 226, 8, "#c9fff7"); }
      } }; }],
    ["¡NADA!", "teclas", "abisal", m => { let y = 200, v = 0; return {
      paso() { if (m.pulso.arr || m.pulso.boton) v = -3; v += .12; y = Math.min(225, y + v); if (y < 40) m.ganar(); if (y >= 225 && m.tiempo > 60) m.perder(); },
      dibujar() { mar(); const { q, gana, pierde } = fin(m); rect(0, 0, W, 34, "#9ad6ff"); rect(0, 32, W, 4, "#fff");
        if (gana) { const t = salida(q); pezRaro(160, 40 - Math.sin(t * Math.PI) * 60, 1.4, "#ff6b4a", -Math.PI / 2 + t * Math.PI); for (let k = 0; k < 6; k++) circ(160 + (k - 2.5) * 12 * t, 34 - Math.abs(Math.sin(k)) * 26 * t, 3, "#fff"); return; }
        if (pierde) { g.fillStyle = "rgba(2,11,18," + salida(q) + ")"; g.fillRect(0, 0, W, H); pezRaro(160, y + q * 20, 1.4, "#ff6b4a", Math.PI / 2); golpe("…GLUP", 160, 120, q, "#c9fff7"); return; }
        pezRaro(160, y, 1.4, "#ff6b4a", -Math.PI / 2); pixel("↑ O ESPACIO SIN PARAR: SUBE A RESPIRAR", 160, 212, 8, "#c9fff7");
      } }; }],
    ["¡ATERRIZA!", "ambos", "abisal", m => { const o = { y: 30, v: 0 }; return {
      paso() { o.v += .06; if (m.teclas.boton || m.teclas.arr || m.raton.abajo) o.v -= .14; o.v = Math.max(-2, o.v); o.y += o.v; if (o.y > 186) { o.v < 1.4 - m.nivel * .3 ? m.ganar() : m.perder(); o.y = 186; } if (o.y < 0) o.y = 0; },
      dibujar() { mar("#06303a", "#020b12"); const { q, gana, pierde } = fin(m);
        caja(120, 204, 80, 8, gana ? "#3fd6c9" : "#0b6b78", 2); for (let k = 0; k < 4; k++) circ(128 + k * 21, 208, 2, gana ? "#ffd21f" : "#3fd6c9");
        if (pierde) { submarino(160, 196, .5); boom(160, 190, q); for (let k = 0; k < 5; k++) circ(160 + (k - 2) * 20 * q, 210 - q * 20, 8 + q * 10, "rgba(140,120,90,.7)"); return; }
        submarino(160, o.y); if (!m.fin && (m.teclas.boton || m.raton.abajo)) for (let k = 0; k < 3; k++) circ(160 + (k - 1) * 8, o.y + 18 + Math.random() * 8, 2, "#c9fff7");
        if (gana) { linea(160, o.y - 22, 160, o.y - 38, "#000", 2); rect(160, o.y - 38, 16, 10, "#ff6b4a"); chispas(160, 204, q, "#ffd21f"); golpe("¡ABAJO, SUAVECITO!", 160, 60, q, "#ffd21f"); }
        if (!m.fin) pixel("MANTÉN PARA FRENAR LA BAJADA", 160, 228, 8, "#c9fff7");
      } }; }],
    ["¡SUELTA!", "ambos", "abisal", m => { let x = 20, v = 2 + m.nivel; const premio = entre(60, 260); let baja = null; return {
      paso() { if (baja === null) { x += v; if (x > 300 || x < 20) v *= -1; if (m.pulso.boton || m.raton.clic) baja = 30; } else { baja += 4; if (baja > 176) Math.abs(x - premio) < 16 ? m.ganar() : m.perder(); } },
      dibujar() { mar(); rect(0, 0, W, 14, "#555"); const { q, gana, pierde } = fin(m); let y = baja ?? 30;
        if (gana) y = 176 - salida(q) * 150;
        rect(x - 1, 14, 2, y - 14, "#c9fff7"); const cierra = gana ? 6 : 14; poli([[x - cierra, y + 4], [x - 4, y], [x - 6, y + 14]], "#7a7470"); poli([[x + cierra, y + 4], [x + 4, y], [x + 6, y + 14]], "#7a7470"); caja(x - 8, y - 6, 16, 8, "#7a7470");
        cofre(gana ? x : premio, gana ? y + 22 : 200, gana ? .6 : 0);
        if (pierde) { bola(premio + 40, 190, 16, "#ff4fd8", 2); cara(premio + 40, 188, 14, "feliz", "#ff4fd8"); golpe("JA JA", premio + 40, 160, q, "#ffd21f"); }
        if (gana) chispas(x, y + 22, q, "#ffd21f");
        if (!m.fin && baja === null) pixel("ESPACIO O CLIC: SUELTA LA GARRA SOBRE EL COFRE", 160, 230, 8, "#c9fff7");
      } }; }],
    ["¡FRENA!", "ambos", "abisal", m => { let x = 0, v = 3 + m.nivel * 1.5; const z = entre(110, 210), ancho = 40 - m.nivel * 10; return {
      paso() { x += v; if (x > 300 || x < 0) v *= -1; if (m.pulso.boton || m.raton.clic) Math.abs(x - z) < ancho / 2 ? m.ganar() : m.perder(); },
      dibujar() { rect(0, 0, W, H, "#020b12"); const { q, gana, pierde } = fin(m);
        caja(10, 60, 300, 110, "#06303a", 3); for (let k = 0; k < 6; k++) linea(14, 66 + k * 18, 306, 66 + k * 18, "#0b6b78", 1);
        rect(z - ancho / 2, 64, ancho, 102, "rgba(63,214,201,.3)"); circ(z, 115, 5, "#3fd6c9"); rect(x + 8, 62, 3, 106, "#ffd21f");
        if (gana) { pezRaro(z, 115, 1 + rebote(q * 2) * .4, "#ff6b4a"); golpe("¡ENCONTRADO!", 160, 34, q, "#3fd6c9"); }
        if (pierde) golpe("NADA…", 160, 34, q, "#ff6b4a");
        if (!m.fin) pixel("FRENA EL SONAR SOBRE EL PUNTO", 160, 196, 8, "#c9fff7");
      } }; }],
    ["¡ESPERA!", "toca", "abisal", m => { const cuando = entre(.25, .65); return {
      paso() { if (m.raton.clic || m.pulso.boton) m.t > cuando ? m.ganar() : m.perder(); },
      dibujar() { const ya = m.t > cuando || m.fin === "gana"; mar("#06303a", "#020b12"); const { q, gana, pierde } = fin(m); const boca = pierde ? 1 - salida(q * 3) : ya ? .1 : .9;
        g.save(); g.translate(210, 110); bola(0, 0, 60, "#0b2a30", 3); poli([[-60, -20 * boca], [-10, 0], [-60, 20 * boca]], "#020b12"); for (let k = 0; k < 5; k++) poli([[-56 + k * 9, -18 * boca], [-52 + k * 9, -6 * boca], [-48 + k * 9, -18 * boca]], "#f1f0e9", "#000", 1); bola(10, -24, 8, "#f1f0e9", 2); circ(12, -24, 3, "#000"); linea(0, -58, -30, -80, "#3fd6c9", 2); g.restore();
        bola(180, 30, 8, ya ? "#3dff6e" : "#ff6b4a", 2);
        if (!pierde) pezRaro(gana ? 70 + salida(q) * 260 : 70, 116, 1, "#ffd21f", gana ? Math.PI : 0);
        if (pierde) golpe("¡ÑAC!", 150, 60, q, "#ff6b4a"); if (gana) golpe("¡PASASTE!", 160, 200, q, "#3dff6e");
        if (!m.fin) pixel(ya ? "¡AHORA! CLIC PARA PASAR" : "ESPERA A QUE CIERRE LA BOCA (LUZ VERDE)", 160, 212, 8, ya ? "#3dff6e" : "#c9fff7");
      } }; }],
    ["¡REBOTA!", "ambos", "abisal", m => { const b = { x: W / 2, y: 40, vx: entre(-2, 2), vy: 2.2 + m.nivel * .6 }; let p = W / 2; return {
      paso() { p = tactil || m.raton.movido ? m.raton.x : p + (m.teclas.der - m.teclas.izq) * 4; b.x += b.vx; b.y += b.vy; if (b.x < 8 || b.x > W - 8) b.vx *= -1; if (b.y < 8) b.vy *= -1; if (b.y > 194 && b.y < 204 && Math.abs(b.x - p) < 34 && b.vy > 0) { b.vy *= -1; m.ganar(); } if (b.y > H) m.perder(); },
      dibujar() { mar(); const { q, gana, pierde } = fin(m);
        caja(p - 32, 200, 64, 10, "#ff6b4a", 2); for (let k = 0; k < 4; k++) linea(p - 24 + k * 16, 200, p - 28 + k * 16, 194, "#000", 2);
        const y = gana ? b.y - salida(q) * 200 : pierde ? H + q * 40 : b.y;
        const med = (x, yy) => { g.save(); g.translate(x, yy); poli([[-12, 0], [12, 0], [10, -10], [0, -14], [-10, -10]], "#ff4fd8"); for (let k = 0; k < 4; k++) linea(-9 + k * 6, 0, -9 + k * 6 + Math.sin(reloj / 4 + k) * 3, 14, "#ff4fd8", 2); g.restore(); };
        med(b.x, y); if (gana) chispas(b.x, y, q, "#ff4fd8"); if (pierde) golpe("¡AL ABISMO!", 160, 120, q, "#ff4fd8");
        if (!m.fin) pixel("QUE LA MEDUSA REBOTE EN LA CONCHA", 160, 226, 8, "#c9fff7");
      } }; }],
    ["¡REVIENTA!", "toca", "abisal", m => { const burbujas = Array.from({ length: 5 + m.nivel * 2 }, () => ({ x: entre(20, 300), y: entre(250, 330), v: entre(.8, 1.6) })); return {
      paso() { for (const b of burbujas) { b.y -= b.v; if (m.raton.clic && dist(b, m.raton) < 16) b.rota = m.tiempo; if (b.y < -10 && !b.rota) m.perder(); } if (burbujas.every(b => b.rota)) m.ganar(); },
      dibujar() { mar(); const { q, gana, pierde } = fin(m);
        for (const b of burbujas) { if (b.rota) { const t = Math.min(1, (m.tiempo - b.rota) / 12); if (t < 1) for (let k = 0; k < 6; k++) circ(b.x + Math.cos(k) * t * 14, b.y + Math.sin(k) * t * 14, 2, "#c9fff7"); continue; } circ(b.x, b.y, 13, "rgba(201,255,247,.25)"); circ(b.x, b.y, 13, "#c9fff7", 2); circ(b.x - 4, b.y - 4, 3, "#fff"); }
        pezRaro(40, 190, 1, "#ffd21f"); if (gana) { cara(40, 150, 14, "feliz", "#ffd21f"); golpe("¡POP POP POP!", 160, 120, q, "#c9fff7"); } if (pierde) golpe("¡SE FUERON!", 160, 40, q, "#ff6b4a");
        if (!m.fin) pixel("REVIENTA TODAS LAS BURBUJAS", 160, 230, 8, "#c9fff7");
      } }; }],
    ["¡INFLA!", "toca", "abisal", m => { let r = 12; const meta = 64 + m.nivel * 10; return {
      paso() { if (m.raton.clic || m.pulso.boton) r += 5; r = Math.max(12, r - .18); if (r >= meta) m.ganar(); },
      dibujar() { mar(); const { q, gana, pierde } = fin(m); circ(160, 116, meta, "rgba(201,255,247,.6)", 2);
        const rr = pierde ? r * (1 - q * .7) : r, x = pierde ? 160 + Math.sin(q * 20) * 40 + q * 120 : 160, y = pierde ? 116 - q * 80 : 116;
        bola(x, y, rr, "#ffd21f", 2.5); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; linea(x + Math.cos(a) * rr, y + Math.sin(a) * rr, x + Math.cos(a) * (rr + 6 + (gana ? q * 10 : 0)), y + Math.sin(a) * (rr + 6 + (gana ? q * 10 : 0)), "#000", 2); }
        bola(x - rr * .35, y - rr * .2, Math.max(2, rr * .12), "#fff", 1.5); circ(x - rr * .35, y - rr * .2, Math.max(1, rr * .05), "#000"); elipse(x - rr * .6, y + rr * .15, Math.max(1, rr * .1), Math.max(1, rr * .07), "#000");
        if (gana) golpe("¡PUF!", 160, 30, q, "#ffd21f"); if (pierde) golpe("¡FFFSSS!", 160, 210, q, "#c9fff7");
        if (!m.fin) pixel("CLIC CLIC: INFLA AL PEZ GLOBO", 160, 226, 8, "#c9fff7");
      } }; }],
    ["¡CAZA!", "toca", "abisal", m => { const f = { x: entre(40, 280), y: entre(40, 190) }; return {
      paso() { if (m.tiempo % 40 === 0) Object.assign(f, { x: entre(40, 280), y: entre(40, 190) }); const visible = Math.sin(m.tiempo / 8) > -.3 + m.nivel * .2; if (m.raton.clic) visible && dist(m.raton, f) < 20 ? m.ganar() : m.perder(); f.visible = visible; },
      dibujar() { mar("#06303a", "#020b12"); const { q, gana, pierde } = fin(m);
        const medusa = (x, y, a = .85) => { g.globalAlpha = a; poli([[x - 16, y], [x + 16, y], [x + 12, y - 14], [x, y - 20], [x - 12, y - 14]], "#c9fff7"); for (let k = 0; k < 4; k++) linea(x - 10 + k * 7, y, x - 10 + k * 7 + Math.sin(reloj / 4 + k) * 4, y + 18, "#c9fff7", 2); g.globalAlpha = 1; };
        if (gana) { caja(f.x - 22, f.y - 30, 44, 50, "rgba(201,255,247,.25)", 2); caja(f.x - 24, f.y - 36, 48, 8, "#7a7470", 2); medusa(f.x, f.y); golpe("¡ATRAPADA!", 160, 210, q, "#3fd6c9"); return; }
        if (pierde) { medusa(f.x, f.y, 1); for (let k = 0; k < 4; k++) { const x0 = f.x + (k - 1.5) * 30; poli([[x0, f.y + 10], [x0 + 8, f.y + 40], [x0 - 2, f.y + 40], [x0 + 6, f.y + 80]], null, "#ffd21f", 3); } golpe("¡ZAP!", 160, 40, q, "#ffd21f"); return; }
        if (f.visible) medusa(f.x, f.y);
        pixel("CLIC CUANDO SE VEA LA MEDUSA", 160, 226, 8, "#c9fff7");
      } }; }],
    ["¡SIGUE!", "toca", "abisal", m => { const c = { x: W / 2, y: 120, a: 0 }; let fuera = 0; return { sobrevive: true,
      paso() { c.a += .025 + m.nivel * .012; c.x = W / 2 + Math.sin(c.a * 2) * 110; c.y = 120 + Math.sin(c.a * 3) * 60; if (m.tiempo > 30) { fuera = dist(m.raton, c) > 28 ? fuera + 1 : 0; if (fuera > 12) m.perder(); } },
      dibujar() { rect(0, 0, W, H, "#020b12"); const { q, gana, pierde } = fin(m); const luz = pierde ? 40 * (1 - q) : gana ? 40 + q * 200 : 40;
        g.save(); g.beginPath(); g.arc(m.raton.x, m.raton.y, Math.max(1, luz), 0, Math.PI * 2); g.clip(); mar(); g.restore();
        circ(m.raton.x, m.raton.y, Math.max(1, luz), "#c9fff7", 1);
        g.save(); g.shadowColor = "#3fd6c9"; g.shadowBlur = 16; pezRaro(c.x, c.y, 1, "#3fd6c9"); g.restore();
        if (gana) { cofre(c.x, c.y + 40, .7); golpe("¡TESORO!", 160, 30, q, "#ffd21f"); }
        if (pierde) golpe("…OSCURIDAD", 160, 120, q, "#3fd6c9");
        if (!m.fin) pixel("SIGUE AL PEZ CON TU LUZ", 160, 226, 8, "#c9fff7");
      } }; }],
    ["¡APUNTA!", "toca", "abisal", m => { const d = { x: W / 2, y: 120, a: entre(0, 6) }; let tiro = null; return {
      paso() { d.a += .03 + m.nivel * .02; d.x = W / 2 + Math.cos(d.a) * 100; d.y = 120 + Math.sin(d.a * 1.4) * 60; if (m.raton.clic) { tiro = { x: m.raton.x, y: m.raton.y }; dist(m.raton, d) < 14 ? m.ganar() : m.perder(); } },
      dibujar() { mar(); const { q, gana, pierde } = fin(m);
        for (const [r, c] of [[24, "#f1f0e9"], [18, "#ff6b4a"], [12, "#f1f0e9"], [6, "#ff6b4a"]]) bola(d.x, d.y, r, c, 1.5);
        if (tiro) { const x = mezclar(160, tiro.x, Math.min(1, q * 4)), y = mezclar(240, tiro.y, Math.min(1, q * 4)); linea(160, 240, x, y, "#c9fff7", 1); linea(x - (tiro.x - 160) * .1, y - (tiro.y - 240) * .1, x, y, "#7a7470", 4); }
        if (gana) chispas(d.x, d.y, q, "#ffd21f"); if (pierde) golpe("¡FALLASTE!", 160, 40, q, "#ff6b4a");
        if (!m.fin) { circ(m.raton.x, m.raton.y, 12, "#ffd21f", 2); pixel("DISPARA EL ARPÓN AL CENTRO", 160, 230, 8, "#c9fff7"); }
      } }; }]
  );

  // Jefes: uno por mente, más largos (hasta 40 pulsos), con su propia condición y su final
  const JEFES = [
    ["JEFE: ¡CIERRA TODAS!", "toca", "bmos", m => { const vs = []; let cerradas = 0; const meta = 10 + m.nivel * 4; return {
      paso() { if (m.tiempo % 50 === 0 && vs.length < 9) vs.push({ x: entre(10, 196), y: entre(10, 140) }); if (m.raton.clic) { for (let i = vs.length - 1; i >= 0; i--) { const v = vs[i]; if (dentro(m.raton, { x: v.x + 88, y: v.y, w: 22, h: 22 })) { vs.splice(i, 1); if (++cerradas >= meta) m.ganar(); break; } if (dentro(m.raton, { x: v.x, y: v.y, w: 110, h: 60 })) break; } } if (vs.length >= 9) m.perder(); },
      dibujar() { const { q, gana, pierde } = fin(m);
        if (pierde && q > .4) { rect(0, 0, W, H, "#0000aa"); cartel(":(", 40, 60, 40, "#fff", "#0000aa", "left"); pixel("DEMASIADOS POPUPS.", 40, 110, 8, "#fff", "left"); return; }
        escritorio(); vs.forEach((v, k) => { const s = gana ? Math.max(0, 1 - q * 2 + k * .05) : 1; if (s <= 0) return; g.save(); g.translate(v.x + 55, v.y + 30); g.scale(s, s); g.translate(-55, -30); ventana(0, 0, 110, 60, "popup.exe", true, 16); pixel("¡GANASTE!", 55, 38, 8, "#c00"); g.restore(); });
        if (gana) { spr("win-check-grande", 160, 110, 60 * rebote(q * 2)); golpe("¡ESCRITORIO LIMPIO!", 160, 190, q, "#00ff00"); }
        pixel(cerradas + " / " + meta, 312, 222, 8, "#fff", "right");
      } }; }],
    ["JEFE: ¡NOISE CORRE!", "ambos", "noctan", m => { const yo = { y: 180, vy: 0 }, cosas = []; let lejos = 0, choque = null; const meta = 600 + m.nivel * 200; return {
      paso() { if ((m.pulso.boton || m.pulso.arr || m.raton.clic) && yo.y >= 180) yo.vy = -6.4; yo.vy += .3; yo.y = Math.min(180, yo.y + yo.vy); lejos += 3; if (m.tiempo % Math.max(28, 60 - m.nivel * 12) === 0) cosas.push({ x: W + 20, alto: Math.random() < .3 }); for (const c of cosas) { c.x -= 3.2 + m.nivel * .5; if (Math.abs(c.x - 70) < 16 && (c.alto ? yo.y < 172 && yo.y > 130 : yo.y > 164)) { choque = c; m.perder(); } } if (lejos > meta) m.ganar(); },
      dibujar() { crayon("#e3241b", "#a3120a"); circ(260, 46, 22, "#f1f0e9"); rect(0, 192, W, 48, "#0b0606"); const { q, gana, pierde } = fin(m);
        for (const c of cosas) c.alto ? spr("paloma", c.x, 150, 26) : spr("bolsa-basura", c.x, 182, 30);
        if (gana) { for (let k = 0; k < 12; k++) rect(270, 120 + k * 6, 6, 6, (k + Math.floor(k / 1)) % 2 ? "#f1f0e9" : "#0b0606"); spr("ratita-patas", 70 + salida(q) * 220, 180, 50); golpe("¡LLEGÓ NOISE!", 160, 80, q, "#3dff6e"); }
        else if (pierde) { g.save(); g.translate(70, 188); g.scale(1.3, .25); spr("ratita-patas", 0, 0, 50); g.restore(); mareo(70, 170, q); golpe("¡PAF!", 70, 140, q, "#f1f0e9"); }
        else spr("ratita-patas", 70, yo.y, 50);
        barra(10, 10, 300, 10, lejos / meta, "#3dff6e");
      } }; }],
    ["JEFE: ¡VIRUS!", "toca", "abisal", m => { const virus = Array.from({ length: 4 + m.nivel }, () => ({ x: entre(30, 290), y: entre(30, 200), vx: entre(-2, 2), vy: entre(-2, 2), vida: 3 })); return {
      paso() { for (const v of virus) { if (v.vida <= 0) continue; v.x += v.vx; v.y += v.vy; if (v.x < 16 || v.x > 304) v.vx *= -1; if (v.y < 16 || v.y > 214) v.vy *= -1; if (m.raton.clic && dist(v, m.raton) < 18) { v.vida--; v.vx *= 1.25; v.vy *= 1.25; } } if (virus.every(v => v.vida <= 0)) m.ganar(); },
      dibujar() { rect(0, 0, W, H, "#020b12"); circ(160, 120, 150, "#06303a"); circ(160, 120, 150, "#3fd6c9", 3); llenar("puntos", "rgba(0,0,0,0)", "rgba(63,214,201,.08)"); const { q, gana, pierde } = fin(m);
        const bicho = (x, y, r, a = 0) => { for (let k = 0; k < 10; k++) { const b = a + k * Math.PI / 5; linea(x + Math.cos(b) * r, y + Math.sin(b) * r, x + Math.cos(b) * (r + 7), y + Math.sin(b) * (r + 7), "#ff4fd8", 2); bola(x + Math.cos(b) * (r + 8), y + Math.sin(b) * (r + 8), 2.5, "#ffd21f", 1); } bola(x, y, r, "#ff6b4a", 2); circ(x - r * .3, y - r * .2, r * .2, "#fff"); };
        if (pierde) for (let k = 0; k < Math.floor(4 + q * 40); k++) bicho((k * 71) % W, (k * 43) % H, 10, reloj / 20);
        for (const v of virus) { if (v.vida <= 0) { if (gana) { g.globalAlpha = Math.max(0, 1 - q * 2); bicho(v.x, v.y, 12 * (1 + q), q * 6); g.globalAlpha = 1; } continue; } bicho(v.x, v.y, 12, reloj / 15); for (let k = 0; k < v.vida; k++) rect(v.x - 8 + k * 6, v.y - 26, 4, 4, "#3fd6c9"); }
        if (gana) golpe("¡AGUA LIMPIA!", 160, 120, q, "#3fd6c9");
        pixel("CLIC 3 VECES A CADA VIRUS", 160, 226, 8, "#c9fff7");
      } }; }],
    ["JEFE: ¡AL AIRE!", "ambos", "waren", m => { const meta = 12 + m.nivel * 4, notas2 = []; let aciertos = 0, fallas = 0, siguiente = 30, destello = 0; return {
      paso() { const v = 250 / (2 * m.compas); if (m.tiempo >= siguiente) { notas2.push({ x: W + 10 }); siguiente += m.compas * (m.nivel && Math.random() < .25 + m.nivel * .1 ? .5 : 1); } for (const n of notas2) { n.x -= v; if (!n.listo && n.x < 48) { n.listo = true; if (++fallas >= 5) m.perder(); } }
        if (m.pulso.boton || m.raton.clic) { const n = notas2.find(n => !n.listo && Math.abs(n.x - 70) < 18); if (n) { n.listo = true; destello = 8; if (++aciertos >= meta) m.ganar(); } else if (++fallas >= 5) m.perder(); } destello = Math.max(0, destello - 1); },
      dibujar() { neon(); const { q, gana, pierde } = fin(m);
        rect(0, 118, W, 4, "#ff4fd8"); brillo(() => circ(70, 120, 20 + destello, "#35f2ff", 3), "#35f2ff"); for (const n of notas2) if (!n.listo) spr("win-cd", n.x, 120, 30, n.x / 20);
        caja(196, 24, 110, 34, gana ? "#ff3b30" : "#2a0b52", 3); cartel("ON AIR", 251, 41, 12, gana && Math.floor(q * 6) % 2 ? "#fff" : gana ? "#ffe14a" : "#6a2cff");
        for (let k = 0; k < 5; k++) rect(200 + k * 20, 196 - k * 6, 14, 12 + k * 6, k < 5 - fallas ? "#3dff6e" : "#333"); pixel("SEÑAL", 240, 210, 8, "#fff");
        texto(aciertos + "/" + meta, 70, 180, 18, "#ffe14a");
        if (gana) { confeti(q); golpe("¡AL AIRE!", 160, 80, q, "#35f2ff"); }
        if (pierde) { for (let k = 0; k < 300 * q; k++) rect(Math.random() * W, Math.random() * H, 2, 2, "#fff"); golpe("SEÑAL PERDIDA", 160, 80, q, "#ff4fd8"); }
        if (!m.fin) pixel("ESPACIO O CLIC CUANDO EL CD PASE POR EL CÍRCULO", 160, 226, 8, "#fff");
      } }; }],
    ["JEFE: ¡SACA AL FACHO!", "toca", "tocatas", m => { const meta = 8 + m.nivel * 3, gente = []; let sacados = 0, errores = 0, colados = 0; return {
      paso() { if (m.tiempo % Math.max(14, 30 - m.nivel * 6) === 0 && gente.length < 16) gente.push({ x: -16, y: entre(56, 196), v: entre(.8, 1.5) + m.nivel * .3, facho: Math.random() < .4 }); for (const p of gente) { p.x += p.fuera ? 0 : p.v; if (p.fuera) p.y -= 5; if (p.marcado) p.marcado--; if (p.facho && !p.fuera && !p.entro && p.x > W - 44) { p.entro = true; if (++colados >= 3) m.perder(); } }
        if (m.raton.clic) { const p = gente.find(p => !p.fuera && !p.entro && dist(p, m.raton) < 16); if (p && p.facho) { p.fuera = true; if (++sacados >= meta) m.ganar(); } else if (p) { p.marcado = 20; if (++errores >= 3) m.perder(); } } for (let i = gente.length - 1; i >= 0; i--) if (gente[i].x > W + 20 || gente[i].y < -20) gente.splice(i, 1); },
      dibujar() { kraft(); const { q, gana, pierde } = fin(m);
        rect(W - 40, 40, 40, 170, "#1a1410"); for (let k = 0; k < 4; k++) circ(W - 20, 60 + k * 44, 6, pierde ? "#555" : "#ffe14a");
        for (const p of gente) { if (p.facho) { if (gana && !p.fuera) { p.y -= 3; } bola(p.x, p.y, 13, "#9e9e9e", 2); rect(p.x - 10, p.y - 4, 20, 6, "#000"); rect(p.x - 6, p.y + 6, 12, 2, "#000"); rect(p.x - 13, p.y + 10, 26, 4, "#ff3b30"); } else spr("icono-sonrisa", p.x, p.y - (gana && !quieto() ? Math.abs(Math.sin(q * 12 + p.y)) * 8 : 0), 26); if (p.marcado) texto("✗", p.x, p.y - 18, 14, "#ff3b30", "center", "#000", "sans-serif"); }
        if (gana) { g.save(); g.translate(160, 110); g.rotate(-.05); caja(-110, -22, 220, 44, "#ff3b30", 3); cartel("¡FUERA FACHOS!", 0, 0, 16, "#fff"); g.restore(); confeti(q, 20); }
        if (pierde) { g.fillStyle = "rgba(0,0,0," + .5 * q + ")"; g.fillRect(0, 0, W, H); golpe("SE ACABÓ LA TOCATA", 160, 110, q, "#ff3b30"); }
        texto(sacados + "/" + meta, 34, 22, 16, "#ffe14a"); pixel("ERRORES " + errores + "/3 · COLADOS " + colados + "/3", 214, 22, 8, "#1a1410");
        if (!m.fin) pixel("CLIC A LOS FACHOS GRISES, NUNCA AL PÚBLICO", 160, 226, 8, "#1a1410");
      } }; }],
    ["JEFE: ¡CIERRE DE EDICIÓN!", "toca", "laucha", m => { const meta = 10 + m.nivel * 4, palabras = []; let corregidas = 0, manchas = 0; for (let f = 0; f < 9; f++) { let x = 24; for (;;) { const w = 14 + az(30); if (x + w > 296) break; palabras.push({ x, y: 48 + f * 18, w }); x += w + 6; } } return {
      paso() { if (m.tiempo % Math.max(18, 44 - m.nivel * 10) === 0) { const libres = palabras.filter(p => !p.errata && !p.mancha); if (libres.length) libres[az(libres.length)].errata = 120 - m.nivel * 25; } for (const p of palabras) { if (p.ok) p.ok--; if (p.errata && --p.errata <= 0) { p.errata = 0; p.mancha = true; if (++manchas >= 4) m.perder(); } }
        if (m.raton.clic) { const p = palabras.find(p => p.errata && m.raton.x > p.x - 4 && m.raton.x < p.x + p.w + 4 && Math.abs(m.raton.y - p.y) < 9); if (p) { p.errata = 0; p.ok = 20; if (++corregidas >= meta) m.ganar(); } } },
      dibujar() { papel(false); const { q, gana, pierde } = fin(m);
        g.save(); if (gana) { g.translate(160, 120); g.scale(1 - salida(q) * .5, 1 - salida(q) * .5); g.rotate(q * .3); g.translate(-160, -120); }
        spr("assets/marcas/laucha-negro.webp", 60, 22, 70, 0, false); pixel("Nº 66 · CIERRE: HOY", 300, 22, 8, "#111", "right");
        for (const p of palabras) { if (p.mancha || (pierde && (p.x + p.y) % 3 < q * 3)) { circ(p.x + p.w / 2, p.y, 9, "#111"); circ(p.x + p.w / 2 + 6, p.y + 4, 5, "#111"); } else if (p.errata) { rect(p.x, p.y - 4, p.w, 8, "#e3241b"); borde(p.x - 3, p.y - 7, p.w + 6, 14, "#e3241b", 1); } else rect(p.x, p.y - 2, p.w, 4, p.ok ? "#e3241b" : "#333"); }
        g.restore();
        if (gana) golpe("¡A IMPRENTA!", 160, 200, q, "#e3241b"); if (pierde) golpe("¡MANCHADO!", 160, 120, q, "#111");
        texto(corregidas + "/" + meta, 34, 214, 16, "#e3241b", "center", "#f1f0e9"); for (let k = 0; k < 4; k++) bola(250 + k * 16, 214, 6, k < manchas ? "#111" : "#f1f0e9", 1.5);
        if (!m.fin) pixel("CLIC EN LAS ERRATAS ROJAS ANTES DE QUE SE MANCHEN", 160, 230, 8, "#111");
      } }; }]
  ];
  // Imágenes que usan los microjuegos, para que estén listas antes
  ["ratita-patas", "gatos-espacio", "mano-1", "inicio-apagar", "win-documentos", "icono-biopeligro", "icono-sin-gatos", "win-carpeta", "win-cd", "win-computador", "win-error", "win-alerta", "win-check", "win-check-grande", "globo-web", "email", "escritorio-disco", "icono-sonrisa", "caritas", "cabeza-alien", "pez", "icono-gato", "icono-dientes", "win-llave", "win-x-grande", "assets/marcas/waren-blanco.webp", "assets/marcas/laucha-negro.webp", "assets/decoracion/sticker-rata-roja.webp", "smiley-hipnotico", "gato-brillo", "holograma", "estrella-colores", "icono-espiral"].forEach(img);

  // ---- Piezas de la interfaz ----
  function estallido(x, y, r1, r2, puntas, color, giro = 0, contorno = 3) {  // la estrella de los letreros de MINDWAVE
    g.beginPath();
    for (let k = 0; k < puntas * 2; k++) { const a = giro + k * Math.PI / puntas, r = k % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = color; g.fill(); if (contorno) { g.lineWidth = contorno; g.strokeStyle = "#000"; g.lineJoin = "round"; g.stroke(); }
  }
  // El dibujo de cómo se controla: mouse, dedo, flechas y espacio
  function dibujoControl(entrada, x, y, s = 1) {
    const raton = (cx, cy, t) => { g.save(); g.translate(cx, cy); g.scale(t, t); g.strokeStyle = "#000"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(0, -40, 18, -38, 16, -52); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); if (g.roundRect) g.roundRect(-17, -26, 34, 52, 17); else g.rect(-17, -26, 34, 52); g.fill(); g.stroke(); linea(0, -26, 0, -6, "#000", 3); linea(-17, -6, 17, -6, "#000", 2); if (Math.floor(reloj / 12) % 2) { g.fillStyle = "#ff3b30"; g.beginPath(); g.moveTo(-1.5, -24); g.lineTo(-1.5, -7.5); g.lineTo(-15.5, -7.5); g.quadraticCurveTo(-15.5, -24, -1.5, -24); g.fill(); } g.restore(); };
    const dedo = (cx, cy, t) => { const baja = Math.floor(reloj / 12) % 2 ? 4 : 0; spr("mano-1", cx, cy + baja, 58 * t); if (baja) circ(cx - 10 * t, cy - 24 * t + baja, 9 * t, "#ffe14a", 2); };
    const tecla = (cx, cy, w, h, contenido, apretada) => { caja(cx - w / 2, cy - h / 2 + (apretada ? 2 : 0), w, h, apretada ? "#ffe14a" : "#fff", 2.5); if (!apretada) rect(cx - w / 2 + 2, cy + h / 2 - 4, w - 4, 3, "#bbb"); contenido(cx, cy + (apretada ? 2 : 0)); };
    const k = Math.floor(reloj / 10) % 4;
    g.save(); g.translate(x, y); g.scale(s, s);
    if (entrada === "teclas") {
      ["arr", "izq", "aba", "der"].forEach((d, i) => { const [cx, cy] = [[0, -26], [-26, 0], [0, 0], [26, 0]][i]; tecla(cx, cy - 6, 22, 22, (a, b) => flecha(a, b, d, "#000", 7), k === i); });
      tecla(0, 28, 74, 18, (a, b) => pixel("ESPACIO", a, b, 8, "#000"), k === 2);
    } else if (entrada === "ambos" && !tactil) { raton(-30, 6, .8); pixel("O", 0, 4, 8, "#000"); tecla(36, 6, 50, 20, (a, b) => pixel("ESPACIO", a, b, 8, "#000"), k % 2 === 0); }
    else if (tactil) dedo(0, 4, 1);
    else raton(0, 8, 1);
    g.restore();
  }
  function insignia(entrada, mente, p) {  // la estrella con el control (primero esto, después la orden)
    const t = rebote(Math.min(1, p * 2.4)); if (t <= 0) return;
    g.save(); g.translate(160, 108); g.scale(t, t); g.rotate(quieto() ? 0 : Math.sin(reloj / 9) * .06);
    estallido(0, 0, 86, 62, 14, mente.acento, quieto() ? 0 : reloj / 120, 4);
    g.save(); estallido(0, 0, 80, 57, 14, "rgba(0,0,0,0)", quieto() ? 0 : reloj / 120, 0); g.clip(); llenar("puntos", "rgba(0,0,0,0)", "rgba(255,255,255,.4)"); g.restore();
    dibujoControl(entrada, 0, 0, 1.1);
    g.restore();
  }
  function orden(s, x, y, p, max = 230) { const t = rebote(Math.min(1, p * 3)); if (t <= 0) return; g.save(); g.translate(x, y); g.scale(t, t); g.rotate(-.04); cartel(s, 0, 0, ajustar(s, max, 28), "#fff"); g.restore(); }

  // ---- Música: un pequeño secuenciador por mente (bombo, caja, platillo, bajo, melodía) ----
  const Musica = (() => {
    let ctx = null, maestro = null, ruidoBuf = null;
    const conSonido = () => { try { return localStorage.getItem("bm-sonido") !== "no"; } catch { return true; } };
    function despertar() {
      if (!conSonido()) return;
      try {
        if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); maestro = ctx.createGain(); maestro.connect(ctx.destination); const n = ctx.sampleRate; ruidoBuf = ctx.createBuffer(1, n, n); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
        if (ctx.state === "suspended" && !pausa) ctx.resume();
      } catch { ctx = null; }
    }
    const listo = () => ctx && ctx.state === "running" && conSonido();
    function tono(f, t, largo, { tipo = "square", v = .05, hasta = 0 } = {}) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + largo);
      a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + largo);
      o.connect(a).connect(maestro); o.start(t); o.stop(t + largo + .03);
    }
    function ruido(t, largo, { v = .1, filtro = "highpass", f = 6000 } = {}) {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = ruidoBuf; b.type = filtro; b.frequency.value = f;
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + largo); s.connect(b).connect(a).connect(maestro); s.start(t, Math.random() * .5); s.stop(t + largo + .02);
    }
    const hz = (M, n) => M.raiz * Math.pow(2, n / 12);
    const volumen = () => [0, .45, .8, 1.25][config.musica] ?? .8;
    function pulso(mente, b, s, parte, sube) {
      if (!listo() || !config.musica) return;
      maestro.gain.setValueAtTime(volumen(), ctx.currentTime);
      const M = mente.musica, t0 = ctx.currentTime + .03;
      for (let k = 0; k < 4; k++) {
        const i = (b % 4) * 4 + k, t = t0 + k * s / 4;
        if (M.bombo[i] === "x") tono(150, t, .16, { tipo: "sine", v: .5, hasta: 42 });
        if (M.caja[i] === "x") { ruido(t, .14, { v: .2, filtro: "bandpass", f: 1800 }); tono(190, t, .08, { tipo: "triangle", v: .1 }); }
        if (M.plato[i] === "x") ruido(t, .04, { v: parte === "completa" ? .05 : .035, f: 7000 });
        if (parte === "completa") { const n = M.melodia[(b % 8) * 4 + k]; if (n != null) { tono(hz(M, n) * sube, t, s / 4 * 1.6, { tipo: M.lead, v: .04 }); if (M.eco) tono(hz(M, n) * sube, t + s * .75, s / 4 * 1.4, { tipo: M.lead, v: .016 }); } }
        if (M.doble && k % 2 === 1) tono(hz(M, M.bajo[b % 8] - 12) * sube, t, s / 4, { tipo: M.onda, v: .045 });
        if (M.acordes && parte === "completa" && k % 2 === 1) for (const iv of [0, 7, 12]) tono(hz(M, M.bajo[b % 8] + iv) * sube, t, s / 5, { tipo: "sawtooth", v: .016 });
      }
      tono(hz(M, M.bajo[b % 8] - 12) * sube, t0, s * .8, { tipo: M.onda, v: .075 });
      if (M.polvo && Math.random() < .6) ruido(t0 + Math.random() * s, .012, { v: .05, f: 3000 });
    }
    function cuenta(n, sube) { if (listo() && config.efectos) tono((n === 1 ? 1760 : 1320) * sube, ctx.currentTime + .01, .06, { v: .05 }); }
    function jingle(mente, gano, sube) {
      if (!listo() || !config.musica) return; maestro.gain.setValueAtTime(volumen(), ctx.currentTime);
      const M = mente.musica, t = ctx.currentTime + .02;
      if (gano) [0, 4, 7, 12, 16].forEach((n, k) => tono(hz(M, n + 12) * sube, t + k * .06, .2, { tipo: M.lead, v: .05 }));
      else [7, 3, 0, -5].forEach((n, k) => tono(hz(M, n) * sube, t + k * .09, .22, { tipo: "sawtooth", v: .05 }));
    }
    function efecto(tipo) {
      if (!listo() || !config.efectos) return; maestro.gain.setValueAtTime(Math.max(.5, volumen()), ctx.currentTime);
      const t = ctx.currentTime + .01;
      if (tipo === "boing") tono(380, t, .14, { tipo: "sine", v: .12, hasta: 900 });
      else if (tipo === "orden") { ruido(t, .16, { v: .12, filtro: "bandpass", f: 2400 }); tono(660, t, .1, { v: .04, hasta: 1320 }); }
      else if (tipo === "elige") tono(990, t, .05, { v: .05 });
      else if (tipo === "acepta") { tono(660, t, .07, { v: .05 }); tono(990, t + .07, .1, { v: .05 }); }
      else if (tipo === "letrero") [0, 4, 7].forEach((n, k) => tono(523 * Math.pow(2, n / 12), t + k * .05, .12, { v: .045 }));
    }
    const pausar = si => { try { if (ctx) si ? ctx.suspend() : ctx.resume(); } catch {} };
    return { despertar, pulso, cuenta, jingle, efecto, pausar };
  })();
  const explosion = () => { if (config.efectos) window.sonidoEfecto?.("explosion", { volumen: .35 }); };

  // ---- Reglas de la partida ----
  const BPM = 110, CICLO = 15, META = 30;
  const LARGOS = new Set(["¡CONECTA!", "¡ESTIRA!", "¡PAGA!", "¡MARCA!", "¡ENCIERRA!", "¡SEPARA!", "¡ORDENA!", "¡SIGUE LA LÍNEA!"]);
  const PRACTICA = ["¡APLASTA!", "¡SALTA!", "¡CIERRA!"];
  const esJefe = j => j[0].startsWith("JEFE"), sinJefe = s => s.replace("JEFE: ", "");
  const TODOS = [...JUEGOS, ...JEFES], porVerbo = new Map(TODOS.map(j => [j[0], j]));
  const menteDe = j => MENTE[j?.[2]] || MENTES[0];
  const juegosDe = id => JUEGOS.filter(j => j[2] === id), jefeDe = id => JEFES.find(j => j[2] === id);
  for (const m of MENTES) if (!jefeDe(m.id) || juegosDe(m.id).length < 8) console.error("BASURAWARE: la mente", m.id, "está incompleta");
  // Lo que dice la memory card: el mejor normal (lista «basuraware») y, por mente, el mejor y si está completa
  // (lista «basurawareZonas», con valores como «laucha:14» o «laucha:completa»)
  function marcas() {
    let t = {};
    try { t = JSON.parse(localStorage.getItem("bm-logros") || "{}") || {}; } catch {}
    const numeros = l => l.map(Number).filter(Number.isFinite), zonas = Array.isArray(t.basurawareZonas) ? t.basurawareZonas.map(String) : [];
    const r = { normal: Math.max(0, ...numeros(Array.isArray(t.basuraware) ? t.basuraware : [])) };
    for (const m of MENTES) { const mias = zonas.filter(v => v.startsWith(m.id + ":")).map(v => v.slice(m.id.length + 1)); r[m.id] = { mejor: Math.max(0, ...numeros(mias)), completa: mias.includes("completa") }; }
    return r;
  }
  const anotar = (lista, valor) => document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista, valor } }));

  // ---- La partida ----
  let pausa = false;
  function abrir() {
    const ventanaJuego = document.createElement("div");
    ventanaJuego.className = "basuraware";
    ventanaJuego.innerHTML = '<div class="basuraware-barra"><span>basuraware.exe</span><button type="button" class="basuraware-boton" data-accion="pausa">Pausa</button><button type="button" class="basuraware-boton" data-accion="menu">Menú</button></div>';
    const lienzo = document.createElement("canvas");
    lienzo.width = W; lienzo.height = H;
    lienzo.className = "basuraware-lienzo";
    lienzo.tabIndex = 0;
    lienzo.setAttribute("role", "application");
    lienzo.setAttribute("aria-label", "BASURAWARE: microjuegos de 4 segundos. " + (tactil ? "Se juega tocando la pantalla." : "Se juega con el mouse o con las flechas y la barra espaciadora. Escape pausa."));
    const voz = document.createElement("p");
    voz.className = "solo-lector";
    voz.setAttribute("aria-live", "polite");
    ventanaJuego.append(lienzo, voz);
    document.body.append(ventanaJuego);
    lienzo.focus();
    g = lienzo.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    for (const f of ["Basura Pixel", "BM Esten", "BM Letrero", "BM Segmentos", "BM Chorreo", "BM Maquina", "BM Glitch"]) document.fonts?.load("20px '" + f + "'").catch(() => {});
    const botonPausa = ventanaJuego.querySelector('[data-accion="pausa"]'), botonMenu = ventanaJuego.querySelector('[data-accion="menu"]');

    const raton = { x: W / 2, y: H / 2, abajo: false, clic: false, movido: false };
    const teclas = { izq: 0, der: 0, arr: 0, aba: 0, boton: 0 };
    let pulso = {}, letra = "", escape = false;
    const MAPA = { ArrowLeft: "izq", a: "izq", A: "izq", ArrowRight: "der", d: "der", D: "der", ArrowUp: "arr", w: "arr", W: "arr", ArrowDown: "aba", s: "aba", S: "aba", " ": "boton", Enter: "boton" };
    const punto = e => { const r = lienzo.getBoundingClientRect(); raton.x = (e.clientX - r.left) / r.width * W; raton.y = (e.clientY - r.top) / r.height * H; };
    lienzo.addEventListener("pointerdown", e => { Musica.despertar(); punto(e); raton.abajo = raton.clic = true; lienzo.setPointerCapture?.(e.pointerId); e.preventDefault(); });
    lienzo.addEventListener("pointermove", e => { punto(e); raton.movido = true; });
    addEventListener("pointerup", () => { raton.abajo = false; });
    addEventListener("keydown", e => {
      if (e.target.closest?.(".basuraware-boton") && (e.key === " " || e.key === "Enter")) return;  // los botones de la barra hacen lo suyo
      Musica.despertar();
      const k = MAPA[e.key];
      if (k) { if (!teclas[k]) pulso[k] = true; teclas[k] = 1; e.preventDefault(); }
      if (e.key === "Escape" || e.key === "p" || e.key === "P") escape = true;
      if (e.key.length === 1 && /[a-zñ]/i.test(e.key) && !e.repeat) letra = e.key.toUpperCase();
    });
    addEventListener("keyup", e => { const k = MAPA[e.key]; if (k) teclas[k] = 0; });

    // 19.8: ?debug_juego=N (desde debugeardo) repite un solo microjuego, sin vidas que perder ni nada que guardar
    const q = new URLSearchParams(location.search);
    const pedido = q.has("debug_juego") ? TODOS[Number(q.get("debug_juego"))] || porVerbo.get(q.get("debug_juego")) : null;
    const prueba = pedido ? { juego: pedido, nivel: Math.max(0, Math.min(2, Number(q.get("debug_nivel")) || 0)), velocidad: Math.max(.85, Math.min(2.2, Number(q.get("debug_velocidad")) || 1)) } : null;

    let fase = "menu", sel = 0, modo = "normal", menteSel = MENTES[0], tutorial = 0, practicaHecha = 0;
    let vidas = 4, puntos = 0, racha = 0, velocidad = 1, nivel = 0, ronda = 0, perdida = -1;
    let juego = null, m = null, mazo = [], t0 = 0, duracion = 0, finEn = null, resultado = null, aviso = null, avisoPendiente = null, ultimoPulso = -1, pulsoGlobal = 0, menteAnterior = null, record = marcas(), tiempoMenu = 0;
    const foto = document.createElement("canvas"); foto.width = W; foto.height = H;
    let hayFoto = false;
    const sacarFoto = () => { foto.getContext("2d").drawImage(lienzo, 0, 0); hayFoto = true; };
    const compas = () => 3600 / (BPM * velocidad);  // cuadros por pulso
    compasActual = compas;
    const sube = () => Math.sqrt(velocidad);  // la música sube de tono con la velocidad
    const decir = s => { voz.textContent = s; };
    const jugando = () => fase === "interludio" || fase === "juego";
    const pintarBotones = () => { botonPausa.textContent = pausa ? "Seguir" : "Pausa"; botonPausa.setAttribute("aria-disabled", String(!jugando())); botonPausa.setAttribute("aria-label", pausa ? "Seguir jugando" : "Pausar el juego"); botonMenu.setAttribute("aria-label", "Volver al menú de BASURAWARE"); };
    function pausar(si) { if (!jugando()) si = false; pausa = si; Musica.pausar(si); pintarBotones(); decir(si ? "Pausa. Espacio para seguir." : "Sigue el juego."); }
    function irAlMenu() { ultimoPulso = -1; pausa = false; Musica.pausar(false); fase = "menu"; sel = 0; record = marcas(); pintarBotones(); decir("Menú de BASURAWARE: partida normal, partida custom, configuración y tutorial."); lienzo.focus(); }
    botonPausa.addEventListener("click", () => { if (jugando()) pausar(!pausa); lienzo.focus(); });
    botonMenu.addEventListener("click", irAlMenu);
    document.addEventListener("visibilitychange", () => { if (document.hidden && jugando() && !pausa) pausar(true); });

    function sacar() {
      const pool = (modo === "custom" ? juegosDe(menteSel.id) : JUEGOS).filter(j => !tactil || j[1] !== "teclas");
      if (!mazo.length) { mazo = [...pool].sort(() => Math.random() - .5); if (mazo[mazo.length - 1] === juego && mazo.length > 1) mazo.unshift(mazo.pop()); }
      return mazo.pop();
    }
    function decidir() {  // el siguiente microjuego y el letrero que va antes
      let a = avisoPendiente; avisoPendiente = null;
      if (modo === "prueba") { juego = prueba.juego; aviso = null; return; }
      if (modo === "tutorial") { juego = porVerbo.get(PRACTICA[practicaHecha]); aviso = null; return; }
      const proximo = ronda + 1;
      if (proximo === CICLO) { juego = modo === "custom" ? jefeDe(menteSel.id) : JEFES[az(JEFES.length)]; a ||= { titulo: "¡¡JEFE!!", sub: sinJefe(juego[0]) }; }
      else { if (!a && (proximo === 6 || proximo === 11)) { velocidad = Math.min(2.2, velocidad * 1.15); a = { titulo: "¡MÁS RÁPIDO!", sub: "" }; } juego = sacar(); }
      aviso = a;
    }
    function empezar(nuevoModo, mente) {
      modo = nuevoModo; if (mente) menteSel = mente;
      vidas = 4; puntos = 0; racha = 0; ronda = 0; mazo = []; juego = null; resultado = null; avisoPendiente = null; perdida = -1; menteAnterior = null; hayFoto = false;
      velocidad = modo === "prueba" ? prueba.velocidad : modo === "tutorial" ? .85 : 1; nivel = modo === "prueba" ? prueba.nivel : 0; practicaHecha = 0;
      decidir(); fase = "interludio"; t0 = reloj; ultimoPulso = -1; pausa = false; pintarBotones();
      Musica.efecto("acepta");
    }
    const pulsosInterludio = () => vidas <= 0 ? 3 : 2 + (aviso ? 4 : 0) + (config.guia ? 2 : 1);
    function empezarJuego() {
      sacarFoto(); fase = "juego"; t0 = reloj; finEn = null; ultimoPulso = -1;
      duracion = compas() * (esJefe(juego) ? 40 : LARGOS.has(juego[0]) ? 12 : 8);
      m = { nivel, raton, teclas, pulso: {}, letra: "", t: 0, tiempo: 0, post: 0, compas: compas(), ganar: () => { if (!m.fin) m.fin = "gana"; }, perder: () => { if (!m.fin) m.fin = "pierde"; } };
      try { m.juego = juego[3](m); } catch (e) { console.error(e); m.juego = { paso() { m.fin = "gana"; }, dibujar() {} }; }
      Musica.efecto("orden");
    }
    function terminar(gano) {
      sacarFoto();
      const jefe = esJefe(juego); menteAnterior = menteDe(juego); resultado = gano ? "gana" : "pierde"; perdida = -1;
      const cuenta = modo === "normal" || modo === "custom";
      if (gano) {
        puntos++; racha++;
        if (cuenta && racha === 10) pedirLogro("nano5");  // 15.4: GUATÓN AMARILLO y FLACO MORAO piden ganar seguidos
        if (cuenta && racha === 66) pedirLogro("nano20");
        decir("¡Bien! " + puntos + (puntos === 1 ? " punto." : " puntos."));
      } else {
        if (cuenta) { vidas--; perdida = vidas; }
        racha = 0; explosion();
        decir(vidas > 0 ? "¡Perdiste una vida! Quedan " + vidas + "." : "Se acabó.");
      }
      if (modo === "custom" && gano && puntos === META && !record[menteSel.id].completa) { anotar("basurawareZonas", menteSel.id + ":completa"); record = marcas(); avisoPendiente = { titulo: "¡MENTE COMPLETA!", sub: META + " VICTORIAS EN " + menteSel.nombre }; }
      if (cuenta) {
        if (jefe) {
          ronda = 0;
          if (gano && vidas < 4) { vidas++; perdida = -1; }  // ganarle al jefe devuelve una vida
          const sub = nivel < 2 ? "NIVEL " + (nivel + 2) : "";
          if (nivel < 2) { nivel++; velocidad = 1; avisoPendiente ||= { titulo: "¡SUBE EL NIVEL!", sub }; }
          else { velocidad = Math.min(2.2, velocidad * 1.15); avisoPendiente ||= { titulo: "¡MÁS RÁPIDO!", sub: "" }; }
        } else ronda++;
      }
      if (modo === "tutorial" && ++practicaHecha >= PRACTICA.length) { fase = "tutorial"; tutorial = 5; t0 = reloj; pintarBotones(); decir("¡Listx! Ya sabes jugar."); return; }
      if (vidas > 0) decidir();
      fase = "interludio"; t0 = reloj; ultimoPulso = -1;
    }
    function alFin() {
      fase = "fin"; t0 = reloj; sel = 0; pintarBotones();
      if (modo === "normal") anotar("basuraware", String(puntos));
      else if (modo === "custom" && puntos > 0) anotar("basurawareZonas", menteSel.id + ":" + puntos);
      record = marcas();
      decir("Fin del juego. " + puntos + " puntos. Otra vez o menú.");
    }
    function enPulso(b) {  // la música y los avisos, en cada pulso
      pulsoGlobal++;
      const s = compas() / 60;
      if (fase === "interludio") {
        const total = pulsosInterludio(), mente = b < 2 ? (menteAnterior || menteDe(juego)) : menteDe(juego);
        Musica.pulso(mente, pulsoGlobal, s, "completa", sube());
        if (b === 0 && resultado) Musica.jingle(mente, resultado === "gana", sube());
        if (b === 2 && aviso) { Musica.efecto("letrero"); decir(aviso.titulo + " " + (aviso.sub || "")); }
        if (vidas > 0 && config.guia && b === total - 2) { Musica.efecto("boing"); decir(juego[1] === "teclas" ? "Con el teclado." : tactil ? "Tocando." : juego[1] === "ambos" ? "Con el mouse o el espacio." : "Con el mouse."); }
        if (vidas > 0 && b === total - 1) decir(juego[0]);
      } else if (fase === "juego" && !m?.fin) {
        Musica.pulso(menteDe(juego), pulsoGlobal, s, "ligera", sube());
        const quedan = Math.round(duracion / compas() - b);
        if (quedan <= 4 && quedan >= 1 && !esJefe(juego)) Musica.cuenta(quedan, sube());
      } else if (fase === "menu" || fase === "custom" || fase === "config" || fase === "tutorial") {
        Musica.pulso(MENTES[Math.floor(pulsoGlobal / 8) % MENTES.length], pulsoGlobal, 60 / BPM, "completa", 1);
      }
    }

    // ---- Menús (canvas): cajas que se pueden tocar, con el mouse, el dedo o las flechas ----
    const OPCIONES = [["PARTIDA NORMAL", "TODOS LOS MICROJUEGOS, SIN FIN"], ["PARTIDA CUSTOM", "UNA MENTE: COMPLÉTALA CON " + META + " VICTORIAS"], ["CONFIGURACIÓN", "MÚSICA, EFECTOS, FILTROS Y GUÍA"], ["TUTORIAL", "CÓMO SE JUEGA, CON PRÁCTICA"]];
    const cajaMenu = k => ({ x: 60, y: 82 + k * 34, w: 200, h: 28 });
    const cajaMente = k => ({ x: 8 + (k % 3) * 104, y: 44 + Math.floor(k / 3) * 84, w: 96, h: 76 });
    const AJUSTES = [["MÚSICA", "musica"], ["EFECTOS", "efectos"], ["FILTROS DE MENTE", "filtros"], ["GUÍA DE CONTROLES", "guia"], ["TEMBLOR", "temblor"], ["VOLVER", null]];
    const cajaAjuste = k => ({ x: 40, y: 50 + k * 28, w: 240, h: 24 });
    const botonCanvas = (r, s, activo, c = "#ffe14a") => { rect(r.x + 3, r.y + 3, r.w, r.h, "#000"); caja(r.x, r.y, r.w, r.h, activo ? c : "#f1f0e9", 2.5); cartel(s, r.x + r.w / 2, r.y + r.h / 2, ajustar(s, r.w - 16, 12), activo ? "#fff" : "#000", activo ? "#000" : "#f1f0e9"); };
    function elegirCon(n, cajaDe, columnas = 1) {  // mueve la selección con flechas o el mouse y devuelve la elegida, si se eligió
      const antes = sel;
      if (columnas > 1) { if (pulso.der) sel = (sel + 1) % n; if (pulso.izq) sel = (sel + n - 1) % n; if (pulso.aba) sel = (sel + columnas) % n; if (pulso.arr) sel = (sel + n - columnas) % n; }
      else { if (pulso.aba || pulso.der) sel = (sel + 1) % n; if (pulso.arr || pulso.izq) sel = (sel + n - 1) % n; }
      if (raton.movido) for (let k = 0; k < n; k++) if (dentro(raton, cajaDe(k))) sel = k;
      if (sel !== antes) Musica.efecto("elige");
      if (raton.clic) { for (let k = 0; k < n; k++) if (dentro(raton, cajaDe(k))) { sel = k; return k; } return -1; }
      return pulso.boton ? sel : -1;
    }
    const fondoMenu = () => { const mente = MENTES[Math.floor(tiempoMenu / (compas() * 8)) % MENTES.length]; rect(0, 0, W, H, mente.paleta[1] || "#222"); g.save(); g.globalAlpha = .25; const d = quieto() ? 0 : (reloj * .4) % 56; for (let y = -56; y < H + 56; y += 56) for (let x = -56; x < W + 56; x += 56) spr(mente.vida, x + d, y + d, 26, -.2, false); g.restore(); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(0, 70); g.lineTo(W, 40); g.lineTo(W, 210); g.lineTo(0, 240); g.fill(); return mente; };
    function logo(y, t = 26) { [..."BASURAWARE"].forEach((l, i) => { const mente = MENTES[i % MENTES.length]; texto(l, 160 + (i - 4.5) * t * .86, y + [0, -4, 2, -2, 4, -4, 0, 4, -2, 2][i] + (quieto() ? 0 : Math.sin(reloj / 12 + i) * 2), t, mente.acento, "center", "#000", "'BM Esten', sans-serif"); }); }

    function pasoMenu() {
      tiempoMenu++;
      if (prueba) { if (raton.clic || pulso.boton) empezar("prueba"); return; }
      const k = elegirCon(OPCIONES.length, cajaMenu);
      if (k === 0) empezar("normal");
      else if (k === 1) { fase = "custom"; sel = 0; Musica.efecto("acepta"); decir("Partida custom: elige una mente."); }
      else if (k === 2) { fase = "config"; sel = 0; Musica.efecto("acepta"); decir("Configuración."); }
      else if (k === 3) { fase = "tutorial"; tutorial = 0; t0 = reloj; Musica.efecto("acepta"); decir("Tutorial."); }
    }
    function dibujarMenu() {
      fondoMenu(); logo(30, 28);
      if (prueba) { estallido(160, 130, 84, 62, 14, "#ffe14a"); cartel(prueba.juego[0], 160, 122, ajustar(prueba.juego[0], 140, 16)); pixel("PRUEBA · NIVEL " + (prueba.nivel + 1) + " · ×" + prueba.velocidad, 160, 148, 8, "#000"); pixel("CLIC O ESPACIO: EMPEZAR", 160, 226, 8, "#fff"); return; }
      pixel("MICROJUEGOS DE 4 SEGUNDOS DE LAS MENTES DE BASURA MODERNA", 160, 62, 8, "#fff");
      OPCIONES.forEach(([s], k) => { const r = cajaMenu(k); botonCanvas(r, s, k === sel, MENTES[k + 1].acento); if (k === sel) estallido(r.x - 14, r.y + r.h / 2, 10, 6, 8, "#ffe14a", reloj / 20, 2); });
      pixel(OPCIONES[sel][1], 160, 224, 8, "#fff");
      pixel("MEJOR PARTIDA NORMAL: " + record.normal, 160, 234, 8, "#ffe14a");
    }
    function pasoCustom() {
      tiempoMenu++;
      if (escape || (raton.clic && dentro(raton, { x: 8, y: 214, w: 70, h: 22 }))) { fase = "menu"; sel = 1; return; }
      const k = elegirCon(MENTES.length, cajaMente, 3);
      if (k >= 0) empezar("custom", MENTES[k]);
    }
    function dibujarCustom() {
      fondoMenu(); cartel("ELIGE UNA MENTE", 160, 22, 16, "#fff");
      MENTES.forEach((mente, k) => {
        const c = cajaMente(k), elegida = k === sel, info = record[mente.id];
        rect(c.x + 3, c.y + 3, c.w, c.h, "#000"); caja(c.x, c.y, c.w, c.h, mente.paleta[1], elegida ? 3 : 2);
        g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); g.globalAlpha = .3; spr(mente.vida, c.x + 20, c.y + 20, 30, 0, false); spr(mente.vida, c.x + 76, c.y + 54, 30, 0, false); g.restore();
        spr(mente.id === "laucha" ? "assets/marcas/laucha-negro.webp" : mente.id === "waren" ? "assets/marcas/waren-blanco.webp" : mente.id === "noctan" ? "assets/decoracion/sticker-rata-roja.webp" : mente.id === "tocatas" ? "caritas" : mente.id === "abisal" ? "pez" : "win-computador", c.x + c.w / 2, c.y + 26 + (elegida && !quieto() ? Math.sin(reloj / 8) * 2 : 0), 40);
        rect(c.x, c.y + c.h - 24, c.w, 24, "rgba(0,0,0,.6)"); pixel(mente.nombre, c.x + c.w / 2, c.y + c.h - 17, 8, "#fff");
        rect(c.x + 6, c.y + c.h - 8, c.w - 12, 4, "#333"); rect(c.x + 6, c.y + c.h - 8, (c.w - 12) * Math.min(1, info.mejor / META), 4, info.completa ? "#3dff6e" : mente.acento);
        if (info.completa) { estallido(c.x + c.w - 10, c.y + 10, 13, 8, 8, "#3dff6e", 0, 2); cartel("OK", c.x + c.w - 10, c.y + 10, 8, "#fff"); }
        if (elegida) borde(c.x - 3, c.y - 3, c.w + 6, c.h + 6, "#ffe14a", 3);
      });
      const info = record[MENTES[sel].id]; pixel(MENTES[sel].lema + " · MEJOR " + info.mejor + "/" + META + (info.completa ? " · COMPLETA" : ""), 160, 210, 8, "#fff");
      botonCanvas({ x: 8, y: 214, w: 70, h: 22 }, "VOLVER", false);
    }
    function pasoConfig() {
      tiempoMenu++;
      if (escape) { fase = "menu"; sel = 2; return; }
      const cambiar = (k, dir = 1) => { const clave = AJUSTES[k][1]; if (!clave) { fase = "menu"; sel = 2; return; } if (clave === "musica") config.musica = (config.musica + dir + 4) % 4; else config[clave] = !config[clave]; guardarConfig(); Musica.efecto("acepta"); decir(AJUSTES[k][0] + ": " + (clave === "musica" ? config.musica : config[clave] ? "sí" : "no")); };
      const antes = sel;
      if (pulso.aba) sel = (sel + 1) % AJUSTES.length; if (pulso.arr) sel = (sel + AJUSTES.length - 1) % AJUSTES.length;
      if (raton.movido) for (let k = 0; k < AJUSTES.length; k++) if (dentro(raton, cajaAjuste(k))) sel = k;
      if (sel !== antes) Musica.efecto("elige");
      if (pulso.der || pulso.boton) cambiar(sel, 1); else if (pulso.izq) cambiar(sel, -1);
      else if (raton.clic) for (let k = 0; k < AJUSTES.length; k++) if (dentro(raton, cajaAjuste(k))) { sel = k; cambiar(k, 1); }
    }
    function dibujarConfig() {
      fondoMenu(); cartel("CONFIGURACIÓN", 160, 24, 16, "#fff");
      AJUSTES.forEach(([nombre, clave], k) => {
        const r = cajaAjuste(k), activo = k === sel;
        rect(r.x + 3, r.y + 3, r.w, r.h, "#000"); caja(r.x, r.y, r.w, r.h, activo ? "#ffe14a" : "#f1f0e9", 2.5); pixel(nombre, clave ? r.x + 10 : r.x + r.w / 2, r.y + r.h / 2 + 1, 8, "#000", clave ? "left" : "center");
        if (clave === "musica") for (let i = 0; i < 3; i++) caja(r.x + r.w - 54 + i * 16, r.y + 14 - i * 4, 12, 6 + i * 4, i < config.musica ? "#ff3b30" : "#fff", 1.5);
        else if (clave) { caja(r.x + r.w - 52, r.y + 4, 44, r.h - 8, config[clave] ? "#3dff6e" : "#ff8a80", 1.5); pixel(config[clave] ? "SÍ" : "NO", r.x + r.w - 30, r.y + r.h / 2 + 1, 8, "#000"); }
      });
      const ayuda = { musica: "VOLUMEN DE LA MÚSICA (0 A 3). EL «SONIDO: NO» DEL SITIO LA APAGA", efectos: "SONIDOS DE BOTONES, CUENTA Y EXPLOSIONES", filtros: "TRAMAR CADA MICROJUEGO A LOS COLORES DE SU MENTE", guia: "MOSTRAR EL CONTROL ANTES DE LA ORDEN (SIN GUÍA, MÁS DIFÍCIL)", temblor: "QUE LA PANTALLA TIEMBLE AL PERDER" }[AJUSTES[sel][1]] || "";
      pixel(ayuda, 160, 226, 8, "#fff");
    }
    const TUTORIAL = [
      ["1/4 · PRIMERO, EL CONTROL", "ANTES DE CADA MICROJUEGO SALE UNA ESTRELLA", "QUE MUESTRA CON QUÉ SE JUEGA"],
      ["2/4 · DESPUÉS, LA ORDEN", "UNA SOLA PALABRA: LO QUE HAY QUE HACER", "(Y A VECES UNA PISTA ABAJO)"],
      ["3/4 · ANTES DE QUE EXPLOTE", "CADA MICROJUEGO DURA UNOS 4 SEGUNDOS", "LA BOMBA CUENTA LOS ÚLTIMOS 4 PULSOS"],
      ["4/4 · VIDAS, VELOCIDAD Y JEFES", "TIENES 4 VIDAS · CADA TANTO, ¡MÁS RÁPIDO!", "CADA 15 MICROJUEGOS, UN JEFE (TE DEVUELVE UNA VIDA)"],
      ["¡A PRACTICAR!", "3 MICROJUEGOS DE PRUEBA, UN POCO MÁS LENTOS", "AQUÍ NO SE PIERDEN VIDAS"],
      ["¡LISTX!", "YA SABES JUGAR", "CADA MICROJUEGO VIENE DE UNA DE LAS 6 MENTES"]
    ];
    function pasoTutorial() {
      tiempoMenu++;
      const sig = { x: 200, y: 210, w: 112, h: 24 }, volver = { x: 8, y: 210, w: 80, h: 24 };
      if (escape || (raton.clic && dentro(raton, volver))) { irAlMenu(); return; }
      if (pulso.boton || (raton.clic && dentro(raton, sig))) {
        Musica.efecto("acepta");
        if (tutorial === 4) empezar("tutorial");
        else if (tutorial === 5) empezar("normal");
        else { tutorial++; t0 = reloj; decir(TUTORIAL[tutorial].join(". ")); }
      }
    }
    function dibujarTutorial() {
      const mente = fondoMenu(), [titulo, l1, l2] = TUTORIAL[tutorial], p = (reloj - t0) / compas();
      cartel(titulo, 160, 22, ajustar(titulo, 290, 16), "#fff");
      rect(20, 40, 280, 130, "rgba(0,0,0,.45)"); borde(20, 40, 280, 130, "#fff", 2);
      g.save(); g.beginPath(); g.rect(20, 40, 280, 130); g.clip();
      if (tutorial === 0) { const tipos = ["toca", "teclas", "ambos"], e = tipos[Math.floor(p / 2) % 3]; g.save(); g.translate(0, -2); g.scale(1, 1); insignia(e, mente, (p % 2) / 1); g.restore(); }
      else if (tutorial === 1) orden("¡APLASTA!", 160, 104, (p % 2) / 1);
      else if (tutorial === 2) { const f = (p % 4) / 4, quedan = 4 - Math.floor(p % 4); rect(40, 150, 240, 3, "#d7ccc8"); bomba(f, quedan, 40, 276, 118); cartel(String(quedan), 160, 90, 30, "#ffe14a"); }
      else if (tutorial === 3) { for (let i = 0; i < 4; i++) spr(MENTES[i].vida, 70 + i * 36, 78, 28); cartel("¡MÁS RÁPIDO!", 160, 116, 14, "#ffe14a"); cartel("¡¡JEFE!!", 160, 146, 14, "#ff3b30"); }
      else if (tutorial === 4) { MENTES.forEach((mm, i) => spr(mm.vida, 50 + i * 44, 104, 30)); }
      else { estallido(160, 104, 56, 40, 12, "#3dff6e", reloj / 60); cartel("¡BIEN!", 160, 104, 16, "#fff"); }
      g.restore();
      pixel(l1, 160, 182, 8, "#fff"); pixel(l2, 160, 196, 8, "#fff");
      botonCanvas({ x: 8, y: 210, w: 80, h: 24 }, "MENÚ", false); botonCanvas({ x: 200, y: 210, w: 112, h: 24 }, tutorial === 4 ? "PRACTICAR" : tutorial === 5 ? "JUGAR" : "SIGUIENTE", true, "#3dff6e");
    }

    // ---- La partida en pantalla ----
    function bomba(frac, quedan, x0 = 34, x1 = 304, y = 235) {  // la mecha se quema hacia la bomba, que cuenta los últimos 4 pulsos
      const x = x1 - (x1 - x0) * frac;
      g.strokeStyle = "#d7ccc8"; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 6, y - 4); for (let k = x0; k <= x; k += 4) g.lineTo(k, y + Math.sin(k / 6) * 2); g.stroke();
      circ(x, y, 3 + (quieto() ? 1 : Math.random() * 2), "#ffb020"); circ(x, y, 1.5, "#fff");
      const late = quedan <= 4 && !quieto() ? (1 - ((reloj - t0) % compas()) / compas()) * 3 : 0, bx = x0 - 16, by = y - 6;
      bola(bx, by, 11 + late, quedan <= 4 ? "#7a0d08" : "#111", 2); rect(bx + 4, by - 15, 6, 5, "#555");
      if (quedan <= 4) cartel(String(quedan), bx, by + 1, 10, "#fff"); else { circ(bx - 4, by - 4, 3, "rgba(255,255,255,.4)"); circ(bx - 3, by + 1, 1.5, "#fff"); circ(bx + 3, by + 1, 1.5, "#fff"); }
    }
    const tiras = document.createElement("canvas"); tiras.width = W; tiras.height = H;
    function glitch(p) { tiras.getContext("2d").drawImage(lienzo, 0, 0); const n = 10; for (let k = 0; k < n; k++) { const y = k * H / n, dx = Math.sin(k * 7 + reloj) * 30 * (1 - p); g.drawImage(tiras, 0, y, W, H / n, dx, y, W, H / n); } }
    function interludio() {
      const b = (reloj - t0) / compas(), total = pulsosInterludio();
      const mA = menteAnterior || menteDe(juego), mB = menteDe(juego), mente = b < 2 ? mA : mB;
      const transicion = hayFoto && b < .45;
      if (transicion) { g.drawImage(foto, 0, 0); g.save(); mascara(mA.transicion, b / .45); g.clip(); }
      mente.escena({ b, pulso: b % 1, puntos, vidas, perdida, reaccion: resultado, r: Math.min(1, b / 2) });
      if (aviso && b >= 2 && b < 6) letrero(mB, aviso, (b - 2) / 1.2);
      if (vidas <= 0 && b >= 2) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, 0, W, H); cartel("FIN", 160, 112, 40, "#ff3b30"); }
      if (transicion) { g.restore(); bordeMascara(mA.transicion, b / .45, mA.acento); }
      tramar(mente);
      if (mA !== mB && b >= 2 && b < 2.35 && !quieto()) glitch((b - 2) / .35);  // cambio de mente: la imagen se corta en tiras
      if (vidas > 0) {
        const tc = total - (config.guia ? 2 : 1);
        if (config.guia && b >= tc) insignia(juego[1], mB, b - tc);
        if (b >= total - 1) orden(juego[0], 160, 112, b - (total - 1));  // la orden aparece sobre la estrella del control, como en MINDWAVE
      }
      pixel(mente.nombre + " · NIVEL " + (nivel + 1) + (velocidad > 1.01 ? " · ×" + velocidad.toFixed(2) : "") + (modo === "custom" ? " · " + puntos + "/" + META : ""), 314, 8, 8, "#fff", "right");
    }
    function enJuego() {
      const mente = menteDe(juego), cambio = compas() * .45, transicion = hayFoto && m.tiempo < cambio;
      if (transicion) { g.drawImage(foto, 0, 0); g.save(); mascara(mente.transicion, m.tiempo / cambio); g.clip(); }
      g.save();
      if (m.fin === "pierde" && m.post < .3 && sacudir()) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
      try { m.juego.dibujar(); } catch (e) { console.error(e); }
      g.restore(); g.setLineDash([]); g.globalAlpha = 1; g.filter = "none"; g.shadowBlur = 0; g.lineDashOffset = 0;
      if (transicion) { g.restore(); bordeMascara(mente.transicion, m.tiempo / cambio, mente.acento); }
      tramar(mente);
      if (!m.fin || m.porTiempo) {
        if (esJefe(juego)) { if (!m.fin) barra(10, 234, 300, 6, 1 - m.t, "#ffb020"); }
        else if (!m.fin) bomba(m.t, Math.max(1, Math.ceil((duracion - m.tiempo) / compas())));
        else if (m.fin === "pierde") boom(18, 229, Math.min(1, m.post * 1.5), .8);
      }
      const b = m.tiempo / compas();
      if (b < 1.6) { const s = b < 1 ? 1 : 1 - (b - 1) / .6; g.save(); g.globalAlpha = Math.max(0, s); orden(juego[0], 160, b < 1 ? 112 : mezclar(112, 30, (b - 1) / .6), 1); g.restore(); }
    }
    function dibujarFin() {
      const mente = menteAnterior || MENTES[0];
      mente.escena({ b: 3, pulso: ((reloj - t0) / compas()) % 1, puntos, vidas: 0, perdida: -1, reaccion: null, r: 1 }); tramar(mente);
      g.fillStyle = "rgba(0,0,0,.8)"; g.fillRect(0, 0, W, H);
      cartel("FIN DEL JUEGO", 160, 40, 20, "#ff3b30"); texto(String(puntos), 160, 98, 60, "#ffe14a", "center", "#000", "'BM Esten', sans-serif");
      pixel(modo === "custom" ? menteSel.nombre + " · MEJOR " + record[menteSel.id].mejor + "/" + META + (record[menteSel.id].completa ? " · COMPLETA" : "") : "PARTIDA NORMAL · MEJOR " + record.normal, 160, 142, 8, "#fff");
      [["OTRA VEZ", 0], ["MENÚ", 1]].forEach(([s, k]) => botonCanvas(cajaFin(k), s, sel === k, "#3dff6e"));
    }
    const cajaFin = k => ({ x: 50 + k * 120, y: 170, w: 100, h: 30 });
    function pasoFin() {
      if (reloj - t0 < 30) return;
      if (escape) { irAlMenu(); return; }
      const k = elegirCon(2, cajaFin, 2);
      if (k === 0) empezar(modo, menteSel); else if (k === 1) irAlMenu();
    }
    const cajaPausa = k => ({ x: 60 + k * 110, y: 130, w: 90, h: 30 });
    function pasoPausa() {
      if (escape) { pausar(false); return; }
      const k = elegirCon(2, cajaPausa, 2);
      if (k === 0) pausar(false); else if (k === 1) irAlMenu();
    }
    function dibujarPausa() { g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(0, 0, W, H); cartel("PAUSA", 160, 96, 26, "#ffe14a"); [["SEGUIR", 0], ["MENÚ", 1]].forEach(([s, k]) => botonCanvas(cajaPausa(k), s, sel === k, "#3dff6e")); pixel("ESPACIO O ESCAPE: SEGUIR", 160, 186, 8, "#fff"); }

    function paso() {
      reloj++;
      if (pausa) { pasoPausa(); return; }
      if (fase === "menu") { pasoMenu(); escape = false; }
      else if (fase === "custom") pasoCustom();
      else if (fase === "config") pasoConfig();
      else if (fase === "tutorial") pasoTutorial();
      else if (fase === "fin") pasoFin();
      if (!jugando()) { const b = Math.floor(tiempoMenu / (60 / BPM * 60)); if (b !== ultimoPulso) { ultimoPulso = b; enPulso(b); } return; }
      if (escape) { escape = false; sel = 0; pausar(true); return; }
      const b = Math.floor((reloj - t0) / compas());
      if (b !== ultimoPulso) { ultimoPulso = b; enPulso(b); }
      if (fase === "interludio") { if (b >= pulsosInterludio()) vidas <= 0 ? alFin() : empezarJuego(); return; }
      m.tiempo = reloj - t0; m.t = Math.min(1, m.tiempo / duracion); m.pulso = pulso; m.letra = letra;
      if (!m.fin && m.tiempo > 6) { try { m.juego.paso(); } catch (e) { console.error(e); m.fin = "gana"; } }
      if (!m.fin && m.tiempo >= duracion) { m.fin = m.juego.sobrevive ? "gana" : "pierde"; m.porTiempo = true; }
      if (m.fin && finEn === null) { finEn = m.tiempo; Musica.jingle(menteDe(juego), m.fin === "gana", sube()); if (m.fin === "pierde") explosion(); }
      if (finEn !== null) { m.post = Math.min(1, (m.tiempo - finEn) / (compas() * 2)); if (m.post >= 1) terminar(m.fin === "gana"); }
    }
    function dibujar() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (fase === "menu") dibujarMenu();
      else if (fase === "custom") dibujarCustom();
      else if (fase === "config") dibujarConfig();
      else if (fase === "tutorial") dibujarTutorial();
      else if (fase === "fin") dibujarFin();
      else if (fase === "interludio") interludio();
      else enJuego();
      if (pausa) dibujarPausa();
    }
    let ultimo = performance.now(), acumulado = 0;
    function bucle(ahora) {
      acumulado += Math.min(100, ahora - ultimo); ultimo = ahora;
      while (acumulado >= 1000 / 60) { paso(); raton.clic = false; raton.movido = false; pulso = {}; letra = ""; escape = false; acumulado -= 1000 / 60; }
      dibujar();
      requestAnimationFrame(bucle);
    }
    pintarBotones();
    requestAnimationFrame(bucle);
    // Para las pruebas (herramientas y debugeardo): corre un microjuego con mouse y teclas al azar, y su final
    window.BM_BASURAWARE_PRUEBA = {
      JUEGOS, JEFES, MENTES,
      correr(i, cuadros = 120) {
        juego = TODOS[i]; nivel = 2; empezarJuego();
        for (let k = 0; k < cuadros && !m.fin; k++) { m.tiempo = k; m.t = k / duracion; raton.x = Math.random() * W; raton.y = Math.random() * H; raton.clic = Math.random() < .2; raton.abajo = Math.random() < .5; m.pulso = Math.random() < .2 ? { izq: true, der: true, boton: true, arr: true, aba: true } : {}; m.letra = Math.random() < .2 ? "A" : ""; m.juego.paso(); m.juego.dibujar(); }
        const r = m.fin || "tiempo";
        for (const f of ["gana", "pierde"]) { m.fin = f; for (let k = 0; k <= 10; k++) { m.post = k / 10; m.juego.dibujar(); } }
        fase = "menu"; nivel = 0; return r;
      },
      escenaDe(i, reaccion = null, b = 1, aviso = null) { const mente = MENTES[i]; g.setTransform(1, 0, 0, 1, 0, 0); mente.escena({ b, pulso: b % 1, puntos: 12, vidas: reaccion === "pierde" ? 2 : 3, perdida: reaccion === "pierde" ? 2 : -1, reaccion, r: Math.min(1, b / 2) }); if (aviso) letrero(mente, aviso, 1); tramar(mente); return lienzo.toDataURL(); },
      escenas() { for (const mente of MENTES) for (const reaccion of [null, "gana", "pierde"]) for (let b = 0; b < 3; b += .5) { mente.escena({ b, pulso: b % 1, puntos: 7, vidas: 2, perdida: 2, reaccion, r: Math.min(1, b / 2) }); letrero(mente, { titulo: "¡MÁS RÁPIDO!", sub: "NIVEL 2" }, b / 3); tramar(mente); } return true; },
      ir(f) { fase = f; t0 = reloj; sel = 0; },
      cuadro(i, final = null, post = 0, pasos = 50) { juego = TODOS[i]; nivel = 0; empezarJuego(); hayFoto = false; for (let k = 0; k < pasos && !m.fin; k++) { m.tiempo = k + 7; m.t = m.tiempo / duracion; m.juego.paso(); } if (final) { m.fin = final; m.post = post; } else m.fin = undefined; m.tiempo = compas() * 3; g.setTransform(1, 0, 0, 1, 0, 0); enJuego(); fase = "menu"; return lienzo.toDataURL(); }
    };
  }
  window.BM_BASURAWARE = { abrir, JUEGOS, JEFES, MENTES };
})();
