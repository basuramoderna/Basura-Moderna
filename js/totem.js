// La Ticketera como tótem de autoatención (18.0). La barra de pasos de la pantalla marca en qué va la compra: elegir la
// tocata (la Ticketera), las entradas (su página entradas/<id>), el pago (al enviar el formulario se va a Flow, y al
// volver mientras se confirma) y la entrada con su QR (cuando aparece). La compra es la misma de js/ticketera.js; esto solo la acompaña con pitidos.
(() => {
  const maquina = document.querySelector(".totem-maquina");
  if (!maquina) return;
  const parametros = new URLSearchParams(location.search);
  const paso = n => { maquina.dataset.paso = String(n); };
  if (parametros.get("entradas")) {
    paso(3);  // se confirma el pago con Flow; el 4 se prende recién cuando aparecen las entradas
    const pantalla = maquina.querySelector(".totem-pantalla");
    // cuando aparecen las entradas, la impresora las saca
    new MutationObserver((_, obs) => {
      if (!pantalla.querySelector(".entrada-antigua, .resultado-compra canvas, .resultado-compra svg, .resultado-compra img")) return;
      obs.disconnect();
      paso(4);
      maquina.classList.add("imprimiendo");
      window.sonidoEfecto?.("imprimir", { volumen: .5 });
    }).observe(pantalla, { childList: true, subtree: true });
  } else if (parametros.get("compra") === "error") paso(3);
  else if (document.documentElement.dataset.ficha) paso(2);
  document.addEventListener("submit", e => {
    if (!maquina.contains(e.target)) return;
    paso(3);
    window.sonidoEfecto?.("pitido", { volumen: .45 });
  }, true);
  maquina.addEventListener("click", e => {
    if (e.target.closest(".afiche-venta, .boton-pagar, .volver-ticketera")) window.sonidoEfecto?.("pitido", { volumen: .4 });
  });
})();
