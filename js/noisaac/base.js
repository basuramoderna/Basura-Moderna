// NOISAAC (15.2) · base: medidas, azar con semilla, entrada (teclado, control, táctil), dibujo y letra.
// Todo el juego vive en el objeto global NZ, repartido en los archivos de js/noisaac/.
"use strict";
window.NZ = window.NZ || {};
(() => {
  const NZ = window.NZ;
  NZ.T = 32;                 // casilla
  NZ.VW = 544; NZ.VH = 352;  // vista: 17 × 11 casillas (una sala normal con sus paredes)
  NZ.SW = 15; NZ.SH = 9;     // interior de una sala normal, en casillas

  // ---- utilidades ------------------------------------------------------------------------------
  NZ.lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- azar con semilla (sfc32): la misma semilla arma el mismo piso ----------------------------
  NZ.hash = texto => {
    let h = 1779033703 ^ String(texto).length;
    for (const c of String(texto)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  };
  NZ.azar = semilla => {
    const s = NZ.hash(semilla);
    let a = s(), b = s(), c = s(), d = s();
    const f = () => {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      let t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11);
      d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
    for (let i = 0; i < 12; i++) f();
    const r = {
      f,
      i: (min, max) => min + Math.floor(f() * (max - min + 1)),
      entre: (min, max) => min + f() * (max - min),
      sale: p => f() < p,
      elige: lista => lista[Math.floor(f() * lista.length)],
      baraja: lista => { const l = lista.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; },
      peso: (lista, peso) => { // elige según peso(elemento)
        const total = lista.reduce((s, e) => s + Math.max(0, peso(e)), 0);
        let x = f() * total;
        for (const e of lista) { x -= Math.max(0, peso(e)); if (x < 0) return e; }
        return lista[lista.length - 1];
      }
    };
    return r;
  };
  NZ.R = NZ.azar(Date.now());  // azar para lo que no necesita repetirse (efectos, partículas)

  // ---- texto editable desde la planilla (pestaña NOISAAC) --------------------------------------
  // «texto» es una constante global de js/comun.js (no cuelga de window)
  NZ.tx = (clave, porDefecto, datos) => (typeof texto === "function" ? texto("noisaac." + clave, porDefecto, datos) : porDefecto);

  // ---- movimiento reducido ------------------------------------------------------------------
  NZ.quieto = () => document.documentElement.classList.contains("quieto") ||
    (matchMedia("(prefers-reduced-motion: reduce)").matches && !document.documentElement.classList.contains("movimiento-elegido"));

  // ---- atlas de sprites ---------------------------------------------------------------------
  NZ.atlas = { img: null, r: window.NOISAAC_ATLAS || {} };
  NZ.cargarAtlas = ruta => new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => { NZ.atlas.img = img; ok(); };
    img.onerror = mal;
    img.src = ruta;
  });
  NZ.hay = nombre => !!NZ.atlas.r[nombre];
  // dibuja un sprite con su centro en (x, y); o = { ax, ay (anclaje 0..1), voltear, alfa, escala, giro }
  NZ.spr = (ctx, nombre, x, y, o = {}) => {
    const r = NZ.atlas.r[nombre];
    if (!r || !NZ.atlas.img) return false;
    const [sx, sy, w, h] = r;
    const esc = o.escala || 1, ax = o.ax ?? 0.5, ay = o.ay ?? 0.5;
    if (o.alfa !== undefined && o.alfa < 1) ctx.globalAlpha = Math.max(0, o.alfa);
    if (o.voltear || o.giro || esc !== 1) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (o.giro) ctx.rotate(o.giro);
      ctx.scale((o.voltear ? -1 : 1) * esc, esc);
      ctx.drawImage(NZ.atlas.img, sx, sy, w, h, -Math.round(w * ax), -Math.round(h * ay), w, h);
      ctx.restore();
    } else {
      ctx.drawImage(NZ.atlas.img, sx, sy, w, h, Math.round(x - w * ax), Math.round(y - h * ay), w, h);
    }
    if (o.alfa !== undefined && o.alfa < 1) ctx.globalAlpha = 1;
    return true;
  };
  // tinte: copia del sprite pintada de un color (golpes, campeones, sombras de texto)
  const tintes = new Map();
  NZ.sprTinte = (ctx, nombre, x, y, color, o = {}) => {
    const clave = nombre + "|" + color;
    let lienzo = tintes.get(clave);
    if (!lienzo) {
      const r = NZ.atlas.r[nombre];
      if (!r || !NZ.atlas.img) return;
      lienzo = document.createElement("canvas");
      lienzo.width = r[2]; lienzo.height = r[3];
      const c = lienzo.getContext("2d");
      c.drawImage(NZ.atlas.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
      c.globalCompositeOperation = "source-in";
      c.fillStyle = color; c.fillRect(0, 0, r[2], r[3]);
      if (tintes.size > 600) tintes.clear();
      tintes.set(clave, lienzo);
    }
    const esc = o.escala || 1, ax = o.ax ?? 0.5, ay = o.ay ?? 0.5;
    if (o.alfa !== undefined) ctx.globalAlpha = o.alfa;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale((o.voltear ? -1 : 1) * esc, esc);
    ctx.drawImage(lienzo, -Math.round(lienzo.width * ax), -Math.round(lienzo.height * ay));
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // ---- letra «Basura Pixel» (mapa de bits, solo mayúsculas) -----------------------------------
  const SIN = { "–": "-", "—": "-", "“": "\"", "”": "\"", "‘": "'", "’": "'", "¨": "\"", "…": "...", "×": "X" };
  NZ.normalizar = t => String(t).toUpperCase().replace(/[–—“”‘’¨…×]/g, c => SIN[c]);
  NZ.anchoLetra = c => (c === " " ? 4 : (NZ.atlas.r["letra-" + c.charCodeAt(0)]?.[2] ?? 5) + 1);
  NZ.anchoTexto = t => [...NZ.normalizar(t)].reduce((s, c) => s + NZ.anchoLetra(c), 0) - 1;
  // corta en líneas que caben en «ancho»
  NZ.lineas = (t, ancho) => {
    const salida = [];
    for (const parrafo of NZ.normalizar(t).split("\n")) {
      let linea = "";
      for (const palabra of parrafo.split(" ")) {
        const prueba = linea ? linea + " " + palabra : palabra;
        if (NZ.anchoTexto(prueba) > ancho && linea) { salida.push(linea); linea = palabra; } else linea = prueba;
      }
      salida.push(linea);
    }
    return salida;
  };
  const cacheTexto = new Map();
  // o = { color, alinear: "izq" | "centro" | "der", sombra (color), alfa, escala }
  NZ.texto = (ctx, t, x, y, o = {}) => {
    t = NZ.normalizar(t);
    const color = o.color || "#f2efe4", sombra = o.sombra === undefined ? "#18101f" : o.sombra;
    const clave = t + "|" + color + "|" + sombra;
    let lienzo = cacheTexto.get(clave);
    if (!lienzo) {
      const w = Math.max(1, NZ.anchoTexto(t) + 1), h = 13;
      lienzo = document.createElement("canvas");
      lienzo.width = w; lienzo.height = h;
      const c = lienzo.getContext("2d");
      const blanco = document.createElement("canvas");
      blanco.width = w; blanco.height = h;
      const b = blanco.getContext("2d");
      let px = 0;
      for (const ch of t) {
        const r = NZ.atlas.r["letra-" + ch.charCodeAt(0)];
        if (r && NZ.atlas.img) b.drawImage(NZ.atlas.img, r[0], r[1], r[2], r[3], px, 0, r[2], r[3]);
        px += NZ.anchoLetra(ch);
      }
      const pintar = col => {
        const tmp = document.createElement("canvas");
        tmp.width = w; tmp.height = h;
        const k = tmp.getContext("2d");
        k.drawImage(blanco, 0, 0);
        k.globalCompositeOperation = "source-in";
        k.fillStyle = col; k.fillRect(0, 0, w, h);
        return tmp;
      };
      if (sombra) c.drawImage(pintar(sombra), 1, 1);
      c.drawImage(pintar(color), 0, 0);
      if (cacheTexto.size > 400) cacheTexto.clear();
      cacheTexto.set(clave, lienzo);
    }
    const esc = o.escala || 1;
    const w = lienzo.width * esc;
    const px = o.alinear === "centro" ? x - Math.round(w / 2) : o.alinear === "der" ? x - w : x;
    if (o.alfa !== undefined) ctx.globalAlpha = o.alfa;
    if (esc === 1) ctx.drawImage(lienzo, Math.round(px), Math.round(y));
    else ctx.drawImage(lienzo, Math.round(px), Math.round(y), w, lienzo.height * esc);
    ctx.globalAlpha = 1;
    return w;
  };

  // ---- entrada ----------------------------------------------------------------------------
  // Teclado: WASD mueve, flechas disparan, E bomba, Espacio objeto activo, Q sticker, Esc/P pausa,
  // M mapa, Enter aceptar. Control: palanca izquierda mueve, derecha o botones A/B/X/Y disparan,
  // LB bomba, RB activo, LT sticker, Start pausa, Select mapa. Pantalla táctil: dos palancas y botones.
  const teclas = new Set();
  const antes = {};
  const E = NZ.entrada = {
    mx: 0, my: 0, dx: 0, dy: 0, ultimoDisparo: null,
    tactil: { mover: null, disparar: null, botones: new Set() },
    usandoControl: false, usandoTactil: false
  };
  const JUEGO = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "e", "q", "escape", "p", "enter", "m"]);
  NZ.escucharTeclado = (destino, activo) => {
    destino.addEventListener("keydown", ev => {
      // Tab no se toma (así se llega con el teclado a los botones del pie), ni lo que se aprieta sobre un botón o enlace
      if (!activo() || ev.target.closest?.("button, a, input, select, textarea")) return;
      const k = ev.key.toLowerCase();
      if (JUEGO.has(k)) ev.preventDefault();
      if (k.startsWith("arrow")) E.ultimoDisparo = k;
      teclas.add(k);
      E.usandoControl = false;
    });
    destino.addEventListener("keyup", ev => teclas.delete(ev.key.toLowerCase()));
    addEventListener("blur", () => teclas.clear());
  };
  let gpAntes = {};
  const zona = v => (Math.abs(v) < 0.28 ? 0 : v);
  NZ.leerEntrada = () => {
    let mx = 0, my = 0, dx = 0, dy = 0;
    if (teclas.has("a")) mx -= 1;
    if (teclas.has("d")) mx += 1;
    if (teclas.has("w")) my -= 1;
    if (teclas.has("s")) my += 1;
    const flechas = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
    // como Isaac: la última flecha apretada manda (4 direcciones)
    const ultima = E.ultimoDisparo && teclas.has(E.ultimoDisparo) ? E.ultimoDisparo : Object.keys(flechas).find(k => teclas.has(k));
    if (ultima) [dx, dy] = flechas[ultima];
    const boton = { bomba: teclas.has("e"), activo: teclas.has(" "), sticker: teclas.has("q"), pausa: teclas.has("escape") || teclas.has("p"),
      mapa: teclas.has("m"), aceptar: teclas.has("enter") || teclas.has(" ") || teclas.has("e"), cancelar: teclas.has("escape") };
    // control (gamepad)
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const gp = pads[0];
    if (gp) {
      const lx = zona(gp.axes[0] || 0), ly = zona(gp.axes[1] || 0);
      const rx = zona(gp.axes[2] || 0), ry = zona(gp.axes[3] || 0);
      const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
      if (lx || ly) { mx = lx; my = ly; E.usandoControl = true; }
      if (b(12)) my = -1; if (b(13)) my = 1; if (b(14)) mx = -1; if (b(15)) mx = 1;
      if (rx || ry) { if (Math.abs(rx) > Math.abs(ry)) { dx = Math.sign(rx); dy = 0; } else { dx = 0; dy = Math.sign(ry); } E.usandoControl = true; }
      if (b(3)) { dx = 0; dy = -1; } else if (b(0)) { dx = 0; dy = 1; } else if (b(2)) { dx = -1; dy = 0; } else if (b(1)) { dx = 1; dy = 0; }
      boton.bomba ||= b(4); boton.activo ||= b(5); boton.sticker ||= b(6); boton.pausa ||= b(9); boton.mapa ||= b(8);
      boton.aceptar ||= b(0); boton.cancelar ||= b(1);
      if (gp.buttons.some(x => x.pressed)) E.usandoControl = true;
    }
    // pantalla táctil
    const t = E.tactil;
    if (t.mover) { mx = t.mover.x; my = t.mover.y; }
    if (t.disparar) { const a = t.disparar; if (Math.hypot(a.x, a.y) > 0.35) { if (Math.abs(a.x) > Math.abs(a.y)) { dx = Math.sign(a.x); dy = 0; } else { dx = 0; dy = Math.sign(a.y); } } }
    for (const nombre of t.botones) boton[nombre] = true;
    const largo = Math.hypot(mx, my);
    if (largo > 1) { mx /= largo; my /= largo; }
    E.mx = mx; E.my = my; E.dx = dx; E.dy = dy;
    // botones con «recién apretado»
    E.boton = boton;
    E.nuevo = {};
    for (const k in boton) { E.nuevo[k] = boton[k] && !antes[k]; antes[k] = boton[k]; }
    // dirección de menú (con repetición suave): flechas, WASD, palanca
    const menuY = (teclas.has("arrowup") || teclas.has("w") || my < -0.6) ? -1 : (teclas.has("arrowdown") || teclas.has("s") || my > 0.6) ? 1 : 0;
    const menuX = (teclas.has("arrowleft") || teclas.has("a") || mx < -0.6) ? -1 : (teclas.has("arrowright") || teclas.has("d") || mx > 0.6) ? 1 : 0;
    E.menuY = menuY !== gpAntes.y ? menuY : 0;
    E.menuX = menuX !== gpAntes.x ? menuX : 0;
    gpAntes = { x: menuX, y: menuY };
    return E;
  };
  NZ.soltarTodo = () => { teclas.clear(); E.tactil.mover = E.tactil.disparar = null; E.tactil.botones.clear(); };
})();
