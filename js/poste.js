// Tocatas (18.1): un muro de ladrillo que se desliza por año. El muro tiene un panel por año y, al final, uno con todas
// («XSIEMPRE»); cada panel lleva el título BASURA EN VIVO con su año, el buscador y los afiches de a 6. Elegir un año
// en la línea de tiempo (o en el buscador) desliza el muro entero, pasando por los años de en medio, con la perilla de
// la línea de tiempo al mismo paso. Al deslizarse vuelve arriba, al título (19.1). El buscador es uno solo: viaja al panel que se ve, y en los que pasan va una copia quieta. Al buscar,
// el muro se va a «todas» y, al borrar, vuelve al año que estaba. Parte en «todas». Con el dedo, deslizar el muro
// hacia el lado cambia de año. Las fichas se abren en ventanitas (js/ventana-ficha.js).
(() => {
  const vista = document.getElementById("muro-vista");
  const pista = document.getElementById("muro-pista");
  const bloque = document.getElementById("muro-buscador");
  const filtros = document.getElementById("filtros");
  const barra = document.getElementById("poste-anios");
  if (!vista || !pista || !bloque || !filtros || !barra) return;
  const { consulta, banda, ciudad, anio } = filtros.elements;  // 19.1: «anio» es un campo escondido: el año se elige en la línea de tiempo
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
  // 19.1: la altura del título del muro (en celular, bajo la línea de tiempo pegada arriba)
  const arriba = () => {
    if (grande.matches) return 0;
    const pegada = document.querySelector(".poste-barra"), estilo = pegada && getComputedStyle(pegada);
    const alto = estilo?.position === "sticky" ? pegada.offsetHeight + (parseFloat(estilo.top) || 0) : 0;
    return Math.max(0, Math.round(vista.getBoundingClientRect().top + scrollY - alto));
  };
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
    // 19.2: la cinta y el aviso solo en XSIEMPRE; el aviso va bajo el buscador, a la derecha (fuera de la ranura,
    // que se reemplaza al mover el buscador)
    if (estrellas.length) cabeza.append(...estrellas);
    if (cinta && !clave) cabeza.append(cinta);
    panel.append(cabeza, nodo("div", "muro-ranura"));
    if (aviso && !clave) panel.append(aviso);
    panel.append(nodo("div", "muro muro-afiches"));
    return panel;
  }
  function pintarPanel(clave) {
    const panel = paneles.get(clave);
    const lista = clave ? seleccion.filter(e => e.fecha.startsWith(clave)) : seleccion;
    const nuevos = [];
    if (!lista.length) nuevos.push(nodo("p", "sin-resultados", "Ninguna tocata coincide. Prueba con otra tocata, artista o ciudad."));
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
    barra.append(caja);  // 18.5: sin las flechas de los lados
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
    if (desde < 0 || quieto()) { barra.style.setProperty("--viaje", "0s"); activar(clave); if (desde >= 0) ponerY(arriba()); return; }
    // los paneles del camino se despiertan, uno al lado del otro, con una copia del buscador
    tramo.forEach(k => { if (k !== orden[desde]) ponerCopia(k); paneles.get(k).classList.remove("dormido"); });
    const y0 = yDe();
    const y1 = arriba();  // 19.1: al cambiar de año se vuelve arriba, al título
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
      for (const cruzadas = Math.round(e * pasos); muescas < cruzadas; muescas++) window.sonidoEfecto?.("rueda", { volumen: .4 });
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

  // ---- 19.1: tocata y artista se completan solos (Tab o →) y tienen su lista con ▾ ----
  function combo(input, opciones) {
    const caja = input.parentElement, sombra = caja.querySelector(".combo-sombra"), flecha = caja.querySelector(".combo-flecha");
    const lista = nodo("ul", "combo-lista");
    lista.id = "lista-" + input.name;
    lista.setAttribute("role", "listbox");
    lista.setAttribute("aria-label", flecha.getAttribute("aria-label").replace("Ver la lista de ", ""));
    lista.hidden = true;
    caja.append(lista);
    Object.entries({ role: "combobox", "aria-autocomplete": "both", "aria-controls": lista.id, "aria-expanded": "false" }).forEach(([k, v]) => input.setAttribute(k, v));
    flecha.setAttribute("aria-controls", lista.id);
    flecha.setAttribute("aria-expanded", "false");
    flecha.tabIndex = -1;  // con el teclado, la flecha ↓ abre la lista desde el campo
    let sugerencia = "", activo = -1;
    const poner = valor => { input.value = valor; sombra.replaceChildren(); sugerencia = ""; input.dispatchEvent(new Event("input", { bubbles: true })); };
    function sugerir() {
      const escrito = input.value, n = normalizar(escrito);
      sugerencia = n && document.activeElement === input && input.selectionStart === escrito.length
        ? opciones().find(o => normalizar(o).startsWith(n) && o.length > escrito.length) || "" : "";
      // la sombra calza letra por letra con lo escrito; si el texto ya no cabe en el campo, no se muestra
      if (!sugerencia || input.scrollWidth > input.clientWidth) { sombra.replaceChildren(); sugerencia = ""; return; }
      sombra.replaceChildren(nodo("span", "combo-escrito", escrito), sugerencia.slice(escrito.length));
    }
    const abierta = () => !lista.hidden;
    function marcar(i) {
      const items = lista.children;
      activo = Math.max(0, Math.min(items.length - 1, i));
      [...items].forEach((li, k) => li.setAttribute("aria-selected", String(k === activo)));
      if (items[activo]) { input.setAttribute("aria-activedescendant", items[activo].id); items[activo].scrollIntoView({ block: "nearest" }); }
    }
    function abrir() {
      const n = normalizar(input.value);
      const todas = opciones(), lasQue = todas.filter(o => normalizar(o).includes(n));
      lista.replaceChildren(...(lasQue.length ? lasQue : todas).slice(0, 120).map((o, i) => {
        const li = nodo("li", "", o);
        li.id = lista.id + "-" + i;
        li.setAttribute("role", "option");
        li.addEventListener("pointerdown", e => e.preventDefault());  // el foco se queda en el campo
        li.addEventListener("click", () => { poner(o); cerrar(); });
        return li;
      }));
      lista.hidden = false;
      input.setAttribute("aria-expanded", "true");
      flecha.setAttribute("aria-expanded", "true");
      activo = -1;
    }
    function cerrar() {
      lista.hidden = true;
      input.setAttribute("aria-expanded", "false");
      flecha.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    input.addEventListener("input", () => { sugerir(); if (abierta()) abrir(); });
    input.addEventListener("focus", sugerir);
    input.addEventListener("blur", () => { sombra.replaceChildren(); sugerencia = ""; cerrar(); });
    input.addEventListener("keydown", e => {
      const alFinal = input.selectionStart === input.value.length;
      if ((e.key === "Tab" && !e.shiftKey || e.key === "ArrowRight") && sugerencia && alFinal && !abierta()) { e.preventDefault(); poner(sugerencia); }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (!abierta()) abrir(); marcar(activo + 1); }
      else if (e.key === "ArrowUp" && abierta()) { e.preventDefault(); marcar(activo - 1); }
      else if (e.key === "Enter" && abierta() && activo >= 0) { e.preventDefault(); poner(lista.children[activo].textContent); cerrar(); }
      else if (e.key === "Escape" && abierta()) { e.preventDefault(); cerrar(); }
    });
    flecha.addEventListener("pointerdown", e => e.preventDefault());
    flecha.addEventListener("click", () => { if (abierta()) cerrar(); else { input.focus(); abrir(); } });
  }
  const unicos = lista => [...new Set(lista.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));

  // ---- filtros ----
  function filtrar() {
    const texto = normalizar(consulta.value), artista = normalizar(banda.value.trim());
    seleccion = eventos.filter(e =>
      (!ciudad.value || zonasDe(e).includes(ciudad.value)) &&
      (!artista || (e.bandas || []).some(b => normalizar(b).includes(artista))) &&
      normalizar([e.titulo, e.sala, ...ciudadesDe(e), ...zonasDe(e), ...(e.otrasFechas || []).map(f => f && f.sala), ...(e.bandas || [])].join(" ")).includes(texto)
    );
    cambios = new URLSearchParams();
    if (consulta.value) cambios.set("q", consulta.value);
    if (banda.value) cambios.set("banda", banda.value);
    if (ciudad.value) cambios.set("ciudad", ciudad.value);
    if (anio.value) cambios.set("anio", anio.value);
    // Solo se tocan los filtros del archivo; otros parámetros (?local=, ?artista=) se conservan. Con una ficha al frente
    // la dirección es la de la ficha: la del muro queda guardada para cuando se cierre (js/ventana-ficha.js).
    for (const clave of ["q", "banda", "ciudad", "anio"]) {
      if (cambios.has(clave)) dirMuro.set(clave, cambios.get(clave)); else dirMuro.delete(clave);
    }
    window.bmDireccionMuro = rutaMuro + (dirMuro.size ? "?" + dirMuro : "");
    if (/^https?:$/.test(location.protocol) && !history.state?.bmFicha) history.replaceState(history.state, "", window.bmDireccionMuro + (location.hash.startsWith("#t-") ? "" : location.hash));  // el #t- de la vuelta sirve una vez
    orden.forEach(k => sucios.add(k));
  }
  // Buscar: todos los años mientras haya texto (antes que lo demás: escucha en la captura)
  filtros.addEventListener("input", e => {
    if (e.target !== consulta && e.target !== banda) return;
    const hay = Boolean(consulta.value.trim() || banda.value.trim());
    if (hay && anioAntes === null && anio.value) { anioAntes = anio.value; anio.value = ""; }
    else if (!hay && anioAntes !== null) { anio.value = anioAntes; anioAntes = null; }
  }, true);
  filtros.addEventListener("input", e => {
    if (!orden.length) return;
    filtrar();
    // las copias que van pasando muestran lo que se va escribiendo
    if (e.target === consulta || e.target === banda) pista.querySelectorAll(`.muro-buscador.copia input[name=${e.target.name}]`).forEach(c => { c.value = e.target.value; });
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
    const params = new URLSearchParams(location.search);
    consulta.value = params.get("q") || "";
    banda.value = params.get("banda") || "";
    combo(consulta, () => unicos(eventos.map(e => e.titulo)));
    combo(banda, () => unicos(eventos.flatMap(e => e.bandas || [])));
    // 19.4: los ejemplos de tocata y artista van rotando cada 4 s: seis al azar del archivo, distintos en cada visita
    const seis = lista => { const l = unicos(lista); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 6); };
    const ejemplos = { consulta: seis(eventos.map(e => e.titulo)), banda: seis(eventos.flatMap(e => e.bandas || [])) };
    let giro = 0;
    const rotar = () => {
      for (const [nombre, lista] of Object.entries(ejemplos)) if (lista.length)
        document.querySelectorAll(`.poste input[name=${nombre}]`).forEach(c => { c.placeholder = "Ej. " + lista[giro % lista.length]; });
      giro++;
    };
    rotar();
    setInterval(() => { if (!document.hidden) rotar(); }, 4000);
    if (ciudades.includes(params.get("ciudad"))) ciudad.value = params.get("ciudad");
    // 18.1: sin año en la dirección, parte en «todas»
    anio.value = anios.includes(params.get("anio")) ? params.get("anio") : "";
    // la ficha de la dirección (#t-<id>, al volver de una ficha) decide el año si no venía
    const pedido = decodeURIComponent(location.hash.slice(1));
    const vuelta = pedido.startsWith("t-") && eventos.find(e => e.id === pedido.slice(2));
    if (vuelta && !params.get("q") && !params.get("banda") && !anio.value) anio.value = vuelta.fecha.slice(0, 4);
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
