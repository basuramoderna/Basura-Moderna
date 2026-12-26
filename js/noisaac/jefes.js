// NOISAAC (15.2) · jefes: 15 jefes con 2 o 3 fases. Cada ataque se anuncia (NZ.avisar, 0,5–0,8 s) y cada
// fase agrega o combina ataques. Al cambiar de fase, un segundo invulnerable con su animación (sin destellos).
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T;
  const R = () => NZ.R;

  const angJ = (M, e) => Math.atan2(M.run.J.y - e.y, M.run.J.x - e.x);
  const distJ = (M, e) => Math.hypot(M.run.J.x - e.x, M.run.J.y - e.y);
  const centro = M => ({ x: M.s.W * T / 2, y: M.s.H * T / 2 });
  const bala = (M, e, a, o) => NZ.bala(M, e.x, e.y - (o && o.alto || 8), a, o);
  function abanico(M, e, n, abertura, o = {}) { const a0 = o.ang ?? angJ(M, e); for (let i = 0; i < n; i++) bala(M, e, a0 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * abertura), o); }
  function libreCerca(M, x, y, r) {
    for (let k = 0; k < 40; k++) {
      const px = NZ.lim(x + R().entre(-80, 80), 2 * T, (M.s.W - 2) * T), py = NZ.lim(y + R().entre(-60, 60), 2 * T, (M.s.H - 2) * T);
      if (!NZ.choca(M, px, py, r)) return { x: px, y: py };
    }
    return centro(M);
  }

  NZ.crearJefe = (M, id) => {
    const d = NZ.JEFES[id];
    const c = centro(M);
    const e = NZ.crearEnemigo(M, "raton", c.x, c.y - 40, {
      jefe: true, tipo: id, idJefe: id, nombre: NZ.nombreJefe(id), r: d.r || 18, vida: d.vida, vidaMax: d.vida, vel: 1, fase: 1,
      def: { conducta: "jefe", vida: d.vida }, pesado: true, danoToque: 1, estado: "entra", cuentaEstado: 60, t: 0, alMorir: null
    });
    e.umbrales = [0.6, 0.25];
    (CREAR[id] || (() => {}))(M, e);
    M.jefe = e;
    return e;
  };

  NZ.pasoJefe = (M, e) => {
    if (e.estado === "entra") { if (--e.cuentaEstado <= 0) e.estado = "pelea"; return; }
    // fases según la vida que le queda
    const frac = e.vida / e.vidaMax;
    const fase = frac > e.umbrales[0] ? 1 : frac > e.umbrales[1] ? 2 : 3;
    if (fase > e.fase) {
      e.fase = fase; e.transicion = 60; e.invulnerable = true;
      NZ.temblor(M, 4, 30); NZ.sonido("fase");
      NZ.particulas(M, e.x, e.y - 10, "#ff3a5a", 24, 3);
      (ALFASE[e.idJefe] || (() => {}))(M, e, fase);
    }
    if (e.transicion > 0) { if (--e.transicion <= 0) e.invulnerable = !!e.siempreInvulnerable; return; }
    (PASO[e.idJefe] || (() => {}))(M, e);
  };

  const CREAR = {
    humedad(M, e) {
      e.invisible = true; e.intangible = true; e.contacto = false; e.invulnerable = true; e.r = 0;
      const W = M.s.W * T, H = M.s.H * T;
      const puntos = [[W * 0.28, T + 14], [W * 0.72, T + 14], [T + 14, H * 0.5], [W - T - 14, H * 0.5], [W * 0.3, H - T - 14], [W * 0.7, H - T - 14]];
      e.siempreInvulnerable = true;
      e.nucleos = puntos.map(([x, y], i) => {
        const n = NZ.crearEnemigo(M, "mancha", x, y, { sinCrear: true });
        n.vida = n.vidaMax = e.vidaMax / 6; n.nucleo = true; n.r = 14; n.t = i * 25; n.def = { conducta: "nucleo" }; n.jefeParte = e; n.tipo = "nucleo";
        return n;
      });
      e.umbrales = [0.5, 0.2];
    },
    micro(M, e) { e.invisible = true; e.intangible = true; e.contacto = false; e.x = -200; e.estado = "pelea"; e.paso = "espera"; e.cuentaEstado = 70; e.r = 22; e.danoToque = 2; },
    buho(M, e) {
      e.vx = 1.6; e.vy = 1.1; e.x -= 60; e.vuela = true;
      const p = NZ.crearEnemigo(M, "parlantito", centro(M).x + 40, centro(M).y, {});
      p.invulnerable = true; p.cuenta = false; p.vidaMax = p.vida = 9999; p.def = { conducta: "parlanteBuho" }; e.parlante = p; p.dueno = e;
      e.alMorirFn = () => { p.muerto = true; NZ.efecto(M, "humo", p.x, p.y - 8, 4, { escala: 2 }); };
    },
    lardih(M, e) { e.cola = []; e.largo = 10; e.dir = 0; e.x = 3 * T; e.y = centro(M).y; e.r = 12; },
    gaviotaplata(M, e) { e.vuela = true; },
    hada(M, e) { e.vuela = true; e.espectral = true; },
    supertoner(M, e) { const esq = esquinas(M); const p = R().elige(esq); e.x = p.x; e.y = p.y; e.r = 22; },
    itamovil(M, e) { nuevaRecta(M, e); e.estado = "pelea"; e.paso = "anda"; e.choques = 0; },
    portero(M, e) { e.escudo = true; e.escudoAng = Math.PI / 2; e.y = T * 3; },
    djtoloza(M, e) { e.vx = 1.2; e.vy = 0.9; e.vuela = true; },
    popupgigante(M, e) { e.vuela = true; e.r = 30; e.crias = []; },
    daemon(M, e) { e.vuela = true; e.espectral = true; e.r = 24; e.umbrales = [0.66, 0.33]; e.crias = []; },
    chupacable(M, e) { e.paso = "abajo"; e.cuentaEstado = 50; e.invisible = true; e.intangible = true; e.contacto = false; }
  };
  const esquinas = M => [[3, 3], [M.s.W - 4, 3], [3, M.s.H - 4], [M.s.W - 4, M.s.H - 4]].map(([x, y]) => ({ x: x * T + 16, y: y * T + 16 }));
  function nuevaRecta(M, e) {
    const a = (R().i(0, 3) * 2 + 1) * Math.PI / 4;
    e.rumbo = a;
    NZ.avisar(e, 30, () => { e.vx = Math.cos(a) * 3.2 * (1 + 0.25 * (e.fase - 1)); e.vy = Math.sin(a) * 3.2 * (1 + 0.25 * (e.fase - 1)); e.paso = "anda"; }, { linea: a });
  }

  const ALFASE = {
    bolsamadre: (M, e, f) => { for (let k = 0; k < f; k++) NZ.crearEnemigo(M, "mosca", e.x, e.y); },
    reyrata: (M, e, f) => { if (f === 2) e.coronas = [0, Math.PI]; if (f === 3) e.coronas = [0, Math.PI * 2 / 3, Math.PI * 4 / 3]; },
    gaviotaplata: (M, e, f) => { for (let k = 0; k < f - 1; k++) NZ.crearEnemigo(M, "gaviota", e.x + k * 20, e.y); },
    portero: (M, e, f) => { if (f === 2) NZ.crearEnemigo(M, "guardia", e.x + 60, e.y); },
    popupgigante: (M, e, f) => { for (let k = 0; k < 2; k++) NZ.crearEnemigo(M, "popup", e.x, e.y); },
    daemon: (M, e, f) => {
      M.balas = [];
      if (f === 3) {  // el doble negativo de Noise
        const J = M.run.J;
        const d = NZ.crearEnemigo(M, "cursor", M.s.W * T - J.x, M.s.H * T - J.y, {});
        Object.assign(d, { tipo: "doble", nombre: "???", vida: 160, vidaMax: 160, r: 9, vuela: false, def: { conducta: "doble" }, doble: true });
      }
    }
  };

  // ---- conductas de los jefes ------------------------------------------------------------------
  const PASO = {
    bolsamadre(M, e) {
      if (e.paso === "aire") {
        e.x += e.vx; e.y += e.vy; e.alto = Math.sin((1 - e.cuentaEstado / 40) * Math.PI) * 40;
        if (--e.cuentaEstado <= 0) {
          e.paso = null; e.alto = 0; e.intangible = false; e.contacto = true;
          NZ.anillo(M, e.x, e.y - 6, e.fase === 3 ? 12 : 8, { vel: 2.1, desfase: R().f() });
          NZ.temblor(M, 4, 12); NZ.sonido("caida");
          if (M.enemigos.filter(x => x.tipo === "mosca").length < 4) NZ.crearEnemigo(M, "mosca", e.x, e.y);
          if (e.fase >= 2 && R().sale(0.5)) {
            const a = angJ(M, e);
            NZ.avisar(e, 30, () => { e.paso = "rueda"; e.cuentaEstado = 60; e.vx = Math.cos(a) * 4.5; e.vy = Math.sin(a) * 4.5; }, { linea: a });
          }
        }
        return;
      }
      if (e.paso === "rueda") {
        const [cx, cy] = NZ.mover(M, e, e.vx, e.vy);
        if (cx || cy || --e.cuentaEstado <= 0) { e.paso = null; NZ.temblor(M, 3, 8); NZ.anillo(M, e.x, e.y - 6, 6, { vel: 1.8, tam: 12 }); if (M.enemigos.filter(x => x.tipo === "bolson").length < 2) NZ.crearEnemigo(M, "bolson", e.x, e.y); }
        return;
      }
      if (e.t % (e.fase === 3 ? 70 : 100) === 0) {
        const J = M.run.J, meta = libreCerca(M, J.x, J.y, e.r);
        NZ.avisar(e, 30, () => { e.paso = "aire"; e.cuentaEstado = 40; e.vx = (meta.x - e.x) / 40; e.vy = (meta.y - e.y) / 40; e.intangible = true; e.contacto = false; M.marcas.push({ x: meta.x, y: meta.y, t: 40, grande: true }); });
      }
    },
    reyrata(M, e) {
      if (e.coronas) {  // coronas que giran alrededor y dañan
        e.giro = (e.giro || 0) + 0.04;
        e.coronasPos = e.coronas.map(a => ({ x: e.x + Math.cos(a + e.giro) * 46, y: e.y - 6 + Math.sin(a + e.giro) * 46 }));
        const J = M.run.J;
        for (const c of e.coronasPos) if (Math.hypot(c.x - J.x, c.y - J.y) < 14) NZ.danarJugador(M, 1, e);
      }
      if (e.paso === "embiste") { const [cx, cy] = NZ.mover(M, e, e.vx, e.vy); if (cx || cy || --e.cuentaEstado <= 0) e.paso = null; return; }
      NZ.hacia(M, e, M.run.J.x, M.run.J.y, 0.55 + 0.15 * e.fase);
      if (e.t % 170 === 0) NZ.avisar(e, 36, () => { const n = M.enemigos.filter(x => x.tipo === "raton").length; for (let k = 0; k < Math.min(3, 6 - n); k++) NZ.crearEnemigo(M, "raton", e.x + R().entre(-30, 30), e.y + R().entre(-20, 20)); NZ.sonido("chillido"); });
      if (e.t % 120 === 60) {  // lanza la corona como bumerán
        const a = angJ(M, e);
        NZ.avisar(e, 28, () => {
          const b = NZ.bala(M, e.x, e.y - 10, a, { vel: 3.4, tam: 16, color: "naranja", vida: 120, acel: -0.025 });
          NZ.esperar(M, 50, () => { if (!b.muerta) { const aa = Math.atan2(e.y - b.y, e.x - b.x); b.vx = Math.cos(aa) * 3; b.vy = Math.sin(aa) * 3; b.acel = 0; } });
        });
      }
      if (e.fase >= 2 && e.t % 200 === 100) { const a = angJ(M, e); NZ.avisar(e, 26, () => { e.paso = "embiste"; e.cuentaEstado = 26; e.vx = Math.cos(a) * 4; e.vy = Math.sin(a) * 4; }, { linea: a }); }
      if (e.fase === 3 && e.t % 8 === 0) bala(M, e, e.t * 0.13, { vel: 1.6, tam: 8, color: "morada" });
    },
    humedad(M, e) {
      e.nucleos = e.nucleos.filter(n => !n.muerto);
      e.vida = e.nucleos.reduce((s, n) => s + Math.max(0, n.vida), 0);
      if (!e.nucleos.length) { e.invulnerable = false; NZ.matarEnemigo(M, e); return; }
      // goteras: marcas en el suelo que caen
      if (e.t % (e.fase === 1 ? 90 : 50) === 0) {
        const J = M.run.J;
        const x = J.x + R().entre(-50, 50), y = J.y + R().entre(-40, 40);
        M.marcas.push({ x, y, t: 50, gota: true });
        NZ.esperar(M, 50, () => { NZ.zona(M, "charco-verde", x, y, 20, 260, { daJugador: 1 }); NZ.sonido("gota"); if (Math.hypot(M.run.J.x - x, M.run.J.y - y) < 18) NZ.danarJugador(M, 1, { x, y, nombre: "gotera" }); });
      }
    },
    chupacable(M, e) {
      const J = M.run.J;
      e.cuentaEstado--;
      if (e.paso === "abajo") {
        NZ.hacia(M, e, J.x, J.y, 1.6 + 0.3 * e.fase);
        if (e.cuentaEstado <= 0) { e.paso = "asoma"; e.cuentaEstado = 36; e.montecito = true; }
      } else if (e.paso === "asoma") {
        if (e.cuentaEstado <= 0) {
          e.paso = "arriba"; e.cuentaEstado = 90; e.invisible = false; e.intangible = false; e.contacto = true; e.montecito = false;
          NZ.anillo(M, e.x, e.y - 8, 10, { vel: 2.2, desfase: R().f(), color: "morada" });
          NZ.temblor(M, 4, 14); NZ.sonido("tierra");
          if (e.fase >= 2) for (const a of [-0.5, 0, 0.5]) for (let k = 0; k < 5; k++) NZ.esperar(M, k * 4, () => bala(M, e, angJ(M, e) + a, { vel: 3, tam: 8, color: "cian" }));
          if (e.fase === 3 && M.enemigos.filter(x => x.tipo === "chupacablito").length < 2) NZ.crearEnemigo(M, "chupacablito", e.x, e.y);
        }
      } else if (e.cuentaEstado <= 0) { e.paso = "abajo"; e.cuentaEstado = e.fase === 3 ? 50 : 80; e.invisible = true; e.intangible = true; e.contacto = false; }
    },
    gaviotaplata(M, e) {
      if (e.paso === "picada") { NZ.mover(M, e, e.vx, e.vy, true); if (--e.cuentaEstado <= 0) { e.paso = null; e.picadas--; if (e.picadas > 0) picar(M, e); } return; }
      const J = M.run.J, a = Math.atan2(J.y - e.y, J.x - e.x) + Math.PI / 2;
      NZ.mover(M, e, Math.cos(a) * 1.5 + (J.x - e.x) * 0.003, Math.sin(a) * 1.5 + (J.y - e.y) * 0.003, true);
      if (e.t % 150 === 0) { e.picadas = e.fase === 1 ? 2 : 3; picar(M, e); }
      if (e.t % 150 === 75) NZ.avisar(e, 26, () => { abanico(M, e, e.fase === 3 ? 9 : 5, e.fase === 3 ? Math.PI * 1.6 : 0.9, { vel: 2.4, tam: 10, color: "cian" }); NZ.sonido("graznido"); }, { mueve: true });
    },
    micro(M, e) {
      const W = M.s.W * T, H = M.s.H * T;
      if (e.paso === "espera") {
        if (--e.cuentaEstado <= 0) {
          const carriles = [H * 0.32, H * 0.5, H * 0.68];
          e.carril = R().elige(carriles); e.lado = R().sale(0.5) ? 1 : -1;
          e.paso = "bocina"; e.cuentaEstado = 56 - 8 * (e.fase - 1);
          M.carril = { y: e.carril, t: e.cuentaEstado };
          NZ.sonido("bocina");
        }
      } else if (e.paso === "bocina") {
        if (--e.cuentaEstado <= 0) { e.paso = "cruza"; e.x = e.lado > 0 ? -60 : W + 60; e.y = e.carril; e.invisible = false; e.intangible = false; e.contacto = true; M.carril = null; }
      } else if (e.paso === "cruza") {
        e.x += e.lado * (6 + e.fase);
        const parada = e.lado > 0 ? W * 0.72 : W * 0.28;
        if ((e.lado > 0 && e.x > parada) || (e.lado < 0 && e.x < parada)) { e.paso = "parada"; e.cuentaEstado = 120;
          for (let k = 0; k < (e.fase >= 2 ? 2 : 1); k++) NZ.crearEnemigo(M, R().elige(["borracho", "quiltro", "raton"]), e.x - e.lado * 20, e.y + 30);
          NZ.sonido("frenazo");
        }
      } else if (e.paso === "parada") {
        if (e.fase >= 2 && e.t % 20 === 0) NZ.zona(M, "humo", e.x - e.lado * 40, e.y, 22, 120, { daJugador: 1 });
        if (e.t % 40 === 0) abanico(M, e, 3, 0.7, { vel: 2.2, color: "naranja" });
        if (--e.cuentaEstado <= 0) e.paso = "sale";
      } else if (e.paso === "sale") {
        e.x += e.lado * 7;
        if (e.x < -80 || e.x > W + 80) { e.paso = "espera"; e.cuentaEstado = e.fase === 3 ? 30 : 60; e.invisible = true; e.intangible = true; e.contacto = false; }
      }
    },
    buho(M, e) {
      const [cx, cy] = NZ.mover(M, e, e.vx * (1 + 0.2 * e.fase), e.vy * (1 + 0.2 * e.fase), true);
      if (cx) e.vx = -e.vx; if (cy) e.vy = -e.vy;
      if (e.t % 110 === 0) NZ.avisar(e, 28, () => abanico(M, e, 3, 0.45, { vel: 2.6, color: "morada" }), { mueve: true });
      if (e.fase === 3 && e.t % 6 === 0) bala(M, e, e.t * 0.2, { vel: 1.5, tam: 8, color: "cian" });
      const p = e.parlante;
      if (p && !p.muerto) {
        if (e.fase >= 2) { const c = centro(M); p.x += (c.x - p.x) * 0.02; p.y += (c.y - p.y) * 0.02; }
        if (p.t % (e.fase === 1 ? 150 : 90) === 0) NZ.avisar(p, 36, () => { NZ.anillo(M, p.x, p.y - 6, 12, { vel: 1.6, desfase: p.t * 0.07, color: "morada" }); NZ.sonido("bajo"); });
      }
    },
    lardih(M, e) {
      const J = M.run.J, v = 1.6 + 0.4 * e.fase;
      if (e.t % 34 === 0) {
        const dx = J.x - e.x, dy = J.y - e.y;
        e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : Math.PI) : (dy > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (R().sale(0.25)) e.dir += Math.PI / 2;
      }
      const [cx, cy] = NZ.mover(M, e, Math.cos(e.dir) * v, Math.sin(e.dir) * v);
      if (cx || cy) e.dir += Math.PI / 2;
      e.cola.unshift({ x: e.x, y: e.y });
      const largo = e.largo + Math.floor(e.t / 400);
      while (e.cola.length > largo * 10) e.cola.pop();
      for (let k = 12; k < e.cola.length; k += 10) {
        const s = e.cola[k];
        if (Math.hypot(s.x - J.x, s.y - J.y) < 10 + J.r) NZ.danarJugador(M, 1, e);
        if (e.fase >= 2 && e.t % 90 === 0 && k % 30 === 12) NZ.bala(M, s.x, s.y, Math.atan2(J.y - s.y, J.x - s.x), { vel: 2.2, tam: 8, color: "verde" });
      }
      if (e.fase === 3 && e.t % 120 === 0 && e.cola.length) { const s = e.cola[e.cola.length - 1]; NZ.ponerBomba(M, s.x, s.y, { t: 60, dueno: "jefe" }); }
    },
    supertoner(M, e) {
      if (e.paso === "salta") {
        e.x += e.vx; e.y += e.vy; e.alto = Math.sin((1 - e.cuentaEstado / 44) * Math.PI) * 50;
        if (--e.cuentaEstado <= 0) { e.paso = null; e.alto = 0; e.intangible = false; NZ.temblor(M, 4, 12); if (e.fase === 3) NZ.anillo(M, e.x, e.y, 14, { vel: 1.9, color: "morada" }); }
        return;
      }
      // imprime hojas: filas de balas que barren
      if (e.t % 90 === 0) NZ.avisar(e, 34, () => {
        const a0 = angJ(M, e);
        for (let k = 0; k < 6; k++) NZ.esperar(M, k * 5, () => abanico(M, e, 4, 1.0, { vel: 2.4, tam: 8, color: "cian", ang: a0 }));
        NZ.sonido("impresora");
      });
      if (e.t % 140 === 70) { const J = M.run.J; NZ.zona(M, "toner", J.x + R().entre(-30, 30), J.y + R().entre(-30, 30), 26, 240, { daJugador: 1 }); }
      if (e.t % 300 === 299) {
        const esq = esquinas(M).filter(p => Math.hypot(p.x - e.x, p.y - e.y) > 40);
        const p = R().elige(esq);
        NZ.avisar(e, 30, () => { e.paso = "salta"; e.cuentaEstado = 44; e.vx = (p.x - e.x) / 44; e.vy = (p.y - e.y) / 44; e.intangible = true; M.marcas.push({ x: p.x, y: p.y, t: 44, grande: true }); });
      }
      if (e.fase >= 2 && e.t % 260 === 130 && M.enemigos.filter(x => x.tipo === "grafitero").length < 2) NZ.crearEnemigo(M, "grafitero", e.x, e.y + 30);
    },
    itamovil(M, e) {
      if (e.paso === "choque") { if (--e.cuentaEstado <= 0) nuevaRecta(M, e); return; }
      if (e.paso !== "anda") return;
      const [cx, cy] = NZ.mover(M, e, e.vx, e.vy);
      if (e.fase >= 2 && e.t % 10 === 0) NZ.zona(M, "aceite", e.x, e.y + 6, 16, 300, { daJugador: 1 });
      if (e.fase === 3 && e.t % 14 === 0) bala(M, e, e.t * 0.3, { vel: 1.9, tam: 8, color: "naranja" });
      if (cx || cy) {
        e.paso = "choque"; e.cuentaEstado = 30; NZ.temblor(M, 5, 14); NZ.sonido("choque");
        NZ.anillo(M, e.x, e.y - 6, 8, { vel: 2, desfase: R().f(), color: "naranja" });
        if (++e.choques % 3 === 0 && e.fase >= 2) NZ.crearEnemigo(M, "ratamecanica", e.x, e.y);
      }
    },
    hada(M, e) {
      const J = M.run.J;
      e.x += Math.cos(e.t / 60) * 0.8; e.y += Math.sin(e.t / 45) * 0.6;
      if (e.t % 100 === 0) NZ.avisar(e, 26, () => abanico(M, e, e.fase === 1 ? 3 : 5, 0.6, { vel: 2.5, color: "morada" }), { mueve: true });
      if (e.t % 220 === 110) {  // desaparece y aparece cerca
        e.invisible = true; e.intangible = true;
        const p = libreCerca(M, J.x, J.y, e.r);
        NZ.esperar(M, 40, () => { e.x = p.x; e.y = p.y - 30; NZ.avisar(e, 24, () => { e.invisible = false; e.intangible = false; NZ.anillo(M, e.x, e.y - 8, e.fase === 3 ? 14 : 10, { vel: 1.9, color: "cian" }); }); });
      }
      if (e.fase >= 2 && e.t % 240 === 0 && M.enemigos.filter(x => x.tipo === "fantasma").length < 2) NZ.crearEnemigo(M, "fantasma", e.x, e.y);
      if (e.fase === 3 && e.t % 7 === 0) bala(M, e, -e.t * 0.11, { vel: 1.4, tam: 8, color: "morada" });
    },
    portero(M, e) {
      const a = angJ(M, e);
      let d = ((a - e.escudoAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      e.escudoAng += NZ.lim(d, -0.02 - 0.008 * e.fase, 0.02 + 0.008 * e.fase);
      if (e.paso === "embiste") { const [cx, cy] = NZ.mover(M, e, e.vx, e.vy); if (cx || cy || --e.cuentaEstado <= 0) { e.paso = null; if (cx || cy) NZ.temblor(M, 4, 10); } return; }
      NZ.hacia(M, e, M.run.J.x, M.run.J.y, 0.7 + 0.15 * e.fase);
      if (e.t % (e.fase === 3 ? 110 : 170) === 0) {
        const ang = angJ(M, e);
        const veces = e.fase === 3 ? 3 : 1;
        const embestir = n => NZ.avisar(e, 30, () => { e.paso = "embiste"; e.cuentaEstado = 26; e.vx = Math.cos(ang) * 4.6; e.vy = Math.sin(ang) * 4.6; e.escudoAng = ang; if (n > 1) NZ.esperar(M, 34, () => embestir(n - 1)); }, { linea: ang });
        embestir(veces);
      }
      if (e.fase >= 2 && e.t % 150 === 75) NZ.avisar(e, 30, () => { NZ.anillo(M, e.x, e.y - 4, 10, { vel: 2, desfase: R().f() }); NZ.temblor(M, 3, 8); NZ.sonido("caida"); });
    },
    djtoloza(M, e) {
      const [cx, cy] = NZ.mover(M, e, e.vx, e.vy, true);
      if (cx) e.vx = -e.vx; if (cy) e.vy = -e.vy;
      const pulso = NZ.audio ? NZ.audio.pulso() : (e.t % 30 === 0);
      if (pulso) {
        e.compas = ((e.compas || 0) + 1) % 4;
        if (e.compas === 3) NZ.anillo(M, e.x, e.y - 8, 12, { vel: 2, desfase: e.t * 0.1, color: "cian" });
        else abanico(M, e, 3, 0.5, { vel: 2.4, tam: 8, color: "morada" });
        // pista de baile: baldosas que se prenden un pulso antes de quemar
        if (e.fase >= 2 && e.compas % 2 === 0) {
          const lista = [];
          const fila = R().sale(0.5);
          const k = R().i(2, (fila ? M.s.H : M.s.W) - 3);
          for (let i = 1; i < (fila ? M.s.W : M.s.H) - 1; i++) if (R().sale(0.85)) lista.push(fila ? [i, k] : [k, i]);
          M.baldosas.push({ celdas: lista, t: 0, aviso: 30, quema: 24 });
        }
        if (e.fase === 3 && e.compas === 0) for (let k = 0; k < 8; k++) NZ.esperar(M, k * 3, () => bala(M, e, -e.t * 0.2 + k * 0.4, { vel: 1.8, tam: 8, color: "verde" }));
      }
    },
    popupgigante(M, e) {
      e.crias = e.crias.filter(c => !c.muerto);
      const J = M.run.J;
      if (e.fase >= 2) { e.x += (J.x - e.x) * 0.006 + Math.cos(e.t / 40) * 1.2; e.y += (J.y - 60 - e.y) * 0.006; e.x = NZ.lim(e.x, 70, M.s.W * T - 70); e.y = NZ.lim(e.y, 70, M.s.H * T - 70); }
      if (e.t % 100 === 0) NZ.avisar(e, 30, () => {  // anuncios en grilla
        for (let i = -2; i <= 2; i++) bala(M, e, Math.PI / 2 + i * 0.28, { vel: 2.1, tam: 12, color: "cian" });
      });
      if (e.t % 180 === 90 && e.crias.length < 3) NZ.avisar(e, 30, () => { e.crias.push(NZ.crearEnemigo(M, "popup", e.x, e.y)); NZ.sonido("ventana"); });
      if (e.fase === 3 && e.t % 50 === 0) NZ.anillo(M, e.x, e.y, 10, { vel: 1.7, desfase: e.t * 0.05, color: "morada" });
    },
    daemon(M, e) {
      const J = M.run.J;
      e.crias = e.crias.filter(c => !c.muerto);
      if (e.fase === 1) {  // ESCRITORIO
        e.x += Math.cos(e.t / 70) * 1.1; e.y += Math.sin(e.t / 55) * 0.7;
        if (e.t % 80 === 0) NZ.avisar(e, 26, () => { for (let k = 0; k < 4; k++) NZ.esperar(M, k * 6, () => abanico(M, e, 3, 0.4, { vel: 3, tam: 8, color: "roja" })); });
        if (e.t % 220 === 110 && e.crias.length < 3) NZ.avisar(e, 30, () => e.crias.push(NZ.crearEnemigo(M, "popup", J.x + R().entre(-90, 90), J.y + R().entre(-60, 60))));
        if (e.t % 260 === 200) { const p = libreCerca(M, M.s.W * T / 2, M.s.H * T / 2, e.r); e.invisible = true; e.intangible = true; NZ.esperar(M, 30, () => { e.x = p.x; e.y = p.y; e.invisible = false; e.intangible = false; }); }
      } else if (e.fase === 2) {  // TERMINAL: líneas de código que barren y miras láser
        const c = centro(M); e.x += (c.x - e.x) * 0.03; e.y += (c.y - 50 - e.y) * 0.03;
        if (e.t % 70 === 0) {
          const fila = R().sale(0.5), k = R().i(2, (fila ? M.s.H : M.s.W) - 3);
          const lista = [];
          for (let i = 1; i < (fila ? M.s.W : M.s.H) - 1; i++) lista.push(fila ? [i, k] : [k, i]);
          M.baldosas.push({ celdas: lista, t: 0, aviso: 40, quema: 20, codigo: true });
        }
        if (e.t % 120 === 60) { e.apunta = angJ(M, e); NZ.avisar(e, 40, () => { for (let k = 0; k < 7; k++) NZ.esperar(M, k * 4, () => bala(M, e, e.apunta, { vel: 4.5, tam: 8, color: "roja" })); }, { linea: e.apunta, mueve: true }); }
        if (e.t % 200 === 100 && e.crias.length < 4) for (let k = 0; k < 2; k++) e.crias.push(NZ.crearEnemigo(M, "cursor", e.x, e.y));
      } else {  // NÚCLEO
        e.x += (J.x - e.x) * 0.004 + Math.cos(e.t / 30) * 0.8; e.y += (J.y - e.y) * 0.004;
        e.giro = (e.giro || 0) + 0.03;
        if (e.t % 5 === 0) { bala(M, e, e.giro * 2, { vel: 1.7, tam: 8, color: "roja" }); bala(M, e, -e.giro * 2 + Math.PI, { vel: 1.7, tam: 8, color: "morada" }); }
        if (e.t % 90 === 0) NZ.avisar(e, 30, () => NZ.anillo(M, e.x, e.y, 16, { vel: 2.2, desfase: R().f(), color: "cian" }), { mueve: true });
      }
    }
  };
  function picar(M, e) {
    const a = angJ(M, e);
    NZ.avisar(e, 30, () => { e.paso = "picada"; e.cuentaEstado = 24; e.vx = Math.cos(a) * 5.4; e.vy = Math.sin(a) * 5.4; NZ.sonido("graznido"); }, { linea: a });
  }

  // partes de jefes y conductas extra (núcleos de la mancha, el parlante del búho, el doble)
  NZ.CONDUCTA.nucleo = (M, e) => {
    if (e.t % (e.jefeParte && e.jefeParte.fase >= 2 ? 80 : 130) === 0) NZ.avisar(e, 30, () => {
      const J = M.run.J, d = Math.hypot(J.x - e.x, J.y - e.y);
      NZ.bala(M, e.x, e.y, Math.atan2(J.y - e.y, J.x - e.x), { vel: d / 50, tam: 12, color: "verde", arco: 4.5 });
      M.marcas.push({ x: J.x, y: J.y, t: 50 });
      if (e.jefeParte && e.jefeParte.fase >= 2) NZ.anillo(M, e.x, e.y, 6, { vel: 1.6, desfase: NZ.R.f(), color: "verde" });
    });
  };
  NZ.CONDUCTA.parlanteBuho = () => {};
  NZ.CONDUCTA.doble = (M, e) => {  // se mueve como Noise, en espejo, y dispara como él
    const J = M.run.J, W = M.s.W * T, H = M.s.H * T;
    const mx = W - J.x, my = H - J.y;
    NZ.mover(M, e, (mx - e.x) * 0.08, (my - e.y) * 0.08);
    if (e.t % 30 === 0) NZ.bala(M, e.x, e.y - 10, Math.atan2(J.y - e.y, J.x - e.x), { vel: 3.2, tam: 10, color: "morada" });
  };
})();
