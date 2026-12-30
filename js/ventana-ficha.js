// Fichas en ventanitas (18.1: las de tocata, en Tocatas; 18.8: también las de artista, en Tocatas y en Artistas).
// Los afiches del muro, los del panel del local, los resultados del buscador de arriba, los nombres del lineup, el cartel
// y los contactos de BM Messenger abren la ficha en una ventanita de la página, de la misma familia que las otras (se
// arrastra por la barra, se cierra con ✕ o Esc y cuenta para los logros de ventanitas), pero más grande, y que además se
// minimiza a la bandeja de abajo y se pone en pantalla completa. Se pueden tener varias. Anterior, siguiente y aleatoria
// cambian la ficha dentro de la misma ventanita. Mientras hay una abierta, la dirección del navegador es la de la ficha
// del frente (se puede copiar o compartir) y «Atrás» la cierra. Cada ficha sigue teniendo su página propia, como siempre.
// Con Ctrl, Cmd, Mayús o la rueda del mouse, el enlace se abre como enlace normal.
// Cada tipo se abre en ventanita solo si la página tiene con qué armarla: las de tocata con js/archivo.js (armarFicha),
// las de artista con js/artistas.js (armarFichaArtista). En Artistas, una tocata se abre en su página, como siempre.
(() => {
  const muro = document.querySelector("main.poste, main.messenger");
  if (!muro) return;
  const TIPOS = {
    tocatas: { url: id => fichaURL(id), vieja: "tocata", puede: () => typeof armarFicha === "function" },
    artistas: { url: id => fichaArtistaURL(id), vieja: "artista", puede: () => typeof armarFichaArtista === "function" }
  };
  const abiertas = [];  // en orden de capas: la última es la del frente
  const bandeja = nodo("div", "bandeja-fichas");
  bandeja.setAttribute("role", "group");
  bandeja.setAttribute("aria-label", "Fichas minimizadas");
  bandeja.hidden = true;
  document.body.append(bandeja);  // encima de las ventanitas, como una barra de tareas, en la esquina de abajo del muro
  const zona = () => (muro.querySelector(".muro-vista") || muro).getBoundingClientRect();
  const ubicarBandeja = () => {
    if (bandeja.hidden || innerWidth < 1000) { bandeja.style.removeProperty("left"); bandeja.style.removeProperty("top"); return; }
    const z = zona();
    Object.assign(bandeja.style, { left: z.left + 10 + "px", top: Math.max(0, z.bottom - bandeja.offsetHeight - 10) + "px" });
  };
  addEventListener("resize", ubicarBandeja);
  const base = new URL(document.baseURI).pathname;
  const rutas = {};  // por tipo: dirección propia → id
  let capa = 800, cuantas = 0, ignorarVuelta = false, direccionBase = "";

  // ¿Este enlace es una ficha que esta página puede abrir en ventanita? (por su dirección propia o por la vieja ?id=)
  function fichaDeEnlace(a) {
    let url;
    try { url = new URL(a.href, document.baseURI); } catch { return null; }
    if (url.origin !== location.origin) return null;
    const camino = decodeURIComponent(url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.replace(/^\//, "")).replace(/\.html$/, "");
    for (const [tipo, t] of Object.entries(TIPOS)) {
      if (!t.puede()) continue;
      if (!rutas[tipo]?.size) {  // vacía si se hizo clic antes de que llegaran los datos: se vuelve a armar
        rutas[tipo] = new Map();
        for (const [id, dato] of Object.entries(window.datosCodigos?.[tipo] || {})) if (dato?.ruta) rutas[tipo].set(dato.ruta, id);
      }
      const id = camino === t.vieja ? url.searchParams.get("id") : rutas[tipo].get(camino);
      if (id) return { tipo, id };
    }
    return null;
  }
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const ficha = fichaDeEnlace(a);
    if (!ficha) return;
    e.preventDefault();
    abrir(ficha, a);
  });
  // 18.8: el enlace que abre una ficha suena con su ventana (el blip), sin el clic general: sonaban dos
  document.addEventListener("pointerdown", e => {
    const a = e.target.closest?.("a[href]");
    if (a && !a.target && fichaDeEnlace(a)) a.dataset.sonidoPropio = "";
  }, { capture: true, passive: true });

  const direccion = v => new URL(TIPOS[v.tipo].url(v.id), document.baseURI).pathname;
  const delFrente = () => abiertas.findLast(v => !v.caja.hidden) || abiertas.at(-1);
  const estado = v => ({ bmFicha: v.id, bmTipo: v.tipo });
  // La dirección es la de la ficha del frente: la primera ventanita agrega un paso en el historial, las otras lo cambian
  function marcarDireccion() {
    const v = delFrente();
    if (!v || !/^https?:$/.test(location.protocol)) return;
    if (history.state?.bmFicha) history.replaceState(estado(v), "", direccion(v));
    else {
      direccionBase = location.pathname + location.search + location.hash;  // adónde volver al cerrar la última
      history.pushState(estado(v), "", direccion(v));
    }
  }
  function devolverDireccion() {
    const vuelta = window.bmDireccionMuro || direccionBase;  // en Tocatas, la del muro con sus filtros (js/poste.js)
    if (/^https?:$/.test(location.protocol) && vuelta) history.replaceState(null, "", vuelta);
  }

  function alFrente(v) {
    v.caja.style.zIndex = String(++capa);
    abiertas.splice(abiertas.indexOf(v), 1);
    abiertas.push(v);
    for (const otra of abiertas) otra.caja.classList.toggle("al-frente", otra === v);
  }
  function lugarInicial(caja) {
    const z = zona();
    const paso = (cuantas++ % 6) * 28;
    // 18.8: nunca sobre el menú rojo de arriba (antes, una ventanita alta subía hasta taparlo)
    const techo = Math.max(56, document.querySelector(".franja-localidades")?.getBoundingClientRect().bottom || 0) + 8;
    const x = Math.max(8, Math.min(innerWidth - caja.offsetWidth - 8, z.left + 18 + paso));
    const y = Math.max(techo, Math.min(innerHeight - caja.offsetHeight - 8, Math.max(z.top + 10, techo) + paso));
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
    const v = { caja, barra, nombre, cuerpo, minimizar, maximizar, cerrarB, tipo: "", id: "", titulo: "", chip: null };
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

  // La ficha armada según su tipo: el artículo, cómo se llama y qué avisar a los logros
  function armar(datos, tipo, id, v, idTitulo) {
    const ir = (otro, opciones) => llenar(v, { tipo, id: otro }, opciones);
    if (tipo === "artistas") {
      const artista = (datos.artistas || []).find(a => a.id === id);
      if (!artista) return null;
      const ficha = nodo("article", "ficha ficha-artista ficha-artista-91 carpeta-cartas ficha-en-ventana");
      const armada = armarFichaArtista(datos.artistas, artista, { ir, idTitulo });
      ficha.append(...armada.nodos);
      // logros de fichas de artista (GROUPIE, MANAGER…) y sus huevos (js/logros.js)
      return { ficha, titulo: artista.nombre, montar: armada.montar, aviso: "bm:artista" };
    }
    const evento = datos.tocatas.find(t => t.id === id);
    if (!evento) return null;
    const ficha = nodo("article", "ficha ficha-tocata-112 ficha-en-ventana");
    tonosDeFicha(ficha, evento);
    const armada = armarFicha(evento, datos.tocatas, datos.artistaPorNombre, { ir, idTitulo });
    ficha.append(...armada.nodos);
    // logros de fichas (SE HACEN TOCATAS, CATADOR…, BASURA BEGINS) y huevos de ficha (js/logros.js)
    return { ficha, titulo: evento.titulo, montar: armada.montar, aviso: "bm:ficha" };
  }

  // Pone una ficha en la ventanita (al abrir y al ir a otra con anterior, siguiente o aleatoria)
  async function llenar(v, { tipo, id }, { zapping = "" } = {}) {
    const datos = await window.datosListos;
    const idTitulo = (tipo === "artistas" ? "va-" : "vf-") + id;
    const armada = armar(datos, tipo, id, v, idTitulo);
    if (!armada) return false;
    const poner = () => {
      v.tipo = tipo;
      v.id = id;
      v.titulo = armada.titulo;
      const codigo = codigoFicha(tipo, id);
      v.nombre.textContent = (codigo ? codigo + " · " : "") + armada.titulo;
      v.caja.setAttribute("aria-labelledby", idTitulo);
      v.minimizar.setAttribute("aria-label", "Minimizar «" + armada.titulo + "»");
      v.maximizar.setAttribute("aria-label", "Pantalla completa: «" + armada.titulo + "»");
      v.cerrarB.setAttribute("aria-label", "Cerrar «" + armada.titulo + "»");
      const teniaFoco = v.caja.contains(document.activeElement);
      v.cuerpo.replaceChildren(armada.ficha);
      v.cuerpo.scrollTop = 0;
      armada.montar();
      if (teniaFoco) v.caja.focus({ preventScroll: true });  // el botón que se apretó ya no existe: el foco queda en la ventanita
      if (abiertas.at(-1) === v) marcarDireccion();
      // la de tocata busca su nido dentro de la ficha; la de artista, la ficha misma (.ficha-artista) dentro del cuerpo
      document.dispatchEvent(new CustomEvent(armada.aviso, { detail: { id, raiz: tipo === "artistas" ? v.cuerpo : armada.ficha } }));
    };
    if (zapping && !movimientoReducido.matches) zappingA("", zapping, { dentro: v.caja, alTerminar: poner });
    else poner();
    return true;
  }

  // 18.11: en Tocatas el afiche se despega del muro al abrir su ficha (rasgar) y se vuelve a pegar al cerrarla (pegar)
  const delMuro = v => v.tipo === "tocatas" && /(^|,)rasgar(,|$)/.test(document.body.dataset.sonidos || "");
  async function abrir(ficha, desde) {
    const ya = abiertas.find(v => v.id === ficha.id && v.tipo === ficha.tipo);
    if (ya) { restaurar(ya); return; }
    const v = crear();
    v.desde = desde;
    v.caja.style.visibility = "hidden";
    document.body.append(v.caja);
    abiertas.push(v);
    if (!(await llenar(v, ficha))) { v.caja.remove(); abiertas.splice(abiertas.indexOf(v), 1); location.href = TIPOS[ficha.tipo].url(ficha.id); return; }
    lugarInicial(v.caja);
    v.caja.style.visibility = "";
    alFrente(v);
    marcarDireccion();
    v.caja.focus({ preventScroll: true });
    if (delMuro(v)) window.sonidoEfecto?.("rasgar", { volumen: .127 });  // a volumen de clic (mismo nivel que la grapa)
    else window.sonidoEfecto?.("blip", { volumen: .114 });  // 18.8: como el clic general
    if (delMuro(v)) v.cerrarB.dataset.sonidoPropio = "";  // suena el «pegar» de cerrar(), no el clic general
  }
  // 18.8: para el botón «Artista aleatorio» de Artistas (js/artistas.js)
  window.bmAbrirFicha = (tipo, id) => { if (TIPOS[tipo]?.puede()) abrir({ tipo, id }); else location.href = TIPOS[tipo].url(id); };

  function achicar(v) {
    v.caja.hidden = true;
    const chip = nodo("button", "bandeja-ficha");
    chip.type = "button";
    chip.append(nodo("b", "", codigoFicha(v.tipo, v.id) || "BM"), nodo("span", "", v.titulo));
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
    if (delMuro(v)) window.sonidoEfecto?.("pegar", { volumen: .2 });
    if (v.chip) { v.chip.remove(); bandeja.hidden = !bandeja.childElementCount; ubicarBandeja(); }
    contarHecho("cerradas");  // logros NO GRACIAS y ADBLOCKER, como las otras ventanitas
    if (abiertas.length) { marcarDireccion(); const otra = delFrente(); if (!otra.caja.hidden) otra.caja.focus({ preventScroll: true }); return; }
    // la última: vuelve la dirección de la página (sin dejar el paso de la ficha en el historial)
    if (!porAtras && history.state?.bmFicha) { ignorarVuelta = true; history.back(); }
    else devolverDireccion();
    if (v.desde?.isConnected) v.desde.focus({ preventScroll: true });
  }
  // «Atrás» cierra la del frente; si quedan otras, la siguiente pasa a tener su paso en el historial
  addEventListener("popstate", e => {
    if (ignorarVuelta) { ignorarVuelta = false; devolverDireccion(); return; }
    if (e.state?.bmFicha) {
      const ficha = { tipo: e.state.bmTipo || "tocatas", id: e.state.bmFicha };  // las de antes de la 18.8 eran de tocata
      if (!abiertas.some(v => v.id === ficha.id && v.tipo === ficha.tipo) && TIPOS[ficha.tipo]?.puede()) abrir(ficha);
      return;
    }
    const v = delFrente();
    if (!v) return;
    cerrar(v, { porAtras: true });
    if (abiertas.length) history.pushState(estado(delFrente()), "", direccion(delFrente()));
    else devolverDireccion();
  });
  // Al imprimir con una ficha abierta, sale esa ficha (css/paginas/ventana-ficha.css)
  addEventListener("beforeprint", () => document.documentElement.classList.toggle("imprimiendo-ficha", abiertas.some(v => !v.caja.hidden)));
  addEventListener("afterprint", () => document.documentElement.classList.remove("imprimiendo-ficha"));
})();
