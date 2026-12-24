// Prueba del orden barajado de 66.6 EN VIVO (14.1, js/radio.js): cada ciclo es una permutación de la lista,
// es la misma para todxs (no depende de nada más que la hora), y un tema no se repite antes de 10 temas.
// Uso: node --test herramientas/test_radio_orden.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../js/radio.js", import.meta.url), "utf8");
const desde = codigo.indexOf("const SIN_REPETIR"), hasta = codigo.indexOf("// Lo que sonó antes");
const { ordenDelCiclo, enElAire, SIN_REPETIR } = new Function(codigo.slice(desde, hasta) + "return { ordenDelCiclo, enElAire, SIN_REPETIR };")();

test("cada ciclo suena cada tema una vez", () => {
  for (const ciclo of [0, 1, 7, 500]) assert.deepEqual([...ordenDelCiclo(ciclo, 58)].sort((a, b) => a - b), [...Array(58).keys()]);
});

test("ningún tema se repite antes de 10 temas, ni al cambiar de ciclo", () => {
  const seguidos = [];
  for (let ciclo = 0; ciclo < 200; ciclo++) seguidos.push(...ordenDelCiclo(ciclo, 58));
  const visto = new Map();
  seguidos.forEach((tema, k) => {
    if (visto.has(tema)) assert.ok(k - visto.get(tema) > SIN_REPETIR, `tema ${tema} repetido a ${k - visto.get(tema)} temas`);
    visto.set(tema, k);
  });
});

test("el tema al aire depende solo de la hora", () => {
  const temas = Array.from({ length: 58 }, (_, i) => ({ id: "t" + i, segundos: 120 + i * 7 }));
  const inicio = "2026-12-23T00:00:00-03:00", ahora = Date.parse("2027-03-01T12:34:56-03:00");
  assert.deepEqual(enElAire(temas, inicio, ahora), enElAire(temas, inicio, ahora));
  const { i, segundo, queda } = enElAire(temas, inicio, ahora);
  assert.ok(segundo >= 0 && queda > 0 && Math.abs(segundo + queda - temas[i].segundos) < 1e-6);
  // un segundo antes de terminar sigue el mismo; un segundo después, otro
  assert.equal(enElAire(temas, inicio, ahora + (queda - 1) * 1000).i, i);
  assert.notEqual(enElAire(temas, inicio, ahora + (queda + 1) * 1000).i, i);
});
