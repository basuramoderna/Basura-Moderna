// node --test herramientas/worker-feedback/worker.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { armarCorreo } from "./worker.js";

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
