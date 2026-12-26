// NOISAAC (15.2) · mapa: arma cada piso en una cuadrícula, a la manera de Isaac (ver el documento de diseño):
// sala de inicio al centro, crecimiento al azar con la regla de «a lo más un vecino», callejones sin salida
// para las salas especiales, jefe en el callejón más lejano, sala secreta y ultrasecreta en celdas vacías.
"use strict";
(() => {
  const NZ = window.NZ;
  const MW = 13, MH = 11;  // cuadrícula del mapa (celdas = salas normales)
  const LADOS = { arriba: [0, -1], abajo: [0, 1], izq: [-1, 0], der: [1, 0] };
  const OPUESTO = { arriba: "abajo", abajo: "arriba", izq: "der", der: "izq" };
  NZ.LADOS = LADOS; NZ.OPUESTO = OPUESTO;
  const FORMAS = [[2, 1], [1, 2], [2, 2]];

  const dentro = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

  function generarPiso(prof, semilla, opciones = {}) {
    for (let intento = 0; intento < 400; intento++) {
      const r = NZ.azar(semilla + ":" + intento);
      const piso = intentar(prof, r, opciones);
      if (piso) { piso.semilla = semilla; piso.intento = intento; return piso; }
    }
    throw new Error("NOISAAC: no se pudo armar el piso " + prof);
  }

  function intentar(prof, r, opciones) {
    const extra = opciones.maldicion === "sinsenal" ? 2 : 0;
    const objetivo = Math.min(20, Math.floor(3.33 * prof) + 5 + r.i(0, 1)) + extra;
    const grid = new Array(MW * MH).fill(-1);
    const salas = [];
    const ocupar = (x, y, w, h) => {
      const s = { id: salas.length, x, y, w, h, tipo: "normal", puertas: [] };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[(y + j) * MW + x + i] = s.id;
      salas.push(s);
      return s;
    };
    const en = (x, y) => (dentro(x, y) ? grid[y * MW + x] : -2);
    const vecinosOcupados = (x, y) => Object.values(LADOS).filter(([dx, dy]) => en(x + dx, y + dy) >= 0).length;

    const inicio = ocupar(6, 5, 1, 1);
    inicio.tipo = "inicio";
    let cola = [inicio];
    let vueltas = 0;
    while (salas.length < objetivo && vueltas < 6) {
      while (cola.length) {
        const s = cola.shift();
        for (const [cx, cy, lado] of r.baraja(bordes(s))) {
          const [dx, dy] = LADOS[lado];
          const nx = cx + dx, ny = cy + dy;
          if (en(nx, ny) !== -1) continue;
          if (salas.length >= objetivo) continue;
          if (vecinosOcupados(nx, ny) > 1) continue;
          if (r.f() < 0.5) continue;
          let nueva = null;
          if (prof >= 2 && r.f() < 0.16) {
            for (const [w, h] of r.baraja(FORMAS)) {
              if (w === 2 && h === 2 && prof < 3) continue;
              // anclajes posibles que incluyen (nx, ny) y no se meten en la sala de origen
              const anclas = [];
              for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) anclas.push([nx - i, ny - j]);
              for (const [ax, ay] of r.baraja(anclas)) {
                let libre = true;
                for (let j = 0; j < h && libre; j++) for (let i = 0; i < w && libre; i++) if (en(ax + i, ay + j) !== -1) libre = false;
                if (libre && salas.length + 1 <= objetivo) { nueva = ocupar(ax, ay, w, h); break; }
              }
              if (nueva) break;
            }
          }
          if (!nueva) nueva = ocupar(nx, ny, 1, 1);
          cola.push(nueva);
        }
      }
      // como en Isaac: si faltan salas, se vuelve a empujar desde alguna sala con espacio
      if (salas.length < objetivo) { cola = r.baraja(salas).slice(0, 3); vueltas++; }
    }
    if (salas.length !== objetivo) return null;

    const vecinos = s => {
      const ids = new Set();
      for (const [cx, cy, lado] of bordes(s)) { const [dx, dy] = LADOS[lado]; const v = en(cx + dx, cy + dy); if (v >= 0) ids.add(v); }
      return [...ids];
    };
    const minFinales = 5 + (prof > 1 ? 1 : 0);
    let finales = salas.filter(s => s !== inicio && s.w === 1 && s.h === 1 && vecinos(s).length === 1);
    if (finales.length < minFinales) return null;

    // distancias desde el inicio por el grafo de salas
    const dist = new Array(salas.length).fill(Infinity);
    dist[0] = 0;
    const q = [0];
    while (q.length) { const id = q.shift(); for (const v of vecinos(salas[id])) if (dist[v] === Infinity) { dist[v] = dist[id] + 1; q.push(v); } }
    finales.sort((a, b) => dist[b.id] - dist[a.id] || r.f() - 0.5);
    const jefe = finales.shift();
    if (vecinos(jefe).includes(inicio.id)) return null;
    jefe.tipo = "jefe";
    const especiales = [];
    if (prof <= 7) especiales.push("tesoro", "kiosco");
    if (prof >= 2 && prof <= 7 && opciones.vidaLlena && (prof > 2 || r.sale(0.5))) especiales.push("arcade");
    if (prof >= 2 && prof <= 7 && r.sale(1 / 6)) especiales.push("pirata");
    for (const tipo of especiales) {
      const s = finales.shift();
      if (!s) { if (tipo === "tesoro" || tipo === "kiosco") return null; break; }
      s.tipo = tipo;
    }

    // sala secreta: celda vacía con más vecinos (peso 10–14, −3 con dos, −6 con uno), lejos del jefe
    const candidatas = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (en(x, y) !== -1) continue;
      const ids = new Set(Object.values(LADOS).map(([dx, dy]) => en(x + dx, y + dy)).filter(v => v >= 0));
      if (!ids.size || [...ids].some(id => ["jefe", "tesoro", "kiosco", "arcade", "pirata"].includes(salas[id].tipo))) continue;
      const n = ids.size;
      candidatas.push({ x, y, ids: [...ids], peso: r.i(10, 14) - (n === 2 ? 3 : n === 1 ? 6 : 0) });
    }
    if (!candidatas.length) return null;
    candidatas.sort((a, b) => b.peso - a.peso);
    const sec = candidatas[0];
    const secreta = ocupar(sec.x, sec.y, 1, 1);
    secreta.tipo = "secreta";
    // ultrasecreta: junto a una sola sala normal, la más lejos posible del inicio
    const ultras = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (en(x, y) !== -1) continue;
      const ids = new Set(Object.values(LADOS).map(([dx, dy]) => en(x + dx, y + dy)).filter(v => v >= 0));
      if (ids.size !== 1) continue;
      const id = [...ids][0];
      if (salas[id].tipo !== "normal") continue;
      ultras.push({ x, y, id, d: dist[id] ?? 0 });
    }
    if (ultras.length) {
      ultras.sort((a, b) => b.d - a.d || r.f() - 0.5);
      const u = ocupar(ultras[0].x, ultras[0].y, 1, 1);
      u.tipo = "ultra";
    }

    // puertas: una por cada par de salas vecinas (las secretas, escondidas)
    const pares = new Set();
    for (const s of salas) {
      for (const [cx, cy, lado] of bordes(s)) {
        const [dx, dy] = LADOS[lado];
        const v = en(cx + dx, cy + dy);
        if (v < 0) continue;
        const clave = Math.min(s.id, v) + "-" + Math.max(s.id, v);
        if (pares.has(clave)) continue;
        const otra = salas[v];
        const oculta = s.tipo === "secreta" || otra.tipo === "secreta" || s.tipo === "ultra" || otra.tipo === "ultra";
        pares.add(clave);
        s.puertas.push({ lado, cx, cy, hacia: v, oculta });
        otra.puertas.push({ lado: OPUESTO[lado], cx: cx + dx, cy: cy + dy, hacia: s.id, oculta });
      }
    }
    // tesoro y kiosco con llave desde el piso 2 (el candado va del lado de afuera)
    for (const s of salas) {
      if ((s.tipo === "tesoro" || s.tipo === "kiosco") && prof >= 2) {
        for (const p of s.puertas) {
          const afuera = salas[p.hacia].puertas.find(q => q.hacia === s.id);
          if (afuera) afuera.llave = true;
        }
      }
    }
    return { prof, salas, inicio: inicio.id, jefe: jefe.id, grid, MW, MH };
  }

  // bordes de una sala: [celdaX, celdaY, lado] por cada lado de cada celda del perímetro
  function bordes(s) {
    const lista = [];
    for (let i = 0; i < s.w; i++) { lista.push([s.x + i, s.y, "arriba"]); lista.push([s.x + i, s.y + s.h - 1, "abajo"]); }
    for (let j = 0; j < s.h; j++) { lista.push([s.x, s.y + j, "izq"]); lista.push([s.x + s.w - 1, s.y + j, "der"]); }
    return lista;
  }

  NZ.generarPiso = generarPiso;
})();
