// Vistas para la planilla (18.3): cada ventanita, cada estilo y la tragamonedas, como imágenes para las pestañas
// «Ventanitas», «Estilos y mouses» y «Textos» (fórmula IMAGE). Se corre a mano, con Playwright instalado y el sitio
// servido: python3 herramientas/servidor.py 8792 y luego node herramientas/planilla_vistas.js. Después, a JPG/PNG chico.
const { chromium } = require('playwright');
const fs = require('fs');
const RAIZ = require('path').join(__dirname, '..', 'assets', 'planilla') + '/';  // con el sitio servido en el puerto 8792 (herramientas/servidor.py)
for (const d of ['ventanitas', 'estilos', 'otros']) fs.mkdirSync(RAIZ + d, { recursive: true });
const espera = ms => new Promise(r => setTimeout(r, ms));
async function ctxNuevo(b, paleta = '', vp = { width: 1280, height: 800 }) {
  const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  await ctx.addInitScript(p => { localStorage.setItem('bm-galletas', 'si'); localStorage.setItem('bm-aviso-estilos', '1'); sessionStorage.setItem('bm-arranque', 'visto'); localStorage.setItem('bm-movimiento', 'no'); localStorage.setItem('bm-logros', JSON.stringify({ logros: { bienvenida: '2026-12-27', noctambulx: '2026-12-27' } })); if (p) localStorage.setItem('bm-tema', JSON.stringify({ paleta: p, cursor: 'basura' })); }, paleta);
  // expone las listas de ventanitas solo para esta captura (el sitio no las expone)
  await ctx.route('**/js/ventanitas.js*', async ruta => {
    const r = await ruta.fetch(); let cuerpo = await r.text();
    cuerpo = cuerpo.replace('  window.ventanita = ventanita;', '  window.ventanita = ventanita; window.__listas = { CHISTES, UTILES, REACCIONES };');
    await ruta.fulfill({ response: r, body: cuerpo });
  });
  return ctx;
}
(async () => {
  const b = await chromium.launch();
  { // ventanitas
    const ctx = await ctxNuevo(b); const p = await ctx.newPage();
    await p.goto('http://localhost:8792/privacidad', { waitUntil: 'load' }); await espera(2500);
    await p.evaluate(() => document.querySelectorAll('.ventanita').forEach(v => v.remove()));
    const n = await p.evaluate(() => ({ c: __listas.CHISTES.length, u: __listas.UTILES.length, r: Object.keys(__listas.REACCIONES) }));
    const trabajos = [...Array(n.c).keys()].map(i => ['chiste', i]).concat([...Array(n.u).keys()].map(i => ['util', i]), n.r.map(r => ['reaccion', r]));
    for (const [tipo, id] of trabajos) {
      const ok = await p.evaluate(async ([tipo, id]) => {
        document.querySelectorAll('.ventanita').forEach(v => v.remove());
        const L = __listas;
        let datos = tipo === 'chiste' ? await L.CHISTES[id]() : tipo === 'util' ? await L.UTILES[id]() : L.REACCIONES[id]('Festival Rizoma');
        if (!datos) return false;
        const k = tipo + '.' + id, tx = (c, d) => (window.BM_TEXTOS || {})[c] || d;
        datos = { ...datos, titulo: texto(k + '.titulo', datos.titulo), texto: texto(k + '.texto', datos.texto, { dato: 'Festival Rizoma' }), donde: { x: 40, y: 60 } };
        datos.acciones = (datos.acciones || []).map(([r, ...resto], i) => [texto(k + '.boton' + (i + 1), r), ...resto]);
        datos.sonido = null;
        return !!ventanita(datos);
      }, [tipo, id]);
      if (!ok) { console.log('sin vista', tipo, id); continue; }
      await espera(250);
      const caja = await p.$('.ventanita'); if (!caja) { console.log('no salió', tipo, id); continue; }
      await caja.screenshot({ path: RAIZ + `ventanitas/${tipo}-${id}.png` });
    }
    await ctx.close();
  }
  for (const pal of ['', 'aero', 'mate', 'w2k', 'calico', 'acido', 'oro', 'sinte', 'abisal', 'carton', 'fotocopia']) { // estilos
    const ctx = await ctxNuevo(b, pal); const p = await ctx.newPage();
    await p.goto('http://localhost:8792/', { waitUntil: 'load' }); await espera(2200);
    await p.evaluate(() => document.querySelectorAll('.ventanita, .logro-toast, .aviso-logro').forEach(v => v.remove()));
    await p.screenshot({ path: RAIZ + `estilos/${pal || 'basura'}.png` });
    await ctx.close();
  }
  { // tragamonedas y La cabina
    const ctx = await ctxNuevo(b); const p = await ctx.newPage();
    await p.goto('http://localhost:8792/privacidad', { waitUntil: 'load' }); await espera(2000);
    await p.evaluate(() => document.querySelector('[aria-label^="RANDOM"]')?.click()); await espera(900);
    const t = await p.$('.tragamonedas'); if (t) await t.screenshot({ path: RAIZ + 'otros/tragamonedas.png' }); else console.log('sin tragamonedas');
    await p.goto('http://localhost:8792/radio', { waitUntil: 'load' }); await espera(2500);
    const c = await p.$('#cabina, #la-cabina, .cabina'); if (c) { await c.scrollIntoViewIfNeeded(); await espera(500); await c.screenshot({ path: RAIZ + 'otros/la-cabina.png' }); } else console.log('sin cabina');
    await ctx.close();
  }
  await b.close();
})();
