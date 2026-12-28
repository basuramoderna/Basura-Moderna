// Fichas (18.0): la carta de artista brilla según por dónde pasa el mouse (si el movimiento está permitido), y los
// botones de la ficha suenan a lo que son: la corchetera del cuadernillo (tocatas, 18.1) o la carta (artistas).
(() => {
  const carta = document.querySelector(".carpeta-cartas");
  const sonido = carta ? "carta" : "grapa";
  const BOTONES = ".barra-ficha a, .barra-ficha button, .ver-afiche-completo, .acciones-ficha a, .acciones-ficha button";
  document.addEventListener("click", e => {
    if (e.target.closest(BOTONES)) window.sonidoEfecto?.(sonido, { volumen: carta ? .126 : .16 });  // 18.8: como el clic general
  });
  // 18.8: estos botones suenan solo a lo suyo, sin el clic general: sonaban dos
  document.addEventListener("pointerdown", e => { const b = e.target.closest?.(BOTONES); if (b) b.dataset.sonidoPropio = ""; }, { capture: true, passive: true });
  if (!carta) return;
  carta.addEventListener("pointermove", e => {
    const hero = e.target.closest?.(".hero-artista");
    if (!hero || movimientoReducido.matches || document.documentElement.classList.contains("quieto")) return;
    const r = hero.getBoundingClientRect();
    carta.style.setProperty("--angulo-holo", Math.round(((e.clientX - r.left) / r.width) * 180 + ((e.clientY - r.top) / r.height) * 90) + "deg");
  });
})();
