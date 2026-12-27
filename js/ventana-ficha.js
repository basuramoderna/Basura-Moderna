// Fichas de tocata en ventanitas (18.1). En Tocatas, los afiches del muro, los del panel del local y los resultados del
// buscador de arriba abren la ficha en una ventanita de la página, de la misma familia que las otras (se arrastra por
// la barra, se cierra con ✕ o Esc y cuenta para los logros de ventanitas), pero más grande, y que además se minimiza a
// la bandeja de abajo y se pone en pantalla completa. Se pueden tener varias. Anterior, siguiente y aleatoria cambian
// la ficha dentro de la misma ventanita. Mientras hay una abierta, la dirección del navegador es la de la ficha del
// frente (se puede copiar o compartir) y «Atrás» la cierra. Cada ficha sigue teniendo su página propia, como siempre.
// Con Ctrl, Cmd, Mayús o la rueda del mouse, el enlace se abre como enlace normal.
(() => {
  const muro = document.querySelector("main.poste");
  if (!muro) return;
  const abiertas = [];  // en orden de capas: la última es la del frente
  const bandeja = nodo("div", "bandeja-fichas");
  bandeja.setAttribute("role", "group");
  bandeja.setAttribute("aria-label", "Fichas minimizadas");
  bandeja.hidden = true;
  document.body.append(bandeja);  // encima de las ventanitas, como una barra de tareas, en la esquina de abajo del muro
  const ubicarBandeja = () => {
    if (bandeja.hidden || innerWidth < 1000) { bandeja.style.removeProperty("left"); bandeja.style.removeProperty("top"); return; }
    const zona = (muro.querySelector(".muro-vista") || muro).getBoundingClientRect();
    Object.assign(bandeja.style, { left: zona.left + 10 + "px", top: Math.max(0, zona.bottom - bandeja.offsetHeight - 10) + "px" });
  };
  addEventListener("resize", ubicarBandeja);
  const base = new URL(document.baseURI).pathname;
  let capa = 800, cuantas = 0, ignorarVuelta = false, rutas = null;

  // ¿Este enlace es la ficha de una tocata? (por su dirección propia o por la vieja tocata?id=)
  function idDeEnlace(a) {
    let url;
    try { url = new URL(a.href, document.baseURI); } catch { return null; }
    if (url.origin !== location.origin) return null;
    if (!rutas?.size) {  // vacía si se hizo clic antes de que llegaran los datos: se vuelve a armar
      rutas = new Map();
      for (const [id, dato] of Object.entries(window.datosCodigos?.tocatas || {})) if (dato?.ruta) rutas.set(dato.ruta, id);
    }
    const camino = decodeURIComponent(url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.replace(/^\//, "")).replace(/\.html$/, "");
    if (camino === "tocata") return url.searchParams.get("id");
    return rutas.get(camino) || null;
  }
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const id = idDeEnlace(a);
    if (!id) return;
    e.preventDefault();
    abrir(id, a);
  });

  const direccion = v => new URL(fichaURL(v.id), document.baseURI).pathname;
  const delFrente = () => abiertas.findLast(v => !v.caja.hidden) || abiertas.at(-1);
  // La dirección es la de la ficha del frente: la primera ventanita agrega un paso en el historial, las otras lo cambian
  function marcarDireccion() {
    const v = delFrente();
    if (!v || !/^https?:$/.test(location.protocol)) return;
    if (history.state?.bmFicha) history.replaceState({ bmFicha: v.id }, "", direccion(v));
    else history.pushState({ bmFicha: v.id }, "", direccion(v));
  }
  function devolverDireccion() {
    if (/^https?:$/.test(location.protocol) && window.bmDireccionMuro) history.replaceState(null, "", window.bmDireccionMuro);
  }

  function alFrente(v) {
    v.caja.style.zIndex = String(++capa);
    abiertas.splice(abiertas.indexOf(v), 1);
    abiertas.push(v);
    for (const otra of abiertas) otra.caja.classList.toggle("al-frente", otra === v);
  }
  function lugarInicial(caja) {
    const zona = (muro.querySelector(".muro-vista") || muro).getBoundingClientRect();
    const paso = (cuantas++ % 6) * 28;
    const x = Math.max(8, Math.min(innerWidth - caja.offsetWidth - 8, zona.left + 18 + paso));
    const y = Math.max(8, Math.min(innerHeight - caja.offsetHeight - 8, Math.max(zona.top, 56) + 10 + paso));
    Object.assign(caja.style, { left: x + "px", top: y + "px" });
  }

  function crear() {
    const caja = nodo("div", "ventanita ventanita-ficha");
    caja.setAttribute("role", "dialog");
    caja.tabIndex = -1;
    const barra = nodo("div", "ventanita-barra");
    const nombre = nodo("span", "ventanita-ficha-nombre");
    const botones = nodo("span", "ventanita-ficha-botones");
    const boton = (clase, texto) => { const b = nodo("button", clase, texto); b.type = "button"; return b; };
    const minimizar = boton("ventanita-minimizar", "▁"), maximizar = boton("ventanita-maximizar", "▢"), cerrarB = boton("ventanita-cerrar", "✕");
    botones.append(minimizar, maximizar, cerrarB);
    barra.append(nombre, botones);
    const cuerpo = nodo("div", "ventanita-ficha-cuerpo");
    caja.append(barra, cuerpo);
    const v = { caja, barra, nombre, cuerpo, minimizar, maximizar, cerrarB, id: "", titulo: "", chip: null };
    minimizar.addEventListener("click", () => achicar(v));
    maximizar.addEventListener("click", () => agrandar(v));
    cerrarB.addEventListener("click", () => cerrar(v));
    barra.addEventListener("dblclick", e => { if (!e.target.closest("button")) agrandar(v); });
    caja.addEventListener("pointerdown", () => { if (abiertas.at(-1) !== v) { alFrente(v); marcarDireccion(); } });
    caja.addEventListener("focusin", () => { if (abiertas.at(-1) !== v) { alFrente(v); marcarDireccion(); } });
    caja.addEventListener("keydown", e => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.stopPropagation();  // solo esta: no las otras ventanitas
      cerrar(v);
    });
    arrastrable(caja, barra, () => contarHecho("arrastres"));  // js/comun.js
    return v;
  }

  // Pone una ficha en la ventanita (al abrir y al ir a otra con anterior, siguiente o aleatoria)
  async function llenar(v, id, { zapping = "" } = {}) {
    const datos = await window.datosListos;
    const evento = datos.tocatas.find(t => t.id === id);
    if (!evento) return false;
    const poner = () => {
      v.id = id;
      v.titulo = evento.titulo;
      const codigo = codigoFicha("tocatas", id);
      const idTitulo = "vf-" + id;
      v.nombre.textContent = (codigo ? codigo + " · " : "") + evento.titulo;
      v.caja.setAttribute("aria-labelledby", idTitulo);
      v.minimizar.setAttribute("aria-label", "Minimizar «" + evento.titulo + "»");
      v.maximizar.setAttribute("aria-label", "Pantalla completa: «" + evento.titulo + "»");
      v.cerrarB.setAttribute("aria-label", "Cerrar «" + evento.titulo + "»");
      const ficha = nodo("article", "ficha ficha-tocata-112 ficha-en-ventana");
      tonosDeFicha(ficha, evento);
      const armada = armarFicha(evento, datos.tocatas, datos.artistaPorNombre, { ir: (otro, opciones) => llenar(v, otro, opciones), idTitulo });
      ficha.append(...armada.nodos);
      const teniaFoco = v.caja.contains(document.activeElement);
      v.cuerpo.replaceChildren(ficha);
      v.cuerpo.scrollTop = 0;
      armada.montar();
      if (teniaFoco) v.caja.focus({ preventScroll: true });  // el botón que se apretó ya no existe: el foco queda en la ventanita
      if (abiertas.at(-1) === v) marcarDireccion();
      // logros de fichas (SE HACEN TOCATAS, CATADOR…, BASURA BEGINS) y huevos de ficha (js/logros.js)
      document.dispatchEvent(new CustomEvent("bm:ficha", { detail: { id, raiz: ficha } }));
    };
    if (zapping && !movimientoReducido.matches) zappingA("", zapping, { dentro: v.caja, alTerminar: poner });
    else poner();
    return true;
  }

  async function abrir(id, desde) {
    const ya = abiertas.find(v => v.id === id);
    if (ya) { restaurar(ya); return; }
    const v = crear();
    v.desde = desde;
    v.caja.style.visibility = "hidden";
    document.body.append(v.caja);
    abiertas.push(v);
    if (!(await llenar(v, id))) { v.caja.remove(); abiertas.splice(abiertas.indexOf(v), 1); location.href = fichaURL(id); return; }
    lugarInicial(v.caja);
    v.caja.style.visibility = "";
    alFrente(v);
    marcarDireccion();
    v.caja.focus({ preventScroll: true });
    window.sonidoEfecto?.("blip", { volumen: .35 });
  }

  function achicar(v) {
    v.caja.hidden = true;
    const chip = nodo("button", "bandeja-ficha");
    chip.type = "button";
    chip.append(nodo("b", "", codigoFicha("tocatas", v.id) || "BM"), nodo("span", "", v.titulo));
    chip.setAttribute("aria-label", "Volver a abrir «" + v.titulo + "»");
    chip.addEventListener("click", () => restaurar(v));
    v.chip = chip;
    bandeja.append(chip);
    bandeja.hidden = false;
    ubicarBandeja();
    marcarDireccion();
    (abiertas.findLast(o => !o.caja.hidden)?.caja || bandeja.querySelector("button"))?.focus({ preventScroll: true });
  }
  function restaurar(v) {
    if (v.chip) { v.chip.remove(); v.chip = null; bandeja.hidden = !bandeja.childElementCount; ubicarBandeja(); }
    v.caja.hidden = false;
    alFrente(v);
    marcarDireccion();
    v.caja.focus({ preventScroll: true });
  }
  function agrandar(v) {
    const si = !v.caja.classList.contains("pantalla-completa");
    v.caja.classList.toggle("pantalla-completa", si);
    v.maximizar.textContent = si ? "❐" : "▢";
    v.maximizar.setAttribute("aria-pressed", String(si));
    alFrente(v);
  }
  function cerrar(v, { porAtras = false } = {}) {
    const i = abiertas.indexOf(v);
    if (i < 0) return;
    abiertas.splice(i, 1);
    v.caja.remove();
    if (v.chip) { v.chip.remove(); bandeja.hidden = !bandeja.childElementCount; ubicarBandeja(); }
    contarHecho("cerradas");  // logros NO GRACIAS y ADBLOCKER, como las otras ventanitas
    if (abiertas.length) { marcarDireccion(); const otra = delFrente(); if (!otra.caja.hidden) otra.caja.focus({ preventScroll: true }); return; }
    // la última: vuelve la dirección del muro (sin dejar el paso de la ficha en el historial)
    if (!porAtras && history.state?.bmFicha) { ignorarVuelta = true; history.back(); }
    else devolverDireccion();
    if (v.desde?.isConnected) v.desde.focus({ preventScroll: true });
  }
  // «Atrás» cierra la del frente; si quedan otras, la siguiente pasa a tener su paso en el historial
  addEventListener("popstate", e => {
    if (ignorarVuelta) { ignorarVuelta = false; devolverDireccion(); return; }
    if (e.state?.bmFicha) { if (!abiertas.some(v => v.id === e.state.bmFicha)) abrir(e.state.bmFicha); return; }
    const v = delFrente();
    if (!v) return;
    cerrar(v, { porAtras: true });
    if (abiertas.length) history.pushState({ bmFicha: delFrente().id }, "", direccion(delFrente()));
    else devolverDireccion();
  });
  // Al imprimir con una ficha abierta, sale esa ficha (css/paginas/ventana-ficha.css)
  addEventListener("beforeprint", () => document.documentElement.classList.toggle("imprimiendo-ficha", abiertas.some(v => !v.caja.hidden)));
  addEventListener("afterprint", () => document.documentElement.classList.remove("imprimiendo-ficha"));
})();
