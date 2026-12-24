// Prueba de la cuenta regresiva de la portada (13.8, js/inicio.js): días entre hoy en Chile y la fecha,
// sin correrse un día en los cambios de horario ni en los cambios de mes o de año.
// Uso: node --test herramientas/test_cuenta.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../js/inicio.js", import.meta.url), "utf8");
const inicio = codigo.indexOf("function diasHasta");
const diasHasta = new Function(codigo.slice(inicio, codigo.indexOf("\n}\n", inicio) + 2) + "return diasHasta;")();

test("cuenta días de calendario", () => {
  assert.equal(diasHasta("2027-01-09", "2027-01-09"), 0);
  assert.equal(diasHasta("2027-01-09", "2027-01-08"), 1);
  assert.equal(diasHasta("2027-01-09", "2026-12-24"), 16);
  assert.equal(diasHasta("2028-03-01", "2028-02-28"), 2);  // año bisiesto
  assert.equal(diasHasta("2026-04-06", "2026-04-04"), 2);  // Chile cambia de horario en abril
  assert.equal(diasHasta("2026-09-07", "2026-09-05"), 2);  // y en septiembre
});
