// Prueba del generador de pisos de NOISAAC (js/noisaac/mapa.js): miles de pisos por profundidad.
// Uso: node --test herramientas/test_noisaac_mapa.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.window = globalThis;
globalThis.document = { documentElement: { classList: { contains: () => false } } };
globalThis.matchMedia = () => ({ matches: false });
for (const f of ["base", "mapa"]) new Function(readFileSync(new URL(`../js/noisaac/${f}.js`, import.meta.url), "utf8"))();
const NZ = globalThis.NZ;

test("cada piso cumple sus reglas", () => {
  for (let prof = 1; prof <= 8; prof++) {
    let intentosMax = 0;
    for (let n = 0; n < 300; n++) {
      const p = NZ.generarPiso(prof, "prueba-" + prof + "-" + n, { vidaLlena: n % 2 === 0 });
      intentosMax = Math.max(intentosMax, p.intento);
      const tipos = p.salas.map(s => s.tipo);
      assert.equal(tipos.filter(t => t === "jefe").length, 1);
      assert.equal(tipos.filter(t => t === "secreta").length, 1);
      if (prof <= 7) { assert.ok(tipos.includes("tesoro") && tipos.includes("kiosco"), "faltan tesoro o kiosco en " + prof); }
      else assert.ok(!tipos.includes("tesoro") && !tipos.includes("kiosco"));
      const jefe = p.salas[p.jefe];
      assert.ok(!jefe.puertas.some(q => q.hacia === p.inicio), "jefe junto al inicio");
      assert.equal(jefe.puertas.filter(q => !q.oculta).length, 1, "el jefe tiene que ser callejón");
      // todo conectado (contando puertas ocultas)
      const vistos = new Set([p.inicio]), cola = [p.inicio];
      while (cola.length) for (const q of p.salas[cola.shift()].puertas) if (!vistos.has(q.hacia)) { vistos.add(q.hacia); cola.push(q.hacia); }
      assert.equal(vistos.size, p.salas.length, "hay salas sueltas");
      // las puertas son simétricas
      for (const s of p.salas) for (const q of s.puertas) assert.ok(p.salas[q.hacia].puertas.some(o => o.hacia === s.id));
      // misma semilla, mismo piso
      if (n < 5) assert.deepEqual(JSON.stringify(NZ.generarPiso(prof, "prueba-" + prof + "-" + n, { vidaLlena: n % 2 === 0 })), JSON.stringify(p));
    }
    assert.ok(intentosMax < 400);
  }
});
