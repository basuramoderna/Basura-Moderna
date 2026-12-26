// NOISAAC 15.2: cada jefe pasa por sus fases y muere sin errores; cada enemigo (y cada campeón) se mueve,
// ataca y muere sin errores. Corre el motor sin dibujar: node herramientas/test_noisaac_jefes.mjs
import fs from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = globalThis;
globalThis.document = { documentElement: { classList: { contains: () => false } }, createElement: () => ({ getContext: () => null }) };
globalThis.matchMedia = () => ({ matches: false });
for (const f of ["base", "datos", "mapa", "sala", "mundo", "jugador", "enemigos", "jefes", "objetos"]) (0, eval)(fs.readFileSync(new URL(`../js/noisaac/${f}.js`, import.meta.url), "utf8"));
const NZ = globalThis.NZ;
NZ.revisarLimpia = () => {};
NZ.entrada.nuevo = {}; NZ.entrada.boton = {};

function nuevaRun(prof) {
  const run = { semilla: "t", prof, J: NZ.nuevoJugador(), objetos: [], vistos: new Set(), familiares: [], activo: null, sticker: null, chapita: null,
    monedas: 0, bombas: 0, llaves: 0, extra: {}, estados: {}, salasLimpias: 0, dios: 1e9 };
  run.azar = NZ.azar("t:" + prof);
  run.tiene = id => run.objetos.includes(id);
  run.estadoSala = id => (run.estados[id] ||= { rotas: [], sinLlave: [] });
  run.verObjeto = () => {}; run.encontrado = () => {};
  NZ.recalcular(run);
  run.piso = NZ.generarPiso(prof, "t" + prof, {});
  return run;
}
function sala(run, id) {
  const s = NZ.crearSala(run.piso, run.piso.salas[id], run);
  for (const p of s.puertas) p.cerrada = true;
  run.J.x = s.W * 16; run.J.y = s.H * 32 - 60;
  return { s, run, enemigos: [], lagrimas: [], balas: [], bombas: [], zonas: [], cosas: [], efectos: [], particulas: [], textos: [], arcos: [], marcas: [], baldosas: [], esperas: [],
    reloj: 0, congelado: 0, pausaGolpe: 0, temblor: 0, temblorT: 0, rotas: [], cam: null, flash: 0, tirador: null };
}
// Noise dispara hacia el enemigo más cercano y camina en círculos
function jugar(M) {
  const E = NZ.entrada, J = M.run.J, e = NZ.masCercano(M, J, 1e9);
  E.mx = Math.cos(M.reloj / 40); E.my = Math.sin(M.reloj / 40); E.dx = E.dy = 0;
  if (e) { const dx = e.x - J.x, dy = e.y - J.y; if (Math.abs(dx) > Math.abs(dy)) E.dx = Math.sign(dx); else E.dy = Math.sign(dy); }
  NZ.pasoMundo(M);
}
const pisoDe = id => NZ.PISOS.findIndex(p => p.jefes.includes(id)) + 1;

test("cada jefe pasa por sus 3 fases y muere", () => {
  for (const id of Object.keys(NZ.JEFES)) {
    const run = nuevaRun(pisoDe(id));
    const M = sala(run, run.piso.jefe);
    const jefe = NZ.crearJefe(M, id);
    let fase = 1, t = 0;
    for (; t < 30000 && !jefe.muerto; t++) {
      jugar(M);
      fase = Math.max(fase, jefe.fase);
      if (t % 300 === 299) {  // el daño de verdad lo pone el jugador; aquí se apura
        const blancos = jefe.nucleos ? jefe.nucleos.filter(n => !n.muerto) : [jefe];
        for (const b of blancos) NZ.danarEnemigo(M, b, b.vidaMax * (jefe.nucleos ? 0.2 : 0.07), null);
      }
    }
    assert.ok(jefe.muerto, `${id} no murió en ${t} cuadros`);
    assert.equal(fase, 3, `${id} llegó solo a la fase ${fase}`);
    assert.ok(M.enemigos.length < 40, `${id} dejó ${M.enemigos.length} enemigos`);
  }
});

test("cada enemigo y cada campeón se mueve, ataca y muere", () => {
  const colores = NZ.CAMPEONES.map(c => c.id);
  Object.keys(NZ.ENEMIGOS).forEach((tipo, k) => {
    const run = nuevaRun(3);
    const id = run.piso.salas.find(s => s.tipo === "normal" && s.w === 1 && s.h === 1).id;
    const M = sala(run, id);
    const libres = [];
    for (let y = 2; y < M.s.H - 2; y++) for (let x = 2; x < M.s.W - 2; x++) if (!NZ.choca(M, x * 32 + 16, y * 32 + 16, 12)) libres.push([x * 32 + 16, y * 32 + 16]);
    for (let i = 0; i < 3; i++) NZ.crearEnemigo(M, tipo, ...libres[(i * 7 + k) % libres.length], { campeon: i === 2 ? colores[k % colores.length] : null });
    for (let t = 0; t < 900; t++) jugar(M);
    for (const e of M.enemigos) if (!e.muerto) NZ.danarEnemigo(M, e, 1e6, null);
    for (let t = 0; t < 120; t++) jugar(M);
    for (const e of M.enemigos) if (!e.muerto) NZ.matarEnemigo(M, e);
    jugar(M);
    assert.equal(M.enemigos.length, 0, `${tipo}: quedan ${M.enemigos.length}`);
  });
});
