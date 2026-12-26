// NOISAAC (15.2) · enemigos: crear, caminar con un mapa de distancias (rodean rocas y pozos), estados
// (veneno, fuego, lento, aturdido), campeones y una conducta por tipo. Todo ataque se anuncia antes:
// «!» sobre el enemigo y un anillo que se achica (NZ.avisar), entre 0,35 y 0,75 s según el ataque.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T, C = NZ.CELDA;

  NZ.crearEnemigo = (M, tipo, x, y, o = {}) => {
    const d = NZ.ENEMIGOS[tipo];
    if (!d) return null;
    const escala = 1 + 0.15 * (M.run.prof - 1);
    const e = {
      tipo, def: d, nombre: NZ.tx(`enemigo.${tipo}.nombre`, d.nombre), x, y, vx: 0, vy: 0, kx: 0, ky: 0,
      r: d.r, vel: d.vel, vida: d.vida * escala, vidaMax: d.vida * escala, vuela: !!d.vuela, espectral: !!d.espectral,
      t: NZ.R.i(0, 40), estado: "inicio", cuenta: d.cuenta !== false, alMorir: d.alMorir, aviso: 0, golpe: 0,
      fase: NZ.R.f() * 6, dir: NZ.R.f() * Math.PI * 2, campeon: o.campeon || null, nuevo: 24
    };
    if (e.campeon) {
      const c = NZ.CAMPEONES.find(k => k.id === e.campeon);
      e.vida *= c.vida; e.vidaMax = e.vida;
      if (c.vel) e.vel *= c.vel;
      e.r = Math.round(e.r * 1.15);
    }
    if (o.jefe) Object.assign(e, o);
    M.enemigos.push(e);
    if (!o.sinCrear) (CREAR[d.conducta] || (() => {}))(M, e);
    return e;
  };

  // anuncia un ataque: el enemigo se queda quieto «cuadros» y después hace «accion»
  NZ.avisar = (e, cuadros, accion, o = {}) => { e.aviso = cuadros; e.avisoMax = cuadros; e.accion = accion; e.avisoMueve = !!o.mueve; e.linea = o.linea || null; };

  // ---- mapa de distancias desde Noise (para que los que caminan rodeen obstáculos) --------------
  function calcularFlujo(M) {
    const s = M.s, W = s.W, H = s.H;
    if (!M.flujo || M.flujo.length !== W * H) M.flujo = new Int16Array(W * H);
    const f = M.flujo;
    f.fill(-1);
    const J = M.run.J;
    const inicio = Math.floor(J.y / T) * W + Math.floor(J.x / T);
    const libre = i => { const c = s.celdas[i]; return c === C.SUELO || c === C.PINCHOS || c === C.PINCHOSMOV; };
    const q = new Int32Array(W * H);
    let a = 0, b = 0;
    f[inicio] = 0; q[b++] = inicio;
    while (a < b) {
      const i = q[a++], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
        const n = ny * W + nx;
        if (f[n] >= 0 || !libre(n)) continue;
        f[n] = f[i] + 1; q[b++] = n;
      }
    }
  }
  // ¿se ve a Noise en línea recta? (para caminar directo cuando no hay nada en medio)
  function seVe(M, e, x, y) {
    const d = Math.hypot(x - e.x, y - e.y), pasos = Math.ceil(d / 12);
    for (let k = 1; k < pasos; k++) {
      const px = e.x + (x - e.x) * k / pasos, py = e.y + (y - e.y) * k / pasos;
      const c = NZ.celda(M, px, py);
      if (c !== C.SUELO && c !== C.PINCHOS && c !== C.PINCHOSMOV && !(e.vuela && c !== C.PARED && c !== C.PUERTA)) return false;
    }
    return true;
  }
  // avanza hacia (x, y) a «vel» px por cuadro, rodeando obstáculos si camina
  function hacia(M, e, x, y, vel) {
    let a;
    if (e.vuela || seVe(M, e, x, y)) a = Math.atan2(y - e.y, x - e.x);
    else {
      const W = M.s.W, tx = Math.floor(e.x / T), ty = Math.floor(e.y / T);
      let mejor = null, md = Infinity;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = M.flujo[(ty + dy) * W + tx + dx];
        if (v >= 0 && v < md) { md = v; mejor = [tx + dx, ty + dy]; }
      }
      if (!mejor) a = Math.atan2(y - e.y, x - e.x);
      else a = Math.atan2(mejor[1] * T + 16 - e.y, mejor[0] * T + 16 - e.x);
    }
    mover(M, e, Math.cos(a) * vel, Math.sin(a) * vel);
    return a;
  }
  NZ.hacia = hacia;
  function mover(M, e, dx, dy) { return NZ.mover(M, e, dx, dy, e.vuela, e.espectral); }
  const velDe = (M, e) => {
    let v = e.vel;
    if (e.lento > 0) v *= 0.5;
    if (M.run.chapita === "ch-sinsenal" && e.vuela) v *= 0.75;
    return v;
  };
  const objetivo = M => (M.run.invisible > 0 ? { x: M.s.W * T / 2 + Math.sin(M.reloj / 40) * 120, y: M.s.H * T / 2 } : M.run.J);
  const angJ = (M, e) => { const o = objetivo(M); return Math.atan2(o.y - e.y, o.x - e.x); };
  const distJ = (M, e) => { const o = objetivo(M); return Math.hypot(o.x - e.x, o.y - e.y); };

  // ---- paso general ----------------------------------------------------------------------------
  NZ.pasoEnemigos = M => {
    if (M.reloj % 12 === 0 || !M.flujo) calcularFlujo(M);
    const lista = M.enemigos;
    for (const e of lista) {
      if (e.muerto) continue;
      M.tirador = e;
      e.t++;
      if (e.golpe > 0) e.golpe--;
      if (e.nuevo > 0) { e.nuevo--; if (!e.jefe) continue; }  // recién aparecido: un momento para leerlo
      // estados
      if (e.veneno > 0) { e.veneno--; if (e.veneno % 20 === 0) NZ.danarEnemigo(M, e, M.run.J.dano * 0.35, null); }
      if (e.fuego > 0) { e.fuego--; if (e.fuego % 16 === 0) NZ.danarEnemigo(M, e, M.run.J.dano * 0.3, null); }
      if (e.lento > 0) e.lento--;
      if (e.muerto) continue;
      // retroceso por golpe (decae en ~300 ms)
      if (e.kx || e.ky) { mover(M, e, e.kx, e.ky); e.kx *= 0.78; e.ky *= 0.78; if (Math.abs(e.kx) + Math.abs(e.ky) < 0.05) e.kx = e.ky = 0; }
      if (M.congelado > 0 || e.aturdido > 0) { if (e.aturdido > 0) e.aturdido--; continue; }
      if (e.pegado > 0) { e.pegado--; continue; }
      // campeones con poderes
      if (e.campeon) campeon(M, e);
      // aviso de ataque
      if (e.aviso > 0) {
        e.aviso--;
        if (e.aviso === 0 && e.accion) { const a = e.accion; e.accion = null; e.linea = null; a(M, e); }
        if (!e.avisoMueve) continue;
      }
      if (e.jefe) NZ.pasoJefe(M, e);
      else (CONDUCTA[e.def.conducta] || CONDUCTA.perseguir)(M, e);
    }
    M.tirador = null;
    // que no se amontonen
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i], b = lista[j];
      if (a.muerto || b.muerto || a.jefe || b.jefe || a.invisible || b.invisible) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r - 4;
      if (d > 0 && d < min) { const p = (min - d) / d * 0.25; mover(M, a, -dx * p, -dy * p); mover(M, b, dx * p, dy * p); }
    }
    M.enemigos = lista.filter(e => !e.muerto);
  };

  function campeon(M, e) {
    const c = NZ.CAMPEONES.find(k => k.id === e.campeon);
    if (c.charco && e.t % 30 === 0 && !e.vuela) NZ.zona(M, "charco-verde", e.x, e.y + 4, 14, 200, { daJugador: 1 });
    if (c.atrae) { const J = M.run.J, a = Math.atan2(e.y - J.y, e.x - J.x); if (Math.hypot(e.x - J.x, e.y - J.y) < 160) { J.vx += Math.cos(a) * 0.05; J.vy += Math.sin(a) * 0.05; } }
    if (c.parpadea) { e.invisible = (e.t % 180) > 120; e.intangible = e.invisible; }
    if (c.salta && e.t % 200 === 0) {
      for (let k = 0; k < 20; k++) {
        const x = NZ.R.entre(2, M.s.W - 2) * T, y = NZ.R.entre(2, M.s.H - 2) * T;
        if (!NZ.choca(M, x, y, e.r, e.vuela) && Math.hypot(x - M.run.J.x, y - M.run.J.y) > 100) { NZ.particulas(M, e.x, e.y, "#3ad8ff", 8); e.x = x; e.y = y; break; }
      }
    }
  }

  // ---- disparos comunes --------------------------------------------------------------------
  const fuerza = M => 1 + 0.04 * (M.run.prof - 1);  // las balas van un poco más rápido abajo
  function abanico(M, e, n, abertura, o = {}) {
    const a0 = angJ(M, e);
    for (let i = 0; i < n; i++) NZ.bala(M, e.x, e.y - 6, a0 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * abertura), { vel: (o.vel || 2.3) * fuerza(M), tam: o.tam || 10, color: o.color || "roja" });
  }

  // ---- al crear (posición o datos iniciales de cada conducta) -----------------------------------
  const CREAR = {
    popup: (M, e) => { e.invisible = true; e.intangible = true; e.estado = "abriendo"; e.cuentaEstado = 40; },
    excavar: (M, e) => { e.estado = "abajo"; e.cuentaEstado = 60; e.invisible = true; e.intangible = true; e.contacto = false; },
    serpiente: (M, e) => { e.cola = []; e.largo = e.def.largo || 4; e.dir = 0; },
    rebotar: (M, e) => { const a = (NZ.R.i(0, 3) * 2 + 1) * Math.PI / 4; e.vx = Math.cos(a); e.vy = Math.sin(a); e.pesado = true; },
    escudo: (M, e) => { e.escudo = true; e.escudoAng = 0; },
    troyano: (M, e) => { e.estado = "disfraz"; e.disfraz = NZ.R.elige(["moneda-10", "corazon-rojo", "llave"]); },
    generar: (M, e) => { e.crias = []; },
    torreta4: (M, e) => { if (e.def.charco) NZ.zona(M, "charco-verde", e.x, e.y + 4, 22, 99999, { daJugador: 1, dueno: e }); }
  };

  // ---- conductas -------------------------------------------------------------------------------
  const CONDUCTA = {
    errante(M, e) {
      e.dir += NZ.R.entre(-0.35, 0.35);
      const a = angJ(M, e), v = velDe(M, e);
      const vx = Math.cos(e.dir) * 0.6 + Math.cos(a) * 0.5, vy = Math.sin(e.dir) * 0.6 + Math.sin(a) * 0.5;
      const [cx, cy] = mover(M, e, vx * v, vy * v);
      if (cx || cy) e.dir += Math.PI * 0.6;
    },
    perseguir(M, e) {
      const o = objetivo(M);
      hacia(M, e, o.x, o.y, velDe(M, e));
      const d = e.def.disparo;
      if (d && e.t % 170 === 0 && distJ(M, e) < 260) {
        NZ.avisar(e, 30, () => {
          if (d === "abanico3") abanico(M, e, 3, 0.6);
          else if (d === "anillo6") NZ.anillo(M, e.x, e.y - 6, 6, { vel: 2.0 * fuerza(M), desfase: e.t * 0.1 });
        });
      }
    },
    enjambre(M, e) {
      if ((e.t % 40) < 28) { const o = objetivo(M); hacia(M, e, o.x + Math.cos(e.fase + e.t / 9) * 20, o.y + Math.sin(e.fase + e.t / 9) * 20, velDe(M, e)); }
    },
    cargar(M, e) {
      const J = objetivo(M);
      if (e.estado === "carga") {
        const [cx, cy] = mover(M, e, e.vx, e.vy);
        if (cx || cy || --e.cuentaEstado <= 0) { e.estado = "mareado"; e.cuentaEstado = 40; NZ.temblor(M, 2, 6); NZ.sonido("choque"); }
        return;
      }
      if (e.estado === "mareado") { if (--e.cuentaEstado <= 0) e.estado = "anda"; return; }
      e.dir += NZ.R.entre(-0.1, 0.1);
      const [cx, cy] = mover(M, e, Math.cos(e.dir) * velDe(M, e), Math.sin(e.dir) * velDe(M, e));
      if (cx || cy) e.dir += Math.PI / 2;
      const alineadoX = Math.abs(J.y - e.y) < 14, alineadoY = Math.abs(J.x - e.x) < 14;
      if ((alineadoX || alineadoY) && e.t > 60 && seVe(M, e, J.x, J.y) && e.t % 6 === 0) {
        const a = alineadoX ? (J.x > e.x ? 0 : Math.PI) : (J.y > e.y ? Math.PI / 2 : -Math.PI / 2);
        NZ.avisar(e, 26, () => { e.estado = "carga"; e.cuentaEstado = 90; e.vx = Math.cos(a) * 4.2; e.vy = Math.sin(a) * 4.2; NZ.sonido("carga"); }, { linea: a });
      }
    },
    popup(M, e) {
      if (e.estado === "abriendo") { if (--e.cuentaEstado <= 0) { e.invisible = false; e.intangible = false; e.estado = "abierto"; e.disparos = 0; e.t = 20; } return; }
      if (e.estado === "cerrando") {
        if (--e.cuentaEstado <= 0) {
          for (let k = 0; k < 30; k++) {
            const x = NZ.R.entre(2, M.s.W - 2) * T, y = NZ.R.entre(2, M.s.H - 2) * T;
            if (!NZ.choca(M, x, y, e.r) && Math.hypot(x - M.run.J.x, y - M.run.J.y) > 110) { e.x = x; e.y = y; break; }
          }
          e.estado = "abriendo"; e.cuentaEstado = 40;
        }
        return;
      }
      if (e.t % 100 === 0) {
        NZ.avisar(e, 32, () => {
          abanico(M, e, e.campeon ? 3 : 1, 0.5, { color: "cian", vel: 2.6 });
          if (++e.disparos >= 2) { e.estado = "cerrando"; e.cuentaEstado = 30; e.invisible = true; e.intangible = true; }
        });
      }
    },
    torreta4(M, e) {
      if (e.t % 120 === 0) NZ.avisar(e, 32, () => {
        const cruz = (e.t / 120) % 2 < 1;
        NZ.anillo(M, e.x, e.y - 6, 4, { vel: 2.2 * fuerza(M), desfase: cruz ? 0 : Math.PI / 4, color: "verde" });
      });
    },
    excavar(M, e) {
      const J = objetivo(M);
      e.cuentaEstado--;
      if (e.estado === "abajo") {
        hacia(M, e, J.x, J.y, 1.2);
        if (e.cuentaEstado <= 0) { e.estado = "asoma"; e.cuentaEstado = 34; e.montecito = true; }
      } else if (e.estado === "asoma") {
        if (e.cuentaEstado <= 0) {
          e.estado = "arriba"; e.cuentaEstado = 70; e.invisible = false; e.intangible = false; e.contacto = true; e.montecito = false;
          NZ.anillo(M, e.x, e.y - 6, 6, { vel: 2.0 * fuerza(M), desfase: NZ.R.f(), color: "morada" });
          NZ.sonido("tierra");
        }
      } else if (e.cuentaEstado <= 0) { e.estado = "abajo"; e.cuentaEstado = 100; e.invisible = true; e.intangible = true; e.contacto = false; }
    },
    flotar(M, e) {
      const a = angJ(M, e);
      mover(M, e, Math.cos(a) * velDe(M, e) + Math.cos(e.t / 20) * 0.3, Math.sin(a) * velDe(M, e) + Math.sin(e.t / 15) * 0.3);
      if (e.t % 160 === 0) NZ.avisar(e, 30, () => NZ.bala(M, e.x, e.y, angJ(M, e), { vel: 1.6, tam: 12, color: "morada", curva: NZ.R.sale(0.5) ? 0.006 : -0.006 }), { mueve: true });
    },
    perro(M, e) {
      if (e.estado === "embiste") { const [cx, cy] = mover(M, e, e.vx, e.vy); if (cx || cy || --e.cuentaEstado <= 0) e.estado = "anda"; return; }
      const o = objetivo(M);
      hacia(M, e, o.x, o.y, velDe(M, e) * (0.7 + 0.3 * Math.sin(e.t / 13)));
      if (e.t % 140 === 0 && distJ(M, e) < 170 && seVe(M, e, o.x, o.y)) {
        const a = angJ(M, e);
        NZ.avisar(e, 24, () => { e.estado = "embiste"; e.cuentaEstado = 24; e.vx = Math.cos(a) * 3.8; e.vy = Math.sin(a) * 3.8; NZ.sonido("ladrido"); }, { linea: a });
      }
    },
    bombardear(M, e) {
      if (e.t % 150 === 0) {
        const J = objetivo(M), meta = { x: J.x, y: J.y };
        NZ.avisar(e, 30, () => {
          const d = Math.hypot(meta.x - e.x, meta.y - e.y), vuelo = 50, vel = d / vuelo;
          NZ.bala(M, e.x, e.y, Math.atan2(meta.y - e.y, meta.x - e.x), { vel, tam: 12, color: "naranja", arco: 4.5 });
          M.marcas.push({ x: meta.x, y: meta.y, t: 50 });
        });
      } else {
        e.dir += NZ.R.entre(-0.2, 0.2);
        const [cx, cy] = mover(M, e, Math.cos(e.dir) * velDe(M, e), Math.sin(e.dir) * velDe(M, e));
        if (cx || cy) e.dir += Math.PI / 2;
      }
    },
    picada(M, e) {
      if (e.estado === "picada") { mover(M, e, e.vx, e.vy); if (--e.cuentaEstado <= 0) e.estado = "vuela"; return; }
      const J = objetivo(M);
      const a = Math.atan2(J.y - e.y, J.x - e.x) + Math.PI / 2;
      mover(M, e, Math.cos(a) * velDe(M, e) + (J.x - e.x) * 0.004, Math.sin(a) * velDe(M, e) + (J.y - e.y) * 0.004);
      if (e.t % 130 === 0) {
        const ang = angJ(M, e);
        NZ.avisar(e, 34, () => { e.estado = "picada"; e.cuentaEstado = 22; e.vx = Math.cos(ang) * 5; e.vy = Math.sin(ang) * 5; NZ.sonido("graznido"); }, { linea: ang });
      }
    },
    orbitar(M, e) {
      const J = objetivo(M);
      e.fase += 0.018 * velDe(M, e);
      const radio = 95 + Math.sin(e.t / 50) * 15;
      const x = J.x + Math.cos(e.fase) * radio, y = J.y + Math.sin(e.fase) * radio;
      mover(M, e, (x - e.x) * 0.05, (y - e.y) * 0.05);
      if (e.t % 120 === 0) NZ.avisar(e, 24, () => abanico(M, e, 1, 0, { vel: 2.6, color: "cian" }), { mueve: true });
    },
    anillo(M, e) {
      if (e.t % 130 === 0) NZ.avisar(e, 36, () => { NZ.anillo(M, e.x, e.y - 6, e.campeon ? 12 : 8, { vel: 1.7 * fuerza(M), desfase: e.t * 0.05, color: "morada" }); NZ.sonido("bajo"); });
    },
    serpiente(M, e) {
      // avanza en ángulo recto (como Snake) y dobla hacia Noise
      const J = objetivo(M), v = velDe(M, e) * 1.2;
      if (e.t % 40 === 0) {
        const dx = J.x - e.x, dy = J.y - e.y;
        e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : Math.PI) : (dy > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (NZ.R.sale(0.2)) e.dir += Math.PI / 2;
      }
      const [cx, cy] = mover(M, e, Math.cos(e.dir) * v, Math.sin(e.dir) * v);
      if (cx || cy) e.dir += Math.PI / 2;
      e.cola.unshift({ x: e.x, y: e.y });
      if (e.cola.length > e.largo * 9) e.cola.pop();
      // la cola también daña al tocar
      const P = M.run.J;
      for (let k = 9; k < e.cola.length; k += 9) if (Math.hypot(e.cola[k].x - P.x, e.cola[k].y - P.y) < 9 + P.r) NZ.danarJugador(M, 1, e);
    },
    saltar(M, e) {
      if (e.estado === "aire") {
        e.x += e.vx; e.y += e.vy; e.alto = Math.sin((1 - e.cuentaEstado / 34) * Math.PI) * 26;
        if (--e.cuentaEstado <= 0) {
          e.estado = "suelo"; e.alto = 0; e.intangible = false; e.contacto = true;
          if (NZ.choca(M, e.x, e.y, e.r)) { e.x -= e.vx * 34; e.y -= e.vy * 34; }
          NZ.anillo(M, e.x, e.y - 4, 4, { vel: 2.2 * fuerza(M), desfase: NZ.R.sale(0.5) ? 0 : Math.PI / 4 });
          NZ.sonido("caida");
        }
        return;
      }
      if (e.t % 90 === 0) {
        const J = objetivo(M);
        let mx = J.x + NZ.R.entre(-40, 40), my = J.y + NZ.R.entre(-40, 40);
        if (NZ.choca(M, mx, my, e.r)) { mx = J.x; my = J.y; }
        NZ.avisar(e, 24, () => { e.estado = "aire"; e.cuentaEstado = 34; e.vx = (mx - e.x) / 34; e.vy = (my - e.y) / 34; e.intangible = true; e.contacto = false; M.marcas.push({ x: mx, y: my, t: 34 }); });
      }
    },
    kamikaze(M, e) {
      const J = objetivo(M);
      hacia(M, e, J.x, J.y, velDe(M, e));
      if (distJ(M, e) < 52 && !e.encendido) {
        e.encendido = true;
        NZ.avisar(e, 44, () => { e.vida = 0; NZ.matarEnemigo(M, e); NZ.explosion(M, e.x, e.y, { radio: 54, dano: 30, daJugador: 2 }); }, { mueve: true });
        NZ.sonido("pitido");
      }
    },
    grafitear(M, e) {
      const J = objetivo(M), d = distJ(M, e);
      const a = angJ(M, e) + (d < 110 ? Math.PI * 0.75 : d > 170 ? 0 : Math.PI / 2);
      mover(M, e, Math.cos(a) * velDe(M, e), Math.sin(a) * velDe(M, e));
      if (e.t % 12 === 0) NZ.zona(M, "spray", e.x, e.y + 4, 11, 150, { daJugador: 1 });
      if (e.t % 160 === 0) {
        const meta = { x: J.x, y: J.y };
        NZ.avisar(e, 26, () => { const dd = Math.hypot(meta.x - e.x, meta.y - e.y); NZ.bala(M, e.x, e.y, Math.atan2(meta.y - e.y, meta.x - e.x), { vel: dd / 44, tam: 12, color: "morada", arco: 4 }); M.marcas.push({ x: meta.x, y: meta.y, t: 44 }); }, { mueve: true });
      }
    },
    rebotar(M, e) {
      const v = velDe(M, e) * 1.4;
      const [cx, cy] = mover(M, e, e.vx * v, e.vy * v);
      if (cx) { e.vx = -e.vx; NZ.sonido("metal"); }
      if (cy) { e.vy = -e.vy; NZ.sonido("metal"); }
    },
    francotirador(M, e) {
      if (e.def.vel && !e.aviso) { e.dir += NZ.R.entre(-0.15, 0.15); const [cx, cy] = mover(M, e, Math.cos(e.dir) * e.def.vel, Math.sin(e.dir) * e.def.vel); if (cx || cy) e.dir += 1.5; }
      if (e.t % 160 === 0) {
        e.apunta = angJ(M, e);
        NZ.avisar(e, 46, () => {
          for (let k = 0; k < 5; k++) setTimeoutCuadros(M, k * 5, () => !e.muerto && NZ.bala(M, e.x, e.y - 6, e.apunta, { vel: 4.2 * fuerza(M), tam: 8, color: e.tipo === "ojo" ? "roja" : "naranja" }));
          NZ.sonido("laser");
        }, { linea: e.apunta });
        e.sigue = 24;  // la mira sigue a Noise un rato y después se fija
      }
      if (e.sigue > 0 && e.aviso > 0) { e.sigue--; e.apunta = angJ(M, e); e.linea = e.apunta; }
    },
    fantasma(M, e) {
      if (e.estado === "oculto") {
        if (--e.cuentaEstado <= 0) {
          const J = objetivo(M), a = NZ.R.f() * Math.PI * 2;
          e.x = NZ.lim(J.x + Math.cos(a) * 110, 50, M.s.W * T - 50); e.y = NZ.lim(J.y + Math.sin(a) * 110, 50, M.s.H * T - 50);
          e.estado = "aparece";
          NZ.avisar(e, 30, () => { e.invisible = false; e.intangible = false; e.estado = "anda"; abanico(M, e, 3, 0.5, { color: "morada", vel: 2.1 }); });
        }
        return;
      }
      const o = objetivo(M);
      hacia(M, e, o.x, o.y, velDe(M, e));
      if (e.t % 260 === 0) { e.estado = "oculto"; e.cuentaEstado = 50; e.invisible = true; e.intangible = true; }
    },
    espiral(M, e) {
      const ciclo = e.t % 260;
      if (ciclo === 0) NZ.avisar(e, 34, () => {}, {});
      if (ciclo > 40 && ciclo < 180 && ciclo % 9 === 0) {
        const a = e.t * 0.09;
        NZ.bala(M, e.x, e.y - 6, a, { vel: 1.7 * fuerza(M), color: "cian", tam: 8 });
        NZ.bala(M, e.x, e.y - 6, a + Math.PI, { vel: 1.7 * fuerza(M), color: "morada", tam: 8 });
      }
    },
    borracho(M, e) {
      const o = objetivo(M);
      const a = angJ(M, e) + Math.sin(e.t / 25) * 1.1;
      const [cx, cy] = mover(M, e, Math.cos(a) * velDe(M, e), Math.sin(a) * velDe(M, e));
      if (cx || cy) hacia(M, e, o.x, o.y, velDe(M, e));
      if (e.t % 170 === 0) {
        const meta = { x: o.x, y: o.y };
        NZ.avisar(e, 30, () => {
          const d = Math.hypot(meta.x - e.x, meta.y - e.y);
          NZ.bala(M, e.x, e.y, Math.atan2(meta.y - e.y, meta.x - e.x), { vel: d / 46, tam: 12, color: "naranja", arco: 4.2 });
          M.marcas.push({ x: meta.x, y: meta.y, t: 46, botella: true });
          setTimeoutCuadros(M, 46, () => NZ.anillo(M, meta.x, meta.y, 4, { vel: 1.8, desfase: Math.PI / 4, tam: 8 }));
        });
      }
    },
    escudo(M, e) {
      const a = angJ(M, e);
      let d = ((a - e.escudoAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      e.escudoAng += NZ.lim(d, -0.025, 0.025);
      if (e.estado === "embiste") { const [cx, cy] = mover(M, e, e.vx, e.vy); if (cx || cy || --e.cuentaEstado <= 0) e.estado = "anda"; return; }
      const o = objetivo(M);
      hacia(M, e, o.x, o.y, velDe(M, e) * 0.8);
      if (e.t % 200 === 0 && distJ(M, e) < 180) {
        const ang = angJ(M, e);
        NZ.avisar(e, 30, () => { e.estado = "embiste"; e.cuentaEstado = 26; e.vx = Math.cos(ang) * 3.6; e.vy = Math.sin(ang) * 3.6; e.escudoAng = ang; }, { linea: ang });
      }
    },
    generar(M, e) {
      e.crias = e.crias.filter(c => !c.muerto);
      if (e.t % 200 === 0 && e.crias.length < 4) NZ.avisar(e, 40, () => {
        for (let k = 0; k < 2; k++) { const c = NZ.crearEnemigo(M, e.def.cria, e.x + NZ.R.entre(-12, 12), e.y + 14); if (c) e.crias.push(c); }
        NZ.sonido("correo");
      });
    },
    troyano(M, e) {
      const J = objetivo(M);
      if (e.estado === "disfraz") {
        e.contacto = false;
        if (distJ(M, e) < 64 || e.vida < e.vidaMax) { e.estado = "revela"; NZ.avisar(e, 22, () => { e.estado = "ataca"; e.contacto = true; NZ.sonido("troyano"); }); }
        return;
      }
      hacia(M, e, J.x, J.y, velDe(M, e));
    }
  };
  NZ.CONDUCTA = CONDUCTA;

  // pequeñas esperas medidas en cuadros (pausan con el juego)
  function setTimeoutCuadros(M, cuadros, fn) { M.esperas.push({ t: cuadros, fn, tirador: M.tirador }); }
  NZ.esperar = setTimeoutCuadros;
  NZ.pasoEsperas = M => {
    for (const w of M.esperas) if (--w.t <= 0) { w.hecha = true; M.tirador = w.tirador; w.fn(); }
    M.tirador = null;
    M.esperas = M.esperas.filter(w => !w.hecha);
  };
})();
