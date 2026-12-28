// La Ticketera como tótem de autoatención (18.0). La barra de pasos de la franja marca en qué va la compra: elegir la
// tocata (la Ticketera), las entradas (su página entradas/<id>), el pago (al enviar el formulario se va a Flow, y al
// volver mientras se confirma) y la entrada con su QR (cuando aparece). La compra es la misma de js/ticketera.js; esto solo la acompaña con pitidos.
// 18.8: «Cómo funciona» y «Preguntas» se abren desde la franja en ventanitas que se mueven y se cierran (con ✕ o Esc).
(() => {
  const maquina = document.querySelector(".totem-maquina");
  if (!maquina) return;
  const parametros = new URLSearchParams(location.search);
  const pasos = [...maquina.querySelectorAll(".totem-pasos li")];
  const paso = n => {
    maquina.dataset.paso = String(n);
    pasos.forEach(li => { if (li.dataset.paso === String(n)) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
  };
  paso(1);
  if (parametros.get("entradas")) {
    paso(3);  // se confirma el pago con Flow; el 4 se prende recién cuando aparecen las entradas
    const pantalla = maquina.querySelector(".totem-pantalla");
    // cuando aparecen las entradas, la impresora de la franja las saca
    new MutationObserver((_, obs) => {
      if (!pantalla.querySelector(".entrada-antigua, .resultado-compra canvas, .resultado-compra svg, .resultado-compra img")) return;
      obs.disconnect();
      paso(4);
      maquina.classList.add("imprimiendo");
      window.sonidoEfecto?.("imprimir", { volumen: .5 });
    }).observe(pantalla, { childList: true, subtree: true });
  } else if (parametros.get("compra") === "error") paso(3);
  else if (document.documentElement.dataset.ficha) paso(2);
  // 18.8: los pitidos de la máquina, a la sonoridad del clic general; y esos botones suenan solo a pitido (sonaban dos)
  const PITAN = ".afiche-venta, .boton-pagar, .volver-ticketera";
  document.addEventListener("submit", e => {
    if (!maquina.contains(e.target)) return;
    paso(3);
    window.sonidoEfecto?.("pitido", { volumen: .04 });
  }, true);
  maquina.addEventListener("click", e => {
    if (e.target.closest(PITAN)) window.sonidoEfecto?.("pitido", { volumen: .04 });
  });
  maquina.addEventListener("pointerdown", e => { const b = e.target.closest(PITAN); if (b) b.dataset.sonidoPropio = ""; }, { capture: true, passive: true });

  // ---- 18.8: las ventanitas de la franja ----
  const principal = maquina.closest("main");
  const GRANDE = matchMedia("(min-width: 1000px)");
  const abiertas = [];
  // como las demás ventanitas (z-index 10): al bajar la página pasan por debajo de las barras pegadas de arriba
  const apilar = () => abiertas.forEach((v, i) => { v.style.zIndex = String(10 - (abiertas.length - 1 - i)); });
  function lugar(ventana, boton) {
    if (!GRANDE.matches) { Object.assign(ventana.style, { left: "", top: "", right: "", bottom: "" }); return; }  // en celular, abajo y a lo ancho (css)
    const m = principal.getBoundingClientRect(), b = boton.getBoundingClientRect(), f = maquina.querySelector(".totem-franja").getBoundingClientRect();
    const corrida = abiertas.filter(v => v !== ventana).length * 28;  // si la otra está abierta, en cascada
    const x = Math.max(8, Math.min(m.width - ventana.offsetWidth - 8, b.right - m.left - ventana.offsetWidth - corrida));
    Object.assign(ventana.style, { left: Math.round(x) + "px", top: Math.round(f.bottom - m.top + 8 + corrida) + "px", right: "auto", bottom: "auto" });
  }
  for (const boton of maquina.querySelectorAll(".totem-abrir")) {
    const ventana = document.getElementById(boton.getAttribute("aria-controls"));
    if (!ventana) continue;
    ventana.setAttribute("role", "dialog");
    ventana.tabIndex = -1;
    const barra = ventana.querySelector(".ventanita-barra");
    const cerrar = () => {
      if (!ventana.classList.contains("abierta")) return;
      ventana.classList.remove("abierta");
      abiertas.splice(abiertas.indexOf(ventana), 1);
      boton.setAttribute("aria-expanded", "false");
      if (!document.activeElement || ventana.contains(document.activeElement) || document.activeElement === document.body) boton.focus({ preventScroll: true });
    };
    const abrir = () => {
      ventana.classList.add("abierta");
      abiertas.push(ventana);
      boton.setAttribute("aria-expanded", "true");
      lugar(ventana, boton);
      apilar();
      ventana.focus({ preventScroll: true });
      window.sonidoEfecto?.("blip", { volumen: .114 });  // como el clic general
    };
    boton.dataset.sonidoPropio = "";  // suena la ventana al abrirse
    boton.addEventListener("click", () => (ventana.classList.contains("abierta") ? cerrar() : abrir()));
    ventana.querySelector(".ventanita-cerrar")?.addEventListener("click", cerrar);
    ventana.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } });
    ventana.addEventListener("pointerdown", () => {  // la que se toca pasa adelante
      abiertas.splice(abiertas.indexOf(ventana), 1);
      abiertas.push(ventana);
      apilar();
    });
    if (barra) arrastrable(ventana, barra, () => contarHecho("arrastres"));  // js/comun.js
  }
  GRANDE.addEventListener("change", () => abiertas.forEach(v => lugar(v, maquina.querySelector(`[aria-controls="${v.id}"]`))));

  // 18.8: la alerta del HUD (js/ps2.js, con su «HAZ CLIC AQUÍ») baja a la barra del tótem: en la franja tapaba los pasos.
  // ps2.js corre después que este archivo; DOMContentLoaded llega cuando ya corrieron todos.
  document.addEventListener("DOMContentLoaded", () => {
    const alerta = maquina.querySelector(".totem-franja .hud-alerta"), lugarAlerta = principal.querySelector(".totem-alerta");
    if (alerta && lugarAlerta) lugarAlerta.append(alerta);
  });
})();
