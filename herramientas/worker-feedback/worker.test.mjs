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

// ---- Venta (13.0): D1 simulado con node:sqlite, mismas sentencias que en Cloudflare ----
import { DatabaseSync } from "node:sqlite";
import { armarPedido, apartar, marcarPagado, firmaFlow, firmarEntrada, olvidar } from "./worker.js";
import { createHmac } from "node:crypto";

function d1() {
  const db = new DatabaseSync(":memory:");
  const prep = sql => {
    let args = [];
    const s = { bind: (...a) => { args = a; return s; },
      run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
      first: async () => db.prepare(sql).get(...args) ?? null };
    return s;
  };
  return { prepare: prep };
}
const ESQUEMA_TEST = async db => (await import("./worker.js")) && db.prepare(`CREATE TABLE pedidos (
  orden TEXT PRIMARY KEY, acceso TEXT NOT NULL, tocata TEXT NOT NULL, titulo TEXT, codigo TEXT NOT NULL, fecha TEXT NOT NULL,
  tipo INTEGER NOT NULL, cantidad INTEGER NOT NULL, monto INTEGER NOT NULL, nombre TEXT, correo TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente', token TEXT, serie INTEGER, enviado INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL)`).run();

const TOCATAS = [{ id: "t1", titulo: "T", fecha: "2030-01-01", ventaPropia: true, tramos: [{ nombre: "Preventa", precio: 4000, cantidad: 3 }, { nombre: "General", precio: 6000 }], aforo: 5 },
  { id: "vieja", ventaPropia: true, fecha: "2020-01-01", tramos: [{ nombre: "G", precio: 1 }] }, { id: "fuera", ventaPropia: true, fecha: "2030-01-01", entrada: "https://x", tramos: [{ nombre: "G", precio: 1 }] }];
const pedir = (cambios = {}) => armarPedido({ tocata: "t1", tipo: 0, cantidad: 2, nombre: "Ana", correo: "a@b.cl", ...cambios }, TOCATAS, { aforoPorTocata: 150 }, { tocatas: { t1: { codigo: "BMT001" } } }, "2026-12-23");

test("el pedido toma precio y aforo del sitio, no del navegador", () => {
  const { pedido } = pedir({ precio: 1 });
  assert.equal(pedido.monto, 8000);
  assert.equal(pedido.aforo, 5);
  assert.equal(pedido.tope, 3);
  assert.equal(pedido.codigo, "BMT001");
  assert.ok(pedir({ tocata: "vieja" }).error);
  assert.ok(pedir({ tocata: "fuera" }).error);
  assert.ok(pedir({ cantidad: 11 }).error);
  assert.ok(pedir({ cantidad: 1.5 }).error);
  assert.ok(pedir({ tipo: 9 }).error);
  assert.ok(pedir({ correo: "x" }).error);
  const sim = [{ id: "s", simulada: true, fecha: "2030-01-01", tramos: [{ nombre: "G", precio: 1000 }] }];
  const base = { tocata: "s", tipo: 0, cantidad: 1, nombre: "a", correo: "a@b.cl" };
  assert.ok(armarPedido(base, sim, {}, {}, "2026-01-01", "clave").error);
  assert.ok(armarPedido({ ...base, prueba: "otra" }, sim, {}, {}, "2026-01-01", "clave").error);
  assert.ok(armarPedido({ ...base, prueba: "clave" }, sim, {}, {}, "2026-01-01", "clave").pedido);
  assert.ok(armarPedido({ ...base, prueba: "" }, sim, {}, {}, "2026-01-01", undefined).error);
  assert.ok(armarPedido({ ...base, tocata: "t1" }, [{ ...TOCATAS[0], ventaPropia: false }], {}, {}, "2026-01-01").error);
  const sinAforo = armarPedido({ tocata: "t1", tipo: 1, cantidad: 1, nombre: "a", correo: "a@b.cl" }, [{ ...TOCATAS[0], aforo: undefined }], {}, {}, "2026-01-01");
  assert.equal(sinAforo.pedido.aforo, 150);
  assert.equal(sinAforo.pedido.codigo, "BMT000");
});

test("no vende más que el aforo ni que el tope del tipo; las reservas vencidas se liberan; numera seguido", async () => {
  const db = d1();
  await ESQUEMA_TEST(db);
  const ahora = 1_000_000_000;
  const pre = n => pedir({ cantidad: n }).pedido, gen = n => pedir({ tipo: 1, cantidad: n }).pedido;
  assert.equal(await apartar(db, pre(2), "A", "x", ahora), true);
  assert.equal(await apartar(db, pre(2), "B", "x", ahora), false);        // tope preventa 3
  assert.equal(await apartar(db, gen(3), "C", "x", ahora), true);         // 2 + 3 = aforo 5
  assert.equal(await apartar(db, gen(1), "D", "x", ahora), false);
  assert.equal(await apartar(db, gen(1), "E", "x", ahora + 21 * 60000), true);  // A y C sin pagar en 20 min: se liberan
  const pa = await marcarPagado(db, "A");
  assert.equal(pa.serie, 1);
  const pc = await marcarPagado(db, "C");
  assert.equal(pc.serie, 3);
  assert.equal((await marcarPagado(db, "A")).serie, 1);                   // confirmar dos veces no renumera
  await olvidar(db, "2030-03-01");
  assert.equal((await db.prepare("SELECT nombre FROM pedidos WHERE orden = 'A'").first()).nombre, null);
});

test("firma de Flow y firma de la entrada", async () => {
  const p = { b: "2", apiKey: "k", a: "1" };
  assert.equal(await firmaFlow(p, "secreto"), createHmac("sha256", "secreto").update("a1apiKeykb2").digest("hex"));
  const par = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const privada = JSON.stringify(await crypto.subtle.exportKey("jwk", par.privateKey));
  const codigo = await firmarEntrada(privada, "BMT069", 7, 2);
  const [v, t, s, tipo, firma] = codigo.split(".");
  assert.deepEqual([v, t, s, tipo], ["BM1", "BMT069", "0007", "2"]);
  const ok = await crypto.subtle.verify("Ed25519", par.publicKey, Buffer.from(firma, "base64url"), new TextEncoder().encode("BM1.BMT069.0007.2"));
  assert.ok(ok);
});
