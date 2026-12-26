// NOISAAC (15.2) · Noise: moverse, disparar (normal, cargado o rayo), bombas, objeto activo, sticker,
// pinchos y estufas, toque de enemigos, puertas (con llave) y familiares.
"use strict";
(() => {
  const NZ = window.NZ;
  const T = NZ.T, C = NZ.CELDA;

  NZ.pasoJugador = M => {
    const run = M.run, J = run.J, E = NZ.entrada;
    if (J.inv > 0) J.inv--;
    if (J.golpe > 0) J.golpe--;
    if (run.dios > 0 && --run.dios === 0) NZ.recalcular(run);
    if (run.pedal > 0 && --run.pedal === 0) NZ.recalcular(run);
    if (run.invisible > 0) run.invisible--;
    if (M.muerte) return;
    // moverse (respuesta inmediata, con un poco de inercia)
    const vmax = 2.45 * J.velocidad;
    J.vx += (E.mx * vmax - J.vx) * 0.3;
    J.vy += (E.my * vmax - J.vy) * 0.3;
    NZ.mover(M, J, J.vx, J.vy, J.vuela);
    const rapidez = Math.hypot(J.vx, J.vy);
    if (rapidez > 0.35) {
      J.paso += rapidez * 0.09;
      J.cuerpo = Math.abs(J.vx) > Math.abs(J.vy) ? (J.vx > 0 ? "der" : "izq") : (J.vy > 0 ? "abajo" : "arriba");
    } else J.paso = 0;
    // historial para el cassette (3 s)
    if (M.reloj % 6 === 0) { J.historial.push({ x: J.x, y: J.y, rojo: J.rojo, azul: J.azul }); if (J.historial.length > 30) J.historial.shift(); }

    // pinchos y estufas
    const c = NZ.celda(M, J.x, J.y);
    if (!J.vuela && !run.tiene("bototos") && (c === C.PINCHOS || (c === C.PINCHOSMOV && M.reloj % 120 < 60))) NZ.danarJugador(M, 1, { x: J.x, y: J.y + 1, nombre: "pinchos" });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = J.x + dx * (J.r + 3), y = J.y + dy * (J.r + 3);
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (NZ.celda(M, x, y) === C.ESTUFA && M.s.vida[ty * M.s.W + tx] > 0) NZ.danarJugador(M, 1, { x: tx * T + 16, y: ty * T + 16, nombre: "fuego" });
    }
    // tocar enemigos
    for (const e of M.enemigos) {
      if (e.muerto || e.invisible || e.contacto === false || e.intangible || e.nuevo > 0) continue;
      if (Math.hypot(e.x - J.x, (e.y - (e.alto || 0)) - (J.y - 4)) < e.r + J.r - 2) {
        if (run.tiene("chaqueta") && M.reloj % 10 === 0) NZ.danarEnemigo(M, e, J.dano * 0.6, J);
        NZ.danarJugador(M, e.jefe ? (e.danoToque || 1) : 1, e);
      }
    }

    // disparar
    const disparando = E.dx || E.dy;
    if (disparando) J.mira = E.dx > 0 ? "der" : E.dx < 0 ? "izq" : E.dy < 0 ? "arriba" : "abajo";
    else if (rapidez > 0.35) J.mira = J.cuerpo;
    J.disparando = !!disparando;
    if (J.enfriamiento > 0) J.enfriamiento--;
    if (J.b.carga) {  // FASO: cargar y soltar
      if (disparando) { J.carga = Math.min(70, J.carga + 60 / J.demora * 1.6); J.dirCarga = [E.dx, E.dy]; }
      else if (J.carga > 0) {
        if (J.carga >= 70) nube(M, J.dirCarga);
        else if (J.carga > 15) NZ.disparar(M, J.dirCarga[0], J.dirCarga[1]);
        J.carga = 0;
      }
    } else if (disparando && J.enfriamiento <= 0) {
      NZ.disparar(M, E.dx, E.dy);
      J.enfriamiento = J.b.rayo ? Math.max(8, J.demora) : J.demora;
      for (const f of run.familiares) if (f.tipo === "dron") NZ.crearLagrima(M, Math.atan2(E.dy, E.dx), 0, { x: f.x, y: f.y - 8, dano: J.dano * 0.6, familiar: true });
    }

    // bomba, objeto activo, sticker
    if (E.nuevo.bomba && run.bombas > 0) {
      run.bombas--;
      NZ.ponerBomba(M, J.x, J.y + 4, { grande: J.b.bombaGrande });
      NZ.sonido("mecha");
    }
    if (E.nuevo.activo) NZ.usarActivo(M);
    if (E.nuevo.sticker && run.sticker) NZ.usarSticker(M);

    // puertas: con llave se abren al tocarlas; las abiertas llevan a la otra sala
    const tx = Math.floor(J.x / T), ty = Math.floor(J.y / T);
    for (const p of M.s.puertas) {
      const d = Math.hypot(J.x - (p.tx * T + 16), J.y - (p.ty * T + 16));
      if (p.llave && !p.cerrada && d < 30) {
        if (run.tiene("pendrive")) { p.llave = false; p.abierta = true; NZ.sonido("abrir"); }
        else if (run.llaves > 0) { run.llaves--; p.llave = false; p.abierta = true; NZ.sonido("abrir"); }
        else if (!M.avisoLlave) { M.avisoLlave = 60; NZ.texto3d(M, "NECESITAS UNA LLAVE", J.x, J.y - 34, "#e8c040"); }
      }
      if (p.abierta && !p.cerrada && !p.llave && tx === p.tx && ty === p.ty) M.salida = p;
    }
    if (M.avisoLlave > 0) M.avisoLlave--;
    // la escotilla al piso siguiente
    if (M.escotilla && M.escotilla.abierta && Math.hypot(J.x - M.escotilla.x, J.y - M.escotilla.y) < 13) M.bajar = true;
  };

  function nube(M, [dx, dy]) {
    const J = M.run.J;
    const vel = 3.2;
    M.lagrimas.push({ x: J.x, y: J.y - 12, z: 10, vx: dx * vel, vy: dy * vel, ang: Math.atan2(dy, dx), vida: J.alcance / vel, vidaMax: J.alcance / vel,
      dano: J.dano * 3.2, tam: 16, r: 14, flags: { atraviesa: true, espectral: true }, color: "normal", golpeados: new Set(), rebotes: 0, t: 0, onda: 0,
      alMorir: true });
    NZ.zona(M, "humo", J.x + dx * 60, J.y + dy * 60, 40, 200, { daEnemigo: 1 });
    NZ.sonido("nube");
  }

  // ---- familiares ----------------------------------------------------------------------------
  NZ.crearFamiliar = (run, tipo) => {
    const f = { tipo, x: run.J.x, y: run.J.y, t: 0, enfria: 0, ang: run.familiares.length * 1.7 };
    if (tipo === "firewall") f.bloquea = true;
    run.familiares.push(f);
  };
  NZ.pasoFamiliares = M => {
    const run = M.run, J = run.J;
    run.familiares.forEach((f, i) => {
      f.t++;
      const objetivo = masCercano(M, f, 220);
      if (f.tipo === "firewall") {
        f.ang += 0.07; f.x = J.x + Math.cos(f.ang) * 28; f.y = J.y - 8 + Math.sin(f.ang) * 28;
        for (const e of M.enemigos) if (!e.muerto && Math.hypot(e.x - f.x, e.y - f.y) < e.r + 8 && f.t % 8 === 0) NZ.danarEnemigo(M, e, 2.5, f);
        return;
      }
      if (f.tipo === "ratita" && objetivo && Math.hypot(objetivo.x - J.x, objetivo.y - J.y) < 140) {
        const a = Math.atan2(objetivo.y - f.y, objetivo.x - f.x);
        f.x += Math.cos(a) * 2.2; f.y += Math.sin(a) * 2.2;
        if (Math.hypot(objetivo.x - f.x, objetivo.y - f.y) < objetivo.r + 6 && f.t % 18 === 0) NZ.danarEnemigo(M, objetivo, 4, f);
        return;
      }
      if (f.tipo === "paloma") {
        const meta = objetivo || { x: J.x + 30, y: J.y - 30 };
        f.x += (meta.x - f.x) * 0.03; f.y += (meta.y - 26 - f.y) * 0.03;
        if (objetivo && ++f.enfria > 80) { f.enfria = 0; M.lagrimas.push({ x: f.x, y: f.y, z: 26, vx: 0, vy: 0.4, ang: Math.PI / 2, vida: 40, vidaMax: 40, dano: 8, tam: 8, r: 6, flags: {}, color: "normal", golpeados: new Set(), rebotes: 0, t: 0, onda: 0 }); }
        return;
      }
      // seguir en fila detrás de Noise
      const lider = i === 0 ? { x: J.x, y: J.y } : run.familiares[i - 1];
      const d = Math.hypot(lider.x - f.x, lider.y - f.y);
      if (d > 22) { f.x += (lider.x - f.x) * 0.12; f.y += (lider.y - f.y) * 0.12; }
      if (f.tipo === "bot" && objetivo && ++f.enfria > 42) {
        f.enfria = 0;
        NZ.crearLagrima(M, Math.atan2(objetivo.y - f.y, objetivo.x - f.x), 0, { x: f.x, y: f.y - 8, dano: 3.5, familiar: true });
      }
    });
  };
  function masCercano(M, p, max) {
    let mejor = null, d = max;
    for (const e of M.enemigos) { if (e.muerto || e.invisible) continue; const dd = Math.hypot(e.x - p.x, e.y - p.y); if (dd < d) { d = dd; mejor = e; } }
    return mejor;
  }
  NZ.masCercano = masCercano;
})();
