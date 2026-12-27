// Prueba del guardián de caché (sw.js) con un navegador de mentira: qué sale de la copia, qué va a la red,
// que las claves de las entradas no se guarden y que «borrar» (de /privacidad) lo deje en cero.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const SITIO = "https://basuramoderna.cl/";
const codigo = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

function navegador() {
  const almacen = new Map(), oyentes = {}, pedidos = [];
  let enLinea = true, precarga = false;
  const llave = r => new URL(typeof r === "string" ? r : r.url, SITIO).href;
  const sinBusqueda = u => u.split("?")[0];
  class Cache {
    m = new Map();
    async put(r, res) { this.m.delete(llave(r)); this.m.set(llave(r), res); }
    async match(r, o = {}) { const k = llave(r); for (const [u, res] of this.m) if (o.ignoreSearch ? sinBusqueda(u) === sinBusqueda(k) : u === k) return res.clone(); }
    async keys() { return [...this.m.keys()].map(url => ({ url })); }
    async delete(r) { return this.m.delete(llave(r)); }
  }
  const caches = {
    open: async n => almacen.get(n) || almacen.set(n, new Cache()).get(n),
    keys: async () => [...almacen.keys()],
    delete: async n => almacen.delete(n),
    match: async (r, o) => almacen.get(o.cacheName)?.match(r, o),
  };
  const fetch = async r => {
    pedidos.push(r.url);
    if (!enLinea) throw new TypeError("sin red");
    const res = new Response("contenido de " + r.url, { headers: { date: new Date().toUTCString() } });
    Object.defineProperty(res, "type", { value: "basic" });
    return res;
  };
  const self = {
    addEventListener: (tipo, f) => { oyentes[tipo] = f; }, skipWaiting() {}, clients: { claim: async () => {} },
    registration: { navigationPreload: { enable: async () => { precarga = true; } } },
  };
  vm.runInNewContext(codigo, { self, caches, fetch, location: new URL("sw.js", SITIO), URL, Date, Response, Promise, console });
  // Un evento con sus waitUntil; espera también lo que quede guardándose por detrás
  async function evento(tipo, datos) {
    const esperas = []; let respuesta;
    oyentes[tipo]({ ...datos, waitUntil: p => esperas.push(p), respondWith: p => { respuesta = p; } });
    const r = await respuesta;
    for (let i = 0; i < esperas.length; i++) await esperas[i];
    return r;
  }
  const pedir = (ruta, modo = "no-cors") => evento("fetch", { request: { url: SITIO + ruta, method: "GET", mode: modo, headers: new Headers() }, preloadResponse: Promise.resolve() });
  return { almacen, pedidos, pedir, evento, sinRed: () => { enLinea = false; }, precarga: () => precarga };
}

test("guardián de caché: copias, red, entradas sin guardar su clave y botón borrar", async () => {
  const n = navegador();
  await n.evento("activate", {});
  assert.ok(n.precarga(), "activa la precarga de páginas");

  // Un .css con huella: la primera vez de la red, después de la copia
  assert.ok(await n.pedir("css/todo.css?v=0123456789"));
  assert.ok(await n.pedir("css/todo.css?v=0123456789"));
  assert.equal(n.pedidos.filter(u => u.includes("todo.css")).length, 1);

  // Con la versión del sitio en vez de huella: el guardián no se mete
  assert.equal(await n.pedir("js/tragamonedas.js?v=17.3"), undefined);

  // Página con la clave de unas entradas: se guarda sin el «?…», y sin red sale igual
  await n.pedir("ticketera?entradas=42.secreto", "navigate");
  const guardadas = [...n.almacen.values()].flatMap(c => [...c.m.keys()]);
  assert.ok(guardadas.includes(SITIO + "ticketera"));
  assert.ok(!guardadas.some(u => u.includes("secreto")), "la clave no queda en la caché");
  n.sinRed();
  assert.match(await (await n.pedir("ticketera?entradas=42.secreto", "navigate")).text(), /ticketera/);
  await assert.rejects(n.pedir("artistas/", "navigate"), "una página nunca vista, sin red, falla como siempre");

  // Borrar desde /privacidad: no queda nada y no se vuelve a guardar
  await n.evento("message", { data: "borrar" });
  assert.equal(n.almacen.size, 0);
  assert.equal(await n.pedir("css/todo.css?v=0123456789"), undefined);
});
