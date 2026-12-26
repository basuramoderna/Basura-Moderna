// NOISAAC (15.2) · objetos: pozos (qué sale en cada sala), tomar un objeto, objetos activos y stickers.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T;

  // saca un objeto de un pozo sin repetir en la partida (pesa por calidad: lo bueno sale menos)
  NZ.sacarObjeto = (run, pozo, tipo) => {
    const r = run.azar;
    const peso = { tesoro: [0, 6, 5, 2.4, 0.6], jefe: [0, 6, 5, 2, 0.4], kiosco: [0, 6, 4, 1.5, 0.3], backstage: [0, 0, 2, 5, 3], secreta: [0, 4, 4, 3, 1.5] }[pozo] || [0, 6, 4, 2, 0.5];
    let lista = NZ.OBJETOS.filter(o => o.pozos.includes(pozo) && !run.vistos.has(o.id) && (!tipo || o.tipo === tipo));
    if (!tipo && pozo !== "kiosco") lista = lista.filter(o => o.tipo !== "sticker" && o.tipo !== "chapita");
    if (!lista.length) lista = NZ.OBJETOS.filter(o => o.pozos.includes(pozo) && (!tipo || o.tipo === tipo) && !run.objetos.includes(o.id));
    if (!lista.length) return tipo === "sticker" ? "st-quincena" : "completo";
    const o = r.peso(lista, x => peso[x.calidad] || 1);
    if (o.tipo !== "sticker") run.vistos.add(o.id);
    return o.id;
  };

  // tomar un objeto de un pedestal (o del kiosco)
  NZ.tomarObjeto = (M, id, desde) => {
    const run = M.run, o = NZ.OBJ[id];
    if (!o) return;
    run.encontrado(id);
    if (o.tipo === "activo") {
      if (run.activo) {  // el activo anterior queda en el pedestal
        const viejo = run.activo.id;
        const k = NZ.pedestal(M, viejo, desde.x, desde.y, { sinRegistro: true });
        if (k) k.dejar = true;  // no se vuelve a tomar hasta que Noise se aleje
      }
      run.activo = { id, carga: o.carga };
    } else if (o.tipo === "sticker") {
      if (run.sticker) NZ.soltar(M, "sticker", run.J.x, run.J.y + 18, { id: run.sticker, dejar: true });
      run.sticker = id;
    } else if (o.tipo === "chapita") {
      if (run.chapita) NZ.soltar(M, "chapita", run.J.x, run.J.y + 18, { id: run.chapita, dejar: true });
      run.chapita = id;
    } else {
      run.objetos.push(id);
      const e = o.e || {};
      if (e.cont) NZ.sumarContenedor(run, e.cont);
      if (e.curar) NZ.curar(run, e.curar);
      if (e.azules) NZ.sumarAzul(run, e.azules);
      if (e.monedas) run.monedas = Math.min(99, run.monedas + e.monedas);
      if (e.llaves) run.llaves = Math.min(99, run.llaves + e.llaves);
      if (e.bombas) run.bombas = Math.min(99, run.bombas + e.bombas);
      if (id === "marca") { run.J.cont = Math.max(2, Math.floor(run.J.cont / 4) * 2); run.J.rojo = Math.min(run.J.rojo, run.J.cont); }
      if (o.familiar) NZ.crearFamiliar(run, o.familiar);
      if (id === "croquis" || id === "gps") NZ.revelarMapa(run, id === "croquis" ? "todo" : "especiales");
    }
    NZ.recalcular(run);
    NZ.mostrarObjeto(M, id);
    NZ.sonido("objeto");
  };

  // la ventana con el nombre y la frase (la maneja la interfaz)
  NZ.mostrarObjeto = (M, id) => { M.run.anuncio = { id, t: 0 }; };

  // ---- objeto activo -------------------------------------------------------------------------
  NZ.cargarActivo = (run, n = 1) => {
    const a = run.activo;
    if (!a) return;
    const max = NZ.OBJ[a.id].carga;
    if (!max || a.carga >= max) return;
    if (run.chapita === "ch-casete" && run.azar.sale(0.25)) n *= 2;
    a.carga = Math.min(max, a.carga + n);
    if (a.carga === max) NZ.sonido("carga");
  };
  NZ.usarActivo = M => {
    const run = M.run, a = run.activo;
    if (!a) return;
    const o = NZ.OBJ[a.id];
    if (o.carga && a.carga < o.carga) { NZ.sonido("no"); return; }
    const hecho = (ACTIVO[a.id] || (() => true))(M);
    if (hecho === false) { NZ.sonido("no"); return; }
    if (o.carga) a.carga = 0;
    NZ.sonido("activo");
  };
  const enemigosVivos = M => M.enemigos.filter(e => !e.muerto && !e.invisible);
  const dirMira = J => ({ arriba: [0, -1], abajo: [0, 1], izq: [-1, 0], der: [1, 0] }[J.mira] || [0, 1]);
  const ACTIVO = {
    megafono(M) {
      const J = M.run.J;
      M.balas = [];
      for (const e of enemigosVivos(M)) { const a = Math.atan2(e.y - J.y, e.x - J.x); e.kx = Math.cos(a) * 9; e.ky = Math.sin(a) * 9; NZ.danarEnemigo(M, e, 5, J); }
      NZ.efecto(M, "humo", J.x, J.y - 8, 4, { escala: 3 }); NZ.temblor(M, 4, 12);
    },
    encendedor(M) {
      const J = M.run.J, [dx, dy] = dirMira(J);
      for (let k = 1; k <= 6; k++) NZ.esperar(M, k * 3, () => NZ.zona(M, "fuego", J.x + dx * k * 26, J.y + dy * k * 26, 16, 200, { daEnemigo: 2 }));
    },
    afiche(M) { for (const e of enemigosVivos(M)) if (!e.jefe) { e.pegado = 180; const W = M.s.W * T, H = M.s.H * T; const d = [e.x, W - e.x, e.y, H - e.y]; const m = Math.min(...d); if (m === d[0]) e.x = T + e.r; else if (m === d[1]) e.x = W - T - e.r; else if (m === d[2]) e.y = T + e.r; else e.y = H - T - e.r; } },
    pedal(M) { M.run.pedal = 360; NZ.recalcular(M.run); },
    cassette(M) {
      const J = M.run.J, h = J.historial[0];
      if (!h) return false;
      J.x = h.x; J.y = h.y; J.rojo = Math.max(J.rojo, h.rojo); J.azul = Math.max(J.azul, h.azul); J.historial = [];
      NZ.particulas(M, J.x, J.y, "#b8f21a", 16);
    },
    spray(M) { const J = M.run.J; NZ.zona(M, "rayado", J.x, J.y, 40, 600, { daEnemigo: 1.5 }); },
    ctrlz(M) { return cambiarPedestales(M); },
    imprpant(M) { M.congelado = 240; },
    guitarrazo(M) { const J = M.run.J; for (const e of enemigosVivos(M)) if (Math.hypot(e.x - J.x, e.y - J.y) < 90) NZ.danarEnemigo(M, e, 40, J); NZ.temblor(M, 6, 14); NZ.efecto(M, "humo", J.x, J.y, 4, { escala: 3 }); },
    alttab(M) {
      const run = M.run, salas = run.piso.salas.filter(s => s.id !== run.salaId && s.tipo !== "secreta" && s.tipo !== "ultra");
      const s = run.azar.elige(salas);
      M.teleporte = { hacia: s.id };
    },
    cortedeluz(M) { M.run.invisible = 300; },
    luca(M) {
      const run = M.run;
      if (run.monedas < 5) return false;
      run.monedas -= 5;
      NZ.soltar(M, run.azar.elige(["corazon", "bomba", "llave"]), run.J.x, run.J.y + 16);
    },
    chaya(M) { for (const e of enemigosVivos(M)) { e.aturdido = 120; NZ.danarEnemigo(M, e, 10, null); } NZ.particulas(M, M.run.J.x, M.run.J.y, "#ff5ec4", 40, 4, 40); },
    selfie(M) {
      const J = M.run.J, [dx, dy] = dirMira(J);
      for (const e of enemigosVivos(M)) { const ex = e.x - J.x, ey = e.y - J.y, d = Math.hypot(ex, ey); if (d < 220 && (ex * dx + ey * dy) / (d || 1) > 0.5) { e.aturdido = 180; NZ.danarEnemigo(M, e, 6, J); } }
      M.flash = 6;
    },
    parlantebt(M) { const J = M.run.J; NZ.zona(M, "parlante", J.x, J.y, 70, 480, { daEnemigo: 1, atrae: true }); },
    bombadehumo(M) { const J = M.run.J; M.run.invisible = 240; NZ.zona(M, "humo", J.x, J.y, 60, 300, { daEnemigo: 0.6 }); }
  };
  function cambiarPedestales(M) {
    const ped = M.cosas.filter(k => k.tipo === "pedestal");
    if (!ped.length) return false;
    for (const k of ped) { const pozo = M.s.sala.tipo === "kiosco" ? "kiosco" : M.s.sala.tipo === "backstage" ? "backstage" : "tesoro"; k.id = NZ.sacarObjeto(M.run, pozo); NZ.efecto(M, "humo", k.x, k.y - 12, 4); }
    return true;
  }

  // ---- stickers ------------------------------------------------------------------------------
  NZ.usarSticker = M => {
    const run = M.run;
    let id = run.sticker;
    if (id === "st-404") id = run.azar.elige(Object.keys(STICKER).filter(k => k !== "st-404"));
    if ((STICKER[id] || (() => {}))(M) === false) { NZ.sonido("no"); return; }  // no sirve aquí: no se gasta
    run.sticker = null;
    NZ.sonido("sticker");
    NZ.texto3d(M, NZ.nombreObjeto(NZ.OBJ[id]), run.J.x, run.J.y - 40, "#ff5ec4");
  };
  const STICKER = {
    "st-mapa": M => NZ.revelarMapa(M.run, "todo"),
    "st-tesoro": M => { const s = M.run.piso.salas.find(x => x.tipo === "tesoro"); if (s) M.teleporte = { hacia: s.id }; },
    "st-jefe": M => { const s = M.run.piso.salas.find(x => x.tipo === "jefe"); if (s) M.teleporte = { hacia: s.id }; },
    "st-boom": M => { const J = M.run.J; NZ.explosion(M, J.x, J.y, { radio: 110, dano: 80, daJugador: 0 }); },
    "st-llaves": M => { M.run.llaves = Math.min(99, M.run.llaves + 2); },
    "st-corazon": M => NZ.curar(M.run, 4),
    "st-azul": M => NZ.sumarAzul(M.run, 4),
    "st-quincena": M => { M.run.monedas = Math.min(99, M.run.monedas + 15); },
    "st-f5": M => cambiarPedestales(M),
    "st-salida": M => { if (M.run.prof >= NZ.PISOS.length || M.escotilla) return false; const J = M.run.J; M.escotilla = { x: J.x, y: J.y, abierta: false, t: 0 }; },
    "st-dios": M => { M.run.dios = 600; NZ.recalcular(M.run); }
  };
})();
