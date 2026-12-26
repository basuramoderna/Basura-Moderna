// NOISAAC (15.2) · juego: la partida (pisos, salas, transiciones, recompensas, guardar y seguir), las
// pantallas (título, pausa, álbum, controles, final), el bucle a 60 pasos por segundo y la ventana.
// Guarda en este navegador, sin enviar nada (ver /privacidad):
//   bm-noisaac-partida: la partida en curso, para seguirla; se borra al morir o al ganar.
//   bm-noisaac-album: objetos y jefes vistos, récords y volumen.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T, C = NZ.CELDA, VW = NZ.VW, VH = NZ.VH;
  const CLAVE_PARTIDA = "bm-noisaac-partida", CLAVE_ALBUM = "bm-noisaac-album";
  const anotar = (lista, valor) => document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista, valor } }));

  // ---- álbum -----------------------------------------------------------------------------------
  let albumSucio = false;
  const album = (() => {
    let a = null;
    try { a = JSON.parse(localStorage.getItem(CLAVE_ALBUM) || "null"); } catch {}
    if (!a || typeof a !== "object") a = {};
    const num = v => (Number.isFinite(+v) ? +v : 0);
    return {
      objetos: a.objetos && typeof a.objetos === "object" ? a.objetos : {}, vistos: a.vistos && typeof a.vistos === "object" ? a.vistos : {},
      jefes: a.jefes && typeof a.jefes === "object" ? a.jefes : {}, partidas: num(a.partidas), victorias: num(a.victorias), mejorPiso: num(a.mejorPiso),
      mejorSalas: num(a.mejorSalas), mejorTiempo: num(a.mejorTiempo),
      volumen: { musica: NZ.lim(num(a.volumen?.musica ?? 0.7), 0, 1), efectos: NZ.lim(num(a.volumen?.efectos ?? 0.8), 0, 1) }
    };
  })();
  function guardarAlbum() { albumSucio = false; try { localStorage.setItem(CLAVE_ALBUM, JSON.stringify(album)); } catch {} }

  // ---- la partida ------------------------------------------------------------------------------
  function prepararRun(run) {
    run.vistos = new Set(run.vistos || []);
    run.azar = NZ.azar(run.semilla + ":objetos:" + (run.tiempo || 0));
    run.tiene = id => run.objetos.includes(id);
    run.estadoSala = id => (run.estados[id] ||= { visitada: false, limpia: false, rotas: [], cosas: null, sinLlave: [] });
    run.verObjeto = id => { if (!album.vistos[id]) { album.vistos[id] = 1; albumSucio = true; } };
    run.encontrado = id => { if (!album.objetos[id]) { album.objetos[id] = 1; album.vistos[id] = 1; albumSucio = true; } };
    return run;
  }
  function nuevaPartida() {
    const run = prepararRun({
      semilla: String(Math.floor(Math.random() * 1e9)), prof: 0, J: NZ.nuevoJugador(), objetos: [], familiares: [], activo: null, sticker: null, chapita: null,
      monedas: 0, bombas: 1, llaves: 0, maldicion: null, extra: {}, estados: {}, salasLimpias: 0, tiempo: 0, muertes: 0
    });
    NZ.recalcular(run);
    album.partidas++;
    guardarAlbum();
    return run;
  }
  function armarPiso(run) {
    run.piso = NZ.generarPiso(run.prof, run.semilla + ":piso:" + run.prof, { maldicion: run.maldicion, vidaLlena: run.vidaLlenaPiso });
    run.piso.jefeId = NZ.azar(run.semilla + ":jefe:" + run.prof).elige(NZ.PISOS[run.prof - 1].jefes);
    if (run.backstageLado) agregarBackstage(run, run.backstageLado);
  }
  function entrarPiso(run, prof) {
    run.prof = prof;
    const r = NZ.azar(run.semilla + ":maldicion:" + prof);
    run.maldicion = prof >= 2 && r.sale(prof >= 5 ? 1 / 8 : 1 / 12) ? r.elige(Object.keys(NZ.MALDICIONES)) : null;
    run.vidaLlenaPiso = run.J.rojo >= run.J.cont;
    run.backstageLado = null;
    armarPiso(run);
    run.estados = {};
    run.danoEnPiso = false;
    run.salaId = run.piso.inicio;
    if (run.tiene("parches")) NZ.sumarAzul(run, 2);
    if (run.tiene("croquis")) revelar(run, "todo"); else if (run.tiene("gps")) revelar(run, "especiales");
    if (run.chapita === "ch-ojo") revelar(run, "secreta");
    const piso = NZ.PISOS[prof - 1], mal = run.maldicion && NZ.MALDICIONES[run.maldicion];
    run.bannerPiso = { t: 0, texto: "PISO " + prof + " · " + NZ.nombrePiso(piso), sub: mal ? NZ.tx(`maldicion.${run.maldicion}.nombre`, mal.nombre) + ": " + NZ.tx(`maldicion.${run.maldicion}.efecto`, mal.efecto) : "" };
    album.mejorPiso = Math.max(album.mejorPiso, prof);
    albumSucio = true;
    decir("Piso " + prof + ": " + NZ.nombrePiso(piso) + (mal ? ". Interferencia: " + mal.nombre : ""));
  }
  function revelar(run, que) {
    for (const s of run.piso.salas) {
      const especial = ["tesoro", "kiosco", "jefe", "arcade", "pirata"].includes(s.tipo);
      if ((que === "todo" && s.tipo !== "secreta" && s.tipo !== "ultra") || (que === "especiales" && especial) || (que === "secreta" && s.tipo === "secreta")) run.estadoSala(s.id).revelada = true;
    }
  }
  NZ.revelarMapa = revelar;

  // el backstage aparece como una puerta nueva en la sala del jefe (lado libre, arriba si se puede)
  function agregarBackstage(run, lado) {
    const piso = run.piso, jefe = piso.salas[piso.jefe];
    const [dx, dy] = NZ.LADOS[lado];
    const back = { id: piso.salas.length, x: jefe.x + dx, y: jefe.y + dy, w: 1, h: 1, tipo: "backstage", puertas: [{ lado: NZ.OPUESTO[lado], cx: jefe.x + dx, cy: jefe.y + dy, hacia: jefe.id }] };
    piso.salas.push(back);
    jefe.puertas.push({ lado, cx: jefe.x, cy: jefe.y, hacia: back.id });
    return back;
  }

  // ---- salas -----------------------------------------------------------------------------------
  function construirSala(run, id) {
    const sala = run.piso.salas[id];
    const s = NZ.crearSala(run.piso, sala, run);
    const est = run.estadoSala(id);
    for (const i of est.rotas) if (s.celdas[i] !== C.PARED && s.celdas[i] !== C.PUERTA) s.celdas[i] = C.SUELO;
    for (const p of s.puertas) {
      if (p.oculta) {
        const otra = run.estadoSala(p.hacia);
        if (sala.tipo === "secreta" || sala.tipo === "ultra" || otra.descubierta || otra.visitada) { p.abierta = true; p.descubierta = true; }
      }
      if (p.llave && est.sinLlave.includes(p.hacia)) p.llave = false;
    }
    const M = {
      id, s, run, enemigos: [], lagrimas: [], balas: [], bombas: [], zonas: [], cosas: [], efectos: [], particulas: [], textos: [], arcos: [], marcas: [], baldosas: [], esperas: [],
      rayo: null, reloj: 0, congelado: 0, pausaGolpe: 0, temblor: 0, temblorT: 0, rotas: est.rotas, danoEnSala: false, danoJefe: false, adblockUsado: false,
      jefe: null, muerte: null, salida: null, bajar: false, escotilla: null, avisoLlave: 0, flash: 0, cam: null, kiosquero: null, presenta: 0, tirador: null
    };
    if (s.marcas.K.length) M.kiosquero = NZ.centroCelda(s.marcas.K[0].x, s.marcas.K[0].y);
    if (est.cosas) {
      for (const k of est.cosas) {
        if (k.tipo === "pedestal") NZ.pedestal(M, k.id, k.x, k.y, { precio: k.precio, corazones: k.corazones, sinRegistro: true });
        else M.cosas.push(Object.assign({ vx: 0, vy: 0, r: 8, t: 30 }, k));
      }
    } else primeraVisita(M, sala);
    if (!est.limpia) poblar(M, sala);
    if (est.escotilla) M.escotilla = { x: s.W * T / 2, y: s.H * T / 2 + 30, abierta: true };
    return M;
  }
  const pos = m => NZ.centroCelda(m.x, m.y);
  function puesto(M, tipo, x, y, precio, extra = {}) { M.cosas.push(Object.assign({ tipo, x, y, vx: 0, vy: 0, r: 8, t: 30, fijo: true, precio }, extra)); }
  function primeraVisita(M, sala) {
    const run = M.run, s = M.s, r = NZ.azar(run.semilla + ":cosas:" + run.prof + ":" + sala.id);
    const ped = (pozo, m, o) => { const p = pos(m); NZ.pedestal(M, NZ.sacarObjeto(run, pozo), p.x, p.y, o); };
    if (sala.tipo === "tesoro") s.marcas.P.forEach(m => ped("tesoro", m));
    else if (sala.tipo === "ultra") s.marcas.P.forEach(m => ped("backstage", m));
    else if (sala.tipo === "pirata") s.marcas.P.forEach(m => ped("secreta", m));
    else if (sala.tipo === "backstage") s.marcas.P.forEach(m => { const id = NZ.sacarObjeto(run, "backstage"), p = pos(m); NZ.pedestal(M, id, p.x, p.y, { corazones: NZ.OBJ[id].calidad >= 3 ? 2 : 1 }); });
    else if (sala.tipo === "secreta") {
      s.marcas.c.forEach((m, i) => {
        const p = pos(m);
        if (i === 2 && r.sale(0.3)) NZ.pedestal(M, NZ.sacarObjeto(run, "secreta"), p.x, p.y);
        else NZ.soltar(M, r.elige(["moneda", "moneda", "moneda", "bomba", "llave", "corazon", "caja-carton"]), p.x, p.y);
      });
    } else if (sala.tipo === "kiosco") {
      const lugares = s.marcas.p.map(pos);
      if (run.tiene("abono")) lugares.push({ x: lugares[lugares.length - 1].x + 64, y: lugares[0].y });
      const objetos = run.tiene("abono") ? 3 : 2;
      const baratos = r.baraja([["corazon", 3], ["bomba", 5], ["llave", 5], ["sticker", 4], ["chapita", 6], ["corazon-azul", 5], ["caja-carton", 5], ["bateria", 6]]);
      lugares.forEach((p, i) => {
        if (i < objetos) { NZ.pedestal(M, NZ.sacarObjeto(run, "kiosco"), p.x, p.y + 8, { precio: 15 }); return; }
        const [tipo, precio] = baratos[i - objetos];
        const extra = tipo === "sticker" || tipo === "chapita" ? { id: NZ.sacarObjeto(run, "kiosco", tipo) } : {};
        puesto(M, tipo, p.x, p.y + 8, precio, extra);
      });
    }
  }
  function libreLejos(M, minimo) {
    const J = M.run.J, s = M.s;
    for (let k = 0; k < 60; k++) {
      const x = NZ.R.i(2, s.W - 3) * T + 16, y = NZ.R.i(2, s.H - 3) * T + 16;
      if (!NZ.choca(M, x, y, 12) && Math.hypot(x - J.x, y - J.y) > minimo) return { x, y };
    }
    return { x: s.W * T / 2, y: s.H * T / 2 };
  }
  function poblar(M, sala) {
    const run = M.run, s = M.s;
    if (sala.tipo === "jefe") {
      NZ.crearJefe(M, run.piso.jefeId);
      M.presenta = NZ.quieto() ? 60 : 100;
      M.huboPelea = true;
      cerrarPuertas(M);
      return;
    }
    if (sala.tipo === "arcade") { M.oleadas = { quedan: 3, espera: 50, total: 3 }; M.huboPelea = true; cerrarPuertas(M); return; }
    for (const e of s.enemigosIniciales) NZ.crearEnemigo(M, e.tipo, e.x, e.y, { campeon: e.campeon });
    if (run.maldicion === "spam" && s.enemigosIniciales.length) { const e = NZ.R.elige(s.enemigosIniciales), p = libreLejos(M, 90); NZ.crearEnemigo(M, e.tipo, p.x, p.y, {}); }
    if (M.enemigos.some(e => e.cuenta)) { M.huboPelea = true; cerrarPuertas(M); }
    if (run.tiene("preventa")) for (const e of M.enemigos) e.aturdido = 60;
  }
  function cerrarPuertas(M) { for (const p of M.s.puertas) if (!p.oculta || p.abierta) p.cerrada = true; NZ.sonido("puerta"); }
  function abrirPuertas(M) { let algo = false; for (const p of M.s.puertas) if (p.cerrada) { p.cerrada = false; algo = true; } if (algo) NZ.sonido("abrir"); }

  function oleada(M) {
    const run = M.run, o = M.oleadas, pozo = NZ.PISOS[run.prof - 1].enemigos;
    const r = NZ.azar(run.semilla + ":oleada:" + run.prof + ":" + o.quedan);
    const n = 3 + Math.min(4, Math.floor(run.prof / 2)) + (o.quedan === 1 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const tipo = r.elige(pozo[r.elige(["tierra", "tierra", "aire", "torre", "duro"])]);
      const p = libreLejos(M, 100);
      NZ.crearEnemigo(M, tipo, p.x, p.y, { campeon: r.sale(0.12) ? r.peso(NZ.CAMPEONES, c => c.peso).id : null });
      NZ.efecto(M, "humo", p.x, p.y - 6, 4);
    }
    o.quedan--; o.espera = 45;
    NZ.texto3d(M, "OLEADA " + (o.total - o.quedan) + "/" + o.total, M.s.W * T / 2, M.s.H * T / 2 - 40, "#ffe14a");
    NZ.sonido("ventana");
  }

  // ---- limpiar una sala --------------------------------------------------------------------------
  NZ.revisarLimpia = M => {
    const run = M.run, est = run.estadoSala(M.id);
    if (est.limpia || M.muerte) return;
    if (M.enemigos.some(e => !e.muerto && e.cuenta)) return;
    if (M.oleadas && M.oleadas.quedan > 0) { if (--M.oleadas.espera <= 0) oleada(M); return; }
    est.limpia = true;
    abrirPuertas(M);
    if (!M.huboPelea) return;
    run.salasLimpias++;
    if (run.salasLimpias === 30 || run.salasLimpias === 60) anotar("salasSinSenal", run.salasLimpias);  // NOOB y PRO
    if (run.salasLimpias > album.mejorSalas) { album.mejorSalas = run.salasLimpias; albumSucio = true; }
    NZ.cargarActivo(run, M.s.sala.w * M.s.sala.h > 1 ? 2 : 1);
    const tipo = M.s.sala.tipo, c = { x: M.s.W * T / 2, y: M.s.H * T / 2 };
    if (tipo === "jefe") recompensaJefe(M);
    else if (tipo === "arcade") { NZ.pedestal(M, NZ.sacarObjeto(run, "tesoro"), c.x, c.y); NZ.soltar(M, "caja-carton", c.x + 40, c.y); NZ.sonido("objeto"); }
    else premio(M);
    if (run.familiares.some(f => f.tipo === "gato") && run.azar.sale(0.3)) { const g = run.familiares.find(f => f.tipo === "gato"); NZ.soltar(M, "moneda", g.x, g.y); }
    guardarPartida();
  };
  // premio al limpiar (como en Isaac: a veces nada; la suerte ayuda)
  const PREMIOS = [["sticker", 8], ["moneda", 15], ["corazon", 15], ["llave", 18], ["bomba", 15], ["caja-carton", 5], ["chapita", 2], ["bateria", 3]];
  function premio(M) {
    const run = M.run, r = run.azar, suerte = run.J.suerte + (run.maldicion === "spam" ? 3 : 0);
    if (r.f() < NZ.lim(0.24 - 0.025 * suerte, 0.05, 0.4)) return;
    const [tipo] = r.peso(PREMIOS, x => x[1]);
    let p = { x: M.s.W * T / 2, y: M.s.H * T / 2 };
    if (NZ.choca(M, p.x, p.y, 10)) p = libreLejos(M, 0);
    if (tipo === "sticker" || tipo === "chapita") NZ.soltar(M, tipo, p.x, p.y, { id: NZ.sacarObjeto(run, "kiosco", tipo) });
    else NZ.soltar(M, tipo, p.x, p.y);
  }
  function recompensaJefe(M) {
    const run = M.run, est = run.estadoSala(M.id), c = { x: M.s.W * T / 2, y: M.s.H * T / 2 };
    album.jefes[run.piso.jefeId] = 1; albumSucio = true;
    if (Object.keys(NZ.JEFES).every(j => j === "daemon" || album.jefes[j])) anotar("noisac", "jefes");  // HARSH NOISE (15.4)
    if (run.prof >= NZ.PISOS.length) { M.victoria = 150; return; }
    NZ.pedestal(M, NZ.sacarObjeto(run, "jefe"), c.x, c.y - 44);
    NZ.soltar(M, "corazon", c.x + 44, c.y);
    M.escotilla = { x: c.x, y: c.y + 30, abierta: false, t: 0 };
    est.escotilla = true;
    // el backstage: más probable si no te dañaron (ni el jefe ni en todo el piso)
    if (run.prof >= 2) {
      let p = 0.1 + (M.danoJefe ? 0 : 0.35) + (run.danoEnPiso ? 0 : 0.5);
      if (run.backstageAntes) p *= 0.5;
      if (run.azar.f() < p) abrirBackstage(M);
    }
  }
  function abrirBackstage(M) {
    const run = M.run, jefe = run.piso.salas[M.id];
    const lado = ["arriba", "der", "izq", "abajo"].find(l => !jefe.puertas.some(p => p.lado === l));
    if (!lado) return;
    const back = agregarBackstage(run, lado);
    run.backstageLado = lado; run.backstageEstePiso = true;
    const s = M.s, tx = lado === "izq" ? 0 : lado === "der" ? s.W - 1 : 8, ty = lado === "arriba" ? 0 : lado === "abajo" ? s.H - 1 : 5;
    const [dx, dy] = NZ.LADOS[lado];
    s.celdas[ty * s.W + tx] = C.PUERTA;
    for (let k = 1; k <= 2; k++) { const i = (ty - dy * k) * s.W + (tx - dx * k); if (s.celdas[i] !== C.PARED) s.celdas[i] = C.SUELO; }
    s.puertas.push({ lado, tx, ty, hacia: back.id, tipo: "backstage", oculta: false, llave: false, abierta: true, cerrada: false });
    NZ.sonido("secreto");
    NZ.texto3d(M, "SE ABRIÓ EL BACKSTAGE", tx * T + 16, Math.max(40, ty * T), "#ff2fd0");
    decir("Se abrió el backstage");
  }

  // ---- guardar y seguir ------------------------------------------------------------------------
  function guardarSalaActual() {
    if (!M || !run) return;
    const est = run.estadoSala(M.id);
    est.cosas = M.cosas.filter(k => !k.muerta && !k.tomado).map(k => ({ tipo: k.tipo, id: k.id, x: Math.round(k.x), y: Math.round(k.y), precio: k.precio || 0, corazones: k.corazones || 0, fijo: !!k.fijo }));
    const orig = run.piso.salas[M.id].puertas;
    for (const p of M.s.puertas) { const q = orig.find(x => x.hacia === p.hacia); if (q && q.llave && !p.llave && !est.sinLlave.includes(p.hacia)) est.sinLlave.push(p.hacia); }
  }
  const CAMPOS = ["semilla", "prof", "salaId", "objetos", "activo", "sticker", "chapita", "monedas", "bombas", "llaves", "maldicion", "extra", "estados", "salasLimpias", "tiempo", "muertes",
    "danoEnPiso", "backstageAntes", "backstageEstePiso", "backstageLado", "disqueteUsado", "vidaLlenaPiso"];
  function guardarPartida() {
    if (!run || !M || M.muerte || M.victoria) return;
    guardarSalaActual();
    const d = { v: 1 };
    for (const k of CAMPOS) d[k] = run[k];
    d.vistos = [...run.vistos];
    d.familiares = run.familiares.map(f => f.tipo);
    d.J = { rojo: run.J.rojo, cont: run.J.cont, azul: run.J.azul };
    try { localStorage.setItem(CLAVE_PARTIDA, JSON.stringify(d)); } catch {}
    if (albumSucio) guardarAlbum();
  }
  function borrarPartida() { try { localStorage.removeItem(CLAVE_PARTIDA); } catch {} }
  function hayPartida() { try { return !!localStorage.getItem(CLAVE_PARTIDA); } catch { return false; } }
  // la partida guardada viene del navegador: si algo no cuadra, se descarta en vez de romper el juego
  function cargarPartida() {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE_PARTIDA) || "null");
      if (!d || d.v !== 1 || !(d.prof >= 1 && d.prof <= NZ.PISOS.length) || !Array.isArray(d.objetos)) throw new Error("partida inválida");
      const r = {};
      for (const k of CAMPOS) r[k] = d[k];
      r.objetos = d.objetos.filter(id => NZ.OBJ[id]);
      r.vistos = Array.isArray(d.vistos) ? d.vistos : [];
      r.extra = d.extra && typeof d.extra === "object" ? d.extra : {};
      r.estados = d.estados && typeof d.estados === "object" ? d.estados : {};
      r.J = Object.assign(NZ.nuevoJugador(), { rojo: d.J.rojo | 0, cont: NZ.lim(d.J.cont | 0, 2, 24), azul: NZ.lim(d.J.azul | 0, 0, 24) });
      r.familiares = [];
      if (r.activo && !NZ.OBJ[r.activo.id]) r.activo = null;
      if (r.sticker && !NZ.OBJ[r.sticker]) r.sticker = null;
      if (r.chapita && !NZ.OBJ[r.chapita]) r.chapita = null;
      prepararRun(r);
      armarPiso(r);
      if (!r.piso.salas[r.salaId]) r.salaId = r.piso.inicio;
      for (const t of d.familiares || []) if (["ratita", "gato", "firewall", "bot", "dron", "paloma"].includes(t)) NZ.crearFamiliar(r, t);
      NZ.recalcular(r);
      return r;
    } catch (e) {
      console.warn("NOISAAC: no se pudo seguir la partida guardada", e);
      borrarPartida();
      return null;
    }
  }

  // ---- estado general ------------------------------------------------------------------------
  let fase = "titulo", run = null, M = null, transicion = null, reloj = 0, mapaAbierto = false;
  const titulo = { opciones: [], sel: 0, reloj: 0, confirmar: false };
  const pausa = { opciones: [], sel: 0, enObjetos: false, objeto: 0 };
  const albumUI = { pestana: 0, sel: 0, reloj: 0, volver: "titulo" };
  let controlesVolver = "titulo";
  let final = null;
  let ctx = null, lienzo = null, aviso = null;
  const decir = t => { if (aviso) aviso.textContent = t; };

  function opcionesTitulo() {
    titulo.opciones = [
      { texto: "CONTINUAR", accion: "continuar", apagada: !hayPartida() },
      { texto: "NUEVA PARTIDA", accion: "nueva" },
      { texto: "ÁLBUM", accion: "album" },
      { texto: "CONTROLES", accion: "controles" },
      { texto: "SONIDO: " + (NZ.audio.activado ? "SÍ" : "NO"), accion: "sonido" }
    ];
    if (titulo.opciones[titulo.sel].apagada) titulo.sel = 1;
  }
  function irTitulo() {
    fase = "titulo"; run = null; M = null; transicion = null; final = null;
    titulo.sel = hayPartida() ? 0 : 1; titulo.confirmar = false;
    opcionesTitulo();
    NZ.audio.musica("titulo");
  }
  function empezar(r) {
    run = r;
    if (!run.piso) entrarPiso(run, 1);
    M = construirSala(run, run.salaId);
    colocarEn(M, null);
    entrarSala(M, null);
    fase = "juego";
    transicion = { t: 0, dur: 24, fundido: true };
  }

  function colocarEn(M, desde, anterior) {
    const J = M.run.J, s = M.s;
    let p = null;
    if (desde && desde.lado) p = s.puertas.find(q => q.hacia === anterior);
    if (p) {
      const [dx, dy] = NZ.LADOS[p.lado];
      J.x = p.tx * T + 16 - dx * T * 1.4; J.y = p.ty * T + 16 - dy * T * 1.4;
    } else {
      J.x = s.W * T / 2; J.y = s.H * T / 2 + (s.sala.tipo === "inicio" ? 0 : 40);
      if (NZ.choca(M, J.x, J.y, J.r)) { const q = libreLejos(M, 0); J.x = q.x; J.y = q.y; }
    }
    J.vx *= 0.3; J.vy *= 0.3; J.historial = [];
    for (const f of M.run.familiares) { f.x = J.x; f.y = J.y; }
    NZ.camara(M, true);
  }
  function musicaDe(M) {
    const tipo = M.s.sala.tipo, est = M.run.estadoSala(M.id), tema = NZ.PISOS[M.run.prof - 1].musica;
    if ((tipo === "jefe" || tipo === "arcade") && !est.limpia) return "jefe:" + tema;
    if (tipo === "kiosco") return "kiosco";
    if (tipo === "secreta" || tipo === "ultra" || tipo === "backstage") return "secreta";
    return tema;
  }
  function entrarSala(M, desde) {
    const run = M.run, est = run.estadoSala(M.id), tipo = M.s.sala.tipo;
    est.visitada = true;
    NZ.audio.musica(musicaDe(M));
    if (desde && desde.tipo === "pirata" && run.chapita !== "ch-anarquia") M.pinchoPirata = 14;
    if (M.presenta) { NZ.audio.jingle("jefe"); decir("Jefe: " + M.jefe.nombre); }
    if (tipo === "kiosco" && !est.saludo) { est.saludo = true; NZ.texto3d(M, NZ.tx("kiosco.saludo", "¡PASE, CASERITO!"), M.kiosquero ? M.kiosquero.x : M.s.W * T / 2, (M.kiosquero ? M.kiosquero.y : 80) - 30, "#ffe14a"); }
    if (tipo === "backstage" && !est.saludo) { est.saludo = true; NZ.texto3d(M, NZ.tx("backstage.saludo", "SOLO CON PULSERA… O CON CORAZÓN"), M.s.W * T / 2, 70, "#ff2fd0"); }
    guardarPartida();
  }
  function irA(desde) {
    const anterior = M;
    guardarSalaActual();
    const captura = document.createElement("canvas");
    captura.width = VW; captura.height = VH;
    const c = captura.getContext("2d");
    c.imageSmoothingEnabled = false;
    NZ.dibujarMundo(c, anterior);
    run.salaId = desde.hacia;
    M = construirSala(run, desde.hacia);
    colocarEn(M, desde, anterior.id);
    const [dx, dy] = desde.lado ? NZ.LADOS[desde.lado] : [0, 0];
    transicion = desde.lado && !NZ.quieto() ? { t: 0, dur: 16, captura, dx, dy } : { t: 0, dur: 12, fundido: true };
    entrarSala(M, desde);
  }
  function bajarPiso() {
    if (run.chapita === "ch-estrella") { run.extra.suerte = (run.extra.suerte || 0) + 0.5; NZ.recalcular(run); }
    run.backstageAntes = !!run.backstageEstePiso; run.backstageEstePiso = false;
    entrarPiso(run, run.prof + 1);
    M = construirSala(run, run.salaId);
    colocarEn(M, null);
    transicion = { t: 0, dur: 40, fundido: true };
    NZ.audio.jingle("piso");
    entrarSala(M, null);
  }
  function terminar(gano, causa) {
    borrarPartida();
    final = { gano, causa: NZ.normalizar(causa || ""), t: 0, nuevoLogro: "" };
    if (run.salasLimpias >= 30) anotar("salasSinSenal", run.salasLimpias);
    if (gano) {
      album.victorias++;
      if (!album.mejorTiempo || run.tiempo < album.mejorTiempo) album.mejorTiempo = run.tiempo;
      anotar("noisac", "hackeado");  // HACKER (js/logros.js)
      final.nuevoLogro = NZ.tx("final.logro", "LOGRO: HACKER");
      NZ.audio.musica(null); NZ.audio.jingle("victoria");
      decir("¡Ganaste! Daemon terminado.");
    } else decir("Se cayó la conexión. Te mató: " + (causa || "la mala suerte"));
    guardarAlbum();
    fase = "final";
  }

  // ---- un paso (1/60 s) --------------------------------------------------------------------
  function paso() {
    const E = NZ.leerEntrada();
    reloj++;
    if (fase === "titulo") return pasoTitulo(E);
    if (fase === "album") return pasoAlbum(E);
    if (fase === "controles") { if (E.nuevo.cancelar || E.nuevo.aceptar || E.nuevo.pausa) { fase = controlesVolver; NZ.sonido("menu"); } return; }
    if (fase === "pausa") return pasoPausa(E);
    if (fase === "final") { final.t++; if (final.t > 60 && E.nuevo.aceptar) irTitulo(); return; }
    if (fase === "juego") pasoJuego(E);
  }
  function pasoTitulo(E) {
    titulo.reloj++;
    if (E.menuY) { if (titulo.confirmar) { titulo.confirmar = false; opcionesTitulo(); } do titulo.sel = (titulo.sel + E.menuY + titulo.opciones.length) % titulo.opciones.length; while (titulo.opciones[titulo.sel].apagada); NZ.sonido("menu"); }
    if (!E.nuevo.aceptar) return;
    const op = titulo.opciones[titulo.sel];
    NZ.sonido("elegir");
    if (op.accion === "continuar") { const r = cargarPartida(); if (r) empezar(r); else opcionesTitulo(); }
    else if (op.accion === "nueva") {
      if (hayPartida() && !titulo.confirmar) { titulo.confirmar = true; op.texto = "¿BORRAR LA GUARDADA? OTRA VEZ"; return; }
      borrarPartida();
      empezar(nuevaPartida());
    } else if (op.accion === "album") { fase = "album"; albumUI.sel = 0; albumUI.volver = "titulo"; }
    else if (op.accion === "controles") { fase = "controles"; controlesVolver = "titulo"; }
    else if (op.accion === "sonido") { NZ.audio.alternar(); opcionesTitulo(); botonSonido(); if (NZ.audio.activado) NZ.audio.musica("titulo"); }
  }
  function pasoAlbum(E) {
    albumUI.reloj++;
    if (E.nuevo.cancelar || E.nuevo.pausa) { fase = albumUI.volver; NZ.sonido("menu"); return; }
    if (E.nuevo.mapa) { albumUI.pestana = (albumUI.pestana + 1) % 3; NZ.sonido("menu"); }
    if (albumUI.pestana === 0) {
      const n = NZ.OBJETOS.length;
      if (E.menuX) albumUI.sel = (albumUI.sel + E.menuX + n) % n;
      if (E.menuY) albumUI.sel = NZ.lim(albumUI.sel + E.menuY * 16, 0, n - 1);
      if (E.menuX || E.menuY) NZ.sonido("menu");
    } else if (E.menuX) { albumUI.pestana = (albumUI.pestana + E.menuX + 3) % 3; }
  }
  function opcionesPausa() {
    const v = NZ.audio.volumen;
    pausa.opciones = [
      { texto: "SEGUIR", accion: "seguir" },
      { texto: "MÚSICA  " + "|".repeat(Math.round(v.musica * 10)).padEnd(10, "."), accion: "musica" },
      { texto: "EFECTOS " + "|".repeat(Math.round(v.efectos * 10)).padEnd(10, "."), accion: "efectos" },
      { texto: "SONIDO: " + (NZ.audio.activado ? "SÍ" : "NO"), accion: "sonido" },
      { texto: "CONTROLES", accion: "controles" },
      { texto: "ÁLBUM", accion: "album" },
      { texto: "GUARDAR Y SALIR", accion: "salir" }
    ];
  }
  function abrirPausa() {
    if (fase !== "juego") return;
    fase = "pausa"; pausa.sel = 0; pausa.enObjetos = false;
    opcionesPausa();
    NZ.sonido("pausa");
    NZ.soltarTodo();
  }
  function pasoPausa(E) {
    const lista = NZ.objetosDe(run);
    if (E.nuevo.pausa || (E.nuevo.cancelar && !pausa.enObjetos)) { fase = "juego"; NZ.sonido("pausa"); return; }
    if (pausa.enObjetos) {
      if (E.nuevo.cancelar || (E.menuX < 0 && pausa.objeto % 9 === 0)) { pausa.enObjetos = false; NZ.sonido("menu"); return; }
      if (E.menuX) pausa.objeto = NZ.lim(pausa.objeto + E.menuX, 0, lista.length - 1);
      if (E.menuY) pausa.objeto = NZ.lim(pausa.objeto + E.menuY * 9, 0, lista.length - 1);
      if (E.menuX || E.menuY) NZ.sonido("menu");
      return;
    }
    const op = pausa.opciones[pausa.sel];
    if (E.menuY) { pausa.sel = (pausa.sel + E.menuY + pausa.opciones.length) % pausa.opciones.length; NZ.sonido("menu"); }
    if (E.menuX && (op.accion === "musica" || op.accion === "efectos")) {
      const v = NZ.audio.volumen;
      if (op.accion === "musica") v.musica = NZ.lim(Math.round((v.musica + E.menuX * 0.1) * 10) / 10, 0, 1); else v.efectos = NZ.lim(Math.round((v.efectos + E.menuX * 0.1) * 10) / 10, 0, 1);
      NZ.audio.volumenes(v.musica, v.efectos);
      album.volumen = { musica: v.musica, efectos: v.efectos }; albumSucio = true;
      opcionesPausa(); NZ.sonido("menu");
      return;
    }
    if (E.menuX > 0 && lista.length) { pausa.enObjetos = true; pausa.objeto = 0; NZ.sonido("menu"); return; }
    if (!E.nuevo.aceptar) return;
    NZ.sonido("elegir");
    if (op.accion === "seguir") fase = "juego";
    else if (op.accion === "sonido") { NZ.audio.alternar(); botonSonido(); opcionesPausa(); if (NZ.audio.activado && M) NZ.audio.musica(musicaDe(M)); }
    else if (op.accion === "controles") { fase = "controles"; controlesVolver = "pausa"; }
    else if (op.accion === "album") { fase = "album"; albumUI.volver = "pausa"; albumUI.sel = 0; }
    else if (op.accion === "salir") { guardarPartida(); guardarAlbum(); irTitulo(); }
  }

  function pasoJuego(E) {
    if (transicion) { if (++transicion.t >= transicion.dur) transicion = null; return; }
    if (M.presenta > 0) { M.presenta--; if (E.nuevo.aceptar && M.presenta < 70) M.presenta = 0; return; }
    if (E.nuevo.pausa) return abrirPausa();
    mapaAbierto = !!E.boton.mapa;
    run.tiempo++;
    // los avisos duran lo mismo en cualquier pantalla (se cuentan en pasos, no en cuadros dibujados)
    if (run.anuncio && ++run.anuncio.t > 260) run.anuncio = null;
    if (run.bannerPiso && ++run.bannerPiso.t > 200) run.bannerPiso = null;
    NZ.pasoMundo(M);
    NZ.camara(M);
    pasoSala(M);
    if (albumSucio && reloj % 300 === 0) guardarAlbum();
  }
  function pasoSala(M) {
    const J = run.J;
    if (M.escotilla && !M.escotilla.abierta && ++M.escotilla.t > 40 && Math.hypot(J.x - M.escotilla.x, J.y - M.escotilla.y) > 34) { M.escotilla.abierta = true; NZ.sonido("abrir"); }
    if (M.pinchoPirata > 0 && --M.pinchoPirata === 0) { J.inv = 0; NZ.danarJugador(M, 1, { x: J.x, y: J.y - 30, nombre: NZ.tx("pirata.puerta", "LA PUERTA PIRATA") }); }
    // la puerta del arcade solo se abre con la vida llena
    const enCombate = M.s.puertas.some(p => p.cerrada);
    for (const p of M.s.puertas) {
      if (p.tipo !== "arcade" || M.s.sala.tipo === "arcade" || enCombate) continue;
      const llena = J.rojo >= J.cont;
      p.abierta = llena;
      if (!llena && Math.hypot(J.x - (p.tx * T + 16), J.y - (p.ty * T + 16)) < 40 && !(M.avisoArcade > 0)) { M.avisoArcade = 120; NZ.texto3d(M, NZ.tx("arcade.aviso", "VUELVE CON LA VIDA LLENA"), J.x, J.y - 36, "#ffe14a"); }
    }
    if (M.avisoArcade > 0) M.avisoArcade--;
    if (run.tiene("tinnitus") && M.reloj % 180 === 90) {
      for (const e of M.enemigos) if (!e.muerto && Math.hypot(e.x - J.x, e.y - J.y) < 64) NZ.danarEnemigo(M, e, J.dano * 0.8, J);
      NZ.zona(M, "onda", J.x, J.y, 64, 30, {});
    }
    // al morir el jefe: se van sus ayudantes y sus balas, y vuelve la música del piso
    if (M.jefe && M.jefe.muerto && !M.jefeHecho) {
      M.jefeHecho = true;
      for (const e of M.enemigos) if (!e.muerto) NZ.matarEnemigo(M, e);
      M.balas = []; M.baldosas = []; M.marcas = []; M.carril = null;
      NZ.temblor(M, 6, 30);
      NZ.audio.musica(run.prof >= NZ.PISOS.length ? null : NZ.PISOS[run.prof - 1].musica);
      decir("Venciste a " + M.jefe.nombre);
    } else if (M.jefe && !M.jefe.muerto) NZ.audio.intensidad(M.jefe.fase >= 3 ? 2 : 1);
    if (M.oleadas && M.oleadas.quedan === 0 && run.estadoSala(M.id).limpia && !M.arcadeHecho) { M.arcadeHecho = true; NZ.audio.musica(NZ.PISOS[run.prof - 1].musica); }
    if (M.victoria > 0 && --M.victoria === 0) return terminar(true);
    if (M.muerte) {
      M.muerte.t++;
      if (M.muerte.t === 1) { borrarPartida(); NZ.audio.musica(null); NZ.audio.jingle("muerte"); NZ.particulas(M, J.x, J.y - 10, "#f1f0e9", 30, 3); }
      if (M.muerte.t > 80) terminar(false, M.muerte.fuente);
      return;
    }
    if (M.teleporte) { const t = M.teleporte; M.teleporte = null; return irA({ hacia: t.hacia, lado: null, tipo: "tele" }); }
    if (M.bajar) { M.bajar = false; return bajarPiso(); }
    if (M.salida) { const p = M.salida; M.salida = null; return irA(p); }
  }

  // ---- dibujar ---------------------------------------------------------------------------------
  function dibujar() {
    ctx.imageSmoothingEnabled = false;
    if (fase === "titulo") { NZ.dibujarTitulo(ctx, titulo); if (titulo.confirmar) NZ.texto(ctx, "SE BORRA LA PARTIDA GUARDADA", VW / 2, 290, { alinear: "centro", color: NZ.COL.rojo }); return; }
    if (fase === "album") return NZ.dibujarAlbum(ctx, albumUI, album);
    if (fase === "controles") return NZ.dibujarControles(ctx, { reloj });
    if (!M) return;
    ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, VW, VH);
    if (transicion && transicion.captura) {
      const k = transicion.t / transicion.dur, e = k * k * (3 - 2 * k);
      ctx.drawImage(transicion.captura, Math.round(-transicion.dx * e * VW), Math.round(-transicion.dy * e * VH));
      NZ.dibujarMundo(ctx, M, Math.round(transicion.dx * (1 - e) * VW), Math.round(transicion.dy * (1 - e) * VH));
    } else NZ.dibujarMundo(ctx, M);
    if (transicion && transicion.fundido) { ctx.fillStyle = `rgba(5,5,5,${1 - transicion.t / transicion.dur})`; ctx.fillRect(0, 0, VW, VH); }
    NZ.dibujarHUD(ctx, M);
    if (M.presenta > 0) NZ.dibujarPresentacion(ctx, M, (NZ.quieto() ? 60 : 100) - M.presenta);
    if (mapaAbierto && fase === "juego") NZ.dibujarMapaGrande(ctx, M);
    if (fase === "pausa") NZ.dibujarPausa(ctx, M, pausa);
    if (fase === "final") NZ.dibujarFinal(ctx, M, final);
  }

  // ---- bucle -----------------------------------------------------------------------------------
  let acumulado = 0, antes = 0, cuadro = 0;
  function bucle(ahora) {
    cuadro = requestAnimationFrame(bucle);
    if (!antes) antes = ahora;
    acumulado += Math.min(250, ahora - antes);
    antes = ahora;
    let pasos = 0;
    while (acumulado >= 1000 / 60 && pasos < 5) { paso(); acumulado -= 1000 / 60; pasos++; }
    if (pasos) dibujar();
  }

  // ---- la ventana --------------------------------------------------------------------------------
  let ventana = null, botonSonidoEl = null;
  function botonSonido() { if (botonSonidoEl) botonSonidoEl.textContent = NZ.audio.activado ? "Sonido: sí" : "Sonido: no"; }
  async function abrir(opciones = {}) {
    if (ventana) return;
    const pagina = !!opciones.pagina;
    const tactil = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    NZ.entrada.usandoTactil = tactil;
    const nodo = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };
    ventana = nodo("div", "ventana sin-senal noisac" + (pagina ? " en-pagina" : ""));
    ventana.setAttribute("role", "dialog");
    ventana.setAttribute("aria-label", "NOISAAC");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "noisaac.exe"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    aviso = nodo("p", "noisac-aviso", tactil ? "Palanca izquierda: moverse. Palanca derecha: disparar." : "WASD: moverse · flechas: disparar · E: bomba · espacio: objeto · Q: sticker · Esc: pausa · M: mapa");
    aviso.setAttribute("aria-live", "polite");
    lienzo = nodo("canvas");
    lienzo.width = VW; lienzo.height = VH;
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "NOISAAC, el juego");
    const pie = nodo("div", "sin-senal-pie");
    pie.append(nodo("span", "", "NOISAAC 15.2"));
    const botones = nodo("span", "noisac-botones");
    botonSonidoEl = nodo("button", "boton-sistema");
    botonSonidoEl.type = "button";
    botonSonido();
    botonSonidoEl.addEventListener("click", () => { NZ.audio.alternar(); botonSonido(); if (fase === "titulo") opcionesTitulo(); if (NZ.audio.activado) NZ.audio.musica(M ? musicaDe(M) : "titulo"); lienzo.focus(); });
    const volver = nodo("a", "boton-sistema", "Volver al sitio");
    volver.href = "./";
    volver.addEventListener("click", () => guardarPartida());
    botones.append(botonSonidoEl, volver);
    pie.append(botones);
    cuerpo.append(aviso, lienzo);
    if (tactil) cuerpo.append(mandos());
    cuerpo.append(pie);
    ventana.append(barra, cuerpo);
    document.body.append(ventana);
    ctx = lienzo.getContext("2d");
    function ajustar() {
      if (!pagina) return;
      lienzo.style.width = "";
      const estilo = getComputedStyle(cuerpo);
      const ancho = cuerpo.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight) - 2;
      const otros = [...cuerpo.children].filter(c => c !== lienzo);
      const separacion = parseFloat(estilo.rowGap) || 0;
      const alto = innerHeight - barra.offsetHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom) - otros.reduce((s, c) => s + c.offsetHeight, 0) - separacion * otros.length - 2;
      const maximo = Math.max(272, Math.min(ancho, alto * VW / VH));
      const dpr = devicePixelRatio || 1, exacta = maximo * dpr / VW, entera = Math.floor(exacta);
      lienzo.style.width = (entera >= 1 && (exacta - entera) / exacta <= 0.12 ? entera * VW / dpr : maximo) + "px";
      ventana.style.setProperty("--ancho-lienzo", lienzo.offsetWidth + "px");
    }
    ajustar();
    addEventListener("resize", ajustar);
    NZ.escucharTeclado(document, () => !!ventana);
    // el navegador deja sonar solo después de un gesto
    const gesto = () => NZ.audio.desbloquear();
    addEventListener("keydown", gesto);
    addEventListener("pointerdown", gesto);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { abrirPausa(); NZ.soltarTodo(); } });
    addEventListener("pagehide", () => { if (fase === "juego" || fase === "pausa") guardarPartida(); if (albumSucio) guardarAlbum(); });
    if (tactil) lienzo.addEventListener("pointerdown", () => { if (fase !== "juego") { NZ.entrada.tactil.botones.add("aceptar"); setTimeout(() => NZ.entrada.tactil.botones.delete("aceptar"), 120); } });
    NZ.audio.volumenes(album.volumen.musica, album.volumen.efectos);
    try { await NZ.cargarAtlas("assets/noisaac/atlas.webp?v=" + (document.documentElement.dataset.version || "0")); } catch { decir("No se pudo cargar el dibujo del juego. Prueba recargar la página."); }
    irTitulo();
    lienzo.focus();
    cuadro = requestAnimationFrame(bucle);
    // para probar desde la consola o con un bot: noisaac?prueba
    if (opciones.prueba) window.BM_NOISAC.prueba = { estado: () => ({ fase, run, M, transicion }), empezar: () => empezar(nuevaPartida()), paso, dibujar, irA, bajarPiso, album, detener: () => cancelAnimationFrame(cuadro) };
  }
  // controles de pantalla táctil: dos palancas y cuatro botones
  function mandos() {
    const nodo = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };
    const caja = nodo("div", "noisac-mandos");
    const palanca = (clase, campo) => {
      const p = nodo("div", "noisac-palanca " + clase), perilla = nodo("span", "noisac-perilla");
      p.append(perilla);
      let id = null;
      const mover = ev => {
        const r = p.getBoundingClientRect(), rx = r.width / 2;
        let x = (ev.clientX - r.left - rx) / rx, y = (ev.clientY - r.top - rx) / rx;
        const d = Math.hypot(x, y);
        if (d > 1) { x /= d; y /= d; }
        NZ.entrada.tactil[campo] = { x, y };
        perilla.style.transform = `translate(${x * rx * 0.45}px, ${y * rx * 0.45}px)`;
      };
      const soltar = () => { id = null; NZ.entrada.tactil[campo] = null; perilla.style.transform = ""; };
      p.addEventListener("pointerdown", ev => { id = ev.pointerId; p.setPointerCapture(id); mover(ev); ev.preventDefault(); });
      p.addEventListener("pointermove", ev => { if (ev.pointerId === id) mover(ev); });
      p.addEventListener("pointerup", soltar); p.addEventListener("pointercancel", soltar);
      return p;
    };
    const centro = nodo("div", "noisac-centro");
    for (const [nombre, etiqueta, texto] of [["bomba", "Bomba", "BOMBA"], ["activo", "Objeto activo", "OBJETO"], ["sticker", "Sticker", "STICKER"], ["pausa", "Pausa", "II"]]) {
      const b = nodo("button", "noisac-boton" + (texto.length > 2 ? " palabra" : ""), texto);
      b.type = "button";
      b.setAttribute("aria-label", etiqueta);
      b.addEventListener("pointerdown", ev => { NZ.entrada.tactil.botones.add(nombre); ev.preventDefault(); });
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(t, () => NZ.entrada.tactil.botones.delete(nombre));
      centro.append(b);
    }
    caja.append(palanca("mover", "mover"), centro, palanca("disparo", "disparar"));
    return caja;
  }
  window.BM_NOISAC = { abrir, abierto: () => !!ventana };
  document.dispatchEvent(new CustomEvent("bm:noisac-listo"));
})();
