// Prueba del mazo barajado de js/comun.js (13.7): los botones «al azar» no repiten hasta mostrar todo,
// nunca devuelven lo que se está viendo y, al rebarajar, lo último no sale primero.
// Uso: node --test herramientas/test_mazo.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../js/comun.js", import.meta.url), "utf8");
const funcion = nombre => codigo.slice(codigo.indexOf("function " + nombre), codigo.indexOf("\n}\n", codigo.indexOf("function " + nombre)) + 2);
const guardado = {};
globalThis.localStorage = { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = String(v); } };
const { sacarDelMazo } = new Function(funcion("barajar") + funcion("sacarDelMazo") + "return { sacarDelMazo };")();

test("no repite hasta mostrar todo y nunca da el que se está viendo", () => {
  const ids = ["a", "b", "c", "d", "e"];
  for (let vuelta = 0; vuelta < 20; vuelta++) {
    const vistos = new Set();
    for (let i = 0; i < 4; i++) {
      const id = sacarDelMazo("prueba" + vuelta, ids, "a");
      assert.notEqual(id, "a");
      assert.ok(!vistos.has(id), "se repitió " + id);
      vistos.add(id);
    }
  }
});

test("al rebarajar, lo último no sale primero", () => {
  const ids = ["a", "b", "c"];
  for (let i = 0; i < 200; i++) {
    const antes = sacarDelMazo("borde", ids, "");
    const despues = sacarDelMazo("borde", ids, "");
    assert.notEqual(antes, despues);
  }
});

test("con un catálogo vacío no se cae", () => {
  assert.equal(sacarDelMazo("vacio", [], ""), undefined);
});

test("RANDOM (15.1): tocatas, artistas y entradas pesan como una página cada grupo", () => {
  const inicio = codigo.indexOf("const PAGINAS_AZAR"), fin = codigo.indexOf("];", inicio) + 2;
  const { destinosAlAzar } = new Function("hoyEnChile", "fichaURL", "fichaArtistaURL",
    codigo.slice(inicio, fin) + funcion("destinosAlAzar") + "return { destinosAlAzar };")(() => "2026-12-25", id => "t/" + id, id => "a/" + id);
  const grupos = destinosAlAzar({ tocatas: [{ id: 1, titulo: "x" }, { id: 2, titulo: "y" }], artistas: Array.from({ length: 200 }, (_, i) => ({ id: i, nombre: "n" })), cartelera: [] });
  assert.equal(grupos.artista.length, 200);
  assert.equal(grupos.entradas, undefined);  // sin entradas a la venta, sin casilla
  assert.equal(Object.keys(grupos).length, 12 + 2);  // las 12 páginas, «una tocata» y «un artista»
});
