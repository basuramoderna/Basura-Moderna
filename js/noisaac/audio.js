// NOISAAC (15.2) · audio: música y efectos sintetizados en el navegador (Web Audio), sin archivos.
// Estilos: punk y hardcore en chiptune, vaporwave y mallsoft, breakcore y glitch internetcore.
// Cada canción se arma con una semilla (siempre suena igual) y se programa en semicorcheas.
// Respeta «bm-sonido» del sitio (no = silencio) y los volúmenes del álbum.
"use strict";
(() => {
  const NZ = window.NZ;
  let ctx = null, maestro, busMusica, filtroMusica, busEfectos, envioSala, envioEco, distorsion, pulso25, pulso12, ruidoBlanco, ruidoChip;
  let activado = true;
  try { activado = localStorage.getItem("bm-sonido") !== "no"; } catch {}
  let volMusica = 0.7, volEfectos = 0.8;
  let cancion = null, paso = 0, siguiente = 0, temporizador = 0, inicioCancion = 0, ultimoPulso = -1, intensidad = 1;
  const nota = m => 440 * Math.pow(2, (m - 69) / 12);

  let gesto = false;  // el navegador deja crear el audio solo después de un clic o una tecla
  function iniciar() {
    if (!activado || !gesto) return false;
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    ctx = new C();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    maestro = ctx.createGain(); maestro.gain.value = 0.85; maestro.connect(comp);
    filtroMusica = ctx.createBiquadFilter(); filtroMusica.type = "lowpass"; filtroMusica.frequency.value = 18000; filtroMusica.connect(maestro);
    busMusica = ctx.createGain(); busMusica.gain.value = volMusica * 0.5; busMusica.connect(filtroMusica);
    busEfectos = ctx.createGain(); busEfectos.gain.value = volEfectos * 0.55; busEfectos.connect(maestro);
    // sala (reverb por convolución con un impulso de ruido que decae)
    const sala = ctx.createConvolver();
    sala.buffer = impulso(2.8, 2.4);
    const retorno = ctx.createGain(); retorno.gain.value = 0.55;
    sala.connect(retorno); retorno.connect(busMusica);
    envioSala = ctx.createGain(); envioSala.connect(sala);
    // eco (corchea con puntillo, se ajusta al tempo)
    const eco = ctx.createDelay(2), realim = ctx.createGain(), filtroEco = ctx.createBiquadFilter();
    realim.gain.value = 0.36; filtroEco.type = "lowpass"; filtroEco.frequency.value = 2600;
    eco.connect(filtroEco); filtroEco.connect(realim); realim.connect(eco); filtroEco.connect(busMusica);
    envioEco = ctx.createGain(); envioEco.connect(eco);
    envioEco.eco = eco;
    // distorsión (guitarras chiptune y reese)
    distorsion = ctx.createWaveShaper();
    const curva = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curva[i] = Math.tanh(x * 6) * 0.8; }
    distorsion.curve = curva; distorsion.oversample = "2x";
    const postDist = ctx.createBiquadFilter(); postDist.type = "lowpass"; postDist.frequency.value = 3200;
    distorsion.connect(postDist); postDist.connect(busMusica);
    // ondas de pulso 25 % y 12,5 % (el sonido de las consolas de 8 bits)
    pulso25 = ondaPulso(0.25); pulso12 = ondaPulso(0.125);
    ruidoBlanco = bufferRuido(1);
    ruidoChip = bufferRuido(8);
    document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (activado) ctx.resume(); });
    return true;
  }
  function impulso(seg, decae) {
    const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decae); }
    return b;
  }
  function ondaPulso(ancho) {
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * ancho);
    return ctx.createPeriodicWave(re, im);
  }
  // ruido; «grueso» repite cada muestra varias veces: suena como el ruido de una consola vieja
  function bufferRuido(grueso) {
    const n = ctx.sampleRate, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) { if (i % grueso === 0) v = Math.random() * 2 - 1; d[i] = v; }
    return b;
  }

  // ---- instrumentos ------------------------------------------------------------------------------
  // o: { a (ataque), filtro, q, desafinar (cents), fin (frecuencia final), sala, eco, destino, vib }
  function tono(tipo, frec, t, dur, vol, o = {}) {
    const g = ctx.createGain();
    const osc = ctx.createOscillator();
    if (tipo === "p25") osc.setPeriodicWave(pulso25); else if (tipo === "p12") osc.setPeriodicWave(pulso12); else osc.type = tipo;
    osc.frequency.setValueAtTime(frec, t);
    if (o.fin) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.fin), t + dur);
    if (o.desafinar) osc.detune.value = o.desafinar;
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.detune); l.start(t); l.stop(t + dur + 0.1); }
    const a = o.a ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    if (o.sostener) g.gain.setValueAtTime(vol, t + Math.max(a, dur - o.sostener));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let salida = g;
    osc.connect(g);
    if (o.filtro) { const f = ctx.createBiquadFilter(); f.type = o.tipoFiltro || "lowpass"; f.frequency.setValueAtTime(o.filtro, t); if (o.filtroFin) f.frequency.exponentialRampToValueAtTime(o.filtroFin, t + dur); f.Q.value = o.q || 0.7; g.connect(f); salida = f; }
    salida.connect(o.destino || busMusica);
    if (o.sala) { const s = ctx.createGain(); s.gain.value = o.sala; salida.connect(s); s.connect(envioSala); }
    if (o.eco) { const s = ctx.createGain(); s.gain.value = o.eco; salida.connect(s); s.connect(envioEco); }
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function ruido(t, dur, vol, tipoF, frec, o = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = o.chip ? ruidoChip : ruidoBlanco;
    s.loop = true;
    s.loopStart = Math.random() * 0.5;
    f.type = tipoF; f.frequency.setValueAtTime(frec, t); f.Q.value = o.q || 0.8;
    if (o.fin) f.frequency.exponentialRampToValueAtTime(o.fin, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.a || 0.002));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.destino || busMusica);
    if (o.sala) { const e = ctx.createGain(); e.gain.value = o.sala; g.connect(e); e.connect(envioSala); }
    s.start(t, s.loopStart); s.stop(t + dur + 0.05);
  }
  const bateria = {
    K: (t, v = 1, chip) => { tono("sine", 160, t, 0.16, 0.55 * v, { fin: 42 }); if (chip) ruido(t, 0.02, 0.12 * v, "lowpass", 900, { chip: true }); else tono("square", 900, t, 0.008, 0.08 * v); },
    S: (t, v = 1, chip, sala = 0) => { ruido(t, 0.16, 0.32 * v, "bandpass", chip ? 2400 : 1800, { chip, q: 0.6, sala }); tono("triangle", 200, t, 0.07, 0.18 * v, { fin: 150 }); },
    g: (t, v = 1, chip) => ruido(t, 0.05, 0.08 * v, "bandpass", 2200, { chip }),
    h: (t, v = 1, chip) => ruido(t, 0.03, 0.07 * v, "highpass", chip ? 6000 : 8000, { chip }),
    o: (t, v = 1, chip) => ruido(t, 0.18, 0.06 * v, "highpass", 7000, { chip }),
    r: (t, v = 1) => { ruido(t, 0.3, 0.04 * v, "highpass", 9000); tono("square", 5200, t, 0.05, 0.008 * v); },
    C: (t, v = 1, chip) => ruido(t, 0.9, 0.14 * v, "highpass", 5500, { chip }),
    T: (t, v = 1, nivel = 0) => tono("sine", 190 - nivel * 30, t, 0.14, 0.32 * v, { fin: 90 - nivel * 10 }),
    M: (t, v = 1) => { ruido(t, 0.09, 0.18 * v, "bandpass", 3400, { q: 18 }); tono("triangle", 1700, t, 0.06, 0.05 * v); }  // yunque (la fábrica)
  };
  function powerChord(raiz, t, dur, vol, muteado) {
    for (const k of [0, 7, 12]) tono("p25", nota(raiz + k), t, dur, vol, { destino: distorsion, filtro: muteado ? 900 : 2400, a: 0.002 });
  }
  function campana(m, t, vol, o = {}) {
    tono("sine", nota(m), t, o.dur || 0.6, vol, { eco: o.eco ?? 0.3, sala: 0.2 });
    tono("sine", nota(m) * 3.01, t, 0.15, vol * 0.25);
  }
  function piano(m, t, dur, vol, o = {}) {
    tono("triangle", nota(m), t, dur, vol, { a: 0.01, filtro: 1800, sala: o.sala ?? 0.35, eco: o.eco ?? 0, desafinar: o.desafinar || 0 });
    tono("sine", nota(m + 12), t, dur * 0.6, vol * 0.3, { desafinar: o.desafinar || 0 });
  }
  function colchon(notas, t, dur, vol, o = {}) {
    for (const m of notas) for (const d of [-9, 9]) tono("sawtooth", nota(m), t, dur, vol, { a: o.a ?? 0.35, sostener: dur * 0.5, filtro: o.filtro || 1100, desafinar: d + (o.desafinar || 0), sala: o.sala ?? 0.6, vib: [0.35, 9] });
  }
  function reese(m, t, dur, vol, o = {}) {
    for (const d of [-14, 14]) tono("sawtooth", nota(m), t, dur, vol, { filtro: o.filtro || 520, filtroFin: o.filtroFin || 300, desafinar: d, destino: o.sucio ? distorsion : busMusica, a: 0.01 });
    tono("sine", nota(m - 12), t, dur, vol * 1.4, { a: 0.01 });
  }

  // ---- teoría mínima -------------------------------------------------------------------------
  const CAL = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], d7: [0, 4, 7, 10], s6: [0, 4, 7, 9], dis: [0, 1, 6, 7] };
  const ESC = { penta: [0, 3, 5, 7, 10], menor: [0, 2, 3, 5, 7, 8, 10], dorica: [0, 2, 3, 5, 7, 9, 10], frigia: [0, 1, 3, 5, 7, 8, 10], mayor: [0, 2, 4, 5, 7, 9, 11] };
  const enEscala = (raiz, esc, grado) => { const n = esc.length, o = Math.floor(grado / n); return raiz + esc[((grado % n) + n) % n] + 12 * o; };
  // motivo de 32 semicorcheas: grados de la escala (o null) con duración en semicorcheas
  function motivo(r, densidad, salto = 2) {
    const m = [];
    let g = r.i(0, 4);
    for (let s = 0; s < 32;) {
      const largo = r.elige([2, 2, 2, 4, 1, 3]);
      if (r.sale(densidad)) { g = NZ.lim(g + r.i(-salto, salto), -2, 9); m.push({ s, g, d: largo }); }
      s += largo;
    }
    return m;
  }

  // ---- estilos ---------------------------------------------------------------------------------
  // cada estilo devuelve tocar(paso, t, semi) con semi = duración de una semicorchea
  function punk(p) {
    const r = NZ.azar("musica:" + p.id), lead = motivo(r, 0.75), lead2 = motivo(r, 0.8);
    return (n, t, semi) => {
      const compas = Math.floor(n / 16), s = n % 16, bloque = Math.floor(compas / 4) % 4;
      const coro = intensidad > 1 || bloque % 2 === 1, hardcore = p.hardcore;
      const [off] = p.prog[compas % p.prog.length], raiz = p.raiz + off;
      const relleno = compas % 4 === 3 && s >= 12;
      const breakdown = hardcore && bloque === 3 && intensidad === 1;
      // batería
      if (relleno) { if (s % 2 === 0) bateria.S(t, 0.8, true); else bateria.T(t, 0.8, (s - 12) >> 1); }
      else if (breakdown) { if ("x..x..x.x..x....".charAt(s) === "x") { bateria.K(t, 1, true); powerChord(raiz - 12, t, semi * 1.5, 0.05, true); } if (s === 8) bateria.S(t, 1, true, 0.3); if (s % 4 === 0) bateria.o(t, 0.6, true); }
      else if (coro && hardcore) { if (s % 2 === 0) { bateria.K(t, 0.8, true); bateria.S(t, 0.55, true); } bateria.h(t, 0.6, true); }  // blast
      else if (coro) { if (s % 4 === 0) bateria.K(t, 1, true); if (s % 4 === 2) bateria.S(t, 0.9, true); if (s % 2 === 0) bateria.h(t, 0.8, true); }  // skank
      else { if (s === 0 || s === 6 || s === 8 || (s === 10 && compas % 2)) bateria.K(t, 1, true); if (s === 4 || s === 12) bateria.S(t, 1, true); if (s % 2 === 0) bateria.h(t, 0.8, true); }
      if (s === 0 && compas % 4 === 0) bateria.C(t, 0.8, true);
      if (breakdown) return;
      // bajo (triángulo) en corcheas
      if (s % 2 === 0) tono("triangle", nota(raiz - 12 + (s === 14 ? 12 : 0)), t, semi * 1.8, 0.3, { a: 0.003 });
      // guitarra: muteada en la estrofa, abierta en el coro
      if (coro) { if (s === 0) powerChord(raiz, t, semi * 15, 0.045, false); else if (s % 2 === 0 && hardcore) powerChord(raiz, t, semi * 0.9, 0.03, true); }
      else if (s % 2 === 0) powerChord(raiz, t, semi * 0.8, 0.04, true);
      // melodía (pulso 12,5 %) en el coro
      if (coro) {
        const mot = compas % 4 < 2 ? lead : lead2, k = (compas % 2) * 16 + s;
        const nt = mot.find(x => x.s === k);
        if (nt) tono("p12", nota(enEscala(p.raiz + 24, p.escala, nt.g)), t, semi * nt.d * 0.92, 0.05, { a: 0.003, vib: [6, 8] });
      }
    };
  }
  function vapor(p) {
    const r = NZ.azar("musica:" + p.id), mel = motivo(r, 0.4, 2);
    return (n, t, semi) => {
      const compas = Math.floor(n / 16), s = n % 16, [off, cal] = p.prog[compas % p.prog.length], raiz = p.raiz + off;
      const desafinar = p.lento ? -45 : -20;  // «slowed»: todo un poco más grave
      if (s === 0) {
        colchon(CAL[cal].map(k => raiz + 12 + k), t, semi * 16, p.mall ? 0.018 : 0.022, { filtro: p.mall ? 800 : 1300, desafinar });
        tono("sine", nota(raiz - 12), t, semi * 7, 0.26, { a: 0.02, desafinar });
      }
      if (s === 8) tono("sine", nota(raiz - 12 + (compas % 2 ? 7 : 0)), t, semi * 7, 0.2, { a: 0.02, desafinar });
      if (!p.sinBateria) {
        if (s === 0 || s === 10) bateria.K(t, 0.7);
        if (s === 8) bateria.S(t, 0.5, false, 0.6);
        if (s % 2 === 0) bateria.h(t, s % 4 ? 0.4 : 0.6);
      } else if (s % 4 === 2) ruido(t, 0.05, 0.02, "highpass", 6000);
      // crujido de vinilo
      if (NZ.R.sale(0.18)) ruido(t + NZ.R.f() * semi, 0.004, 0.03, "highpass", 3000);
      // melodía
      const k = (compas % 2) * 16 + s, nt = mel.find(x => x.s === k);
      if (nt && compas % 8 >= 2) {
        const m = enEscala(p.raiz + 24, p.escala, nt.g);
        if (p.mall) campana(m, t, 0.06, { dur: 0.9, eco: 0.45 }); else piano(m, t, semi * nt.d * 1.6, 0.06, { eco: 0.35, desafinar });
      }
      // la campanita del mall cada 8 compases
      if (p.mall && compas % 8 === 7 && s === 0) [0, 4, 7].forEach((d, i) => campana(p.raiz + 36 + [7, 4, 0][i], t + i * semi * 3, 0.05, { dur: 1.2, eco: 0.5 }));
    };
  }
  const BREAK = "Kh.gSh.Kh.KSg.So";
  function breakcore(p) {
    const r = NZ.azar("musica:" + p.id), arpegio = motivo(r, 0.9, 3);
    const cortes = [];
    for (let c = 0; c < 16; c++) cortes.push(r.sale(0.45) ? [0, 1, 2, 3] : r.baraja([0, 1, 2, 3]));
    const rafaga = Array.from({ length: 16 }, () => r.sale(0.3) ? r.i(0, 3) : -1);
    return (n, t, semi) => {
      const compas = Math.floor(n / 16), s = n % 16, c = compas % 16;
      const [off, cal] = p.prog[compas % p.prog.length], raiz = p.raiz + off;
      const intro = intensidad === 1 && compas % 32 < 2, fuerte = intensidad > 1 || (compas % 16) >= 8;
      // batería: el break cortado en cuatro trozos que se reordenan cada compás
      const trozo = Math.floor(s / 4), fuente = cortes[c][trozo] * 4 + (s % 4);
      if (!intro) {
        if (rafaga[c] === trozo && fuerte) { bateria.S(t, 0.55); bateria.S(t + semi / 2, 0.45); }  // ráfaga en fusas
        else {
          const golpe = BREAK.charAt(fuente);
          if (golpe !== ".") bateria[golpe](t, golpe === "K" ? 1 : 0.85);
          if (fuerte && s % 2 === 1) bateria.h(t, 0.5);
        }
        if (p.industrial && (s === 3 || s === 11)) bateria.M(t, 0.9);
        if (s === 0 && compas % 8 === 0) bateria.C(t, 0.7);
      }
      // bajo reese
      if (s === 0 || s === 6 || s === 10) reese(raiz - 12, t, semi * (s === 0 ? 5.5 : 3.5), p.oscuro ? 0.05 : 0.04, { sucio: p.oscuro || p.industrial, filtro: p.oscuro ? 380 : 600 });
      // colchón triste (piano) y campanitas internetcore arriba
      if (s === 0 && !fuerte) for (const k of CAL[cal]) piano(raiz + 12 + k, t, semi * 14, 0.03, { sala: 0.5 });
      if (fuerte) {
        const k = (compas % 2) * 16 + s, nt = arpegio.find(x => x.s === k);
        if (nt) {
          const m = enEscala(p.raiz + 36, p.escala, nt.g);
          if (p.oscuro) tono("square", nota(m - 12), t, semi * 1.2, 0.025, { filtro: 1400, eco: 0.3 });
          else campana(m, t, 0.05, { dur: 0.35 });
        }
      }
      if (p.industrial && s % 4 === 0 && fuerte) powerChord(raiz, t, semi * 1.6, 0.03, true);
      // glitch: pitidos cortos y tartamudeos al azar
      if (p.glitch && NZ.R.sale(0.07)) { const m = enEscala(p.raiz + 36, p.escala, NZ.R.i(0, 10)); for (let k = 0; k < 3; k++) tono("square", nota(m), t + k * semi / 3, semi / 4, 0.02); }
      if (p.oscuro && s === 0 && compas % 4 === 0) colchon(CAL[cal].map(k => raiz + k), t, semi * 32, 0.012, { filtro: 600, sala: 0.8 });
    };
  }

  // ---- canciones -----------------------------------------------------------------------------
  const CANCIONES = {
    titulo:  { estilo: vapor, bpm: 80, raiz: 48, escala: ESC.mayor, prog: [[0, "M9"], [-3, "m9"], [5, "M7"], [7, "s6"]] },
    basural: { estilo: punk, bpm: 176, raiz: 40, escala: ESC.penta, prog: [[0], [-4], [3], [-2]] },
    caneria: { estilo: vapor, bpm: 72, raiz: 50, escala: ESC.dorica, lento: true, prog: [[0, "m9"], [-4, "M7"], [5, "m9"], [7, "d7"]] },
    cerro:   { estilo: punk, bpm: 186, raiz: 45, escala: ESC.penta, prog: [[0], [5], [-4], [-5]] },
    ensayo:  { estilo: punk, bpm: 200, raiz: 38, escala: ESC.frigia, hardcore: true, prog: [[0], [1], [0], [-2]] },
    fabrica: { estilo: breakcore, bpm: 172, raiz: 42, escala: ESC.frigia, industrial: true, prog: [[0, "m"], [1, "M"], [0, "m"], [-2, "M"]] },
    vagon:   { estilo: vapor, bpm: 88, raiz: 51, escala: ESC.mayor, mall: true, prog: [[0, "M7"], [-3, "m9"], [5, "M7"], [7, "s6"]] },
    cabina:  { estilo: breakcore, bpm: 174, raiz: 49, escala: ESC.menor, glitch: true, prog: [[0, "m9"], [-4, "M7"], [3, "M9"], [-2, "d7"]] },
    daemon:  { estilo: breakcore, bpm: 180, raiz: 47, escala: ESC.frigia, oscuro: true, prog: [[0, "m"], [1, "dis"], [-2, "m"], [1, "M"]] },
    kiosco:  { estilo: vapor, bpm: 96, raiz: 53, escala: ESC.mayor, mall: true, sinBateria: false, prog: [[0, "M9"], [5, "M7"], [-3, "m7"], [2, "m9"]] },
    secreta: { estilo: vapor, bpm: 66, raiz: 46, escala: ESC.dorica, sinBateria: true, lento: true, prog: [[0, "m9"], [5, "m9"], [-2, "M7"], [3, "M9"]] }
  };
  // versión jefe: el mismo piso, más rápido y siempre a todo; los pisos vaporwave pasan a breakcore con sus acordes
  function versionJefe(id) {
    const base = CANCIONES[id] || CANCIONES.basural;
    if (base.estilo === vapor) return Object.assign({}, base, { estilo: breakcore, bpm: 164, id: id + "-jefe", prog: base.prog });
    return Object.assign({}, base, { bpm: base.bpm + 8, id: id + "-jefe" });
  }

  function programar() {
    if (!ctx || !cancion) return;
    const semi = 60 / cancion.bpm / 4;
    while (siguiente < ctx.currentTime + 0.14) {
      try { cancion.tocar(paso, siguiente, semi); } catch (e) { console.error(e); }
      siguiente += semi;
      paso++;
    }
  }
  // jingles de una vez (muerte, victoria): [semicorchea, nota, largo]
  const JINGLES = {
    muerte: { bpm: 120, notas: [[0, 64, 3], [3, 63, 3], [6, 62, 3], [9, 61, 10]], onda: "p25", bajo: [[0, 40, 6], [6, 37, 12]] },
    victoria: { bpm: 168, notas: [[0, 64, 2], [2, 67, 2], [4, 71, 2], [6, 76, 6], [12, 74, 2], [14, 76, 10]], onda: "p12", bajo: [[0, 40, 8], [8, 45, 8], [16, 47, 12]] },
    piso: { bpm: 140, notas: [[0, 76, 2], [2, 71, 2], [4, 67, 2], [6, 64, 6]], onda: "p12", bajo: [] },
    jefe: { bpm: 150, notas: [[0, 52, 3], [3, 51, 3], [6, 50, 3], [9, 49, 8]], onda: "sawtooth", bajo: [[0, 28, 18]] }
  };
  function jingle(nombre) {
    if (!iniciar()) return;
    const j = JINGLES[nombre], semi = 60 / j.bpm / 4, t0 = ctx.currentTime + 0.03;
    for (const [s, m, d] of j.notas) tono(j.onda, nota(m), t0 + s * semi, d * semi, 0.07, { destino: busEfectos, filtro: j.onda === "sawtooth" ? 1400 : 0 });
    for (const [s, m, d] of j.bajo) tono("triangle", nota(m), t0 + s * semi, d * semi, 0.25, { destino: busEfectos });
  }

  // ---- efectos -------------------------------------------------------------------------------
  const ultimos = {};
  const EFECTOS = {
    disparo: t => tono("p12", 540 * (0.95 + Math.random() * 0.1), t, 0.07, 0.05, { fin: 300, destino: busEfectos }),
    rayo: t => { tono("sawtooth", 1400, t, 0.25, 0.06, { fin: 180, destino: busEfectos }); ruido(t, 0.2, 0.05, "highpass", 3000, { destino: busEfectos }); },
    dolor: t => { tono("p25", 260, t, 0.24, 0.12, { fin: 80, destino: busEfectos }); ruido(t, 0.16, 0.12, "lowpass", 700, { destino: busEfectos }); },
    bloqueo: t => { tono("triangle", 1500, t, 0.12, 0.08, { fin: 2100, destino: busEfectos }); ruido(t, 0.04, 0.05, "highpass", 6000, { destino: busEfectos }); },
    golpe: (t, o) => ruido(t, 0.05, 0.11, "bandpass", 1400 * (o && o.tono || 1), { destino: busEfectos, chip: true }),
    muerte: t => { ruido(t, 0.18, 0.13, "lowpass", 900, { destino: busEfectos, chip: true }); tono("p25", 330, t, 0.14, 0.06, { fin: 90, destino: busEfectos }); },
    muerteJefe: t => { ruido(t, 1.4, 0.3, "lowpass", 1200, { fin: 120, destino: busEfectos }); for (let i = 0; i < 6; i++) tono("p25", 440 / (1 + i * 0.3), t + i * 0.12, 0.2, 0.06, { destino: busEfectos }); },
    explosion: t => { ruido(t, 0.7, 0.42, "lowpass", 700, { fin: 90, destino: busEfectos }); tono("sine", 100, t, 0.5, 0.4, { fin: 30, destino: busEfectos }); },
    mecha: t => ruido(t, 0.12, 0.05, "highpass", 5000, { destino: busEfectos }),
    corazon: t => { tono("triangle", 523, t, 0.09, 0.1, { destino: busEfectos }); tono("triangle", 784, t + 0.08, 0.14, 0.1, { destino: busEfectos }); },
    moneda: t => { tono("p25", 988, t, 0.06, 0.06, { destino: busEfectos }); tono("p25", 1319, t + 0.06, 0.22, 0.06, { destino: busEfectos }); },
    recoger: t => [660, 880, 1320].forEach((f, i) => tono("p25", f, t + i * 0.06, 0.08, 0.05, { destino: busEfectos })),
    llave: t => { tono("triangle", 1250, t, 0.07, 0.09, { destino: busEfectos }); tono("triangle", 1680, t + 0.07, 0.12, 0.09, { destino: busEfectos }); },
    carga: t => tono("sawtooth", 300, t, 0.3, 0.05, { fin: 1000, destino: busEfectos, filtro: 2400 }),
    caja: t => { ruido(t, 0.08, 0.1, "bandpass", 900, { destino: busEfectos }); tono("p25", 440, t + 0.05, 0.12, 0.06, { fin: 700, destino: busEfectos }); },
    compra: t => { EFECTOS.moneda(t); [523, 659, 784].forEach(f => tono("triangle", f, t + 0.12, 0.25, 0.05, { destino: busEfectos })); },
    no: t => { tono("p25", 200, t, 0.08, 0.06, { destino: busEfectos }); tono("p25", 160, t + 0.1, 0.12, 0.06, { destino: busEfectos }); },
    abrir: t => { tono("triangle", 220, t, 0.1, 0.12, { destino: busEfectos }); tono("triangle", 330, t + 0.08, 0.14, 0.12, { destino: busEfectos }); },
    puerta: t => { tono("sine", 90, t, 0.18, 0.3, { fin: 60, destino: busEfectos }); ruido(t, 0.08, 0.08, "lowpass", 500, { destino: busEfectos }); },
    secreto: t => [62, 66, 69, 74, 78, 81].forEach((m, i) => tono("p12", nota(m + 12), t + i * 0.07, 0.12, 0.05, { destino: busEfectos })),
    bolsa: t => ruido(t, 0.1, 0.12, "bandpass", 650, { q: 1.5, destino: busEfectos }),
    apagar: t => ruido(t, 0.3, 0.07, "highpass", 2500, { fin: 800, destino: busEfectos }),
    objeto: t => [[0, 67], [0.09, 71], [0.18, 74], [0.3, 79]].forEach(([d, m]) => { tono("p25", nota(m), t + d, 0.22, 0.06, { destino: busEfectos }); tono("triangle", nota(m - 24), t + d, 0.22, 0.12, { destino: busEfectos }); }),
    nube: t => ruido(t, 0.6, 0.12, "lowpass", 400, { a: 0.15, destino: busEfectos }),
    choque: t => { ruido(t, 0.18, 0.2, "lowpass", 600, { destino: busEfectos }); tono("sine", 70, t, 0.2, 0.35, { fin: 40, destino: busEfectos }); },
    ladrido: t => [0, 0.12].forEach(d => tono("p25", 420, t + d, 0.07, 0.06, { fin: 260, destino: busEfectos })),
    graznido: t => tono("sawtooth", 1300, t, 0.22, 0.05, { fin: 700, vib: [30, 60], filtro: 3000, destino: busEfectos }),
    tierra: t => ruido(t, 0.4, 0.18, "lowpass", 260, { destino: busEfectos }),
    caida: t => tono("sine", 110, t, 0.2, 0.4, { fin: 45, destino: busEfectos }),
    pitido: t => [0, 0.1, 0.2].forEach(d => tono("square", 1800, t + d, 0.05, 0.03, { destino: busEfectos })),
    laser: t => tono("sawtooth", 1600, t, 0.22, 0.05, { fin: 380, destino: busEfectos, filtro: 3500 }),
    bajo: t => tono("sine", 65, t, 0.35, 0.4, { fin: 40, destino: busEfectos }),
    correo: t => { tono("triangle", 880, t, 0.12, 0.08, { destino: busEfectos }); tono("triangle", 660, t + 0.13, 0.18, 0.08, { destino: busEfectos }); },
    troyano: t => { for (let i = 0; i < 8; i++) tono("square", 200 + Math.random() * 2000, t + i * 0.03, 0.03, 0.04, { destino: busEfectos }); },
    bocina: t => { tono("p25", 392, t, 0.4, 0.07, { destino: busEfectos, sostener: 0.3 }); tono("p25", 466, t, 0.4, 0.05, { destino: busEfectos, sostener: 0.3 }); },
    frenazo: t => ruido(t, 0.5, 0.1, "bandpass", 3000, { fin: 600, q: 4, destino: busEfectos }),
    chillido: t => tono("square", 2200, t, 0.12, 0.03, { fin: 1500, destino: busEfectos }),
    gota: t => tono("sine", 1300, t, 0.1, 0.12, { fin: 500, destino: busEfectos }),
    fase: t => { ruido(t, 0.8, 0.12, "highpass", 1200, { a: 0.7, destino: busEfectos }); tono("sine", 55, t + 0.7, 0.6, 0.5, { fin: 30, destino: busEfectos }); },
    impresora: t => [0, 0.06, 0.12, 0.18].forEach(d => ruido(t + d, 0.04, 0.07, "bandpass", 1800, { q: 3, destino: busEfectos })),
    ventana: t => { tono("triangle", 660, t, 0.08, 0.08, { destino: busEfectos }); tono("triangle", 990, t + 0.07, 0.12, 0.08, { destino: busEfectos }); },
    activo: t => tono("sawtooth", 220, t, 0.25, 0.06, { fin: 880, destino: busEfectos, filtro: 2000 }),
    sticker: t => ruido(t, 0.18, 0.08, "highpass", 1500, { fin: 6000, destino: busEfectos }),
    metal: t => tono("triangle", 1750, t, 0.08, 0.05, { destino: busEfectos }),
    menu: t => tono("p25", 880, t, 0.05, 0.04, { destino: busEfectos }),
    elegir: t => { tono("p25", 880, t, 0.05, 0.05, { destino: busEfectos }); tono("p25", 1320, t + 0.05, 0.08, 0.05, { destino: busEfectos }); },
    pausa: t => { tono("p25", 660, t, 0.06, 0.05, { destino: busEfectos }); tono("p25", 440, t + 0.07, 0.1, 0.05, { destino: busEfectos }); }
  };

  NZ.audio = {
    get activado() { return activado; },
    alternar() {
      activado = !activado;
      try { localStorage.setItem("bm-sonido", activado ? "si" : "no"); } catch {}
      if (!activado) { if (ctx) ctx.suspend(); }
      else if (iniciar() && cancion) { paso = 0; siguiente = ctx.currentTime + 0.05; inicioCancion = siguiente; if (!temporizador) temporizador = setInterval(programar, 25); }
      return activado;
    },
    desbloquear() {
      const habia = !!ctx;
      gesto = true;
      if (!iniciar()) return false;
      if (!habia && cancion) {  // la canción que ya estaba elegida empieza a sonar ahora
        paso = 0; siguiente = ctx.currentTime + 0.05; inicioCancion = siguiente;
        filtroMusica.frequency.value = cancion.mall ? 1500 : 18000;
        envioEco.eco.delayTime.value = 60 / cancion.bpm * 0.75;
        if (!temporizador) temporizador = setInterval(programar, 25);
      }
      return true;
    },
    volumenes(m, e) {
      volMusica = m; volEfectos = e;
      if (busMusica) { busMusica.gain.value = volMusica * 0.5; busEfectos.gain.value = volEfectos * 0.55; }
    },
    get volumen() { return { musica: volMusica, efectos: volEfectos }; },
    // cambia de canción ("basural", "jefe:basural", "kiosco"…); la misma no se reinicia
    musica(id) {
      const clave = id || null;
      if (cancion && cancion.clave === clave) return;
      intensidad = 1;
      if (!clave) { cancion = null; clearInterval(temporizador); temporizador = 0; return; }
      const def = clave.startsWith("jefe:") ? versionJefe(clave.slice(5)) : Object.assign({ id: clave }, CANCIONES[clave] || CANCIONES.titulo);
      if (!def.id) def.id = clave;
      cancion = { clave, bpm: def.bpm, tocar: def.estilo(def), mall: !!def.mall };
      paso = 0; ultimoPulso = -1;
      if (!iniciar()) { inicioCancion = performance.now() / 1000; return; }
      filtroMusica.frequency.setTargetAtTime(def.mall ? 1500 : 18000, ctx.currentTime, 0.3);
      envioEco.eco.delayTime.value = 60 / def.bpm * 0.75;
      siguiente = ctx.currentTime + 0.06;
      inicioCancion = siguiente;
      if (!temporizador) temporizador = setInterval(programar, 25);
    },
    intensidad(n) { intensidad = n; },
    jingle,
    // ¿pasó un pulso (negra) desde la última vez? (DJ Toloza ataca a tiempo con la música)
    pulso() {
      if (!cancion) return false;
      const ahora = ctx && activado ? ctx.currentTime : performance.now() / 1000;
      const n = Math.floor((ahora - inicioCancion) * cancion.bpm / 60);
      if (n !== ultimoPulso && n >= 0) { ultimoPulso = n; return true; }
      return false;
    },
    efecto(nombre, o) {
      if (!activado || !ctx || ctx.state !== "running") return;
      const f = EFECTOS[nombre];
      if (!f) return;
      const ahora = ctx.currentTime;
      if (ultimos[nombre] && ahora - ultimos[nombre] < 0.035) return;  // no amontonar el mismo sonido
      ultimos[nombre] = ahora;
      try { f(ahora + 0.005, o); } catch (e) { console.error(e); }
    },
    parar() { cancion = null; clearInterval(temporizador); temporizador = 0; }
  };
})();
