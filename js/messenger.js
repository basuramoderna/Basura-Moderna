// Artistas como BM Messenger (18.0). Los contactos son los mismos nombres del cartel (js/artistas.js), agrupados por región
// y con un estado sacado del archivo: verde si tiene una tocata por venir, amarillo si tocó (o hizo un afiche o fotos) en el
// último año, gris si fue antes. Cada contacto lleva a su ficha; al pasar el mouse o el foco, la ventana de conversación
// muestra sus datos (los cuenta LA RATA, la mascota del colectivo). El buscador filtra las dos vistas; «Cartel» muestra el
// cartel de siempre.
(() => {
  const ventana = document.querySelector(".messenger-ventana");
  const lista = document.getElementById("messenger-contactos");
  const charla = document.getElementById("messenger-conversacion");
  const estadoBarra = document.getElementById("messenger-estado");
  const buscador = document.getElementById("buscar-cartel");
  if (!ventana || !lista || !buscador) return;

  // ---- vistas: contactos o cartel ----
  const botonesVista = [...ventana.querySelectorAll(".messenger-vista")];
  function vista(nombre) {
    ventana.dataset.vista = nombre;
    botonesVista.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vista === nombre)));
  }
  // 18.11: pasar a Contactos suena a «se conectó» de Messenger; volver al Cartel, a mensaje
  botonesVista.forEach(b => b.addEventListener("click", () => {
    vista(b.dataset.vista);
    if (b.dataset.vista === "contactos") window.sonidoEfecto?.("conectado", { volumen: .119 });
    else window.sonidoEfecto?.("mensaje", { volumen: .142 });
  }));
  botonesVista.forEach(b => { b.dataset.sonidoPropio = ""; });
  vista("cartel");  // 18.3: se abre en el cartel

  const ORDEN_REGIONES = ["Región de Valparaíso", "Región Metropolitana", "Región de Arica y Parinacota", "Región de Tarapacá", "Región de Antofagasta", "Región de Atacama", "Región de Coquimbo", "Región de O'Higgins", "Región del Maule", "Región de Ñuble", "Región del Biobío", "Región de La Araucanía", "Región de Los Ríos", "Región de Los Lagos", "Región de Aysén", "Región de Magallanes", "Fuera de Chile"];
  const SIN_REGION = "Procedencia por confirmar";
  const ESTADOS = { "en-linea": ["toca pronto", 0], ausente: ["tocó en el último año", 1], desconectado: ["hace más de un año", 2] };
  const fecha = f => fechaCL(f, { day: "numeric", month: "short", year: "numeric" });
  const hoy = hoyEnChile();
  const haceUnAnio = (Number(hoy.slice(0, 4)) - 1) + hoy.slice(4);

  function datosDe(a) {
    const musical = a.tocatas.length > 0;
    const todo = [...a.tocatas, ...a.afiches, ...a.fotos].map(t => t.fecha).sort();
    const proximas = a.tocatas.filter(t => t.fecha >= hoy).sort((x, y) => x.fecha.localeCompare(y.fecha));
    const pasadas = a.tocatas.filter(t => t.fecha < hoy);
    const ultima = musical ? pasadas[0] : null;
    const ultimaFecha = musical ? (ultima?.fecha || "") : (todo.filter(f => f < hoy).pop() || "");
    const estado = proximas.length ? "en-linea" : ultimaFecha >= haceUnAnio ? "ausente" : "desconectado";
    let mensaje;
    if (proximas.length) mensaje = "Toca el " + fecha(proximas[0].fecha) + (proximas[0].sala ? " en " + proximas[0].sala : "");
    else if (musical) mensaje = [a.generos.slice(0, 2).join(" / "), a.ciudad].filter(Boolean).join(" · ") || "Última tocata: " + (ultimaFecha ? fecha(ultimaFecha) : "—");
    else mensaje = [a.afiches.length && plural(a.afiches.length, "afiche", "afiches"), a.fotos.length && "fotos en " + plural(a.fotos.length, "tocata", "tocatas")].filter(Boolean).join(" · ");
    return { a, musical, proximas, ultima, ultimaFecha, primera: todo[0] || "", estado, mensaje, llego: (todo[0] || "").slice(0, 4) };
  }

  // El ícono del contacto (un monito con orejas de rata, o una cámara para afiches y fotos) es una máscara de CSS del
  // color del estado (css/paginas/messenger.css): sin nodos de más, que con 200 contactos pesaban en reposo.
  const avatar = a => {
    const copia = (a.discografia || []).map(d => (window.datosEspejo || {})["disco:" + d.url]).find(Boolean);
    const afiche = [...a.tocatas, ...a.afiches].find(t => t.mini || t.afiche);
    return copia || afiche?.mini || afiche?.afiche || "";
  };

  function armar(artistas) {
    const contactos = artistas.filter(a => a.tocatas.length || a.afiches.length || a.fotos.length).map(datosDe);
    const porRegion = new Map();
    for (const c of contactos) {
      const r = c.a.region || SIN_REGION;
      if (!porRegion.has(r)) porRegion.set(r, []);
      porRegion.get(r).push(c);
    }
    const posicion = r => r === SIN_REGION ? 999 : (ORDEN_REGIONES.indexOf(r) + 1 || 900);
    const regiones = [...porRegion.keys()].sort((x, y) => posicion(x) - posicion(y) || x.localeCompare(y, "es"));
    const filas = [];
    for (const region of regiones) {
      const grupo = porRegion.get(region).sort((x, y) => ESTADOS[x.estado][1] - ESTADOS[y.estado][1] || Number(y.musical) - Number(x.musical) || y.a.tocatas.length - x.a.tocatas.length || x.a.nombre.localeCompare(y.a.nombre, "es"));
      const caja = nodo("details", "messenger-grupo");
      caja.open = true;
      caja.style.setProperty("--filas", grupo.length);  // el alto estimado mientras no se ve (css: content-visibility)
      const titulo = nodo("summary", "messenger-grupo-titulo");
      const enLinea = grupo.filter(c => c.estado === "en-linea").length;
      titulo.append(nodo("span", "", region), nodo("small", "messenger-grupo-cuenta", "(" + enLinea + "/" + grupo.length + ")"));
      caja.append(titulo);
      const ul = nodo("ul", "messenger-filas");
      for (const c of grupo) {
        const fila = enlace("", fichaArtistaURL(c.a.id), "messenger-contacto estado-" + c.estado + (c.musical ? "" : " es-grafico"));
        const texto = nodo("span", "messenger-texto");
        texto.append(nodo("b", "messenger-nombre", c.a.nombre), nodo("span", "messenger-mensaje", c.mensaje));
        fila.append(texto, nodo("span", "solo-lector", " — " + ESTADOS[c.estado][0]));
        fila.title = c.a.nombre + " · " + ESTADOS[c.estado][0];
        fila.dataset.busqueda = normalizar([c.a.nombre, ...c.a.alias, c.a.ciudad, c.a.region, ...c.a.generos].join(" "));
        fila.dataset.generos = "|" + c.a.generos.join("|") + "|";
        fila.dataset.anio = c.llego;
        fila.addEventListener("pointerenter", () => conversar(c));
        fila.addEventListener("focus", () => conversar(c));
        const li = nodo("li"); li.append(fila); ul.append(li);
        filas.push({ fila, li, caja });
      }
      caja.append(ul);
      lista.append(caja);
    }
    const cuantos = e => contactos.filter(c => c.estado === e).length;
    estadoBarra.textContent = plural(contactos.length, "contacto", "contactos") + " · " + cuantos("en-linea") + " tocan pronto · " + cuantos("ausente") + " tocaron en el último año";

    // ---- buscador: mismo criterio que el cartel ----
    const { consulta, genero, anio } = buscador.elements;
    function filtrar() {
      const texto = normalizar(consulta.value);
      for (const { fila, li } of filas) {
        li.hidden = !((!texto || fila.dataset.busqueda.includes(texto)) && (!genero.value || fila.dataset.generos.includes("|" + genero.value + "|")) && (!anio.value || fila.dataset.anio === anio.value));
      }
      for (const caja of lista.children) caja.hidden = ![...caja.querySelectorAll("li")].some(li => !li.hidden);
    }
    buscador.addEventListener("input", filtrar);
    buscador.addEventListener("reset", () => setTimeout(filtrar));
    filtrar();
    conversar(null);
  }

  // ---- la ventana de conversación ----
  let actual;
  function linea(quien, ...partes) {
    const p = nodo("p", "messenger-linea");
    if (quien) p.append(nodo("b", "messenger-quien", quien + " dice:"));
    const cuerpo = nodo("span", "messenger-dicho");
    cuerpo.append(...partes);
    p.append(cuerpo);
    return p;
  }
  function conversar(c) {
    if (c === actual || !charla) return;
    actual = c;
    charla.replaceChildren();
    const cabeza = nodo("div", "messenger-charla-cabeza");
    const foto = nodo("span", "messenger-foto");
    const src = c ? avatar(c.a) : "assets/marcas/icono-112.webp";  // 18.16: 112 px en WebP (7 KB) en vez del PNG de 180 px (31 KB) para un avatar de 56 px
    if (src) foto.append(imagen(src, ""));
    else foto.append(nodo("span", "messenger-iniciales", c.a.nombre.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).slice(0, 2).map(p => p[0]).join("").toUpperCase()));
    const titulo = nodo("div", "messenger-para");
    if (c) {
      titulo.append(nodo("p", "messenger-para-rotulo", "Para:"), nodo("h2", "", c.a.nombre), nodo("p", "messenger-para-estado estado-" + c.estado, "● " + ESTADOS[c.estado][0] + ([c.a.ciudad, c.a.region].filter(Boolean).length ? " · " + [c.a.ciudad, c.a.region].filter(Boolean).join(", ") : "")));
    } else {
      titulo.append(nodo("p", "messenger-para-rotulo", "Conversación con"), nodo("h2", "", "LA RATA"), nodo("p", "messenger-para-estado estado-en-linea", "● en línea"));
    }
    cabeza.append(foto, titulo);
    const charlaCuerpo = nodo("div", "messenger-transcripcion");
    charlaCuerpo.tabIndex = 0;  // se scrollea: también con el teclado
    charlaCuerpo.setAttribute("role", "region");
    charlaCuerpo.setAttribute("aria-label", "Conversación");
    const RATA = "LA RATA";
    if (!c) {
      charlaCuerpo.append(
        linea(RATA, "Bienvenidx a BM Messenger."),
        linea(RATA, "Aquí están todxs lxs que pasaron por una tocata de Basura Moderna: los que tocaron y los que hicieron afiches o fotos."),
        linea(RATA, "Pasa el mouse por un contacto para ver lo que dice el archivo; haz clic para abrir su ficha."),
        linea(RATA, "Verde: toca pronto. Amarillo: tocó en el último año. Gris: hace más.")
      );
    } else {
      const a = c.a;
      if (c.estado === "en-linea") charlaCuerpo.append(nodo("p", "messenger-aviso", "* " + a.nombre + " se conectó."));
      if (c.musical) {
        charlaCuerpo.append(linea(RATA, a.nombre + " tocó en " + plural(a.tocatas.length, "tocata", "tocatas") + " de Basura Moderna" + (c.primera ? ", desde " + c.primera.slice(0, 4) : "") + "."));
        if (c.proximas.length) charlaCuerpo.append(linea(RATA, "La próxima: ", enlace("«" + c.proximas[0].titulo + "»", fichaURL(c.proximas[0].id)), ", el " + fecha(c.proximas[0].fecha) + (c.proximas[0].sala ? " en " + c.proximas[0].sala : "") + "."));
        if (c.ultima) charlaCuerpo.append(linea(RATA, "La última: ", enlace("«" + c.ultima.titulo + "»", fichaURL(c.ultima.id)), " (" + fecha(c.ultima.fecha) + ")."));
      }
      if (a.afiches.length || a.fotos.length) charlaCuerpo.append(linea(RATA, [a.afiches.length && "Hizo " + plural(a.afiches.length, "afiche", "afiches"), a.fotos.length && "sacó fotos en " + plural(a.fotos.length, "tocata", "tocatas")].filter(Boolean).join(" y ") + "."));
      if (a.generos.length) charlaCuerpo.append(linea(RATA, "Suena a " + a.generos.join(", ").toLowerCase() + "."));
      if (a.ciudad || a.region) charlaCuerpo.append(linea(RATA, "Es de " + [a.ciudad, a.region].filter(Boolean).join(", ") + "."));
      for (const d of (a.discografia || []).slice(0, 3)) {
        const copia = (window.datosEspejo || {})["disco:" + d.url];
        const archivo = nodo("span", "messenger-archivo");
        if (copia) archivo.append(imagen(copia, ""));
        archivo.append(urlExterna(d.url) ? externo(d.titulo + (d.anio ? " (" + d.anio + ")" : ""), d.url) : nodo("span", "", d.titulo));
        charlaCuerpo.append(nodo("p", "messenger-aviso", a.nombre + " te envió un disco:"), archivo);
      }
      if ((a.redes || []).length) {
        const redes = nodo("span", "messenger-redes");
        for (const r of a.redes) if (urlExterna(r.url)) { const e = externo("", r.url, "messenger-red"); const [tipo, nombre] = tipoDeRed(r.red, r.url); e.insertAdjacentHTML("afterbegin", iconoRed(tipo)); e.append(nombre); redes.append(e); }
        if (redes.childElementCount) charlaCuerpo.append(linea(RATA, "Agrégalo: ", redes));
      }
    }
    const acciones = nodo("div", "messenger-acciones");
    if (c) acciones.append(enlace("Abrir ficha ↗", fichaArtistaURL(c.a.id), "boton boton-sistema messenger-abrir"));
    const zumbar = nodo("button", "boton boton-sistema messenger-zumbido", "¡Zumbido!");
    zumbar.type = "button"; zumbar.dataset.sonidoPropio = "";
    zumbar.addEventListener("click", () => {
      window.sonidoEfecto?.("zumbido", { volumen: .057 });  // 18.8: como el clic general (antes, 20 dB más fuerte)
      if (movimientoReducido.matches || document.documentElement.classList.contains("quieto")) return;
      ventana.classList.remove("zumbando"); void ventana.offsetWidth; ventana.classList.add("zumbando");
    });
    acciones.append(zumbar);
    charla.append(cabeza, charlaCuerpo, acciones);
  }
  ventana.addEventListener("animationend", e => { if (e.animationName === "zumbido-ventana") ventana.classList.remove("zumbando"); });

  window.datosListos?.then(datos => armar(datos.artistas || []));
})();
