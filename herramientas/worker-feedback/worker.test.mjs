// node --test herramientas/worker-feedback/worker.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { armarCorreo, armarRegistro } from "./worker.js";

const formulario = campos => {
  const d = new FormData();
  for (const [k, v] of Object.entries(campos)) [].concat(v).forEach(x => d.append(k, x));
  return d;
};
const png = (nombre, bytes = 10) => new File([new Uint8Array(bytes)], nombre, { type: "image/png" });

test("arma el correo con adjunto, escapa HTML y usa reply_to solo si el correo es válido", async () => {
  const { correo } = await armarCorreo(formulario({ tipo: "Error", titulo: "<b>roto</b>", descripcion: "no carga", correo: "a@b.cl", pantallazos: png("x.png") }), {});
  assert.equal(correo.subject, "[Feedback · Error] <b>roto</b>");
  assert.match(correo.html, /&lt;b&gt;roto&lt;\/b&gt;/);
  assert.equal(correo.reply_to, "a@b.cl");
  assert.equal(correo.attachments.length, 1);
  const sinCorreo = await armarCorreo(formulario({ titulo: "t", descripcion: "d", correo: "nada" }), {});
  assert.equal(sinCorreo.correo.reply_to, undefined);
  assert.equal(sinCorreo.correo.subject, "[Feedback · Otro] t");
});

test("rechaza lo que no corresponde", async () => {
  assert.ok((await armarCorreo(formulario({ titulo: "", descripcion: "d" }), {})).error);
  assert.ok((await armarCorreo(formulario({ titulo: "t", descripcion: "d", pantallazos: [png("1.png"), png("2.png"), png("3.png"), png("4.png")] }), {})).error);
  assert.ok((await armarCorreo(formulario({ titulo: "t", descripcion: "d", pantallazos: new File(["x"], "a.svg", { type: "image/svg+xml" }) }), {})).error);
  assert.ok((await armarCorreo(formulario({ titulo: "t", descripcion: "d", pantallazos: png("g.png", 5 * 1024 * 1024 + 1) }), {})).error);
  assert.ok((await armarCorreo(formulario({ titulo: "t", descripcion: "d", sitio_web: "spam" }), {})).robot);
});

test("registro: pide tocata, nombre, condiciones y .zip o enlace", () => {
  const base = { tocata: "2026-12-05-hasta-nunca-flores", nombre: "Paula Peña", acepto: "on" };
  const zip = new File([new Uint8Array(10)], "fotos.zip", { type: "application/zip" });
  const ok = armarRegistro(formulario({ ...base, alias: "Malito", fotos: zip }), {}, new Date("2026-12-22T12:00:00Z"));
  assert.equal(ok.clave, "2026-12-05-hasta-nunca-flores/2026-12-22T12-00-00-000Z-paula-pena.zip");
  assert.match(ok.correo.html, /alias: Malito/);
  assert.ok(armarRegistro(formulario({ ...base, enlace: "https://drive.google.com/x" }), {}).correo);
  assert.ok(armarRegistro(formulario(base), {}).error);  // sin zip ni enlace
  assert.ok(armarRegistro(formulario({ ...base, acepto: "" , enlace: "https://x.cl" }), {}).error);
  assert.ok(armarRegistro(formulario({ ...base, tocata: "../x", enlace: "https://x.cl" }), {}).error);
  assert.ok(armarRegistro(formulario({ ...base, enlace: "javascript:alert(1)" }), {}).error);
  assert.ok(armarRegistro(formulario({ ...base, fotos: new File(["x"], "a.rar") }), {}).error);
});
