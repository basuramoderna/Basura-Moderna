// node --test herramientas/test_logros_textos.mjs
// 17.3: los textos de los logros (nombre, cómo, texto, pista) viven solo en js/textos.js, que se arma desde la
// planilla. Si a la planilla le falta un logro, su medalla saldría en blanco: esta prueba lo avisa antes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const logros = readFileSync(new URL("js/logros.js", raiz), "utf8");
const textos = JSON.parse(readFileSync(new URL("js/textos.js", raiz), "utf8").replace(/^[^=]*=\s*/, "").replace(/;\s*$/, "")).logros;

test("cada logro de js/logros.js tiene sus cuatro textos en js/textos.js", () => {
  const bloque = logros.slice(logros.indexOf("const LOGROS = ["), logros.indexOf("\n  ];", logros.indexOf("const LOGROS = [")));
  const ids = [...bloque.matchAll(/\{ id: "([a-z0-9]+)"/g)].map(m => m[1]);
  assert.ok(ids.length > 100, "se esperaban más de 100 logros");
  const faltan = ids.flatMap(id => ["nombre", "como", "texto", "pista"].filter(k => !String(textos[id]?.[k] || "").trim()).map(k => id + "." + k));
  assert.deepEqual(faltan, []);
});
