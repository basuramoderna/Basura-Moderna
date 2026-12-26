// NOISAAC (15.2) · mundo: la sala en juego. Noise, disparos, balas, cosas, bombas, charcos, efectos,
// choques con las celdas, daño (con i-frames) y lo que pasa al limpiar una sala.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T, C = NZ.CELDA;

  // ---- stats de Noise a partir de los objetos (se recalculan solo cuando cambia algo) -------------
  NZ.recalcular = run => {
    const s = { dano: 0, cad: 0, vel: 0, alc: 0, vdisp: 0, suerte: 0, multDano: 1, multCad: 1 };
    const b = {};
    for (const id of run.objetos.concat(run.chapita ? [run.chapita] : [])) {
      const o = NZ.OBJ[id];
      if (!o) continue;
      if (o.e) for (const k in o.e) if (k in s) s[k] = k.startsWith("mult") ? s[k] * o.e[k] : s[k] + o.e[k];
      if (o.b) Object.assign(b, o.b);
    }
    if (run.extra) for (const k in run.extra) s[k] += run.extra[k];  // bonos que se ganan jugando
    if (run.pedal > 0) { s.multCad *= 1.5; b.doble = true; }
    if (run.dios > 0) s.multDano *= 1.5;
    const J = run.J;
    J.dano = Math.max(0.5, 3.5 * Math.sqrt(Math.max(0.1, 1 + 1.2 * s.dano)) * s.multDano);
    const demora30 = s.cad >= 0 ? Math.max(5, 16 - 6 * Math.sqrt(1.3 * s.cad + 1)) : 16 - 6 * Math.sqrt(Math.max(0.15, 1 + 1.3 * s.cad));
    J.demora = Math.max(4, Math.round((demora30 + 1) * 2 / s.multCad));     // cuadros a 60 por segundo
    J.velocidad = NZ.lim(1 + s.vel, 0.6, 2.0);
    J.alcance = Math.max(2.5, 6.5 + s.alc) * T;
    J.vdisp = NZ.lim(1 + s.vdisp, 0.6, 2.0);
    J.suerte = s.suerte;
    J.b = b;
    J.vuela = run.objetos.includes("vpn");
    J.disparosPorSegundo = 60 / J.demora;
  };

  NZ.nuevoJugador = () => ({
    x: 0, y: 0, vx: 0, vy: 0, r: 7, mira: "abajo", paso: 0, enfriamiento: 0, inv: 0, golpe: 0,
    rojo: 6, cont: 6, azul: 0, dano: 3.5, demora: 22, velocidad: 1, alcance: 208, vdisp: 1, suerte: 0, b: {}, carga: 0,
    historial: [], ojo: 0
  });

  // ---- celdas y choques ------------------------------------------------------------------------
  NZ.celda = (M, px, py) => {
    const x = Math.floor(px / T), y = Math.floor(py / T);
    if (x < 0 || y < 0 || x >= M.s.W || y >= M.s.H) return C.PARED;
    return M.s.celdas[y * M.s.W + x];
  };
  const puertaEn = (M, tx, ty) => M.s.puertas.find(p => p.tx === tx && p.ty === ty);
  // ¿choca un círculo con algo sólido? (las puertas abiertas dejan pasar)
  NZ.choca = (M, x, y, r, vuela, espectral) => {
    const x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r - 0.01) / T);
    const y0 = Math.floor((y - r) / T), y1 = Math.floor((y + r - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= M.s.W || ty >= M.s.H) return true;
      const c = M.s.celdas[ty * M.s.W + tx];
      if (c === C.SUELO || c === C.PINCHOS || c === C.PINCHOSMOV) continue;
      if (c === C.PUERTA) { const p = puertaEn(M, tx, ty); if (!p || !p.abierta || p.cerrada) return true; continue; }
      if (c !== C.PARED && (vuela || espectral)) continue;  // lo que vuela pasa sobre rocas y pozos
      const cx = NZ.lim(x, tx * T, tx * T + T), cy = NZ.lim(y, ty * T, ty * T + T);
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
    }
    return false;
  };
  // mueve por ejes (se desliza por las paredes). Devuelve [chocóX, chocóY]
  NZ.mover = (M, e, dx, dy, vuela, espectral) => {
    let cx = false, cy = false;
    const pasos = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    for (let k = 0; k < pasos; k++) {
      const sx = dx / pasos, sy = dy / pasos;
      if (sx && !NZ.choca(M, e.x + sx, e.y, e.r, vuela, espectral)) e.x += sx; else if (sx) cx = true;
      if (sy && !NZ.choca(M, e.x, e.y + sy, e.r, vuela, espectral)) e.y += sy; else if (sy) cy = true;
    }
    return [cx, cy];
  };
  NZ.centroCelda = (tx, ty) => ({ x: tx * T + T / 2, y: ty * T + T / 2 });

  // ---- efectos visuales y sonido -----------------------------------------------------------
  NZ.efecto = (M, nombre, x, y, cuadros, o = {}) => M.efectos.push({ nombre, x, y, t: 0, cuadros, dur: o.dur || 4, escala: o.escala || 1, z: o.z || 0 });
  NZ.particulas = (M, x, y, color, n, vel = 2, vida = 24) => {
    if (NZ.quieto()) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = NZ.R.f() * Math.PI * 2, v = NZ.R.entre(0.3, vel);
      M.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.5, color, vida: NZ.R.i(vida / 2, vida), t: 0 });
    }
  };
  NZ.temblor = (M, fuerza, cuadros) => { if (!NZ.quieto()) { M.temblor = Math.max(M.temblor, fuerza); M.temblorT = Math.max(M.temblorT, cuadros); } };
  NZ.sonido = (nombre, o) => NZ.audio && NZ.audio.efecto(nombre, o);

  // ---- disparos de Noise ---------------------------------------------------------------------
  const COLOR_BANDERA = { fuego: "fuego", veneno: "veneno", hielo: "hielo", espectral: "espectral", cadena: "rayo", persigue: "acido" };
  NZ.disparar = (M, dx, dy) => {
    const J = M.run.J, b = J.b;
    if (b.rayo) return rayo(M, dx, dy);
    const ang = Math.atan2(dy, dx);
    const angulos = b.triple ? [-0.2, 0, 0.2] : [0];
    if (b.doble) angulos.push(0.08);
    const lado = (J.ojo = 1 - J.ojo) ? 1 : -1;
    for (const da of angulos) crearLagrima(M, ang + da, lado);
    if (b.atras) crearLagrima(M, ang + Math.PI, lado);
    if (b.duplica && NZ.R.sale(0.3)) crearLagrima(M, ang + NZ.R.entre(-0.12, 0.12), -lado);
    if (M.run.tiene("chela") && NZ.R.sale(0.08)) crearLagrima(M, NZ.R.f() * Math.PI * 2, lado);
    NZ.sonido("disparo");
  };
  function crearLagrima(M, ang, lado, o = {}) {
    const J = M.run.J, b = J.b;
    const vel = 4.4 * J.vdisp;
    const glitch = b.glitch ? NZ.R.elige(["fuego", "veneno", "hielo", "persigue", "atraviesa", "rebota", "espectral"]) : null;
    const flags = Object.assign({}, b, glitch ? { [glitch]: true } : {});
    let tam = 8 + Math.min(8, Math.floor((J.dano - 3.5) / 2.5) * 2);
    if (flags.grande) tam = Math.min(16, tam + 6);
    const perp = ang + Math.PI / 2;
    const ox = Math.cos(perp) * 4 * lado, oy = Math.sin(perp) * 4 * lado;
    const color = flags.glitch ? NZ.R.elige(["acido", "fuego", "veneno", "hielo", "rayo", "espectral"]) : (Object.keys(COLOR_BANDERA).find(k => flags[k]) ? COLOR_BANDERA[Object.keys(COLOR_BANDERA).find(k => flags[k])] : "normal");
    M.lagrimas.push({
      x: (o.x ?? J.x) + ox, y: (o.y ?? J.y - 12) + oy, z: 10,
      vx: Math.cos(ang) * vel + J.vx * 0.45, vy: Math.sin(ang) * vel + J.vy * 0.45,
      ang, vida: J.alcance / vel, vidaMax: J.alcance / vel, dano: (o.dano ?? J.dano), tam, r: tam / 2 + 1, flags, color,
      golpeados: new Set(), rebotes: 0, t: 0, onda: NZ.R.f() * 6, familiar: !!o.familiar
    });
  }
  NZ.crearLagrima = crearLagrima;
  function rayo(M, dx, dy) {
    const J = M.run.J;
    M.rayo = { dx, dy, t: 8 };
    // daña a todo lo que esté en la línea
    let x = J.x, y = J.y - 12;
    const tocados = new Set();
    for (let k = 0; k < 600; k += 4) {
      x += dx * 4; y += dy * 4;
      if (NZ.celda(M, x, y) === C.PARED) break;
      for (const e of M.enemigos) if (!tocados.has(e) && !e.muerto && Math.hypot(e.x - x, e.y - y) < e.r + 8) { tocados.add(e); NZ.danarEnemigo(M, e, J.dano * 1.1, { x: J.x, y: J.y }); }
    }
    M.rayo.hasta = { x, y };
    NZ.sonido("rayo");
  }

  // la cola de las serpientes (cable, gusano, Lardih) también recibe disparos
  function tocaCola(e, l) {
    if (!e.cola) return false;
    for (let k = 9; k < e.cola.length; k += 9) if (Math.hypot(e.cola[k].x - l.x, e.cola[k].y - 6 - l.y) < 9 + l.r) return true;
    return false;
  }
  function pasoLagrimas(M) {
    for (const l of M.lagrimas) {
      l.t++;
      if (l.flags.persigue) {
        let mejor = null, d = 170;
        for (const e of M.enemigos) { if (e.muerto || e.invisible) continue; const dd = Math.hypot(e.x - l.x, e.y - l.y); if (dd < d) { d = dd; mejor = e; } }
        if (mejor) {
          const vel = Math.hypot(l.vx, l.vy), a = Math.atan2(mejor.y - l.y, mejor.x - l.x), a0 = Math.atan2(l.vy, l.vx);
          let da = ((a - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          const na = a0 + NZ.lim(da, -0.12, 0.12);
          l.vx = Math.cos(na) * vel; l.vy = Math.sin(na) * vel;
        }
      }
      let mx = l.vx, my = l.vy;
      if (l.flags.onda) { const p = Math.atan2(l.vy, l.vx) + Math.PI / 2, o = Math.cos(l.t * 0.35 + l.onda) * 1.6; mx += Math.cos(p) * o; my += Math.sin(p) * o; }
      const nx = l.x + mx, ny = l.y + my;
      const c = NZ.celda(M, nx, ny);
      const solido = c === C.PARED || c === C.PUERTA || ((c === C.ROCA || c === C.ROCAX || c === C.METAL || c === C.BOLSA || c === C.GARRAFA || c === C.ESTUFA) && !l.flags.espectral);
      if (solido) {
        if (c === C.BOLSA || c === C.ESTUFA || c === C.GARRAFA) golpearCelda(M, nx, ny, l.dano);
        if (l.flags.rebota && l.rebotes < 3) {
          l.rebotes++;
          if (NZ.celda(M, nx, l.y) !== C.SUELO && NZ.celda(M, nx, l.y) !== C.POZO) l.vx = -l.vx; else l.vy = -l.vy;
          continue;
        }
        l.muerta = true;
      } else { l.x = nx; l.y = ny; }
      l.vida--;
      if (l.vida < l.vidaMax * 0.22) l.z = Math.max(0, l.z - 10 / (l.vidaMax * 0.22));
      if (l.vida <= 0) l.muerta = true;
      // choque con enemigos
      if (!l.muerta) for (const e of M.enemigos) {
        if (e.muerto || e.invisible || e.intangible || l.golpeados.has(e)) continue;
        if (Math.hypot(e.x - l.x, (e.y - (e.alto || 0)) - l.y) < e.r + l.r || tocaCola(e, l)) {
          l.golpeados.add(e);
          NZ.danarEnemigo(M, e, l.dano, { x: l.x - l.vx * 3, y: l.y - l.vy * 3 }, l.flags);
          if (l.flags.cadena && !l.encadenada) {
            let otro = null, d = 160;
            for (const o of M.enemigos) { if (o === e || o.muerto) continue; const dd = Math.hypot(o.x - e.x, o.y - e.y); if (dd < d) { d = dd; otro = o; } }
            if (otro) { M.arcos.push({ x1: e.x, y1: e.y, x2: otro.x, y2: otro.y, t: 8 }); NZ.danarEnemigo(M, otro, l.dano * 0.6, e, {}); }
            l.encadenada = true;
          }
          if (!l.flags.atraviesa) { l.muerta = true; break; }
        }
      }
      if (l.muerta) NZ.efecto(M, "salpica-" + l.color, l.x, l.y - l.z * 0.3, 4, { dur: 3 });
    }
    M.lagrimas = M.lagrimas.filter(l => !l.muerta);
  }

  // ---- balas enemigas ------------------------------------------------------------------------
  // o: { vel, tam, color, arco (bala que cae en un punto: no choca con rocas), dano, vida }
  NZ.bala = (M, x, y, ang, o = {}) => {
    const vel = o.vel ?? 2.2;
    const b = { nombre: M.tirador ? M.tirador.nombre : "", x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, tam: o.tam || 10, r: (o.tam || 10) / 2 - 1, color: o.color || "roja",
      vida: o.vida || 300, dano: o.dano || 1, z: 0, t: 0, vz: o.arco || 0, cae: !!o.arco, curva: o.curva || 0, acel: o.acel || 0 };
    M.balas.push(b);
    return b;
  };
  NZ.anillo = (M, x, y, n, o = {}) => { const a0 = o.desfase || 0; for (let i = 0; i < n; i++) NZ.bala(M, x, y, a0 + i / n * Math.PI * 2, o); };
  function pasoBalas(M) {
    const J = M.run.J;
    const lento = M.run.tiene("audifonos");
    for (const b of M.balas) {
      b.t++;
      let f = 1;
      if (lento && Math.hypot(b.x - J.x, b.y - J.y) < 80) f = 0.5;
      if (M.congelado > 0) f *= 0.2;
      if (b.curva) { const a = Math.atan2(b.vy, b.vx) + b.curva, v = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; }
      if (b.acel) { b.vx *= 1 + b.acel; b.vy *= 1 + b.acel; }
      b.x += b.vx * f; b.y += b.vy * f;
      if (b.cae) {  // bala en arco: sube y baja, solo daña al caer
        b.z += b.vz * f; b.vz -= 0.18 * f;
        if (b.z <= 0 && b.t > 2) { b.muerta = true; NZ.efecto(M, "salpica-bala-" + b.color, b.x, b.y, 4, { dur: 3 }); if (Math.hypot(b.x - J.x, b.y - J.y) < b.r + J.r + 4) NZ.danarJugador(M, b.dano, b); continue; }
      } else {
        const c = NZ.celda(M, b.x, b.y);
        if (c === C.PARED || c === C.PUERTA || c === C.ROCA || c === C.ROCAX || c === C.METAL || c === C.BOLSA || c === C.GARRAFA) { b.muerta = true; NZ.efecto(M, "salpica-bala-" + b.color, b.x, b.y, 4, { dur: 3 }); continue; }
        if (Math.hypot(b.x - J.x, b.y - (J.y - 6)) < b.r + J.r - 1 && J.inv <= 0) { NZ.danarJugador(M, b.dano, b); b.muerta = true; continue; }
      }
      // los familiares escudo bloquean
      for (const f of M.run.familiares) if (f.bloquea && Math.hypot(f.x - b.x, f.y - b.y) < 12) { b.muerta = true; NZ.efecto(M, "salpica-bala-" + b.color, b.x, b.y, 4, { dur: 3 }); }
      if (--b.vida <= 0) b.muerta = true;
    }
    M.balas = M.balas.filter(b => !b.muerta);
  }

  // ---- daño a Noise --------------------------------------------------------------------------
  NZ.danarJugador = (M, cantidad, fuente) => {
    const run = M.run, J = run.J;
    if (J.inv > 0 || run.dios > 0 || M.terminado) return false;
    if (run.tiene("antivirus") && NZ.R.sale(0.2)) { J.inv = 30; NZ.texto3d(M, "BLOQUEADO", J.x, J.y - 34, "#3ad8ff"); NZ.sonido("bloqueo"); return "bloqueo"; }
    if (run.tiene("adblock") && !M.adblockUsado && fuente && fuente.vx !== undefined) { M.adblockUsado = true; NZ.texto3d(M, "ANUNCIO BLOQUEADO", J.x, J.y - 34, "#b8f21a"); NZ.sonido("bloqueo"); return "bloqueo"; }
    if (NZ.PISOS[run.prof - 1].enteros && cantidad < 2) cantidad = 2;
    let resto = cantidad;
    const deAzul = Math.min(J.azul, resto); J.azul -= deAzul; resto -= deAzul;
    J.rojo = Math.max(0, J.rojo - resto);
    J.inv = 60; J.golpe = 12;
    M.danoEnSala = true; run.danoEnPiso = true;
    if (M.s.sala.tipo === "jefe") M.danoJefe = true;
    if (fuente) { const a = Math.atan2(J.y - fuente.y, J.x - fuente.x); J.vx += Math.cos(a) * 3.2; J.vy += Math.sin(a) * 3.2; }
    NZ.temblor(M, 3, 10);
    M.pausaGolpe = NZ.quieto() ? 0 : 5;
    NZ.sonido("dolor");
    NZ.particulas(M, J.x, J.y - 10, "#e8322b", 8, 2.2);
    if (run.tiene("cinta")) { M.balas = M.balas.filter(b => Math.hypot(b.x - J.x, b.y - J.y) > 70); NZ.efecto(M, "humo", J.x, J.y - 8, 4, { escala: 2 }); }
    if (run.chapita === "ch-calavera") for (const e of M.enemigos) if (Math.hypot(e.x - J.x, e.y - J.y) < 90) NZ.danarEnemigo(M, e, 10, J);
    if (J.rojo <= 0 && J.azul <= 0) {
      if (run.objetos.includes("disquete") && !run.disqueteUsado) {
        run.disqueteUsado = true; J.rojo = 1; J.inv = 120;
        NZ.texto3d(M, "CARGANDO PARTIDA GUARDADA…", J.x, J.y - 40, "#b8f21a");
        NZ.sonido("objeto");
        return true;
      }
      M.muerte = { fuente: fuente && (fuente.nombre || fuente.tipo) || "", t: 0 };
    }
    return true;
  };
  NZ.curar = (run, mitades) => { const J = run.J; const antes = J.rojo; J.rojo = Math.min(J.cont, J.rojo + mitades); return J.rojo - antes; };
  NZ.sumarAzul = (run, mitades) => { const J = run.J; const lugar = 24 - J.cont - J.azul; const n = Math.max(0, Math.min(lugar, mitades)); J.azul += n; return n; };
  NZ.sumarContenedor = (run, n) => { const J = run.J; const antes = J.cont; J.cont = Math.min(24, J.cont + n * 2); if (J.cont + J.azul > 24) J.azul = Math.max(0, 24 - J.cont); return J.cont - antes; };

  // texto flotante corto (BLOQUEADO, -$5…)
  NZ.texto3d = (M, t, x, y, color) => M.textos.push({ t: NZ.normalizar(t), x, y, color: color || "#f2efe4", vida: 70 });

  // ---- daño a enemigos -----------------------------------------------------------------------
  NZ.danarEnemigo = (M, e, dano, desde, flags = {}) => {
    if (e.muerto || e.invulnerable) { if (e.invulnerable) NZ.efecto(M, "salpica-normal", e.x, e.y - 8, 4, { dur: 2 }); return; }
    if (e.escudo && desde && e.escudoAng !== undefined) {  // escudo frontal (guardia, portero)
      const a = Math.atan2(desde.y - e.y, desde.x - e.x);
      let d = Math.abs(((a - e.escudoAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < 0.9) { NZ.sonido("bloqueo"); NZ.efecto(M, "salpica-normal", e.x + Math.cos(e.escudoAng) * e.r, e.y + Math.sin(e.escudoAng) * e.r, 4, { dur: 2 }); return; }
    }
    const run = M.run;
    if (e.jefe && run.chapita === "ch-anarquia") dano += 0.5;
    e.vida -= dano;
    e.golpe = 6;
    if (desde && !e.pesado && !e.jefe) { const a = Math.atan2(e.y - desde.y, e.x - desde.x); e.kx = (e.kx || 0) + Math.cos(a) * 2.2; e.ky = (e.ky || 0) + Math.sin(a) * 2.2; }
    if (flags.veneno) e.veneno = 120;
    if (flags.fuego) e.fuego = 100;
    if (flags.hielo) e.lento = 120;
    if (e.jefe) M.jefeVisto = e;
    NZ.sonido("golpe", { tono: e.jefe ? 0.7 : 1 });
    if (e.vida <= 0) NZ.matarEnemigo(M, e);
  };
  NZ.matarEnemigo = (M, e) => {
    if (e.muerto) return;
    e.muerto = true;
    const run = M.run;
    NZ.particulas(M, e.x, e.y - 6, e.campeon ? NZ.CAMPEONES.find(c => c.id === e.campeon).color : "#f2efe4", e.jefe ? 40 : 12, e.jefe ? 3.5 : 2.4);
    NZ.efecto(M, "humo", e.x, e.y - 6, 4, { escala: e.r > 14 ? 2 : 1 });
    NZ.sonido(e.jefe ? "muerteJefe" : "muerte");
    if (e.alMorir && !e.jefe) for (const t of e.alMorir) NZ.crearEnemigo(M, t, e.x + NZ.R.entre(-8, 8), e.y + NZ.R.entre(-8, 8));
    if (e.campeon) {
      const c = NZ.CAMPEONES.find(x => x.id === e.campeon);
      const veces = run.tiene("captcha") ? 2 : 1;
      for (let i = 0; i < veces; i++) soltarDeCampeon(M, c.suelta, e.x, e.y);
      if (c.id === "verde") NZ.zona(M, "charco-verde", e.x, e.y, 22, 300, { daJugador: 1 });
    }
    if (run.tiene("spam") && !e.jefe && NZ.R.sale(0.12)) NZ.soltar(M, "moneda", e.x, e.y);
    if (e.alMorirFn) e.alMorirFn(M, e);
    run.muertes = (run.muertes || 0) + 1;
  };
  function soltarDeCampeon(M, que, x, y) {
    if (que === "monedas") { for (let i = 0; i < 3; i++) NZ.soltar(M, "moneda", x, y); return; }
    if (que === "objeto") { if (NZ.R.sale(0.05)) NZ.pedestal(M, NZ.sacarObjeto(M.run, "tesoro"), x, y); else NZ.soltar(M, "moneda", x, y); return; }
    if (que === "sticker") { NZ.soltar(M, "sticker", x, y, { id: NZ.sacarObjeto(M.run, "kiosco", "sticker") }); return; }
    NZ.soltar(M, que === "caja" ? "caja-carton" : que, x, y);
  }

  // ---- celdas que se rompen ------------------------------------------------------------------
  function golpearCelda(M, x, y, dano) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T), i = ty * M.s.W + tx;
    const c = M.s.celdas[i];
    if (c === C.BOLSA || c === C.ESTUFA) {
      M.s.vida[i] = Math.max(0, M.s.vida[i] - 1);
      if (M.s.vida[i] === 0) romperCelda(M, tx, ty);
      else NZ.sonido(c === C.BOLSA ? "bolsa" : "apagar");
    } else if (c === C.GARRAFA) romperCelda(M, tx, ty);
  }
  function romperCelda(M, tx, ty, porBomba) {
    const i = ty * M.s.W + tx, c = M.s.celdas[i];
    const p = NZ.centroCelda(tx, ty);
    if (c === C.ROCA || c === C.ROCAX) {
      M.s.celdas[i] = C.SUELO;
      NZ.particulas(M, p.x, p.y, "#9a948a", 10, 2.2);
      if (c === C.ROCAX) {
        const r = M.run.azar;
        const que = r.f() < 0.12 ? "objeto" : r.f() < 0.5 ? "bomba" : r.f() < 0.7 ? "corazon-medio" : "moneda";
        if (que === "objeto") NZ.pedestal(M, NZ.sacarObjeto(M.run, "secreta"), p.x, p.y); else NZ.soltar(M, que, p.x, p.y);
        NZ.sonido("secreto");
      }
      M.rotas.push(i);
    } else if (c === C.BOLSA) {
      M.s.celdas[i] = C.SUELO;
      NZ.particulas(M, p.x, p.y, "#3e5a3a", 10, 2);
      NZ.sonido("bolsa");
      const prob = M.run.chapita === "ch-rata" ? 0.35 : 0.2;
      if (M.run.azar.f() < prob) NZ.soltar(M, M.run.azar.elige(["moneda", "moneda", "corazon-medio", "bomba", "llave"]), p.x, p.y);
      else if (M.run.azar.f() < 0.12) NZ.crearEnemigo(M, M.run.prof >= 3 ? "cucaracha" : "mosca", p.x, p.y);
      M.rotas.push(i);
    } else if (c === C.ESTUFA) {
      M.s.celdas[i] = C.SUELO; M.s.vida[i] = 0;
      NZ.efecto(M, "humo", p.x, p.y - 6, 4);
      NZ.sonido("apagar");
      M.rotas.push(i);
    } else if (c === C.GARRAFA) {
      M.s.celdas[i] = C.SUELO;
      M.rotas.push(i);
      NZ.explosion(M, p.x, p.y, { radio: 70, dano: 40, daJugador: 2 });
    }
  }

  // ---- bombas y explosiones ------------------------------------------------------------------
  NZ.ponerBomba = (M, x, y, o = {}) => M.bombas.push({ x, y, t: o.t ?? 90, grande: !!o.grande, dueno: o.dueno || "jugador", vx: o.vx || 0, vy: o.vy || 0, r: 8 });
  NZ.explosion = (M, x, y, o = {}) => {
    const radio = o.radio || 68, dano = o.dano ?? 60;
    NZ.efecto(M, "explosion", x, y, 17, { dur: 2, escala: radio > 80 ? 1.4 : 1 });
    NZ.temblor(M, 6, 18);
    NZ.sonido("explosion");
    NZ.particulas(M, x, y, "#ffb040", 18, 3.5, 30);
    const J = M.run.J;
    if (o.daJugador !== 0 && Math.hypot(J.x - x, J.y - y) < radio + J.r) NZ.danarJugador(M, o.daJugador || 2, { x, y, nombre: "explosión" });
    if (o.aEnemigos !== false) for (const e of M.enemigos) if (Math.hypot(e.x - x, e.y - y) < radio + e.r) NZ.danarEnemigo(M, e, dano, { x, y });
    // rompe celdas alrededor
    const tx0 = Math.floor((x - radio) / T), tx1 = Math.floor((x + radio) / T), ty0 = Math.floor((y - radio) / T), ty1 = Math.floor((y + radio) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 1 || ty < 1 || tx >= M.s.W - 1 || ty >= M.s.H - 1) continue;
      const p = NZ.centroCelda(tx, ty);
      if (Math.hypot(p.x - x, p.y - y) > radio + 10) continue;
      const c = M.s.celdas[ty * M.s.W + tx];
      if (c === C.ROCA || c === C.ROCAX || c === C.BOLSA || c === C.ESTUFA || c === C.GARRAFA) romperCelda(M, tx, ty, true);
    }
    // abre paredes secretas cercanas
    for (const p of M.s.puertas) {
      if (!p.oculta || p.abierta) continue;
      const c = NZ.centroCelda(p.tx, p.ty);
      if (Math.hypot(c.x - x, c.y - y) < radio + 26) { p.abierta = true; p.descubierta = true; NZ.sonido("secreto"); M.run.estadoSala(p.hacia).descubierta = true; }
    }
    // empuja cosas
    for (const k of M.cosas) { const d = Math.hypot(k.x - x, k.y - y); if (d < radio * 1.4 && d > 0) { k.vx += (k.x - x) / d * 4; k.vy += (k.y - y) / d * 4; } }
    if (M.run.chapita === "ch-boom") NZ.zona(M, "fuego", x, y, 26, 180, { daEnemigo: 1 });
  };
  function pasoBombas(M) {
    for (const b of M.bombas) {
      b.x += b.vx; b.y += b.vy; b.vx *= 0.88; b.vy *= 0.88;
      if (--b.t <= 0) {
        b.muerta = true;
        const grande = b.grande || (b.dueno === "jugador" && M.run.J.b.bombaGrande);
        NZ.explosion(M, b.x, b.y, { radio: grande ? 92 : 68, dano: grande ? 120 : 60, daJugador: 2, aEnemigos: b.dueno !== "jefe" });
      }
    }
    M.bombas = M.bombas.filter(b => !b.muerta);
  }

  // ---- zonas (charcos, fuego, rayado, humo, parlante) -----------------------------------------
  NZ.zona = (M, tipo, x, y, r, vida, o = {}) => { const z = { tipo, x, y, r, vida, vidaMax: vida, daJugador: o.daJugador || 0, daEnemigo: o.daEnemigo || 0, t: 0, atrae: !!o.atrae, dueno: o.dueno || null }; M.zonas.push(z); return z; };
  const NOMBRE_ZONA = { "charco-verde": "UN CHARCO", fuego: "EL FUEGO", spray: "UN RAYADO", toner: "EL TÓNER", aceite: "UNA MANCHA DE ACEITE", humo: "EL HUMO" };
  function pasoZonas(M) {
    const J = M.run.J;
    for (const z of M.zonas) {
      z.t++;
      if (z.daJugador && !J.vuela && !M.run.tiene("bototos") && Math.hypot(J.x - z.x, J.y - z.y) < z.r && z.t % 4 === 0) NZ.danarJugador(M, z.daJugador, { x: z.x, y: z.y, nombre: NOMBRE_ZONA[z.tipo] || z.tipo });
      if (z.daEnemigo && z.t % 12 === 0) for (const e of M.enemigos) if (!e.vuela && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) NZ.danarEnemigo(M, e, M.run.J.dano * 0.5 * z.daEnemigo, null);
      if (z.atrae) for (const e of M.enemigos) { if (e.jefe) continue; const a = Math.atan2(z.y - e.y, z.x - e.x); e.kx = (e.kx || 0) + Math.cos(a) * 0.12; e.ky = (e.ky || 0) + Math.sin(a) * 0.12; }
      if (--z.vida <= 0 || (z.dueno && z.dueno.muerto)) z.muerta = true;
    }
    M.zonas = M.zonas.filter(z => !z.muerta);
  }

  // ---- cosas que se recogen ------------------------------------------------------------------
  NZ.soltar = (M, tipo, x, y, o = {}) => {
    let t = tipo;
    if (t === "moneda") {
      const r = NZ.R.f() + (M.run.chapita === "ch-peso" ? 0.08 : 0);
      t = r > 0.985 ? "moneda-500" : r > 0.9 ? "moneda-100" : "moneda-10";
    }
    if (t === "corazon" && NZ.R.sale(0.25)) t = "corazon-medio";
    if (t === "bomba" && NZ.R.sale(0.08)) t = "bomba-doble";
    const a = NZ.R.f() * Math.PI * 2;
    const k = { tipo: t, x, y, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, r: 8, t: 0, ...o };
    M.cosas.push(k);
    return k;
  };
  NZ.pedestal = (M, id, x, y, o = {}) => {
    if (!id) return null;
    const k = { tipo: "pedestal", id, x, y, vx: 0, vy: 0, r: 12, t: 0, fijo: true, precio: o.precio || 0, corazones: o.corazones || 0 };
    M.cosas.push(k);
    if (!o.sinRegistro) M.run.verObjeto(id);
    return k;
  };
  function recoger(M, k) {
    const run = M.run, J = run.J;
    const t = k.tipo;
    if (t.startsWith("corazon-azul")) { if (NZ.sumarAzul(run, t.endsWith("medio") ? 1 : 2) <= 0) return false; NZ.sonido("corazon"); return true; }
    if (t.startsWith("corazon")) {
      if (J.rojo >= J.cont) return false;
      let n = t.endsWith("medio") ? 1 : 2;
      if (run.chapita === "ch-corazon" && NZ.R.sale(0.2)) n *= 2;
      NZ.curar(run, n); NZ.sonido("corazon"); return true;
    }
    if (t.startsWith("moneda")) { if (run.monedas >= 99) return false; run.monedas = Math.min(99, run.monedas + { "moneda-10": 1, "moneda-100": 5, "moneda-500": 10 }[t]); NZ.sonido("moneda"); return true; }
    if (t === "bomba" || t === "bomba-doble") { if (run.bombas >= 99) return false; run.bombas = Math.min(99, run.bombas + (t === "bomba" ? 1 : 2)); NZ.sonido("recoger"); return true; }
    if (t === "llave") { if (run.llaves >= 99) return false; run.llaves++; NZ.sonido("llave"); return true; }
    if (t === "bateria") { const a = run.activo; if (!a || NZ.OBJ[a.id].carga === 0 || a.carga >= NZ.OBJ[a.id].carga) return false; a.carga = NZ.OBJ[a.id].carga; NZ.sonido("carga"); return true; }
    if (t === "sticker") { if (run.sticker) NZ.soltar(M, "sticker", J.x, J.y + 18, { id: run.sticker, dejar: true }); run.sticker = k.id; NZ.mostrarObjeto(M, k.id); return true; }
    if (t === "chapita") { if (run.chapita) NZ.soltar(M, "chapita", J.x, J.y + 18, { id: run.chapita, dejar: true }); run.chapita = k.id; NZ.recalcular(run); NZ.mostrarObjeto(M, k.id); return true; }
    if (t === "caja-carton") { abrirCaja(M, k, false); return true; }
    if (t === "caja-fuerte") {
      if (run.chapita !== "ch-llave" && !run.tiene("pendrive")) { if (run.llaves <= 0) return false; run.llaves--; }
      abrirCaja(M, k, true); return true;
    }
    return false;
  }
  function abrirCaja(M, k, fuerte) {
    NZ.sonido("caja");
    const r = M.run.azar;
    if (fuerte && r.sale(0.25)) { NZ.pedestal(M, NZ.sacarObjeto(M.run, "tesoro"), k.x, k.y); return; }
    const n = fuerte ? r.i(3, 5) : r.i(2, 3);
    for (let i = 0; i < n; i++) NZ.soltar(M, r.elige(["moneda", "moneda", "corazon", "bomba", "llave", "moneda"]), k.x, k.y);
    if (!fuerte && r.sale(0.08)) NZ.soltar(M, "sticker", k.x, k.y, { id: NZ.sacarObjeto(M.run, "kiosco", "sticker") });
  }
  function pasoCosas(M) {
    const run = M.run, J = run.J;
    for (const k of M.cosas) {
      k.t++;
      if (!k.fijo) {
        k.vx *= 0.88; k.vy *= 0.88;
        NZ.mover(M, k, k.vx, k.vy, false);
      }
      if (k.t < 20 && !k.fijo) continue;  // recién soltada: se ve volar un poco
      const d = Math.hypot(J.x - k.x, J.y - k.y);
      if (k.dejar) { if (d > k.r + J.r + 8) k.dejar = false; continue; }  // lo que soltaste al cambiar: primero hay que alejarse
      if (k.tipo === "pedestal") {
        if (d < k.r + J.r + 2 && !k.tomado) intentarPedestal(M, k);
        continue;
      }
      if (k.precio && d < k.r + J.r + 2) { intentarComprar(M, k); continue; }
      if (d < k.r + J.r + 2) { if (recoger(M, k)) k.muerta = true; else if (d > 0) { k.vx += (k.x - J.x) / d * 1.2; k.vy += (k.y - J.y) / d * 1.2; } }
    }
    M.cosas = M.cosas.filter(k => !k.muerta);
  }
  function intentarComprar(M, k) {
    const run = M.run;
    if (k.espera > 0) { k.espera--; return; }
    const precio = NZ.precio(run, k.precio);
    if (run.monedas < precio) { k.espera = 40; NZ.texto3d(M, "FALTAN $" + (precio - run.monedas) * 10, k.x, k.y - 20, "#ff6a5a"); NZ.sonido("no"); return; }
    run.monedas -= precio;
    const copia = Object.assign({}, k, { precio: 0 });
    if (recoger(M, copia)) { k.muerta = true; NZ.sonido("compra"); } else { run.monedas += precio; k.espera = 40; }
  }
  NZ.precio = (run, base) => Math.max(1, Math.round(base * (run.tiene("abono") ? 0.5 : 1) * (run.tiene("cookies") ? 0.85 : 1)));
  function intentarPedestal(M, k) {
    const run = M.run, J = run.J;
    if (k.espera > 0) { k.espera--; return; }
    if (k.precio) {
      const precio = NZ.precio(run, k.precio);
      if (run.monedas < precio) { k.espera = 40; NZ.texto3d(M, "FALTAN $" + (precio - run.monedas) * 10, k.x, k.y - 26, "#ff6a5a"); NZ.sonido("no"); return; }
      run.monedas -= precio;
    }
    if (k.corazones) {  // backstage: se paga con contenedores
      if (J.cont >= k.corazones * 2) { J.cont -= k.corazones * 2; J.rojo = Math.min(J.rojo, J.cont); }
      else if (J.azul >= 6) { J.azul -= 6; }
      else { k.espera = 40; NZ.texto3d(M, "NO TE ALCANZA EL CORAZÓN", k.x, k.y - 26, "#ff6a5a"); NZ.sonido("no"); return; }
      if (J.cont <= 0 && J.azul <= 0) J.azul = 1;
      run.backstageTomado = true;
    }
    k.tomado = true; k.muerta = true;
    NZ.tomarObjeto(M, k.id, k);
    // en las salas con varios pedestales gratis (backstage), los otros desaparecen
    if (M.s.sala.tipo === "backstage") for (const o of M.cosas) if (o.tipo === "pedestal" && o !== k && !o.precio) { o.muerta = true; NZ.efecto(M, "humo", o.x, o.y - 10, 4); }
  }

  // ---- pasos de todo ---------------------------------------------------------------------------
  NZ.pasoMundo = M => {
    if (M.pausaGolpe > 0) { M.pausaGolpe--; return; }
    M.reloj++;
    if (M.congelado > 0) M.congelado--;
    NZ.pasoJugador(M);
    NZ.pasoFamiliares && NZ.pasoFamiliares(M);
    NZ.pasoEnemigos(M);
    NZ.pasoEsperas(M);
    pasoLagrimas(M);
    pasoBalas(M);
    pasoBombas(M);
    pasoZonas(M);
    pasoCosas(M);
    for (const e of M.efectos) e.t++;
    M.efectos = M.efectos.filter(e => e.t < e.cuadros * e.dur);
    for (const p of M.particulas) { p.t++; p.x += p.vx; p.y += p.vy; p.vx *= 0.92; p.vy = p.vy * 0.92 + 0.08; }
    M.particulas = M.particulas.filter(p => p.t < p.vida);
    for (const t of M.textos) { t.vida--; t.y -= 0.4; }
    M.textos = M.textos.filter(t => t.vida > 0);
    for (const a of M.arcos) a.t--;
    M.arcos = M.arcos.filter(a => a.t > 0);
    if (M.rayo && --M.rayo.t <= 0) M.rayo = null;
    // avisos en el suelo: dónde va a caer algo, y baldosas que se prenden y después queman
    for (const m of M.marcas) m.t--;
    M.marcas = M.marcas.filter(m => m.t > 0);
    const J = M.run.J, jx = Math.floor(J.x / T), jy = Math.floor(J.y / T);
    for (const b of M.baldosas) {
      b.t++;
      if (b.t > b.aviso && b.t <= b.aviso + b.quema && !J.vuela && b.celdas.some(([x, y]) => x === jx && y === jy)) NZ.danarJugador(M, 1, { x: J.x, y: J.y + 1, nombre: b.codigo ? "línea de código" : "pista de baile" });
    }
    M.baldosas = M.baldosas.filter(b => b.t <= b.aviso + b.quema);
    if (M.carril && --M.carril.t <= 0) M.carril = null;
    if (M.flash > 0) M.flash--;
    if (M.temblorT > 0) M.temblorT--; else M.temblor = 0;
    NZ.revisarLimpia(M);
  };
})();
