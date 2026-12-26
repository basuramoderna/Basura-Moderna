// NOISAAC (15.2) · interfaz: HUD (vida, plata, bombas, llaves, objeto activo, stats, minimapa, barra del
// jefe), avisos de objetos y de piso, mapa grande, y las pantallas (título, pausa, álbum, controles,
// muerte, victoria). Ventanas al estilo BM//OS: barra roja de XP, borde hueso, cuerpo negro.
"use strict";
(() => {
  const NZ = window.NZ;
  const VW = NZ.VW, VH = NZ.VH;
  const COL = { hueso: "#f1f0e9", ceniza: "#c1c0ba", acido: "#c6ff1a", rojo: "#ff372f", amarillo: "#ffe14a", cian: "#2ff3ff", magenta: "#ff2fd0", fondo: "#161616", negro: "#050505", borde: "#484843" };
  NZ.COL = COL;

  // ---- ventana BM//OS ------------------------------------------------------------------------
  const BANDAS = [["#ffb3aa", 1], ["#ff6a5c", 2], ["#e02a22", 6], ["#c81e17", 3], ["#a3150f", 2]];
  NZ.ventanaUI = (ctx, x, y, w, h, titulo, o = {}) => {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = COL.negro; ctx.fillRect(x + 3, y + 3, w, h);
    ctx.fillStyle = COL.hueso; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = o.fondo || COL.fondo; ctx.fillRect(x, y, w, h);
    let by = y;
    for (const [c, alto] of BANDAS) { ctx.fillStyle = c; ctx.fillRect(x, by, w, alto); by += alto; }
    ctx.fillStyle = COL.hueso; ctx.fillRect(x, by, w, 1);
    NZ.texto(ctx, titulo, x + 5, y + 2, { color: "#ffffff", sombra: "#5a0d0a" });
    // botón cerrar (decorativo, no es clickeable)
    ctx.fillStyle = "#a3150f"; ctx.fillRect(x + w - 13, y + 2, 10, 10);
    ctx.fillStyle = COL.hueso; ctx.fillRect(x + w - 13, y + 2, 10, 1); ctx.fillRect(x + w - 13, y + 11, 10, 1); ctx.fillRect(x + w - 13, y + 2, 1, 10); ctx.fillRect(x + w - 4, y + 2, 1, 10);
    for (let k = 0; k < 4; k++) { ctx.fillRect(x + w - 11 + k, y + 4 + k, 2, 1); ctx.fillRect(x + w - 8 - k, y + 4 + k, 2, 1); }
    return by + 1;  // donde empieza el cuerpo
  };
  // lista de opciones con la elegida marcada
  NZ.opcionesUI = (ctx, x, y, opciones, sel, o = {}) => {
    opciones.forEach((op, i) => {
      const elegida = i === sel, py = y + i * (o.paso || 15);
      if (elegida) { ctx.fillStyle = "rgba(198,255,26,0.16)"; ctx.fillRect(x - 4, py - 2, (o.ancho || 160), 13); NZ.texto(ctx, "»", x - 2, py, { color: COL.acido }); }
      NZ.texto(ctx, op.texto, x + 10, py, { color: op.apagada ? "#6b6875" : elegida ? COL.acido : COL.hueso });
    });
  };

  // ---- HUD -----------------------------------------------------------------------------------
  NZ.dibujarHUD = (ctx, M) => {
    const run = M.run, J = run.J;
    // objeto activo con su carga
    if (run.activo) {
      const o = NZ.OBJ[run.activo.id];
      ctx.fillStyle = "rgba(5,5,5,0.55)"; ctx.fillRect(4, 4, 34, 34);
      NZ.spr(ctx, "obj-" + o.id, 20, 21);
      if (o.carga) {
        const lleno = run.activo.carga >= o.carga;
        ctx.fillStyle = COL.negro; ctx.fillRect(38, 5, 6, 32);
        ctx.fillStyle = lleno ? COL.acido : COL.amarillo;
        const alto = Math.round(30 * run.activo.carga / o.carga);
        ctx.fillRect(39, 36 - alto, 4, alto);
        ctx.fillStyle = COL.negro;
        for (let k = 1; k < o.carga; k++) ctx.fillRect(39, 36 - Math.round(30 * k / o.carga), 4, 1);
      }
    }
    // corazones: 6 por fila
    const x0 = 50, y0 = 6;
    const cont = J.cont / 2;
    let n = 0;
    const lugar = () => { const x = x0 + (n % 6) * 12, y = y0 + Math.floor(n / 6) * 11; n++; return [x, y]; };
    for (let i = 0; i < cont; i++) {
      const [x, y] = lugar();
      const estado = J.rojo >= (i + 1) * 2 ? "lleno" : J.rojo === i * 2 + 1 ? "medio" : "vacio";
      NZ.spr(ctx, "hud-corazon-" + estado, x, y, { ax: 0, ay: 0 });
    }
    for (let i = 0; i < Math.ceil(J.azul / 2); i++) {
      const [x, y] = lugar();
      NZ.spr(ctx, J.azul >= (i + 1) * 2 ? "hud-corazon-azul" : "hud-corazon-azul-medio", x, y, { ax: 0, ay: 0 });
    }
    // plata, bombas, llaves
    const filas = [["hud-moneda", "$" + run.monedas * 10], ["hud-bomba", String(run.bombas).padStart(2, "0")], ["hud-llave", String(run.llaves).padStart(2, "0")]];
    filas.forEach(([icono, valor], i) => { NZ.spr(ctx, icono, 10, 52 + i * 12); NZ.texto(ctx, valor, 18, 47 + i * 12); });
    // stats (como el «Found HUD»: lo que hacen los objetos se ve en números)
    const st = [["hud-st-vel", J.velocidad.toFixed(2)], ["hud-st-cad", J.disparosPorSegundo.toFixed(2)], ["hud-st-dano", J.dano.toFixed(2)],
      ["hud-st-alc", (J.alcance / NZ.T).toFixed(1)], ["hud-st-vdisp", J.vdisp.toFixed(2)], ["hud-st-suerte", J.suerte.toFixed(1)]];
    st.forEach(([icono, valor], i) => { NZ.spr(ctx, icono, 10, 94 + i * 11, { alfa: 0.85 }); NZ.texto(ctx, valor, 18, 89 + i * 11, { color: COL.ceniza, alfa: 0.85 }); });
    // sticker y chapita (abajo a la derecha)
    if (run.sticker) { NZ.spr(ctx, "obj-" + run.sticker, VW - 22, VH - 22); NZ.texto(ctx, NZ.entrada.usandoControl ? "LT" : "Q", VW - 38, VH - 26, { color: COL.ceniza }); }
    if (run.chapita) NZ.spr(ctx, "obj-" + run.chapita, VW - 50, VH - 22);
    minimapa(ctx, M);
    barraJefe(ctx, M);
    anuncio(ctx, M);
    bannerPiso(ctx, run);
  };

  // ---- minimapa ------------------------------------------------------------------------------
  const ICONO_SALA = { jefe: "mapa-jefe", tesoro: "mapa-tesoro", kiosco: "mapa-kiosco", secreta: "mapa-secreta", ultra: "mapa-ultra", arcade: "mapa-arcade", pirata: "mapa-pirata" };
  // qué salas se ven en el mapa: las visitadas, las vecinas por puertas no ocultas y las reveladas
  NZ.salasVisibles = run => {
    const piso = run.piso, vis = new Map();
    for (const s of piso.salas) {
      if (s.tipo === "backstage") continue;
      const e = run.estadoSala(s.id);
      if (e.visitada) vis.set(s.id, "visitada");
      else if (e.revelada || ((s.tipo === "secreta" || s.tipo === "ultra") && e.descubierta)) vis.set(s.id, "conocida");
    }
    for (const s of piso.salas) {
      if (!run.estadoSala(s.id).visitada) continue;
      for (const p of s.puertas) if (!p.oculta && !vis.has(p.hacia) && piso.salas[p.hacia].tipo !== "backstage") vis.set(p.hacia, "conocida");
    }
    return vis;
  };
  function dibujarMapa(ctx, run, x0, y0, cw, ch, centro, ancho, alto) {
    const vis = NZ.salasVisibles(run);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, ancho, alto); ctx.clip();
    const ox = x0 + ancho / 2 - (centro.x + 0.5) * cw, oy = y0 + alto / 2 - (centro.y + 0.5) * ch;
    for (const [id, estado] of vis) {
      const s = run.piso.salas[id];
      const x = Math.round(ox + s.x * cw) + 1, y = Math.round(oy + s.y * ch) + 1, w = s.w * cw - 2, h = s.h * ch - 2;
      const actual = id === run.salaId;
      ctx.fillStyle = COL.negro; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = actual ? COL.hueso : estado === "visitada" ? "#8c8a96" : "#3c3a44";
      ctx.fillRect(x, y, w, h);
      if (ICONO_SALA[s.tipo]) NZ.spr(ctx, ICONO_SALA[s.tipo], x + w / 2, y + h / 2);
    }
    ctx.restore();
  }
  function minimapa(ctx, M) {
    const run = M.run, x = VW - 80, y = 4, w = 76, h = 52;
    ctx.fillStyle = "rgba(5,5,5,0.5)"; ctx.fillRect(x, y, w, h);
    if (run.maldicion === "sinsenal") {
      const r = NZ.azar("estatica:" + (NZ.quieto() ? 0 : Math.floor(M.reloj / 20)));
      for (let k = 0; k < 90; k++) { ctx.fillStyle = r.sale(0.5) ? "#3c3a44" : "#8c8a96"; ctx.fillRect(x + r.i(0, w - 2), y + r.i(0, h - 2), 2, 2); }
      NZ.texto(ctx, "SIN SEÑAL", x + w / 2, y + h / 2 - 5, { alinear: "centro", color: COL.hueso });
      return;
    }
    const s = run.piso.salas[run.salaId];
    dibujarMapa(ctx, run, x, y, 10, 8, { x: s.x + (s.w - 1) / 2, y: s.y + (s.h - 1) / 2 }, w, h);
  }
  NZ.dibujarMapaGrande = (ctx, M) => {
    const run = M.run;
    ctx.fillStyle = "rgba(5,5,5,0.78)"; ctx.fillRect(0, 0, VW, VH);
    const y = NZ.ventanaUI(ctx, 92, 30, 360, 282, "MAPA — " + NZ.nombrePiso(NZ.PISOS[run.prof - 1]) + (run.maldicion ? " · " + NZ.MALDICIONES[run.maldicion].nombre : ""));
    if (run.maldicion === "sinsenal") { NZ.texto(ctx, "SIN SEÑAL: EL MAPA NO CARGA", VW / 2, VH / 2, { alinear: "centro" }); return; }
    dibujarMapa(ctx, run, 96, y + 4, 26, 20, { x: 6, y: 5 }, 352, 220);
    const leyenda = [["mapa-jefe", "JEFE"], ["mapa-tesoro", "TESORO"], ["mapa-kiosco", "KIOSCO"], ["mapa-arcade", "ARCADE"], ["mapa-pirata", "PIRATA"], ["mapa-secreta", "SECRETA"]];
    leyenda.forEach(([ic, t], i) => { NZ.spr(ctx, ic, 104 + i * 58, y + 238); NZ.texto(ctx, t, 112 + i * 58, y + 233, { color: COL.ceniza }); });
  };

  function barraJefe(ctx, M) {
    const e = M.jefe;
    if (!e || e.muerto || e.estado === "entra") return;
    const w = 220, x = (VW - w) / 2, y = VH - 20;
    NZ.texto(ctx, e.nombre, VW / 2, y - 12, { alinear: "centro", color: COL.hueso });
    ctx.fillStyle = COL.negro; ctx.fillRect(x - 2, y - 2, w + 4, 11);
    ctx.fillStyle = "#3a1a1a"; ctx.fillRect(x, y, w, 7);
    ctx.fillStyle = e.invulnerable && !e.siempreInvulnerable ? "#8a8a94" : COL.rojo;
    ctx.fillRect(x, y, Math.round(w * NZ.lim(e.vida / e.vidaMax, 0, 1)), 7);
    ctx.fillStyle = "#ffb3aa"; ctx.fillRect(x, y, Math.round(w * NZ.lim(e.vida / e.vidaMax, 0, 1)), 1);
    ctx.fillStyle = COL.negro;
    for (const u of e.umbrales || []) ctx.fillRect(x + Math.round(w * u), y, 1, 7);
  }

  // ---- avisos --------------------------------------------------------------------------------
  function anuncio(ctx, M) {
    const a = M.run.anuncio;
    if (!a || a.t > 260) return;
    const o = NZ.OBJ[a.id];
    const nombre = NZ.nombreObjeto(o), frase = NZ.fraseObjeto(o), efecto = NZ.efectoObjeto(o);
    const lineasEfecto = NZ.lineas(efecto, 300);
    const w = Math.max(NZ.anchoTexto(nombre) + 30, NZ.anchoTexto(frase) + 20, ...lineasEfecto.map(l => NZ.anchoTexto(l) + 20), 160);
    const h = 34 + lineasEfecto.length * 11;
    const entra = Math.min(1, a.t / 10), sale = a.t > 240 ? (a.t - 240) / 20 : 0;
    const y = Math.round(-h - 4 + (h + 50) * entra - (h + 60) * sale);
    const x = Math.round((VW - w) / 2);
    const cuerpo = NZ.ventanaUI(ctx, x, y, w, h, nombre);
    NZ.texto(ctx, "«" + frase + "»", x + w / 2, cuerpo + 3, { alinear: "centro", color: COL.ceniza });
    lineasEfecto.forEach((l, i) => NZ.texto(ctx, l, x + w / 2, cuerpo + 16 + i * 11, { alinear: "centro", color: COL.acido }));
  }
  function bannerPiso(ctx, run) {
    const b = run.bannerPiso;
    if (!b || b.t > 200) return;
    // bajo el centro: no tapa a Noise (que parte al medio) ni el aviso de objeto (arriba)
    const alfa = b.t < 20 ? b.t / 20 : b.t > 170 ? (200 - b.t) / 30 : 1, y = 228;
    ctx.globalAlpha = alfa * 0.75; ctx.fillStyle = COL.negro; ctx.fillRect(60, y - 6, VW - 120, b.sub ? 50 : 36); ctx.globalAlpha = 1;
    NZ.texto(ctx, b.texto, VW / 2, y, { alinear: "centro", escala: 2, alfa, color: COL.hueso });
    if (b.sub) NZ.texto(ctx, b.sub, VW / 2, y + 30, { alinear: "centro", alfa, color: COL.magenta });
  }

  // ---- presentación del jefe -------------------------------------------------------------------
  NZ.dibujarPresentacion = (ctx, M, t) => {
    const e = M.jefe;
    if (!e) return;
    const k = Math.min(1, t / 12);
    ctx.fillStyle = "rgba(5,5,5,0.7)"; ctx.fillRect(0, 0, VW, VH);
    const y = VH / 2 - 54;
    ctx.fillStyle = "#2a0d10"; ctx.fillRect(0, y, VW, 108);
    ctx.fillStyle = COL.rojo; ctx.fillRect(0, y, VW, 2); ctx.fillRect(0, y + 106, VW, 2);
    const izq = Math.round(-120 + (VW * 0.25 + 120) * k), der = Math.round(VW + 120 - (VW * 0.25 + 120) * k);
    NZ.spr(ctx, "noise-cabeza-abajo-0", izq, y + 58, { escala: 2 });
    const spr = e.idJefe === "daemon" ? "jefe-daemon-f1-0" : `jefe-${e.idJefe}-0`;
    NZ.spr(ctx, spr, der, y + 60, { escala: 2 });
    NZ.texto(ctx, "VS", VW / 2, y + 40, { alinear: "centro", escala: 3, color: COL.amarillo });
    NZ.texto(ctx, "NOISE", izq, y + 88, { alinear: "centro", color: COL.hueso });
    NZ.texto(ctx, e.nombre, der, y + 88, { alinear: "centro", color: COL.rojo });
    NZ.texto(ctx, "«" + NZ.fraseJefe(e.idJefe) + "»", VW / 2, y + 112, { alinear: "centro", color: COL.ceniza });
  };

  // ---- pantallas -------------------------------------------------------------------------------
  // fondo: estrellas de internet viejo que caen lento (quietas con movimiento reducido)
  const estrellas = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97) % VW, y: (i * 53) % VH, v: 0.15 + (i % 5) * 0.08, c: ["#c6ff1a", "#ff2fd0", "#2ff3ff", "#ffe14a", "#f1f0e9"][i % 5] }));
  NZ.fondoPantalla = (ctx, reloj) => {
    ctx.fillStyle = "#0c0a10"; ctx.fillRect(0, 0, VW, VH);
    const quieto = NZ.quieto();
    for (const s of estrellas) {
      const y = quieto ? s.y : (s.y + reloj * s.v) % VH;
      ctx.fillStyle = s.c;
      if (s.v > 0.4) { ctx.fillRect(s.x - 2, Math.round(y), 5, 1); ctx.fillRect(s.x, Math.round(y) - 2, 1, 5); }  // estrellita de 4 puntas
      else ctx.fillRect(s.x, Math.round(y), 2, 2);
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 0; y < VH; y += 2) ctx.fillRect(0, y, VW, 1);  // líneas de monitor viejo
  };
  NZ.dibujarTitulo = (ctx, estado) => {
    NZ.fondoPantalla(ctx, estado.reloj);
    // logo: letras grandes con sombra corrida (fija, sin destellos)
    NZ.texto(ctx, "NOISAAC", VW / 2 + 3, 40, { alinear: "centro", escala: 5, color: COL.magenta, sombra: "" });
    NZ.texto(ctx, "NOISAAC", VW / 2 - 2, 37, { alinear: "centro", escala: 5, color: COL.cian, sombra: "" });
    NZ.texto(ctx, "NOISAAC", VW / 2, 38, { alinear: "centro", escala: 5, color: COL.hueso, sombra: "" });
    NZ.texto(ctx, "PEQUEÑO NOISE CONTRA EL INTERNET", VW / 2, 100, { alinear: "centro", color: COL.acido });
    const c = (estado.reloj >> 3) % 4;
    NZ.spr(ctx, `noise-cuerpo-abajo-0`, 120, 250, { ay: 1, escala: 2 });
    NZ.spr(ctx, `noise-cabeza-abajo-${c}`, 120, 232, { ay: 1, escala: 2 });
    const y = NZ.ventanaUI(ctx, 220, 130, 230, 18 + estado.opciones.length * 15 + 12, "noisaac.exe");
    NZ.opcionesUI(ctx, 236, y + 8, estado.opciones, estado.sel, { ancho: 200 });
    NZ.texto(ctx, NZ.entrada.usandoControl ? "A: ELEGIR · STICK: MOVER" : "ENTER: ELEGIR · FLECHAS: MOVER", VW / 2, VH - 30, { alinear: "centro", color: COL.ceniza });
    NZ.texto(ctx, "VERSIÓN 15.2 · BASURA MODERNA", VW / 2, VH - 16, { alinear: "centro", color: "#6b6875" });
  };
  NZ.dibujarPausa = (ctx, M, estado) => {
    const run = M.run, J = run.J;
    ctx.fillStyle = "rgba(5,5,5,0.72)"; ctx.fillRect(0, 0, VW, VH);
    const y = NZ.ventanaUI(ctx, 40, 24, 464, 300, "PAUSA — " + NZ.nombrePiso(NZ.PISOS[run.prof - 1]));
    NZ.opcionesUI(ctx, 56, y + 10, estado.opciones, estado.enObjetos ? -1 : estado.sel, { ancho: 150 });
    // stats
    const st = [["VELOCIDAD", J.velocidad.toFixed(2)], ["DISPAROS/S", J.disparosPorSegundo.toFixed(2)], ["DAÑO", J.dano.toFixed(2)], ["ALCANCE", (J.alcance / NZ.T).toFixed(1)], ["VEL. DISPARO", J.vdisp.toFixed(2)], ["SUERTE", J.suerte.toFixed(1)]];
    st.forEach(([n, v], i) => { NZ.texto(ctx, n, 56, y + 120 + i * 12, { color: COL.ceniza }); NZ.texto(ctx, v, 186, y + 120 + i * 12, { alinear: "der" }); });
    NZ.texto(ctx, "TIEMPO " + reloj(run.tiempo), 56, y + 200, { color: COL.ceniza });
    if (run.maldicion) { NZ.texto(ctx, NZ.MALDICIONES[run.maldicion].nombre, 56, y + 218, { color: COL.magenta }); NZ.texto(ctx, NZ.MALDICIONES[run.maldicion].efecto, 56, y + 230, { color: COL.ceniza }); }
    // objetos
    const lista = objetosDe(run);
    NZ.texto(ctx, "LO QUE LLEVAS (" + lista.length + ")", 222, y + 8, { color: COL.acido });
    lista.forEach((id, i) => {
      const x = 232 + (i % 9) * 29, yy = y + 34 + Math.floor(i / 9) * 29;
      if (estado.enObjetos && estado.objeto === i) { ctx.fillStyle = "rgba(198,255,26,0.25)"; ctx.fillRect(x - 13, yy - 13, 26, 26); }
      NZ.spr(ctx, "obj-" + id, x, yy);
    });
    const id = estado.enObjetos ? lista[estado.objeto] : null;
    if (id) {
      const o = NZ.OBJ[id];
      NZ.texto(ctx, NZ.nombreObjeto(o), 222, y + 218, { color: COL.hueso });
      NZ.lineas(NZ.efectoObjeto(o), 270).forEach((l, i) => NZ.texto(ctx, l, 222, y + 232 + i * 11, { color: COL.acido }));
    } else if (lista.length) NZ.texto(ctx, NZ.entrada.usandoControl ? "→ PARA VER LOS OBJETOS" : "→ PARA VER QUÉ HACE CADA OBJETO", 222, y + 232, { color: COL.ceniza });
    if (estado.sonido) {
      NZ.texto(ctx, "MÚSICA " + barra(NZ.audio.volumen.musica) + "   EFECTOS " + barra(NZ.audio.volumen.efectos), 56, y + 252, { color: COL.amarillo });
      NZ.texto(ctx, "IZQ/DER: CAMBIAR · ARRIBA/ABAJO: ELEGIR", 56, y + 264, { color: COL.ceniza });
    }
  };
  const barra = v => "[" + "|".repeat(Math.round(v * 10)).padEnd(10, ".") + "]";
  const objetosDe = run => [...(run.activo ? [run.activo.id] : []), ...run.objetos, ...(run.chapita ? [run.chapita] : []), ...(run.sticker ? [run.sticker] : [])];
  NZ.objetosDe = objetosDe;
  const reloj = cuadros => { const s = Math.floor(cuadros / 60); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  NZ.reloj = reloj;

  NZ.dibujarControles = (ctx, estado) => {
    NZ.fondoPantalla(ctx, estado.reloj);
    const y = NZ.ventanaUI(ctx, 40, 24, 464, 300, "CONTROLES");
    const filas = [
      ["", "TECLADO", "CONTROL"],
      ["MOVERSE", "W A S D", "STICK IZQUIERDO"],
      ["DISPARAR", "FLECHAS", "STICK DERECHO / A B X Y"],
      ["BOMBA", "E", "LB"],
      ["OBJETO ACTIVO", "ESPACIO", "RB"],
      ["STICKER", "Q", "LT"],
      ["MAPA", "M", "SELECT"],
      ["PAUSA", "ESC / P", "START"]
    ];
    filas.forEach(([a, b, c], i) => {
      const col = i === 0 ? COL.acido : COL.hueso;
      NZ.texto(ctx, a, 60, y + 14 + i * 17, { color: i === 0 ? COL.acido : COL.ceniza });
      NZ.texto(ctx, b, 210, y + 14 + i * 17, { color: col });
      NZ.texto(ctx, c, 330, y + 14 + i * 17, { color: col });
    });
    NZ.texto(ctx, "EN CELULAR: PALANCA IZQUIERDA PARA MOVERSE, DERECHA PARA DISPARAR.", VW / 2, y + 168, { alinear: "centro", color: COL.ceniza });
    NZ.texto(ctx, "CONSEJO: LOS ENEMIGOS AVISAN ANTES DE ATACAR («!» Y UN ANILLO).", VW / 2, y + 190, { alinear: "centro", color: COL.amarillo });
    NZ.texto(ctx, "LAS ROCAS CON X ESCONDEN ALGO. LAS PAREDES RARAS, TAMBIÉN.", VW / 2, y + 204, { alinear: "centro", color: COL.amarillo });
    NZ.texto(ctx, "ESC / B: VOLVER", VW / 2, y + 250, { alinear: "centro", color: COL.ceniza });
  };

  NZ.dibujarAlbum = (ctx, estado, album) => {
    NZ.fondoPantalla(ctx, estado.reloj);
    const y = NZ.ventanaUI(ctx, 24, 14, 496, 322, "ÁLBUM — LO QUE HAS VISTO");
    const pest = ["OBJETOS", "JEFES", "RÉCORDS"];
    pest.forEach((p, i) => NZ.texto(ctx, (estado.pestana === i ? "[" + p + "]" : " " + p + " "), 44 + i * 100, y + 6, { color: estado.pestana === i ? COL.acido : COL.ceniza }));
    if (estado.pestana === 0) {
      const lista = NZ.OBJETOS;
      lista.forEach((o, i) => {
        const x = 46 + (i % 16) * 29, yy = y + 34 + Math.floor(i / 16) * 27;
        if (estado.sel === i) { ctx.fillStyle = "rgba(198,255,26,0.25)"; ctx.fillRect(x - 13, yy - 12, 26, 25); }
        if (album.objetos[o.id]) NZ.spr(ctx, "obj-" + o.id, x, yy);
        else if (album.vistos[o.id]) NZ.sprTinte(ctx, "obj-" + o.id, x, yy, "#3c3a44");
        else NZ.texto(ctx, "?", x, yy - 5, { alinear: "centro", color: "#3c3a44" });
      });
      const o = lista[estado.sel];
      const conocido = album.objetos[o.id];
      NZ.texto(ctx, conocido ? NZ.nombreObjeto(o) : album.vistos[o.id] ? "VISTO, PERO NO TOMADO" : "???", 46, y + 232, { color: COL.hueso });
      if (conocido) {
        NZ.texto(ctx, "«" + NZ.fraseObjeto(o) + "»", 46, y + 245, { color: COL.ceniza });
        NZ.lineas(NZ.efectoObjeto(o), 440).forEach((l, i) => NZ.texto(ctx, l, 46, y + 258 + i * 11, { color: COL.acido }));
      }
      const n = Object.keys(album.objetos).length;
      NZ.texto(ctx, n + " / " + lista.length, 500, y + 6, { alinear: "der", color: COL.ceniza });
    } else if (estado.pestana === 1) {
      Object.keys(NZ.JEFES).forEach((id, i) => {
        const x = 70 + (i % 5) * 92, yy = y + 60 + Math.floor(i / 5) * 84;
        const spr = id === "daemon" ? "jefe-daemon-f1-0" : `jefe-${id}-0`;
        if (album.jefes[id]) NZ.spr(ctx, spr, x, yy); else NZ.sprTinte(ctx, spr, x, yy, "#2a2832");
        NZ.texto(ctx, album.jefes[id] ? NZ.nombreJefe(id) : "???", x, yy + 32, { alinear: "centro", color: album.jefes[id] ? COL.hueso : "#6b6875" });
      });
    } else {
      const r = [["PARTIDAS", album.partidas || 0], ["VICTORIAS", album.victorias || 0], ["MEJOR PISO", album.mejorPiso || 0], ["MÁS SALAS LIMPIAS EN UNA PARTIDA", album.mejorSalas || 0], ["OBJETOS ENCONTRADOS", Object.keys(album.objetos).length], ["JEFES VENCIDOS", Object.keys(album.jefes).length + " / " + Object.keys(NZ.JEFES).length]];
      r.forEach(([n, v], i) => { NZ.texto(ctx, n, 60, y + 40 + i * 20, { color: COL.ceniza }); NZ.texto(ctx, String(v), 470, y + 40 + i * 20, { alinear: "der" }); });
      if (album.mejorTiempo) NZ.texto(ctx, "VICTORIA MÁS RÁPIDA: " + reloj(album.mejorTiempo), 60, y + 170, { color: COL.acido });
    }
    NZ.texto(ctx, "FLECHAS: MIRAR · M/SELECT: PESTAÑA · ESC: VOLVER", VW / 2, VH - 14, { alinear: "centro", color: COL.ceniza });
  };

  NZ.dibujarFinal = (ctx, M, estado) => {
    const run = M.run, gano = estado.gano;
    ctx.fillStyle = gano ? "rgba(12,10,16,0.88)" : "rgba(5,5,5,0.85)"; ctx.fillRect(0, 0, VW, VH);
    const y = NZ.ventanaUI(ctx, 72, 40, 400, 262, gano ? "proceso_terminado.exe" : "error.exe");
    NZ.texto(ctx, gano ? "DAEMON TERMINADO" : "SE CAYÓ LA CONEXIÓN", VW / 2, y + 12, { alinear: "centro", escala: 2, color: gano ? COL.acido : COL.rojo });
    if (gano) NZ.texto(ctx, "LIMPIASTE EL INTERNET. POR AHORA.", VW / 2, y + 40, { alinear: "centro", color: COL.hueso });
    else NZ.texto(ctx, "TE MATÓ: " + (estado.causa || "LA MALA SUERTE"), VW / 2, y + 40, { alinear: "centro", color: COL.hueso });
    const datos = [["PISO", run.prof + " · " + NZ.nombrePiso(NZ.PISOS[run.prof - 1])], ["TIEMPO", reloj(run.tiempo)], ["SALAS LIMPIAS", run.salasLimpias], ["ENEMIGOS", run.muertes || 0]];
    datos.forEach(([n, v], i) => { NZ.texto(ctx, n, 100, y + 64 + i * 13, { color: COL.ceniza }); NZ.texto(ctx, String(v), 444, y + 64 + i * 13, { alinear: "der" }); });
    objetosDe(run).slice(0, 26).forEach((id, i) => NZ.spr(ctx, "obj-" + id, 100 + (i % 13) * 27, y + 136 + Math.floor(i / 13) * 27));
    if (estado.nuevoLogro) NZ.texto(ctx, estado.nuevoLogro, VW / 2, y + 196, { alinear: "centro", color: COL.amarillo });
    if (estado.t > 60) NZ.texto(ctx, NZ.entrada.usandoControl ? "A: VOLVER AL MENÚ" : "ENTER: VOLVER AL MENÚ", VW / 2, y + 218, { alinear: "centro", color: COL.ceniza });
  };
})();
