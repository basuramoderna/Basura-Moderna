// Artistas como BM Messenger (18.0). 20.0: solo el cartel (js/artistas.js). A la izquierda, tu memory card (nombre y
// foto de js/logros.js), los filtros y la conversación: al pasar el mouse o el foco por un nombre del cartel, LA RATA (la
// mascota del colectivo) cuenta lo que dice el archivo; abajo se abre su ficha o se pasa al anterior o al siguiente.
// Estado sacado del archivo: verde si tiene una tocata por venir, amarillo si tocó (o hizo un afiche o fotos) en el
// último año, gris si fue antes.
(() => {
  const ventana = document.querySelector(".messenger-ventana");
  const charla = document.getElementById("messenger-conversacion");
  const estadoBarra = document.getElementById("messenger-estado");
  const buscador = document.getElementById("buscar-cartel");
  if (!ventana || !charla || !buscador) return;

  // ---- tu memory card: nombre y foto (js/logros.js carga después: se lee al terminar de cargar) ----
  const pintarYo = () => {
    const nombre = window.BM_LOGROS?.nombre(), foto = window.BM_LOGROS?.perfil();
    if (nombre) ventana.querySelector(".messenger-yo-nombre").textContent = nombre;
    if (foto) ventana.querySelector(".messenger-yo-foto").src = foto;
  };
  addEventListener("DOMContentLoaded", pintarYo);
  addEventListener("storage", e => { if (e.key === "bm-logros") setTimeout(pintarYo); });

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

  const avatar = a => {
    const copia = (a.discografia || []).map(d => (window.datosEspejo || {})["disco:" + d.url]).find(Boolean);
    const afiche = [...a.tocatas, ...a.afiches].find(t => t.mini || t.afiche);
    return copia || afiche?.mini || afiche?.afiche || "";
  };

  // ---- el cartel: cada nombre muestra su conversación; anterior y siguiente recorren los que se ven ----
  let nombres = [], porId = new Map(), elegido = -1;
  const visibles = () => nombres.filter(n => !n.classList.contains("apagado"));
  function armar(artistas) {
    porId = new Map(artistas.map(a => [a.id, a]));
    nombres = [...document.querySelectorAll("#cartel-musicales .nombre-cartel")];
    for (const n of nombres) {
      const mostrar = () => { elegido = nombres.indexOf(n); conversar(datosDe(porId.get(n.dataset.id))); };
      n.addEventListener("pointerenter", mostrar);
      n.addEventListener("focus", mostrar);
    }
    const contactos = artistas.filter(a => a.tocatas.length || a.afiches.length || a.fotos.length).map(datosDe);
    const cuantos = e => contactos.filter(c => c.estado === e).length;
    if (estadoBarra) estadoBarra.textContent = plural(contactos.length, "artista", "artistas") + " · " + cuantos("en-linea") + " tocan pronto · " + cuantos("ausente") + " tocaron en el último año";
    conversar(null);
  }
  function pasar(dir) {
    const lista = visibles();
    if (!lista.length) return;
    const aca = lista.indexOf(nombres[elegido]);
    const n = lista[aca < 0 ? (dir > 0 ? 0 : lista.length - 1) : (aca + dir + lista.length) % lista.length];
    elegido = nombres.indexOf(n);
    n.scrollIntoView({ block: "nearest", behavior: movimientoReducido.matches ? "auto" : "smooth" });
    nombres.forEach(o => o.classList.toggle("elegido", o === n));
    conversar(datosDe(porId.get(n.dataset.id)));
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
    const quien = c ? c.a : null;
    if (quien === actual) return;
    actual = quien;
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
        linea(RATA, "En el cartel están todxs lxs que pasaron por una tocata de Basura Moderna: los que tocaron y, al pie de cada región, los que hicieron afiches o fotos."),
        linea(RATA, "Pasa el mouse por un nombre para ver lo que dice el archivo, o recórrelos con las flechas de abajo; haz clic para abrir su ficha."),
        linea(RATA, "Los nombres en verde tocan pronto.")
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
    const boton = (texto, etiqueta, accion) => {
      const b = Object.assign(nodo("button", "boton boton-sistema", texto), { type: "button" });
      b.setAttribute("aria-label", etiqueta);
      b.addEventListener("click", accion);
      return b;
    };
    acciones.append(boton("◀", "Artista anterior del cartel", () => pasar(-1)));
    if (c) acciones.append(enlace("Abrir ficha ↗", fichaArtistaURL(c.a.id), "boton boton-sistema messenger-abrir"));
    acciones.append(boton("▶", "Artista siguiente del cartel", () => pasar(1)));
    charla.append(cabeza, charlaCuerpo, acciones);
  }

  window.datosListos?.then(datos => armar(datos.artistas || []));
})();
