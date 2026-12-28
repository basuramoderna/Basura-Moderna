// Radio como minicomponente (18.0). Los botones de función llevan a cada unidad del rack (son anclas: sin JavaScript
// también funcionan) y su luz marca la unidad a la vista. La pantalla muestra la hora de Chile y la última fuente que se
// puso a sonar (lo avisa js/radio.js con «bm:sonando»). Ninguna unidad se desmonta: lo que suena sigue sonando.
(() => {
  const equipo = document.querySelector(".minicomponente");
  if (!equipo) return;
  const rack = equipo.querySelector(".equipo-rack");
  const botones = [...equipo.querySelectorAll(".equipo-funciones a")];
  const unidades = botones.map(b => document.getElementById(b.hash.slice(1))).filter(Boolean);
  const enRack = () => document.documentElement.classList.contains("en-programa");

  // 18.8: cada grabación con su volumen, para que suenen como el clic general (unos -35 LUFS, medidos)
  const VOLUMEN = { bandeja: .122, casete: .157, tecla: .243 };
  for (const b of botones) b.addEventListener("click", e => {
    const unidad = document.getElementById(b.hash.slice(1));
    if (!unidad) return;
    e.preventDefault();
    const sonido = b.hash === "#rotacion" ? "bandeja" : b.hash === "#videoteca-seccion" ? "casete" : "tecla";
    window.sonidoEfecto?.(sonido, { volumen: VOLUMEN[sonido] });
    unidad.scrollIntoView({ behavior: movimientoReducido.matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", b.hash);
    marcar(unidad);
  });

  // La luz del botón: la unidad que más se ve
  function marcar(unidad) {
    for (const b of botones) b.setAttribute("aria-current", String(b.hash === "#" + unidad.id));
  }
  const vistas = new Map();
  let observador;
  function observar() {
    observador?.disconnect();
    observador = new IntersectionObserver(entradas => {
      for (const e of entradas) vistas.set(e.target, e.intersectionRatio);
      const mejor = unidades.reduce((a, u) => (vistas.get(u) || 0) > (vistas.get(a) || 0) ? u : a, unidades[0]);
      if ((vistas.get(mejor) || 0) > 0) marcar(mejor);
    }, { root: enRack() ? rack : null, threshold: [0, .25, .5, .75, 1] });
    unidades.forEach(u => observador.observe(u));
  }
  document.addEventListener("bm:programa", observar);
  observar();
  marcar(document.getElementById(location.hash.slice(1)) && unidades.includes(document.getElementById(location.hash.slice(1))) ? document.getElementById(location.hash.slice(1)) : unidades[0]);

  // Llegar con un ancla (radio#rotacion, desde el buscador del sitio): las unidades se arman después de cargar, así que el
  // salto del navegador queda corto; se repite cuando ya está todo.
  const pedida = unidades.find(u => "#" + u.id === location.hash);
  if (pedida) {
    const ir = () => pedida.scrollIntoView({ block: "start" });
    window.datosListos?.then(() => requestAnimationFrame(ir));
    addEventListener("load", () => setTimeout(ir, 300), { once: true });
  }

  // La pantalla: hora y fuente
  const reloj = document.getElementById("lcd-reloj");
  const fuente = document.getElementById("lcd-fuente");
  const FUENTES = { envivo: "TUNER", fm: "FM", tele: "VIDEO", rotacion: "CD" };
  const dos = n => String(n).padStart(2, "0");
  const hora = () => { const s = partesChile().segundos; if (reloj) reloj.textContent = dos(Math.floor(s / 3600)) + ":" + dos(Math.floor(s / 60) % 60); };
  hora();
  setTimeout(() => { hora(); setInterval(hora, 60000); }, (60 - new Date().getSeconds()) * 1000);
  document.addEventListener("bm:sonando", e => { if (fuente && FUENTES[e.detail]) fuente.textContent = FUENTES[e.detail]; });
})();
