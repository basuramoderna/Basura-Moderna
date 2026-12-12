// ==========================================================================
// CAPA Y2K — versión 7.4
// Lo dosmilero de verdad, no como guiño: barra de sistema arriba, buscador del
// sitio, pantalla de arranque «BM//OS» y ventanas con sus botoncitos de título.
// Nada sale del navegador y no se guarda nada. Las ventanas no se arrastran
// ni se minimizan (decisión 7.1; queda como posibilidad para más adelante).
// ==========================================================================
(() => {
  const crear = (etiqueta, clase, texto) => {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  };
  const raiz = document.documentElement;

  // ------------------------------------------------------------------
  // Barra de sistema: junta la franja «Colectivo artístico Basura Moderna»
  // con el «EN VIVO / reloj» que antes estaba dentro del banner.
  // ------------------------------------------------------------------
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function horaChile() {
    const ahora = new Date();
    const hora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ahora);
    const dia = new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", weekday: "short" }).format(ahora);
    const indice = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(dia);
    const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", day: "2-digit", month: "2-digit" }).format(ahora).replace(/\D+/g, ".");
    return (DIAS[indice] || "") + " " + fecha + " " + hora;  // «sáb 12.12 04:14»
  }
  function montarBarraSistema() {
    const franja = document.querySelector(".cabecera-identidad");
    if (!franja) return;
    franja.classList.add("barra-sistema");
    const interior = crear("div", "ancho barra-sistema-interior");
    const izquierda = crear("div", "barra-sistema-marca");
    const icono = crear("img", "barra-sistema-icono");
    icono.src = "assets/marcas/icono.png"; icono.alt = ""; icono.width = 18; icono.height = 18;
    const nombre = crear("span", "barra-sistema-nombre");
    nombre.append(crear("span", "barra-sistema-colectivo", "Colectivo artístico "), crear("strong", "", "Basura Moderna"));
    izquierda.append(icono, crear("span", "barra-sistema-os", "BM//OS"), nombre);
    const derecha = crear("div", "barra-sistema-estado");
    derecha.setAttribute("aria-hidden", "true");
    const reloj = crear("span", "barra-sistema-reloj", horaChile());
    derecha.append(crear("span", "barra-sistema-envivo", "● EN VIVO"), crear("span", "barra-sistema-canal", "CH 66.6"),
      Object.assign(crear("span", "barra-sistema-senal"), { innerHTML: "<i></i><i></i><i></i><i></i>" }),
      Object.assign(crear("span", "barra-sistema-bateria"), { innerHTML: "<i></i>" }), reloj);
    setInterval(() => { if (!document.hidden) reloj.textContent = horaChile(); }, 15000);
    interior.append(izquierda, derecha);
    franja.replaceChildren(interior);
  }
  montarBarraSistema();

  // ------------------------------------------------------------------
  // Buscador del sitio (7.2): a la izquierda del menú. Mientras se escribe propone
  // resultados por sección, con el subtítulo destacado: «Flores en Archivo de tocatas»,
  // «Flores en Artistas», «El Vagón Multiespacio en Mapa del circuito»...
  // Busca en los datos que ya están en el navegador: no consulta ningún servicio.
  // ------------------------------------------------------------------
  const SUBTITULOS = [
    ["Cartelera", "Inicio", "index.html#cartelera"],
    ["Qué es Basura Moderna", "Inicio", "index.html#que-es-bm"],
    ["Contáctanos", "Inicio", "index.html#contacto-titulo"],
    ["Logros", "Inicio", "index.html#logros"],
    ["Mapa del circuito", "Tocatas", "colectivo.html#circuito"],
    ["Archivo de tocatas", "Tocatas", "colectivo.html#archivo"],
    ["Artistas", "Tocatas", "colectivo.html#artistas"],
    ["Lo más nuevo", "Editorial", "editorial-laucha.html#ejemplo"],
    ["Habla Basura", "Editorial", "editorial-laucha.html#habla-basura"],
    ["Muestrario virtual", "Editorial", "editorial-laucha.html#muestrario"],
    ["Haz tu fanzine", "Editorial", "editorial-laucha.html#haz-tu-fanzine"],
    ["Frecuencia modulada", "Radio", "waren-fm.html#reproductor"],
    ["Warén XM", "Radio", "waren-fm.html#waren-xm"],
    ["En rotación", "Radio", "waren-fm.html#rotacion"],
    ["Videoteca", "Radio", "waren-fm.html#videoteca-seccion"]
  ];
  const plano = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  let indice = null;
  async function cargarIndice() {
    if (indice) return indice;
    const datos = window.datosListos ? await window.datosListos.catch(() => null) : null;
    let salas = [];
    try { salas = (await (await fetch("data/salas.json", { cache: "no-cache" })).json()).salas || []; } catch {}
    indice = { datos: datos || {}, salas };
    return indice;
  }
  function resultados(texto) {
    const q = plano(texto);
    if (q.length < 2 || !indice) return [];
    const lista = [];
    const { datos, salas } = indice;
    const tocatas = (datos.tocatas || []).filter(t => plano([t.titulo, t.sala, t.ciudad, ...(t.bandas || [])].join(" ")).includes(q));
    if (tocatas.length) lista.push({ que: texto.trim(), seccion: "Archivo de tocatas", pagina: "Tocatas", detalle: tocatas.length + (tocatas.length === 1 ? " tocata" : " tocatas"), href: "colectivo.html?q=" + encodeURIComponent(texto.trim()) + "#archivo" });
    const artistas = (datos.artistas || []).filter(a => (a.tocatas.length || a.afiches.length || a.fotos.length) && plano([a.nombre, ...(a.alias || [])].join(" ")).includes(q));
    const exacto = artistas.find(a => plano(a.nombre) === q) || (artistas.length === 1 ? artistas[0] : null);
    if (exacto) lista.push({ que: exacto.nombre, seccion: "Artistas", pagina: "Ficha de artista", href: "artista.html?id=" + encodeURIComponent(exacto.id) });
    if (artistas.length > 1) lista.push({ que: texto.trim(), seccion: "Artistas", pagina: "Tocatas", detalle: artistas.length + " artistas", href: "colectivo.html?artista=" + encodeURIComponent(texto.trim()) + "#artistas" });
    const vistos = new Set();
    salas.filter(s => s.sigla && plano([s.nombre, s.lugar, s.ciudad, s.sigla].join(" ")).includes(q)).forEach(s => {
      const nombre = s.lugar || s.nombre;
      if (vistos.has(nombre) || vistos.size >= 3) return;
      vistos.add(nombre);
      lista.push({ que: nombre, seccion: "Mapa del circuito", pagina: s.ciudad, href: "colectivo.html?local=" + encodeURIComponent(s.sigla) + "#circuito" });
    });
    const radio = datos.radio || {};
    const rotacion = (radio.rotacion || []).filter(r => plano([r.tema, r.banda].join(" ")).includes(q));
    if (rotacion.length) lista.push({ que: rotacion.length === 1 ? rotacion[0].tema + " de " + rotacion[0].banda : texto.trim(), seccion: "En rotación", pagina: "Radio", href: "waren-fm.html#rotacion" });
    const videos = (radio.videos || []).filter(v => plano([v.titulo, v.credito].join(" ")).includes(q));
    if (videos.length) lista.push({ que: texto.trim(), seccion: "Videoteca", pagina: "Radio", href: "waren-fm.html#videoteca-seccion" });
    const escritos = ((datos.editorial || {}).hablaBasura?.textos || []).filter(e => plano([e.titulo, e.autor].join(" ")).includes(q));
    if (escritos.length) lista.push({ que: escritos.length === 1 ? escritos[0].titulo : texto.trim(), seccion: "Habla Basura", pagina: "Editorial", href: "editorial-laucha.html#habla-basura" });
    SUBTITULOS.filter(([titulo]) => plano(titulo).includes(q)).forEach(([titulo, pagina, href]) => lista.push({ ir: true, seccion: titulo, pagina, href }));
    return lista.slice(0, 8);
  }
  function montarBuscador() {
    const cabecera = document.querySelector(".franja-localidades");
    const menu = cabecera?.querySelector(".localidades");
    if (!menu) return;
    const formulario = crear("form", "buscador-sitio");
    formulario.setAttribute("role", "search");
    formulario.setAttribute("aria-label", "Buscar en el sitio");
    const etiqueta = crear("label", "solo-lector", "Buscar en el sitio");
    etiqueta.htmlFor = "buscador-sitio-campo";
    const campo = crear("input", "buscador-campo");
    Object.assign(campo, { type: "search", id: "buscador-sitio-campo", placeholder: "Buscar banda, tocata, local…", autocomplete: "off" });
    campo.setAttribute("role", "combobox");
    campo.setAttribute("aria-autocomplete", "list");
    campo.setAttribute("aria-expanded", "false");
    campo.setAttribute("aria-controls", "buscador-sitio-lista");
    const lupa = crear("span", "buscador-lupa");
    lupa.setAttribute("aria-hidden", "true");
    const lista = crear("ul", "buscador-lista");
    lista.id = "buscador-sitio-lista";
    lista.setAttribute("role", "listbox");
    lista.setAttribute("aria-label", "Resultados");
    lista.hidden = true;
    formulario.append(etiqueta, lupa, campo, lista);
    const interior = crear("div", "ancho franja-interior");
    menu.replaceWith(interior);
    interior.append(formulario, menu);
    cabecera.classList.add("con-buscador");
    // En el celular el menú vive abajo: el buscador sube a la barra de sistema.
    const celular = matchMedia("(max-width: 760px)");
    const ubicar = () => {
      const barra = document.querySelector(".barra-sistema");
      if (celular.matches && barra) barra.append(formulario);
      else interior.prepend(formulario);
    };
    ubicar();
    celular.addEventListener("change", ubicar);

    let opciones = [], activa = -1;
    const pintar = () => {
      lista.replaceChildren();
      opciones = resultados(campo.value);
      activa = -1;
      campo.removeAttribute("aria-activedescendant");
      if (!campo.value.trim() || plano(campo.value).length < 2) { lista.hidden = true; campo.setAttribute("aria-expanded", "false"); return; }
      if (!opciones.length) {
        const vacio = crear("li", "buscador-vacio", "Nada por aquí. Prueba con una banda, un local o una ciudad.");
        vacio.setAttribute("role", "presentation");
        lista.append(vacio);
      }
      opciones.forEach((o, i) => {
        const item = crear("li", "buscador-opcion");
        item.id = "buscador-opcion-" + i;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");
        const enlace = crear("a");
        enlace.href = o.href;
        enlace.tabIndex = -1;
        if (o.ir) enlace.append(crear("span", "buscador-que", "Ir a "), crear("strong", "buscador-seccion", o.seccion));
        else enlace.append(crear("span", "buscador-que", o.que), " en ", crear("strong", "buscador-seccion", o.seccion));
        enlace.append(crear("small", "buscador-pagina", [o.pagina, o.detalle].filter(Boolean).join(" · ")));
        item.append(enlace);
        item.addEventListener("pointerdown", e => e.preventDefault());  // que el campo no pierda el foco antes del clic
        lista.append(item);
      });
      lista.hidden = false;
      campo.setAttribute("aria-expanded", "true");
    };
    const marcar = i => {
      const items = [...lista.querySelectorAll(".buscador-opcion")];
      if (!items.length) return;
      activa = (i + items.length) % items.length;
      items.forEach((it, n) => it.setAttribute("aria-selected", String(n === activa)));
      campo.setAttribute("aria-activedescendant", items[activa].id);
      items[activa].scrollIntoView({ block: "nearest" });
    };
    const cerrar = () => { lista.hidden = true; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); };
    campo.addEventListener("focus", () => { cargarIndice().then(() => { if (campo.value) pintar(); }); }, { once: false });
    campo.addEventListener("input", () => { cargarIndice().then(pintar); });
    campo.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { e.preventDefault(); if (lista.hidden) pintar(); marcar(activa + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); marcar(activa - 1); }
      else if (e.key === "Escape") { if (!lista.hidden) { e.preventDefault(); cerrar(); } }
    });
    campo.addEventListener("blur", () => setTimeout(cerrar, 120));
    formulario.addEventListener("submit", async e => {
      e.preventDefault();
      await cargarIndice();
      if (!opciones.length) opciones = resultados(campo.value);
      const elegida = opciones[activa >= 0 ? activa : 0];
      if (elegida) location.href = elegida.href;
    });
  }
  montarBuscador();

  // ------------------------------------------------------------------
  // Barra de anclas (7.4): cuando el menú queda pegado arriba (el banner ya salió
  // de la pantalla), baja bajo él una barra clara con un botón por cada subtítulo
  // de la página, alineados a la derecha como el menú. Marca la parte que se está viendo.
  // ------------------------------------------------------------------
  function montarAnclas() {
    const cabecera = document.querySelector(".franja-localidades.con-buscador");
    const banner = document.querySelector(".portada, .cab-seccion");
    if (!cabecera || !banner || !("IntersectionObserver" in window)) return;
    const destinos = [...document.querySelectorAll("main .seccion .caja-titulo")].map(h2 => {
      const seccion = h2.closest(".seccion");
      if (!seccion || seccion.hidden) return null;
      const id = seccion.id || h2.id;
      if (!id) return null;
      const nombre = (h2.querySelector(".solo-lector")?.textContent || h2.textContent).trim();
      return { id, nombre, seccion };
    }).filter(Boolean);
    if (destinos.length < 2) return;
    const barra = crear("nav", "barra-anclas");
    barra.setAttribute("aria-label", "Partes de esta página");
    const interior = crear("div", "ancho barra-anclas-interior");
    interior.append(crear("span", "barra-anclas-rotulo", "Ir a:"));
    const lista = crear("div", "barra-anclas-botones");
    const enlaces = destinos.map(d => {
      const a = crear("a", "", d.nombre);
      a.href = "#" + d.id;
      lista.append(a);
      return a;
    });
    interior.append(lista);
    barra.append(interior);
    cabecera.append(barra);
    barra.inert = true;
    new IntersectionObserver(([e]) => {
      const mostrar = !e.isIntersecting;
      cabecera.classList.toggle("con-anclas", mostrar);
      document.documentElement.classList.toggle("anclas-visibles", mostrar);
      barra.inert = !mostrar;
    }, { rootMargin: "-60px 0px 0px 0px" }).observe(banner);
    const visibles = new Map();
    const marcar = new IntersectionObserver(entradas => {
      entradas.forEach(e => visibles.set(e.target, e.isIntersecting));
      const actual = destinos.find(d => visibles.get(d.seccion));
      enlaces.forEach((a, i) => {
        const es = actual && destinos[i] === actual;
        a.classList.toggle("aqui", !!es);
        if (es) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-140px 0px -55% 0px" });
    destinos.forEach(d => marcar.observe(d.seccion));
  }
  montarAnclas();

  // ------------------------------------------------------------------
  // Ventanas (7.3): solo el botón de minimizar, porque es lo único que hacen.
  // Minimizada, la ventana queda en su barra de título; el mismo botón la restaura.
  // ------------------------------------------------------------------
  let numeroVentana = 0;
  document.querySelectorAll(".ventana").forEach(ventana => {
    const barra = ventana.querySelector(":scope > .ventana-barra");
    const cuerpo = ventana.querySelector(":scope > .ventana-cuerpo");
    if (!barra || !cuerpo || barra.querySelector(".ventana-minimizar")) return;
    barra.querySelectorAll("i").forEach(i => i.remove());
    cuerpo.id = cuerpo.id || "ventana-cuerpo-" + (++numeroVentana);
    const nombre = barra.textContent.trim();
    const boton = crear("button", "ventana-minimizar");
    boton.type = "button";
    boton.setAttribute("aria-controls", cuerpo.id);
    const poner = minimizada => {
      ventana.classList.toggle("minimizada", minimizada);
      cuerpo.hidden = minimizada;
      boton.setAttribute("aria-expanded", String(!minimizada));
      boton.setAttribute("aria-label", (minimizada ? "Restaurar " : "Minimizar ") + nombre);
      boton.title = minimizada ? "Restaurar" : "Minimizar";
    };
    boton.addEventListener("click", () => poner(!ventana.classList.contains("minimizada")));
    poner(false);
    barra.append(boton);
  });

  // ------------------------------------------------------------------
  // Pantalla de arranque «BM//OS»: cada vez que se recarga la página o se entra
  // al sitio desde fuera (no al pasar de una página a otra del sitio), y nunca con
  // «reducir movimiento» ni con el movimiento del sitio apagado.
  // Se salta con un clic, un toque o cualquier tecla. El HTML marca la clase
  // «arrancando» antes de pintar la página para que no se vea un parpadeo.
  // ------------------------------------------------------------------
  function arrancar() {
    if (!raiz.classList.contains("arrancando")) return;
    const capa = crear("div", "arranque");
    capa.setAttribute("aria-hidden", "true");
    const ventana = crear("div", "arranque-ventana");
    const titulo = crear("div", "arranque-titulo");
    titulo.append(crear("span", "", "BM//OS"));
    const cuerpo = crear("div", "arranque-cuerpo");
    const rata = crear("img", "arranque-rata");
    rata.src = "assets/marcas/bm-inicial.webp"; rata.alt = "";
    const textos = crear("div", "arranque-textos");
    const estado = crear("p", "arranque-estado", "Iniciando…");
    // Barra de progreso en bloques, como en los sistemas de los 90
    const barra = crear("div", "arranque-barra");
    const BLOQUES = 22;
    for (let i = 0; i < BLOQUES; i++) barra.append(crear("i"));
    textos.append(crear("p", "arranque-nombre", "Basura Moderna"), crear("p", "arranque-version", "BM//OS versión 7.4 · Región de Valparaíso"), estado, barra);
    cuerpo.append(rata, textos);
    ventana.append(titulo, cuerpo);
    capa.append(ventana, crear("p", "arranque-saltar", "Clic o cualquier tecla para saltar"));
    document.body.append(capa);
    raiz.classList.remove("arrancando");

    let hechos = 0;
    try { hechos = Object.keys(JSON.parse(localStorage.getItem("bm-logros") || "{}").logros || {}).length; } catch {}
    const pasos = [
      [0, "Iniciando…", 6],
      [450, "Comprobando MEMORY CARD (BM1)…", 28],
      [950, () => "Cargando logros: " + String(hechos).padStart(2, "0") + " / " + (window.BM_LOGROS?.total || 48), 52],
      [1450, "Sintonizando 66.6 FM…", 76],
      [1950, "Listo.", 100]
    ];
    const esperas = [];
    pasos.forEach(([ms, texto]) => esperas.push(setTimeout(() => { estado.textContent = typeof texto === "function" ? texto() : texto; }, ms)));
    // Los bloques se encienden de a uno, a saltos, con alguna pausa como si el disco pensara
    const bloques = [...barra.children];
    let t = 60;
    bloques.forEach((bloque, i) => {
      t += 70 + (i === 5 || i === 13 ? 260 : 0) + (i % 4 === 0 ? 40 : 0);
      esperas.push(setTimeout(() => bloque.classList.add("lleno"), t));
    });
    let cerrado = false;
    const cerrar = () => {
      if (cerrado) return;
      cerrado = true;
      esperas.forEach(clearTimeout);
      removeEventListener("keydown", cerrar);
      capa.remove();  // corte seco, sin fundido
    };
    esperas.push(setTimeout(cerrar, Math.max(2500, t + 350)));
    capa.addEventListener("pointerdown", cerrar);
    addEventListener("keydown", cerrar);
  }
  arrancar();
})();
