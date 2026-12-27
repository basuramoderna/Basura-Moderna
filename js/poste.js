// Tocatas como poste de afiches (18.0). La barra de años elige qué año muestra el muro: mueve el filtro «Año» del
// archivo (js/archivo.js), así que la dirección, la búsqueda y la vista Lista siguen funcionando igual. Cada año suena
// como una muesca y los afiches se pegan al cambiar. Al escribir una búsqueda el muro muestra todos los años y, al
// borrarla, vuelve al año que estaba. Al volver de una ficha, el afiche de la dirección (#t-<id>) queda a la vista.
(() => {
  const barra = document.getElementById("poste-anios");
  const filtros = document.getElementById("filtros");
  const muro = document.getElementById("muro-archivo");
  if (!barra || !filtros || !muro) return;
  const { consulta, anio } = filtros.elements;
  const contenedor = muro.closest(".poste-muro");
  let anios = [], cuentas = {}, regla = null, porDefecto = "", anioAntes = null, pedidoHash = location.hash;

  const posicion = valor => (valor ? anios.indexOf(valor) : anios.length);
  const rotulo = valor => valor ? valor + ": " + cuentas[valor] + (cuentas[valor] === 1 ? " tocata" : " tocatas") : "Todos los años";
  function marcar() {
    if (!regla) return;
    regla.value = String(posicion(anio.value));
    regla.setAttribute("aria-valuetext", rotulo(anio.value));
    regla.style.setProperty("--avance", regla.value / anios.length);
    for (const b of barra.querySelectorAll("[data-anio]")) b.setAttribute("aria-current", String(b.dataset.anio === anio.value));
  }
  function elegir(valor, { conSonido = true } = {}) {
    if (valor === anio.value) return marcar();
    anio.value = valor;
    if (consulta.value.trim()) anioAntes = null;  // elegido a mano mientras se busca: se queda ese
    anio.dispatchEvent(new Event("input", { bubbles: true }));
    if (conSonido) window.sonidoEfecto?.("rueda", { volumen: .5 });
  }

  function armar(tocatas) {
    for (const t of tocatas) { const a = t.fecha.slice(0, 4); cuentas[a] = (cuentas[a] || 0) + 1; }
    anios = Object.keys(cuentas).sort();
    porDefecto = anio.value;
    const paso = (texto, delta, nombre) => {
      const b = nodo("button", "poste-paso", texto);
      b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); b.title = nombre;
      b.dataset.sonidoPropio = "";
      b.addEventListener("click", () => {
        const i = Math.min(anios.length, Math.max(0, posicion(anio.value) + delta));
        elegir(i === anios.length ? "" : anios[i]);
      });
      return b;
    };
    const caja = nodo("div", "poste-regla");
    regla = document.createElement("input");
    Object.assign(regla, { type: "range", min: "0", max: String(anios.length), step: "1", className: "poste-deslizador" });
    regla.setAttribute("aria-label", "Año del muro");
    regla.addEventListener("input", () => {
      const i = Number(regla.value);
      elegir(i === anios.length ? "" : anios[i]);
    });
    const marcas = nodo("ol", "poste-marcas");
    marcas.setAttribute("aria-hidden", "true");
    for (const valor of [...anios, ""]) {
      const b = nodo("button", "poste-marca");
      b.type = "button"; b.tabIndex = -1; b.dataset.anio = valor; b.dataset.sonidoPropio = "";
      b.append(nodo("b", "", valor || "TODO"), nodo("small", "", valor ? String(cuentas[valor]) : String(tocatas.length)));
      b.addEventListener("click", () => elegir(valor));
      const li = nodo("li"); li.append(b); marcas.append(li);
    }
    caja.append(regla, marcas);
    caja.style.setProperty("--marcas", anios.length + 1);
    barra.append(paso("◄", -1, "Año anterior"), caja, paso("►", 1, "Año siguiente"));
    barra.hidden = false;
    marcar();
  }

  // Buscar: todos los años mientras haya texto (antes de que el archivo pinte: escucha en la captura)
  filtros.addEventListener("input", e => {
    if (e.target !== consulta) return;
    const hay = Boolean(consulta.value.trim());
    if (hay && anioAntes === null && anio.value) { anioAntes = anio.value; anio.value = ""; }
    else if (!hay && anioAntes !== null) { anio.value = anioAntes; anioAntes = null; }
  }, true);
  filtros.addEventListener("input", marcar);
  filtros.addEventListener("reset", () => setTimeout(() => { anioAntes = null; elegir(porDefecto, { conSonido: false }); }, 0));

  // Cada vez que el archivo pinta: los afiches se pegan, y el de la dirección queda a la vista una vez
  let primera = true;
  document.addEventListener("bm:archivo", () => requestAnimationFrame(() => {
    marcar();
    if (!primera && !movimientoReducido.matches && !document.documentElement.classList.contains("quieto")) {
      muro.classList.remove("pegando");
      void muro.offsetWidth;
      muro.classList.add("pegando");
      window.sonidoEfecto?.("pegar", { volumen: .55 });
    }
    primera = false;
    const objetivo = pedidoHash.startsWith("#t-") && document.getElementById(decodeURIComponent(pedidoHash.slice(1)));
    if (objetivo) {
      pedidoHash = "";
      objetivo.scrollIntoView({ block: "center" });
      objetivo.focus({ preventScroll: true });
      objetivo.classList.add("recien-vuelto");
      setTimeout(() => objetivo.classList.remove("recien-vuelto"), 2600);
    }
  }));
  muro.addEventListener("animationend", e => { if (e.target === muro.lastElementChild) muro.classList.remove("pegando"); });
  // En computador el muro se scrollea por dentro: al cambiar de año, arriba
  filtros.addEventListener("input", e => { if (e.target === anio && contenedor && document.documentElement.classList.contains("en-programa")) contenedor.scrollTo({ top: document.getElementById("archivo").offsetTop - 8 }); });

  window.datosListos?.then(datos => armar(datos.tocatas));
})();
