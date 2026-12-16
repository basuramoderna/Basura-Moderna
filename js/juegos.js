// ==========================================================================
// JUEGOS — versión 9.11 (lanzador)
// The Bolsing of Noisac, el juego sin conexión del sitio, vive en js/noisac.js. Este archivo es
// solo el lanzador, chico, que va en todas las páginas:
//   · descarga el juego en segundo plano cuando la página ya terminó de cargar y está quieta,
//     para que esté listo si se cae internet;
//   · lo abre cuando se corta la conexión, con el botón [[GAMER]] del pie o al buscar
//     «The Bolsing of Noisac» en el buscador (evento «bm:noisac», desde js/logros.js).
// El mejor puntaje se anota en la memory card (lista «salasSinSenal»): NOOB a las 30 piezas,
// PRO a las 60; HACKER se gana al salir del juego con la partida corrupta de la pieza 666.
// ==========================================================================
(() => {
  const version = (document.currentScript?.src.match(/[?&]v=([^&]+)/) || [])[1] || "";
  let pedido = null;
  function cargar() {
    if (window.BM_NOISAC) return Promise.resolve(window.BM_NOISAC);
    if (pedido) return pedido;
    pedido = new Promise((listo, falla) => {
      const s = document.createElement("script");
      s.src = "js/noisac.js" + (version ? "?v=" + version : "");
      s.async = true;
      s.onload = () => window.BM_NOISAC ? listo(window.BM_NOISAC) : falla();
      s.onerror = () => { pedido = null; s.remove(); falla(); };
      document.head.append(s);
    });
    return pedido;
  }
  // En segundo plano, sin estorbar la carga de la página
  const enCalma = () => (window.requestIdleCallback ? requestIdleCallback(() => cargar().catch(() => {}), { timeout: 6000 }) : setTimeout(() => cargar().catch(() => {}), 2500));
  if (document.readyState === "complete") enCalma(); else addEventListener("load", enCalma, { once: true });

  function abrir(porCorte) {
    cargar().then(juego => { if (!juego.abierto()) juego.abrir({ porCorte }); }).catch(() => {});
  }
  addEventListener("offline", () => abrir(true));
  document.addEventListener("bm:noisac", () => abrir(false));

  // [[GAMER]]: el último botón de la fila del pie abre el juego cuando se quiera
  const fila = document.querySelector(".botones-88");
  if (fila) {
    const gamer = nodo("button", "boton-88 boton-gamer");
    gamer.type = "button";
    gamer.setAttribute("aria-label", "Jugar The Bolsing of Noisac, el juego del sitio");
    gamer.title = "The Bolsing of Noisac";
    gamer.append(nodo("span", "", "[[GAMER]]"));
    gamer.addEventListener("click", () => abrir(false));
    gamer.addEventListener("pointerenter", () => cargar().catch(() => {}), { once: true });
    fila.append(gamer);
  }
})();
