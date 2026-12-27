// Accesorios de BM//OS en la Editorial Laucha (18.0): el cuadro «Abrir» en Publicaciones (el nombre del fanzine elegido
// y el botón Abrir, que lleva al visor). 18.3: fuera el Mapa de caracteres y la barra «Buscar en», que no se usaban.
(() => {
  // ---- Cuadro «Abrir» de Publicaciones ----
  function cuadroAbrir() {
    const estante = document.getElementById("estante");
    if (!estante || estante.parentNode.querySelector(".abrir-pie")) return;
    const pie = nodo("div", "abrir-pie");
    const nombre = nodo("output", "abrir-nombre", "LAU-001");
    const tipo = nodo("span", "abrir-tipo", "Fanzines (*.zine)");
    const abrir = Object.assign(nodo("button", "boton-sistema abrir-boton", "Abrir"), { type: "button" });
    const filaNombre = nodo("label", "abrir-fila");
    filaNombre.append(nodo("span", "", "Nombre de archivo:"), nombre);
    const filaTipo = nodo("p", "abrir-fila");
    filaTipo.append(nodo("span", "", "Tipo de archivo:"), tipo);
    pie.append(filaNombre, abrir, filaTipo);
    estante.after(pie);
    const actualizar = lomo => {
      if (!lomo) return;
      nombre.textContent = [lomo.querySelector(".lomo-codigo")?.textContent, lomo.querySelector(".lomo-titulo")?.textContent].filter(Boolean).join(" · ");
    };
    estante.addEventListener("click", e => actualizar(e.target.closest(".lomo")));
    actualizar(estante.querySelector('.lomo[aria-pressed="true"], .lomo[aria-current="true"]') || estante.querySelector(".lomo"));
    abrir.addEventListener("click", () => {
      const visor = estante.querySelector(".escenario-publicacion");
      visor?.scrollIntoView({ behavior: movimientoReducido.matches ? "auto" : "smooth", block: "nearest" });
      visor?.querySelector("button, a, [tabindex]")?.focus({ preventScroll: true });
    });
  }

  window.datosListos?.then(() => requestAnimationFrame(cuadroAbrir));
})();
