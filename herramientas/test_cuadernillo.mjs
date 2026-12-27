// Prueba de js/cuadernillo.js (18.1): los nombres del cartel van en un tono del afiche que se lee sobre el papel
// ahuesado (3,4 : 1 o más) y nunca en blanco.
// Uso: node --test herramientas/test_cuadernillo.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../js/cuadernillo.js", import.meta.url), "utf8");
const desde = codigo.indexOf("const PAPEL_CUADERNILLO");
const hasta = codigo.indexOf("\n}\n", codigo.indexOf("function tonoSobrePapel")) + 2;
const tonoSobrePapel = new Function(codigo.slice(desde, hasta) + "return tonoSobrePapel;")();

const luz = hexa => hexa.match(/[\da-f]{2}/gi).map(h => { const c = parseInt(h, 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; })
  .reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
const contraste = hexa => (luz("#efe7d3") + .05) / (luz(hexa) + .05);

test("cualquier tono del afiche se lee sobre el papel y nunca queda blanco", () => {
  for (const tono of ["#ffffff", "#ffff00", "#7fffd4", "#ff69b4", "#c4161c", "#000000", "#efe7d3"]) {
    const sale = tonoSobrePapel(tono);
    assert.match(sale, /^#[\da-f]{6}$/);
    assert.notEqual(sale, "#ffffff");
    assert.ok(contraste(sale) >= 3.4, tono + " → " + sale + " da " + contraste(sale).toFixed(2));
  }
});

test("sin tono (o con uno roto) usa el rojo de la casa", () => {
  for (const malo of [undefined, "", "rojo", "#fff"]) assert.equal(tonoSobrePapel(malo), "#c4161c");
});
