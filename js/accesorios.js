// Accesorios de BM//OS en la Editorial Laucha (18.0): el Mapa de caracteres en Tipografías (elige una letra del colectivo,
// junta caracteres y cópialos) y el cuadro «Abrir» en Publicaciones (el nombre del fanzine elegido y el botón Abrir, que
// lleva al visor). Habla Basura se lee en el Bloc de notas (editorial.html y css/paginas/accesorios.css).
(() => {
  // ---- Mapa de caracteres ----
  const CARACTERES = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZabcdefghijklmnñopqrstuvwxyz0123456789ÁÉÍÓÚÜáéíóúü¡!¿?.,:;-—_'\"«»()[]{}@#$%&*+=/<>·★"];
  function mapaDeCaracteres() {
    const seccion = document.getElementById("tipografias");
    const cajas = [...document.querySelectorAll("#lista-tipografias .caja-tipografia")];
    if (!seccion || !cajas.length || seccion.querySelector(".mapa-caracteres")) return;
    const ventana = nodo("div", "ventana-accesorio mapa-caracteres");
    ventana.setAttribute("role", "group");
    ventana.setAttribute("aria-label", "Mapa de caracteres");
    const barra = nodo("div", "accesorio-barra");
    barra.append(nodo("span", "accesorio-icono"), nodo("span", "", "Mapa de caracteres"));
    const fila = nodo("div", "mapa-fila");
    const rotulo = nodo("label", "mapa-rotulo", "Fuente: ");
    const fuente = nodo("select", "mapa-fuente");
    for (const caja of cajas) {
      const familia = caja.querySelector(".muestra-tipo")?.style.fontFamily;
      const nombre = (caja.querySelector(".pie-tipografia")?.firstChild?.textContent || "").split(" · ")[0].trim();
      if (familia) fuente.append(new Option(nombre || familia, familia));
    }
    rotulo.append(fuente);
    fila.append(rotulo);
    const grilla = nodo("div", "mapa-grilla");
    const lupa = nodo("span", "mapa-lupa", "A");
    lupa.setAttribute("aria-hidden", "true");
    const copiar = nodo("div", "mapa-copiar");
    const etiqueta = nodo("label", "mapa-rotulo", "Caracteres a copiar: ");
    const campo = nodo("input", "mapa-campo");
    campo.type = "text";
    etiqueta.append(campo);
    const botonCopiar = Object.assign(nodo("button", "boton-sistema", "Copiar"), { type: "button" });
    const botonBorrar = Object.assign(nodo("button", "boton-sistema", "Borrar"), { type: "button" });
    const estado = nodo("p", "mapa-estado", "Haz clic en un carácter para sumarlo.");
    estado.setAttribute("role", "status");
    copiar.append(etiqueta, botonBorrar, botonCopiar);
    const pintar = () => {
      grilla.style.fontFamily = lupa.style.fontFamily = campo.style.fontFamily = fuente.value;
    };
    for (const c of CARACTERES) {
      const b = Object.assign(nodo("button", "mapa-caracter", c), { type: "button" });
      b.setAttribute("aria-label", "Sumar «" + c + "»");
      b.dataset.sonidoPropio = "";
      b.addEventListener("click", () => { campo.value += c; window.sonidoEfecto?.("blip", { volumen: .3, velocidad: 1.6 }); });
      b.addEventListener("pointerenter", () => { lupa.textContent = c; });
      b.addEventListener("focus", () => { lupa.textContent = c; });
      grilla.append(b);
    }
    botonBorrar.addEventListener("click", () => { campo.value = ""; campo.focus(); });
    botonCopiar.addEventListener("click", async () => {
      if (!campo.value) { estado.textContent = "Primero suma algún carácter."; return; }
      try { await navigator.clipboard.writeText(campo.value); estado.textContent = "Copiado: " + campo.value; }
      catch { campo.select(); estado.textContent = "Selecciónalo y cópialo con Ctrl+C."; }
      window.sonidoEfecto?.("ding", { volumen: .35 });
    });
    fuente.addEventListener("change", pintar);
    pintar();
    const cuerpo = nodo("div", "accesorio-cuerpo");
    const centro = nodo("div", "mapa-centro");
    centro.append(grilla, lupa);
    cuerpo.append(fila, centro, copiar, estado);
    ventana.append(barra, cuerpo);
    document.getElementById("lista-tipografias").after(ventana);
  }

  // ---- Cuadro «Abrir» de Publicaciones ----
  function cuadroAbrir() {
    const estante = document.getElementById("estante");
    if (!estante || estante.parentNode.querySelector(".abrir-cabeza")) return;
    const cabeza = nodo("div", "abrir-cabeza");
    cabeza.setAttribute("aria-hidden", "true");
    cabeza.append(nodo("span", "abrir-rotulo", "Buscar en:"), nodo("span", "abrir-carpeta", "Publicaciones"), nodo("span", "abrir-boton-arriba", "↑"), nodo("span", "abrir-boton-arriba", "▦"));
    const pie = nodo("div", "abrir-pie");
    const nombre = nodo("output", "abrir-nombre", "LAU-001");
    const tipo = nodo("span", "abrir-tipo", "Fanzines (*.zine)");
    const abrir = Object.assign(nodo("button", "boton-sistema abrir-boton", "Abrir"), { type: "button" });
    const filaNombre = nodo("label", "abrir-fila");
    filaNombre.append(nodo("span", "", "Nombre de archivo:"), nombre);
    const filaTipo = nodo("p", "abrir-fila");
    filaTipo.append(nodo("span", "", "Tipo de archivo:"), tipo);
    pie.append(filaNombre, abrir, filaTipo);
    estante.before(cabeza);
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

  window.datosListos?.then(() => requestAnimationFrame(() => { mapaDeCaracteres(); cuadroAbrir(); }));
})();
