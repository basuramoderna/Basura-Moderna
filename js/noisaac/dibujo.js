// NOISAAC (15.2) · dibujo del mundo: la sala (fondo hecho una vez + celdas que cambian), puertas, avisos
// en el suelo, sombras, todo lo que se mueve ordenado por altura, disparos, efectos y la maldición oscura.
// Los avisos de ataque nunca parpadean más de 3 veces por segundo; con movimiento reducido no hay temblor.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T, C = NZ.CELDA;
  const TIRA = Object.assign(new Image(), { src: "assets/drive/terceros/explosion-tira.webp" });
  const TAM_BIT = [6, 8, 10, 12, 14, 16], TAM_BALA = [6, 8, 10, 12, 16];
  const cerca = (lista, v) => lista.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  const GIRO = { arriba: 0, abajo: Math.PI, izq: -Math.PI / 2, der: Math.PI / 2 };
  // los que llevan letras o son simétricos no se dan vuelta (si no, el texto sale al revés)
  const SIN_VOLTEAR = new Set(["popup", "popupgigante", "daemon", "supertoner", "lata", "spam", "bolardisco", "parlantito", "mancha", "nucleo", "engranaje", "ojo", "virus", "virusito", "humedad"]);

  // sombras de píxel (elipses sin borde suave), guardadas por tamaño
  const sombras = new Map();
  function sombra(ctx, x, y, r) {
    r = Math.max(3, Math.round(r));
    let s = sombras.get(r);
    if (!s) {
      const w = r * 2 + 2, h = Math.max(3, Math.round(r * 0.9)) + 2;
      s = document.createElement("canvas"); s.width = w; s.height = h;
      const c = s.getContext("2d");
      c.fillStyle = "rgba(8,4,14,0.42)";
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const dx = (px + 0.5 - w / 2) / (w / 2), dy = (py + 0.5 - h / 2) / (h / 2);
        if (dx * dx + dy * dy <= 1) c.fillRect(px, py, 1, 1);
      }
      sombras.set(r, s);
    }
    ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
  }

  NZ.camara = (M, instantanea) => {
    const s = M.s, J = M.run.J;
    const x = NZ.lim(J.x - NZ.VW / 2, 0, s.W * T - NZ.VW), y = NZ.lim(J.y - NZ.VH / 2 + 10, 0, s.H * T - NZ.VH);
    if (!M.cam || instantanea) M.cam = { x, y };
    else { M.cam.x += (x - M.cam.x) * 0.16; M.cam.y += (y - M.cam.y) * 0.16; }
  };

  // ---- el mundo ----------------------------------------------------------------------------
  NZ.dibujarMundo = (ctx, M, ox = 0, oy = 0) => {
    const s = M.s, run = M.run, J = run.J;
    if (!M.fondo) M.fondo = NZ.fondoSala(s);
    let tx = Math.round(-M.cam.x + ox), ty = Math.round(-M.cam.y + oy);
    if (M.temblor && M.temblorT > 0 && !NZ.quieto()) { tx += Math.round(NZ.R.entre(-M.temblor, M.temblor)); ty += Math.round(NZ.R.entre(-M.temblor, M.temblor)); }
    ctx.save();
    ctx.translate(tx, ty);
    ctx.drawImage(M.fondo, 0, 0);
    celdas(ctx, M);
    puertas(ctx, M);
    suelo(ctx, M);
    // todo lo que tiene altura, de atrás hacia adelante
    const lista = [];
    for (const k of M.cosas) lista.push([k.y, () => cosa(ctx, M, k)]);
    for (const b of M.bombas) lista.push([b.y, () => bomba(ctx, M, b)]);
    for (const e of M.enemigos) if (!e.muerto) lista.push([e.y, () => enemigo(ctx, M, e)]);
    for (const f of run.familiares) lista.push([f.y, () => familiar(ctx, M, f)]);
    if (M.kiosquero) lista.push([M.kiosquero.y, () => NZ.spr(ctx, "kiosquero-" + ((M.reloj >> 5) & 1), M.kiosquero.x, M.kiosquero.y, { ay: 0.85 })]);
    if (!M.muerte || M.muerte.t < 30) lista.push([J.y, () => noise(ctx, M)]);
    lista.sort((a, b) => a[0] - b[0]);
    for (const [, f] of lista) f();
    for (const l of M.lagrimas) lagrima(ctx, l);
    if (M.rayo) rayo(ctx, M);
    for (const a of M.arcos) arco(ctx, a);
    for (const b of M.balas) bala(ctx, b);
    efectos(ctx, M);
    for (const p of M.particulas) { ctx.globalAlpha = Math.min(1, (p.vida - p.t) / 10); ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    ctx.globalAlpha = 1;
    for (const t of M.textos) NZ.texto(ctx, t.t, t.x, t.y, { color: t.color, alinear: "centro", alfa: Math.min(1, t.vida / 20) });
    ctx.restore();
    if (run.maldicion === "pantallazo") oscuridad(ctx, J.x + tx, J.y - 10 + ty);
    if (M.flash > 0 && !NZ.quieto()) { ctx.fillStyle = `rgba(255,255,255,${M.flash / 14})`; ctx.fillRect(0, 0, NZ.VW, NZ.VH); }
  };

  function celdas(ctx, M) {
    const s = M.s, tema = s.tema;
    const x0 = Math.max(1, Math.floor(M.cam.x / T)), x1 = Math.min(s.W - 2, Math.ceil((M.cam.x + NZ.VW) / T));
    const y0 = Math.max(1, Math.floor(M.cam.y / T)), y1 = Math.min(s.H - 2, Math.ceil((M.cam.y + NZ.VH) / T));
    const pozo = (x, y) => s.celdas[y * s.W + x] === C.POZO;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * s.W + x, c = s.celdas[i], px = x * T, py = y * T;
      if (c === C.SUELO) continue;
      if (c === C.POZO) { const m = (pozo(x, y - 1) ? 1 : 0) | (pozo(x + 1, y) ? 2 : 0) | (pozo(x, y + 1) ? 4 : 0) | (pozo(x - 1, y) ? 8 : 0); NZ.spr(ctx, `pozo-${tema}-${m}`, px, py, { ax: 0, ay: 0 }); }
      else if (c === C.ROCA) NZ.spr(ctx, `roca-${tema}-${s.variante[i] % 3}`, px, py, { ax: 0, ay: 0 });
      else if (c === C.ROCAX) NZ.spr(ctx, `roca-${tema}-x`, px, py, { ax: 0, ay: 0 });
      else if (c === C.METAL) NZ.spr(ctx, "metal", px, py, { ax: 0, ay: 0 });
      else if (c === C.PINCHOS) NZ.spr(ctx, "pinchos-arriba", px, py, { ax: 0, ay: 0 });
      else if (c === C.PINCHOSMOV) NZ.spr(ctx, M.reloj % 120 < 60 ? "pinchos-arriba" : "pinchos-abajo", px, py, { ax: 0, ay: 0 });
      else if (c === C.BOLSA) NZ.spr(ctx, `bolsa-${NZ.lim(3 - s.vida[i], 0, 2)}`, px, py, { ax: 0, ay: 0 });
      else if (c === C.GARRAFA) NZ.spr(ctx, "garrafa", px, py, { ax: 0, ay: 0 });
      else if (c === C.ESTUFA) NZ.spr(ctx, s.vida[i] > 0 ? `estufa-${(M.reloj >> 3) % 3}` : "estufa-apagada", px, py, { ax: 0, ay: 0 });
    }
  }

  function puertas(ctx, M) {
    const s = M.s, tema = s.tema;
    for (const p of s.puertas) {
      const x = p.tx * T + T / 2, y = p.ty * T + T / 2, giro = GIRO[p.lado];
      if (p.oculta) {
        if (!p.abierta) continue;
        NZ.spr(ctx, (p.tipo === "ultra" ? "hoyo-ultra-" : "hoyo-") + tema, x, y, { giro });
        continue;
      }
      const tipo = ["tesoro", "jefe", "kiosco", "arcade", "backstage", "pirata"].includes(p.tipo) ? p.tipo : "normal";
      const estado = p.llave ? "llave" : (p.cerrada || !p.abierta) ? "cerrada" : "abierta";
      NZ.spr(ctx, `puerta-${tema}-${tipo}-${estado}`, x, y, { giro });
    }
  }

  // avisos y cosas pintadas en el suelo (debajo de todo lo demás)
  function suelo(ctx, M) {
    for (const z of M.zonas) zona(ctx, M, z);
    for (const b of M.baldosas) {
      const quema = b.t > b.aviso;
      ctx.fillStyle = quema ? (b.codigo ? "rgba(70,240,120,0.55)" : "rgba(255,60,90,0.5)") : `rgba(255,200,64,${0.16 + 0.1 * Math.sin(b.t * 0.3)})`;
      for (const [x, y] of b.celdas) {
        ctx.fillRect(x * T + 2, y * T + 2, T - 4, T - 4);
        if (quema && b.codigo) NZ.texto(ctx, (x + y) % 2 ? "01" : "10", x * T + 16, y * T + 11, { color: "#d8ffe0", alinear: "centro", sombra: "" });
      }
    }
    if (M.carril) {
      const y = M.carril.y, a = 0.16 + 0.08 * Math.sin(M.reloj * 0.25);
      ctx.fillStyle = `rgba(255,70,60,${a})`;
      ctx.fillRect(T, y - 30, (M.s.W - 2) * T, 60);
      ctx.fillStyle = "rgba(255,90,70,0.6)";
      for (let x = T + 8; x < (M.s.W - 1) * T; x += 48) { ctx.fillRect(x, y - 2, 20, 4); }
      NZ.texto(ctx, "¡PARE!", (M.s.W * T) / 2, y - 6, { color: "#ffd0c0", alinear: "centro" });
    }
    for (const m of M.marcas) {
      const r = m.grande ? 22 : m.gota ? 9 : 11, a = 0.35 + 0.25 * Math.sin(m.t * 0.25);
      ctx.strokeStyle = m.gota ? `rgba(120,200,255,${a + 0.2})` : `rgba(255,70,70,${a + 0.2})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(Math.round(m.x), Math.round(m.y), r, r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      if (!m.gota) { ctx.beginPath(); ctx.moveTo(m.x - 4, m.y - 3); ctx.lineTo(m.x + 4, m.y + 3); ctx.moveTo(m.x + 4, m.y - 3); ctx.lineTo(m.x - 4, m.y + 3); ctx.stroke(); }
      else sombra(ctx, m.x, m.y, 8 - m.t / 10);
    }
    if (M.escotilla) NZ.spr(ctx, M.escotilla.abierta ? "escotilla-abierta" : "escotilla-cerrada", M.escotilla.x, M.escotilla.y);
  }

  const COLOR_ZONA = { onda: [255, 224, 102], "charco-verde": [80, 200, 60], fuego: [255, 140, 40], rayado: [255, 80, 200], spray: [170, 70, 240], humo: [170, 168, 180], parlante: [120, 220, 255], toner: [20, 16, 28], aceite: [30, 24, 40] };
  function zona(ctx, M, z) {
    const [r, g, b] = COLOR_ZONA[z.tipo] || [200, 200, 200];
    const fin = Math.min(1, z.vida / 30), x = Math.round(z.x), y = Math.round(z.y);
    if (z.tipo === "humo" || z.tipo === "toner") {
      for (let k = 0; k < 5; k++) {
        const a = k * 1.3 + z.t * 0.01, d = z.r * 0.45;
        ctx.fillStyle = `rgba(${r},${g},${b},${0.22 * fin})`;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - 6, z.r * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    if (z.tipo === "fuego") {
      sombra(ctx, x, y + 4, z.r * 0.8);
      NZ.spr(ctx, `llama-${((z.t >> 3) + (x & 3)) % 3}`, x, y + 4, { ay: 1, alfa: fin });
      return;
    }
    if (z.tipo === "parlante" || z.tipo === "onda") {
      if (z.tipo === "parlante") NZ.spr(ctx, "en-parlantito-0", x, y, { ay: 0.8 });
      ctx.strokeStyle = `rgba(${r},${g},${b},0.5)`; ctx.lineWidth = 2;
      const k = (z.t % 40) / 40;
      ctx.beginPath(); ctx.ellipse(x, y, z.r * k, z.r * k * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      return;
    }
    ctx.fillStyle = `rgba(${r},${g},${b},${(z.tipo === "aceite" ? 0.7 : 0.5) * fin})`;
    ctx.beginPath(); ctx.ellipse(x, y, z.r, z.r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.18 * fin})`;
    ctx.beginPath(); ctx.ellipse(x - z.r * 0.3, y - z.r * 0.2, z.r * 0.3, z.r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    if (z.tipo === "rayado") NZ.texto(ctx, "BM", x, y - 5, { color: "#ffe4f6", alinear: "centro", sombra: "", alfa: 0.7 * fin });
  }

  // ---- cosas ---------------------------------------------------------------------------------
  const SPR_COSA = { corazon: "corazon-rojo", "corazon-medio": "corazon-rojo-medio", "corazon-azul": "corazon-azul", "corazon-azul-medio": "corazon-azul-medio" };
  function cosa(ctx, M, k) {
    const vuelo = !k.fijo && k.t < 20 ? Math.sin(k.t / 20 * Math.PI) * 8 : 0;
    if (k.tipo === "pedestal") {
      NZ.spr(ctx, "pedestal", k.x, k.y + 6, { ay: 1 });
      const icono = M.run.maldicion === "e404" ? "obj-desconocido" : "obj-" + k.id;
      const bob = NZ.quieto() ? 0 : Math.round(Math.sin(M.reloj / 18) * 2);
      sombra(ctx, k.x, k.y - 8, 7);
      if (!NZ.spr(ctx, icono, k.x, k.y - 22 + bob)) NZ.texto(ctx, "?", k.x, k.y - 28, { alinear: "centro" });
      if (k.precio) NZ.texto(ctx, "$" + NZ.precio(M.run, k.precio) * 10, k.x, k.y + 8, { color: "#ffe066", alinear: "centro" });
      if (k.corazones) for (let i = 0; i < k.corazones; i++) NZ.spr(ctx, "hud-corazon-lleno", k.x - (k.corazones - 1) * 6 + i * 12, k.y + 13);
      return;
    }
    sombra(ctx, k.x, k.y + 4, 6);
    const nombre = SPR_COSA[k.tipo] || k.tipo;
    NZ.spr(ctx, nombre, k.x, k.y - vuelo, { ay: 0.7 });
    if (k.precio) NZ.texto(ctx, "$" + NZ.precio(M.run, k.precio) * 10, k.x, k.y + 8, { color: "#ffe066", alinear: "centro" });
  }
  function bomba(ctx, M, b) {
    sombra(ctx, b.x, b.y + 5, 7);
    const latido = b.t < 30 && !NZ.quieto() ? 1 + 0.12 * Math.abs(Math.sin(b.t * 0.3)) : 1;
    NZ.spr(ctx, b.grande ? "bomba-doble" : "bomba", b.x, b.y, { ay: 0.75, escala: latido });
    if ((b.t >> 4) % 2 === 0) { ctx.fillStyle = "#ffe066"; ctx.fillRect(Math.round(b.x + 3), Math.round(b.y - 14), 2, 2); }  // chispa de la mecha (menos de 2 veces por segundo)
  }

  // ---- enemigos ------------------------------------------------------------------------------
  function enemigo(ctx, M, e) {
    if (e.invisible && !e.montecito) {
      if (e.estado === "aparece" || (e.jefe && e.aviso > 0)) avisoDe(ctx, M, e);
      return;
    }
    const J = M.run.J;
    if (e.montecito) { NZ.spr(ctx, "montecito", e.x, e.y + 4, { ay: 0.8 }); if (e.aviso > 0) avisoDe(ctx, M, e); return; }
    if (e.disfraz && e.estado === "disfraz") { sombra(ctx, e.x, e.y + 4, 6); NZ.spr(ctx, e.disfraz, e.x, e.y, { ay: 0.7 }); return; }
    const alto = e.alto || 0;
    const base = e.jefe ? "jefe-" + e.idJefe : "en-" + e.tipo;
    if (!e.vuela || e.jefe) sombra(ctx, e.x, e.y + e.r * 0.5, e.r * 0.95);
    else sombra(ctx, e.x, e.y + e.r + 6, e.r * 0.7);
    // la cola de las serpientes
    if (e.cola) for (let k = e.cola.length - 1; k >= 9; k -= 9) { const p = e.cola[k]; sombra(ctx, p.x, p.y + 4, 7); NZ.spr(ctx, base + "-cola", p.x, p.y, { ay: 0.7 }); }
    // mira hacia donde se mueve; quieto, hacia Noise
    const dx = e.x - (e.ultX ?? e.x);
    e.ultX = e.x;
    e.mirada = dx < -0.05 ? -1 : dx > 0.05 ? 1 : (e.mirada || (J.x < e.x ? -1 : 1));
    const voltear = e.mirada < 0;
    let nombre = base + "-" + ((e.t >> (e.jefe ? 4 : 3)) & 1);
    if (e.jefe && e.idJefe === "daemon") nombre = `jefe-daemon-f${e.fase}-${(e.t >> 4) & 1}`;
    if (e.aviso > 0 && NZ.hay(base + "-ataque")) nombre = base + "-ataque";
    if (e.estado === "mareado" && NZ.hay(base + "-mareado")) nombre = base + "-mareado";
    const flotar = e.vuela && !NZ.quieto() ? Math.round(Math.sin(e.t / 10 + e.fase) * 2) : 0;
    const y = e.y - alto + flotar;
    const o = { ay: 0.75, voltear: e.jefe && e.idJefe === "micro" ? e.lado < 0 : voltear && !SIN_VOLTEAR.has(e.jefe ? e.idJefe : e.tipo) };
    if (e.golpe > 0 && (e.golpe & 2)) NZ.sprTinte(ctx, nombre, e.x, y, "#ffffff", o);
    else if (!NZ.spr(ctx, nombre, e.x, y, o)) { ctx.fillStyle = "#ff3a5a"; ctx.fillRect(e.x - e.r, y - e.r, e.r * 2, e.r * 2); }
    if (e.campeon) { const c = NZ.CAMPEONES.find(k => k.id === e.campeon); NZ.sprTinte(ctx, nombre, e.x, y, c.color, Object.assign({ alfa: 0.45 }, o)); }
    if (e.veneno > 0) { ctx.fillStyle = "rgba(110,230,60,0.8)"; ctx.fillRect(Math.round(e.x - 1), Math.round(y - e.r - 8 - ((e.t >> 2) % 4)), 2, 2); }
    if (e.fuego > 0) NZ.spr(ctx, `llama-${(e.t >> 3) % 3}`, e.x, y - e.r + 4, { ay: 1, escala: 0.6 });
    if (e.lento > 0) { ctx.fillStyle = "rgba(140,220,255,0.35)"; ctx.fillRect(Math.round(e.x - e.r), Math.round(y - e.r), e.r * 2, e.r * 2); }
    if (e.aturdido > 0 || e.pegado > 0) NZ.texto(ctx, "*", e.x + Math.round(Math.sin(e.t / 6) * 6), y - e.r - 14, { color: "#ffe066", alinear: "centro" });
    if (e.escudo) NZ.spr(ctx, "escudo", e.x + Math.cos(e.escudoAng) * (e.r + 2), y - 4 + Math.sin(e.escudoAng) * (e.r + 2), { giro: e.escudoAng + Math.PI / 2 });
    if (e.coronasPos) for (const c of e.coronasPos) NZ.spr(ctx, "corona", c.x, c.y);
    if (e.aviso > 0) avisoDe(ctx, M, e);
  }
  // el «!» y el anillo que se achica: cuánto falta para el ataque
  function avisoDe(ctx, M, e) {
    const f = e.aviso / (e.avisoMax || 30), y = e.y - (e.alto || 0);
    ctx.strokeStyle = `rgba(255,224,102,${0.5 + 0.4 * (1 - f)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(Math.round(e.x), Math.round(y - 4), Math.max(4, e.r + 4 + 16 * f), 0, Math.PI * 2); ctx.stroke();
    NZ.texto(ctx, "!", e.x, y - Math.max(e.r, 8) - 22, { color: "#ffe066", alinear: "centro", escala: 2 });
    if (e.linea !== null && e.linea !== undefined) {
      ctx.save();
      ctx.setLineDash([5, 5]); ctx.lineDashOffset = -M.reloj * 0.5;
      ctx.strokeStyle = "rgba(255,90,70,0.65)";
      ctx.beginPath(); ctx.moveTo(e.x, y - 4); ctx.lineTo(e.x + Math.cos(e.linea) * 150, y - 4 + Math.sin(e.linea) * 150); ctx.stroke();
      ctx.restore();
    }
  }
  function familiar(ctx, M, f) {
    const vuela = f.tipo === "firewall" || f.tipo === "dron" || f.tipo === "paloma" || f.tipo === "bot";
    sombra(ctx, f.x, f.y + (vuela ? 14 : 4), 5);
    NZ.spr(ctx, `fam-${f.tipo}-${(f.t >> 4) & 1}`, f.x, f.y - (vuela && !NZ.quieto() ? Math.round(Math.sin(f.t / 9) * 2) : 0), { ay: 0.75, voltear: M.run.J.x < f.x });
  }

  // ---- Noise ---------------------------------------------------------------------------------
  const VISTA = { abajo: ["abajo", false], arriba: ["arriba", false], izq: ["lado", true], der: ["lado", false] };
  function noise(ctx, M) {
    const run = M.run, J = run.J, quieto = NZ.quieto();
    if (J.inv > 0 && !quieto && Math.floor(J.inv / 10) % 2 === 1 && !M.muerte) return;  // parpadeo de 3 Hz durante los i-frames
    const alfa = J.inv > 0 && quieto ? 0.55 : run.invisible > 0 ? 0.4 : 1;
    sombra(ctx, J.x, J.y + 7, 9);
    const [vc, fc] = VISTA[J.cuerpo || "abajo"], [vh, fh] = VISTA[J.mira || "abajo"];
    const c = J.paso ? Math.floor(J.paso) % 4 : 0;
    const vuelo = J.vuela && !quieto ? Math.round(Math.sin(M.reloj / 12) * 2) - 3 : 0;
    NZ.spr(ctx, `noise-cuerpo-${vc}-${c}`, J.x, J.y + 7 + vuelo, { ay: 1, voltear: fc, alfa });
    const tiro = J.enfriamiento > J.demora - 6 || J.carga > 0;
    const cab = `noise-cabeza-${vh}-${tiro ? "tiro-" : ""}${quieto ? 0 : (M.reloj >> 3) % 4}`;
    if (J.golpe > 0) NZ.sprTinte(ctx, cab, J.x, J.y - 3 + vuelo, "#ff4a4a", { ay: 1, voltear: fh, alfa: 0.9 });
    else NZ.spr(ctx, cab, J.x, J.y - 3 + vuelo, { ay: 1, voltear: fh, alfa });
    if (run.dios > 0) NZ.sprTinte(ctx, cab, J.x, J.y - 3 + vuelo, "#ffe066", { ay: 1, voltear: fh, alfa: 0.3 + 0.15 * Math.sin(M.reloj / 15) });
    if (J.carga > 0) {
      ctx.strokeStyle = J.carga >= 70 ? "#b8f21a" : "rgba(242,239,228,0.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.round(J.x), Math.round(J.y - 15), 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * J.carga / 70); ctx.stroke();
    }
  }

  // ---- disparos ------------------------------------------------------------------------------
  function lagrima(ctx, l) {
    const caida = 10 - l.z;
    sombra(ctx, l.x, l.y + 16, l.tam * 0.35);
    NZ.spr(ctx, `bit-${l.color}-${cerca(TAM_BIT, l.tam)}`, l.x, l.y + caida, { giro: l.flags.rebota || l.flags.persigue ? l.t * 0.2 : 0 });
  }
  function bala(ctx, b) {
    if (b.cae) { sombra(ctx, b.x, b.y + 4, b.tam * 0.4); NZ.spr(ctx, `bala-${b.color}-${cerca(TAM_BALA, b.tam)}`, b.x, b.y - b.z); return; }
    sombra(ctx, b.x, b.y + 8, b.tam * 0.3);
    NZ.spr(ctx, `bala-${b.color}-${cerca(TAM_BALA, b.tam)}`, b.x, b.y);
  }
  function rayo(ctx, M) {
    const J = M.run.J, h = M.rayo.hasta, a = M.rayo.t / 8;
    ctx.strokeStyle = `rgba(58,216,255,${a})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(J.x, J.y - 12); ctx.lineTo(h.x, h.y); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(J.x, J.y - 12); ctx.lineTo(h.x, h.y); ctx.stroke();
  }
  function arco(ctx, a) {
    ctx.strokeStyle = "#ffe040"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1 - 6);
    for (let k = 1; k < 4; k++) ctx.lineTo(a.x1 + (a.x2 - a.x1) * k / 4 + NZ.R.entre(-5, 5), a.y1 - 6 + (a.y2 - a.y1) * k / 4 + NZ.R.entre(-5, 5));
    ctx.lineTo(a.x2, a.y2 - 6); ctx.stroke();
  }
  function efectos(ctx, M) {
    for (const e of M.efectos) {
      const k = Math.floor(e.t / e.dur);
      if (e.nombre === "explosion") {
        if (TIRA.complete && TIRA.naturalWidth) { const esc = 0.9 * e.escala; ctx.drawImage(TIRA, Math.min(16, k) * 79, 0, 79, 119, Math.round(e.x - 39.5 * esc), Math.round(e.y - 100 * esc), Math.round(79 * esc), Math.round(119 * esc)); }
        continue;
      }
      NZ.spr(ctx, `${e.nombre}-${Math.min(3, k)}`, e.x, e.y - e.z, { escala: e.escala });
    }
  }
  // la maldición PANTALLAZO: todo oscuro salvo alrededor de Noise (sin animación)
  let mascara = null;
  function oscuridad(ctx, x, y) {
    if (!mascara) {
      mascara = document.createElement("canvas");
      mascara.width = NZ.VW * 2; mascara.height = NZ.VH * 2;
      const c = mascara.getContext("2d");
      const g = c.createRadialGradient(NZ.VW, NZ.VH, 40, NZ.VW, NZ.VH, 150);
      g.addColorStop(0, "rgba(4,2,8,0)"); g.addColorStop(1, "rgba(4,2,8,0.93)");
      c.fillStyle = g; c.fillRect(0, 0, mascara.width, mascara.height);
    }
    ctx.drawImage(mascara, Math.round(x - NZ.VW), Math.round(y - NZ.VH));
  }
})();
