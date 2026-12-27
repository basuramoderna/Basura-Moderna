// Tocatas (18.1): un muro de ladrillo que se desliza por año. El muro tiene un panel por año y, al final, uno con todas
// («XSIEMPRE»); cada panel lleva el título BASURA EN VIVO con su año, el buscador y los afiches de a 6. Elegir un año
// en la línea de tiempo (o en el buscador) desliza el muro entero, pasando por los años de en medio, con la perilla de
// la línea de tiempo al mismo paso. Al deslizarse se queda a la misma altura; si el panel nuevo no llega a esa altura,
// queda al final. El buscador es uno solo: viaja al panel que se ve, y en los que pasan va una copia quieta. Al buscar,
// el muro se va a «todas» y, al borrar, vuelve al año que estaba. Parte en «todas». Con el dedo, deslizar el muro
// hacia el lado cambia de año. Las fichas se abren en ventanitas (js/ventana-ficha.js).
(() => {
  const vista = document.getElementById("muro-vista");
  const pista = document.getElementById("muro-pista");
  const bloque = document.getElementById("muro-buscador");
  const filtros = document.getElementById("filtros");
  const barra = document.getElementById("poste-anios");
  if (!vista || !pista || !bloque || !filtros || !barra) return;
  const { consulta, ciudad, anio } = filtros.elements;
  const cuenta = document.getElementById("cuenta-archivo");
  const grande = matchMedia("(min-width: 1000px)");
  const quieto = () => movimientoReducido.matches;
  // shortcut: los años con título recortado (assets/muro/anio-AAAA.webp, de Ignacio); al llegar la imagen de un año nuevo,
  // se agrega aquí. Sin imagen, Noctan arma recortes con letras (css/paginas/poste.css).
  const RECORTES = new Set(["2022", "2023", "2024", "2025", "2026", "2027"]);
  const paneles = new Map();
  const sucios = new Set();
  let orden = [], eventos = [], seleccion = [], cambios = new URLSearchParams(), cuentas = {};
  let actual = null, anioAntes = null, regla = null, viaje = null, derretido = null;
  const rutaMuro = location.pathname, dirMuro = new URLSearchParams(location.search);
  const con = n => n + (n === 1 ? " tocata" : " tocatas");
  const rotulo = clave => (clave ? clave + ": " + con(cuentas[clave] || 0) : "Todos los años: " + con(eventos.length));

  // ---- altura: en computador el muro se scrollea por dentro; en celular, la página ----
  const yDe = () => (grande.matches ? vista.scrollTop : scrollY);
  const ponerY = y => (grande.matches ? (vista.scrollTop = y) : scrollTo(0, y));
  const altoTotal = () => (grande.matches ? vista.scrollHeight : document.documentElement.scrollHeight);
  const altoVisible = () => (grande.matches ? vista.clientHeight : innerHeight);
  const suave = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);  // = cubic-bezier(.65,0,.35,1)

  // ---- los paneles ----
  function tituloAnio(clave) {
    const texto = clave || "XSIEMPRE";
    const caja = nodo("span", "muro-anio" + (clave && !RECORTES.has(clave) ? " sin-recorte" : ""));
    caja.append(nodo("span", "solo-lector", clave || "por siempre, todos los años"));
    if (!clave || RECORTES.has(clave)) {
      const recorte = imagen("assets/muro/anio-" + (clave || "todos") + ".webp", "", "muro-anio-recorte");
      Object.assign(recorte, { width: 419, height: 243 });
      caja.append(recorte);
    }
    // las letras: en Noctan sin imagen son los recortes; en los otros estilos, el año con la letra de cada uno
    const letras = nodo("span", "muro-anio-letras");
    letras.setAttribute("aria-hidden", "true");
    letras.style.setProperty("--letras", [...texto].length);
    [...texto].forEach((letra, i) => { const l = nodo("span", "", letra); l.style.setProperty("--n", i); letras.append(l); });
    caja.append(letras);
    return caja;
  }
  function crearPanel(clave) {
    const panel = nodo("section", "muro-panel dormido");
    panel.dataset.anio = clave;
    panel.setAttribute("aria-label", clave ? "Tocatas de " + clave : "Todas las tocatas");
    panel.inert = true;
    const cabeza = nodo("header", "muro-cabeza");
    const titulo = nodo("h2", "muro-titulo");
    const marca = imagen("assets/marcas/basura-en-vivo-blanco.webp", "Basura en vivo", "muro-marca");
    Object.assign(marca, { width: 1400, height: 454 });
    const cajaMarca = nodo("span", "muro-marca-caja");  // el chorreo cae aquí: cada estilo tiñe la caja (la animación pisa el filtro del lienzo)
    cajaMarca.append(marca);
    titulo.append(cajaMarca, tituloAnio(clave));
    cabeza.append(titulo);
    // piezas del HUD que viven en el muro (js/ps2.js): la cinta con datos del año, el aviso y las estrellas de cromo
    const n = clave ? cuentas[clave] : eventos.length;
    const anios = Object.keys(cuentas).sort();
    const [cinta, aviso, ...estrellas] = window.bmHUD?.muro(clave ? clave + " ★ " + con(n).toUpperCase() : con(n).toUpperCase() + " ★ " + anios[0] + "–" + anios.at(-1)) || [];
    if (cinta) cabeza.append(cinta, aviso, ...estrellas);  // el aviso, bajo el título, apunta al año
    panel.append(cabeza, nodo("div", "muro-ranura"), nodo("div", "muro muro-afiches"));
    return panel;
  }
  function pintarPanel(clave) {
    const panel = paneles.get(clave);
    const lista = clave ? seleccion.filter(e => e.fecha.startsWith(clave)) : seleccion;
    const nuevos = [];
    if (!lista.length) nuevos.push(nodo("p", "sin-resultados", "Ninguna tocata coincide. Prueba con otra banda, ciudad o año."));
    const porAnio = {};
    lista.forEach(e => { const a = e.fecha.slice(0, 4); porAnio[a] = (porAnio[a] || 0) + 1; });
    let grupo = "";
    for (const evento of lista) {
      const a = evento.fecha.slice(0, 4);
      if (!clave && a !== grupo) {  // en «todas», cada año empieza con su número pintado en el muro
        grupo = a;
        const separador = nodo("h3", "banner-anio");
        separador.dataset.anio = a;
        separador.append(nodo("span", "", a), nodo("small", "cuenta-anio", con(porAnio[a])));
        nuevos.push(separador);
      }
      nuevos.push(tarjetaTocata(evento, cambios, { conId: Boolean(clave) }));
    }
    panel.querySelector(".muro-afiches").replaceChildren(...nuevos);
    panel.dataset.cuenta = lista.length;
    sucios.delete(clave);
  }

  // El buscador de verdad va en el panel que se ve; en los que pasan, una copia quieta con su cuenta y su año
  function moverBloque(ranura) {
    if (bloque.parentElement === ranura) return;
    const foco = bloque.contains(document.activeElement) ? document.activeElement : null;
    let seleccionado = null;
    try { seleccionado = foco && foco.type === "search" ? [foco.selectionStart, foco.selectionEnd] : null; } catch {}
    ranura.replaceChildren(bloque);
    if (foco) { foco.focus({ preventScroll: true }); try { if (seleccionado) foco.setSelectionRange(...seleccionado); } catch {} }
  }
  function ponerCopia(clave) {
    const copia = bloque.cloneNode(true);
    copia.classList.add("copia");
    copia.removeAttribute("id");
    copia.querySelectorAll("[id], [role]").forEach(e => { e.removeAttribute("id"); e.removeAttribute("role"); });
    copia.inert = true;
    copia.setAttribute("aria-hidden", "true");
    copia.querySelector(".cuenta").textContent = con(Number(paneles.get(clave).dataset.cuenta || 0));
    const selector = copia.querySelector("select[name=anio]");
    if (selector) selector.value = clave;
    paneles.get(clave).querySelector(".muro-ranura").replaceChildren(copia);
  }

  // El título del panel que se ve tiembla y chorrea como los de los banners (js/webcore.js); el que se va, deja de hacerlo
  function derretir(clave) {
    if (!window.bmChorrear || derretido === clave) return;
    if (derretido !== null) paneles.get(derretido)?.querySelectorAll("img").forEach(img => img.quitarChorreo?.());
    paneles.get(clave).querySelectorAll(".muro-marca, .muro-anio-recorte").forEach(img => window.bmChorrear(img));
    derretido = clave;
  }

  // Deja despierto solo ese panel (los otros no se dibujan) con el buscador adentro
  function activar(clave) {
    moverBloque(paneles.get(clave).querySelector(".muro-ranura"));  // antes de dormir los otros: así no pierde el foco
    for (const [k, panel] of paneles) {
      const si = k === clave;
      panel.classList.toggle("dormido", !si);
      panel.inert = !si;
    }
    pista.style.setProperty("--i", orden.indexOf(clave));
    cuenta.textContent = con(Number(paneles.get(clave).dataset.cuenta || 0));
    derretir(clave);
  }

  // ---- la línea de tiempo ----
  function marcar() {
    if (!regla) return;
    const i = orden.indexOf(actual);
    regla.value = String(i);
    regla.setAttribute("aria-valuetext", rotulo(actual));
    barra.style.setProperty("--avance", i / (orden.length - 1));
    for (const b of barra.querySelectorAll("[data-anio]")) b.setAttribute("aria-current", String(b.dataset.anio === actual));
  }
  function elegir(valor) {
    if (valor === anio.value && valor === actual) return;
    anio.value = valor;
    if (consulta.value.trim()) anioAntes = null;  // elegido a mano mientras se busca: se queda ese
    anio.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function armarLinea() {
    const paso = (texto, delta, nombre) => {
      const b = nodo("button", "poste-paso", texto);
      b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); b.title = nombre;
      b.dataset.sonidoPropio = "";
      b.addEventListener("click", () => elegir(orden[Math.min(orden.length - 1, Math.max(0, orden.indexOf(actual) + delta))]));
      return b;
    };
    const caja = nodo("div", "poste-regla");
    regla = document.createElement("input");
    Object.assign(regla, { type: "range", min: "0", max: String(orden.length - 1), step: "1", className: "poste-deslizador" });
    regla.setAttribute("aria-label", "Año del muro");
    regla.addEventListener("input", () => elegir(orden[Number(regla.value)]));
    const marcas = nodo("ol", "poste-marcas");
    marcas.setAttribute("aria-hidden", "true");
    for (const valor of orden) {
      const b = nodo("button", "poste-marca");
      b.type = "button"; b.tabIndex = -1; b.dataset.anio = valor; b.dataset.sonidoPropio = "";
      b.append(nodo("b", "", valor || "TODO"), nodo("small", "", String(valor ? cuentas[valor] : eventos.length)));
      b.addEventListener("click", () => elegir(valor));
      const li = nodo("li"); li.append(b); marcas.append(li);
    }
    const perilla = nodo("span", "poste-perilla");
    perilla.setAttribute("aria-hidden", "true");
    caja.append(marcas, regla, perilla);
    barra.style.setProperty("--marcas", orden.length);
    barra.append(paso("◄", -1, "Año anterior"), caja, paso("►", 1, "Año siguiente"));
    barra.hidden = false;
  }

  // ---- deslizar ----
  function ir(clave) {
    if (!paneles.has(clave)) clave = "";
    if (viaje && viaje.destino !== clave) {  // cambió de idea a medio camino: se termina ese viaje y se parte desde ahí
      const anterior = viaje;
      viaje = null;
      anterior.animacion.finish();
      moverBloque(paneles.get(anterior.destino).querySelector(".muro-ranura"));
    }
    if (clave === actual) {  // mismo panel: solo se repinta si cambió el filtro
      if (sucios.has(clave)) pintarPanel(clave);
      cuenta.textContent = con(Number(paneles.get(clave).dataset.cuenta || 0));
      marcar();
      return;
    }
    const desde = orden.indexOf(actual), hasta = orden.indexOf(clave);
    const tramo = desde < 0 ? [clave] : orden.slice(Math.min(desde, hasta), Math.max(desde, hasta) + 1);  // al partir no hay camino
    tramo.forEach(k => { if (sucios.has(k)) pintarPanel(k); });
    actual = clave;
    marcar();
    if (desde < 0 || quieto()) { barra.style.setProperty("--viaje", "0s"); activar(clave); return; }
    // los paneles del camino se despiertan, uno al lado del otro, con una copia del buscador
    tramo.forEach(k => { if (k !== orden[desde]) ponerCopia(k); paneles.get(k).classList.remove("dormido"); });
    const y0 = yDe();
    const y1 = Math.min(y0, Math.max(0, altoTotal() - pista.offsetHeight + paneles.get(clave).offsetHeight - altoVisible()));
    const pasos = Math.abs(hasta - desde);
    const duracion = Math.min(1250, 460 + 150 * (pasos - 1));
    barra.style.setProperty("--viaje", duracion + "ms");
    pista.style.setProperty("--i", hasta);  // donde termina (la animación lo tapa mientras dura)
    const n = orden.length;
    const animacion = pista.animate([{ transform: `translateX(${-desde * 100 / n}%)` }, { transform: `translateX(${-hasta * 100 / n}%)` }], { duration: duracion, easing: "cubic-bezier(.65,0,.35,1)" });
    viaje = { animacion, destino: clave };
    const t0 = performance.now();
    let muescas = 0;
    const cuadro = ahora => {
      if (viaje?.animacion !== animacion) return;
      const t = Math.min(1, (ahora - t0) / duracion), e = suave(t);
      if (y1 !== y0) ponerY(y0 + (y1 - y0) * e);
      for (const cruzadas = Math.round(e * pasos); muescas < cruzadas; muescas++) window.sonidoEfecto?.("rueda", { volumen: .45 });
      if (t < 1) requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
    animacion.onfinish = () => {
      if (viaje?.animacion !== animacion) return;  // otro viaje empezó desde aquí: ese termina el trabajo
      viaje = null;
      activar(clave);
      ponerY(y1);
    };
  }

  // ---- filtros ----
  function filtrar() {
    const texto = normalizar(consulta.value);
    seleccion = eventos.filter(e =>
      (!ciudad.value || zonasDe(e).includes(ciudad.value)) &&
      normalizar([e.titulo, e.sala, ...ciudadesDe(e), ...zonasDe(e), ...(e.otrasFechas || []).map(f => f && f.sala), ...(e.bandas || [])].join(" ")).includes(texto)
    );
    cambios = new URLSearchParams();
    if (consulta.value) cambios.set("q", consulta.value);
    if (ciudad.value) cambios.set("ciudad", ciudad.value);
    if (anio.value) cambios.set("anio", anio.value);
    // Solo se tocan los filtros del archivo; otros parámetros (?local=, ?artista=) se conservan. Con una ficha al frente
    // la dirección es la de la ficha: la del muro queda guardada para cuando se cierre (js/ventana-ficha.js).
    for (const clave of ["q", "ciudad", "anio"]) {
      if (cambios.has(clave)) dirMuro.set(clave, cambios.get(clave)); else dirMuro.delete(clave);
    }
    window.bmDireccionMuro = rutaMuro + (dirMuro.size ? "?" + dirMuro : "");
    if (/^https?:$/.test(location.protocol) && !history.state?.bmFicha) history.replaceState(history.state, "", window.bmDireccionMuro + (location.hash.startsWith("#t-") ? "" : location.hash));  // el #t- de la vuelta sirve una vez
    orden.forEach(k => sucios.add(k));
  }
  // Buscar: todos los años mientras haya texto (antes que lo demás: escucha en la captura)
  filtros.addEventListener("input", e => {
    if (e.target !== consulta) return;
    const hay = Boolean(consulta.value.trim());
    if (hay && anioAntes === null && anio.value) { anioAntes = anio.value; anio.value = ""; }
    else if (!hay && anioAntes !== null) { anio.value = anioAntes; anioAntes = null; }
  }, true);
  filtros.addEventListener("input", e => {
    if (!orden.length) return;
    filtrar();
    // las copias que van pasando muestran lo que se va escribiendo
    if (e.target === consulta) pista.querySelectorAll(".muro-buscador.copia input[name=consulta]").forEach(c => { c.value = consulta.value; });
    ir(anio.value);
  });
  filtros.addEventListener("submit", e => e.preventDefault());
  filtros.addEventListener("reset", () => setTimeout(() => { anioAntes = null; anio.value = ""; filtrar(); ir(""); }, 0));

  // Con el dedo: deslizar el muro hacia el lado pasa al año vecino (hacia la izquierda, el siguiente)
  let toque = null;
  vista.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && !e.target.closest("input, select, textarea, .cuadernillo")) toque = { x: e.clientX, y: e.clientY }; });
  vista.addEventListener("pointerup", e => {
    if (!toque || e.pointerType !== "touch") return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) elegir(orden[Math.min(orden.length - 1, Math.max(0, orden.indexOf(actual) + (dx < 0 ? 1 : -1)))]);
  });
  vista.addEventListener("pointercancel", () => { toque = null; });

  // ---- armar, cuando están los datos y los demás scripts (el HUD y el chorreo son de js/ps2.js y js/webcore.js) ----
  const listo = new Promise(r => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r, { once: true }) : r()));
  Promise.all([window.datosListos, listo]).then(([datos]) => {
    eventos = [...datos.tocatas].sort((a, b) => b.fecha.localeCompare(a.fecha));
    for (const e of eventos) { const a = e.fecha.slice(0, 4); cuentas[a] = (cuentas[a] || 0) + 1; }
    const anios = Object.keys(cuentas).sort();
    orden = [...anios, ""];
    const ciudades = Array.from(new Set(eventos.flatMap(zonasDe))).sort((a, b) => a.localeCompare(b, "es"));
    ciudades.forEach(c => ciudad.add(new Option(c, c)));
    [...anios].reverse().forEach(a => anio.add(new Option(a, a)));
    const params = new URLSearchParams(location.search);
    consulta.value = params.get("q") || "";
    if (ciudades.includes(params.get("ciudad"))) ciudad.value = params.get("ciudad");
    // 18.1: sin año en la dirección, parte en «todas»
    anio.value = anios.includes(params.get("anio")) ? params.get("anio") : "";
    // la ficha de la dirección (#t-<id>, al volver de una ficha) decide el año si no venía
    const pedido = decodeURIComponent(location.hash.slice(1));
    const vuelta = pedido.startsWith("t-") && eventos.find(e => e.id === pedido.slice(2));
    if (vuelta && !params.get("q") && !anio.value) anio.value = vuelta.fecha.slice(0, 4);
    for (const clave of orden) { const panel = crearPanel(clave); paneles.set(clave, panel); pista.append(panel); }
    pista.style.setProperty("--n", orden.length);
    armarLinea();
    filtrar();
    ir(anio.value);
    if (vuelta) requestAnimationFrame(() => {
      const objetivo = document.getElementById(pedido);
      if (!objetivo) return;
      objetivo.scrollIntoView({ block: "center" });
      objetivo.focus({ preventScroll: true });
      objetivo.classList.add("recien-vuelto");
      setTimeout(() => objetivo.classList.remove("recien-vuelto"), 2600);
    });
  });
  // Al volver atrás, el navegador puede restaurar la página tal como quedó: se repinta lo que se ve
  addEventListener("pageshow", e => { if (e.persisted && orden.length) { filtrar(); ir(actual); } });
})();
