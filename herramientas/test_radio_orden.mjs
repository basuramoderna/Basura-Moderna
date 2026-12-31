// Prueba del orden barajado de 66.6 EN VIVO (14.1, js/radio.js): cada ciclo es una permutación de la lista,
// es la misma para todxs (no depende de nada más que la hora), y un tema no se repite antes de 10 temas.
// Uso: node --test herramientas/test_radio_orden.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../js/radio.js", import.meta.url), "utf8");
const desde = codigo.indexOf("const SIN_REPETIR"), hasta = codigo.indexOf("// Lo que sonó antes");
const { ordenDelCiclo, enElAire, SIN_REPETIR, SEPARAR_ARTISTA } = new Function(codigo.slice(desde, hasta) + "return { ordenDelCiclo, enElAire, SIN_REPETIR, SEPARAR_ARTISTA };")();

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

test("18.3: con artistas, sigue sin repetir temas y separa los del mismo artista", () => {
  // 100 temas como la lista real: un artista con 8, cuatro con 4 y el resto sueltos
  const artistas = Array.from({ length: 100 }, (_, i) => (i < 8 ? "freddie" : i < 24 ? "a" + (i % 4) : null));
  const seguidos = [];
  for (let ciclo = 0; ciclo < 150; ciclo++) {
    const orden = ordenDelCiclo(ciclo, 100, artistas);
    assert.deepEqual([...orden].sort((a, b) => a - b), [...Array(100).keys()]);
    seguidos.push(...orden);
  }
  const visto = new Map();
  let juntos = 0;
  seguidos.forEach((tema, k) => {
    if (visto.has(tema)) assert.ok(k - visto.get(tema) > SIN_REPETIR, `tema ${tema} repetido a ${k - visto.get(tema)} temas`);
    visto.set(tema, k);
    const a = artistas[tema];
    if (a && seguidos.slice(Math.max(0, k - SEPARAR_ARTISTA), k).some(t => artistas[t] === a)) juntos++;
  });
  // sin separar serían ~430; quedan unos pocos al final de un ciclo, donde ya no hay con qué cambiar
  assert.ok(juntos <= 40, `${juntos} veces un artista repitió a menos de ${SEPARAR_ARTISTA} temas`);
});

test("19.5: en la 66.6X las frecuencias van intercaladas (sin la misma en 3 temas seguidos)", () => {
  const letras = "ABCDE", temas = Array.from({ length: 351 }, (_, i) => ({ id: "t" + i, titulo: "ARTISTA" + i + " - X", segundos: 150 + (i * 37) % 200, frecuencia: letras[i % 5] }));
  const inicio = "2026-12-31T00:00:00-03:00";
  let t = Date.parse("2027-01-05T10:00:00-03:00"), previas = [], choques = 0, n = 0;
  for (let k = 0; k < 700; k++) {
    const { i, queda } = enElAire(temas, inicio, t);
    if (previas.slice(-SEPARAR_ARTISTA).includes(temas[i].frecuencia)) choques++;
    previas.push(temas[i].frecuencia); n++;
    t += (queda + 0.5) * 1000;
  }
  assert.ok(choques / n < 0.02, `${choques} de ${n} temas con su frecuencia repetida muy cerca`);
});
