// Editorial Laucha como Paint de Windows 98 (17.1; 17.2: en todos los estilos). En pantallas grandes (lo decide
// css/paginas/paint.css) la página no se scrollea: los botones de la izquierda cambian lo que muestra el lienzo,
// con la pasada de luz de la fotocopiadora, y abajo hay herramientas y colores para dibujar encima, en capas.
// Los dibujos viven solo mientras la página está abierta: no se guardan en ninguna parte (se pueden bajar en PNG).
(() => {
  const paint = document.querySelector("main.paint");
  if (!paint) return;
  const lienzo = paint.querySelector(".paint-lienzo");
  const hoja = paint.querySelector(".paint-hoja");
  const estado = document.getElementById("paint-estado");
  const botonesSeccion = [...paint.querySelectorAll(".paint-boton")];
  const secciones = botonesSeccion.map(b => document.getElementById(b.hash.slice(1)));
  const enPaint = () => getComputedStyle(paint).display === "grid";

  // ---- 1. Secciones: una a la vez en el lienzo ----
  let actual = null;
  function mostrar(id, conLuz = true) {
    const i = Math.max(0, secciones.findIndex(s => s.id === id));
    if (secciones[i] === actual) return;
    actual = secciones[i];
    secciones.forEach((s, k) => s.classList.toggle("paint-activa", k === i));
    botonesSeccion.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    hoja.scrollTop = 0;
    if (conLuz && enPaint() && !movimientoReducido.matches) {
      lienzo.classList.remove("escaneando");
      void lienzo.offsetWidth;  // reinicia la pasada de luz
      lienzo.classList.add("escaneando");
      window.sonidoEfecto?.("blip", { volumen: .25, velocidad: .8 });
    }
  }
  for (const b of botonesSeccion) {
    b.dataset.sonidoPropio = "";  // la luz de la fotocopiadora ya suena
    b.addEventListener("click", e => {
      if (!enPaint()) return;  // en celular y en los otros estilos es un ancla de siempre
      e.preventDefault();
      mostrar(b.hash.slice(1));
      history.replaceState(null, "", b.hash === "#editorial" ? location.pathname : b.hash);
    });
  }
  addEventListener("hashchange", () => mostrar(location.hash.slice(1)));  // el buscador lleva a editorial#tipografias
  mostrar(location.hash.slice(1), false);

  // Sonido y movimiento viven en el banner; en el Paint el banner no siempre se ve, así que bajan a la columna.
  // 17.2: el menú del sitio también entra al Paint, abajo a la derecha, para dejarle más alto al lienzo.
  const pieIzquierdo = nodo("div", "paint-pie-izq");
  const abajo = nodo("div", "paint-abajo");
  abajo.append(document.getElementById("paint-herramientas"));
  paint.append(pieIzquierdo, abajo);
  const menu = document.querySelector(".franja-localidades");
  // html.en-paint: sin scroll no hay barra de anclas (js/y2k.js) ni adornos a los costados
  const ajustarModo = () => {
    const si = enPaint();
    document.documentElement.classList.toggle("en-paint", si);
    const controles = document.querySelector(".controles-banner");
    if (controles) si ? pieIzquierdo.prepend(controles) : secciones[0].append(controles);
    if (menu && si && menu.parentNode !== abajo) abajo.append(menu);
    else if (menu && !si && menu.parentNode === abajo) paint.before(menu);
  };
  matchMedia("(min-width: 1000px)").addEventListener("change", ajustarModo);
  new MutationObserver(ajustarModo).observe(document.documentElement, { attributes: true, attributeFilter: ["data-paleta"] });
  ajustarModo();
  setTimeout(ajustarModo);  // comun.js arma sonido y movimiento al cargar

  // ---- 2. Dibujo en capas ----
  const HERRAMIENTAS = [
    ["mano", "Usar la página", "Con esta, la página funciona normal: botones, enlaces y fanzines.", '<path d="M5 2v15l4-4 3 6 2-1-3-6h5z" fill="#fff" stroke="#000"/>'],
    ["lapiz", "Lápiz", "Línea fina y pixelada, como el lápiz de Paint.", '<path d="M3 17l2-5 9-9 3 3-9 9z" fill="#ffd94a" stroke="#000"/><path d="M3 17l2-5 3 3z" fill="#000"/>'],
    ["pincel", "Pincel", "Trazo redondo y suave.", '<path d="M12 3l5 5-6 3-2-2z" fill="#8a5a2b" stroke="#000"/><path d="M9 9l2 2c-1 4-4 6-8 6 1-3 2-7 6-8z" fill="#000"/>'],
    ["aerografo", "Aerógrafo", "Mantén apretado para rociar.", '<rect x="9" y="7" width="6" height="11" fill="#bbb" stroke="#000"/><rect x="10" y="4" width="4" height="3" fill="#000"/><g fill="#000"><circle cx="5" cy="4" r="1"/><circle cx="3" cy="7" r="1"/><circle cx="6" cy="8" r="1"/><circle cx="4" cy="11" r="1"/></g>'],
    ["borrador", "Borrador", "Borra lo dibujado en la capa elegida.", '<path d="M2 13l8-8 7 7-5 5H6z" fill="#ffb3c7" stroke="#000"/><path d="M6 17l-4-4 3-3 7 7z" fill="#fff" stroke="#000"/>'],
    ["balde", "Relleno", "Rellena una zona cerrada de la capa con el color.", '<path d="M4 9l6-6 7 7-6 6z" fill="#ddd" stroke="#000"/><path d="M17 10c1 2 2 4 1 6-2 0-2-3-1-6z" fill="#f22" stroke="#000"/>'],
    ["gotero", "Gotero", "Toma un color de lo que ya dibujaste.", '<path d="M14 2l4 4-2 2-4-4z" fill="#000"/><path d="M12 6l2 2-8 8-3 1 1-3z" fill="#9ee" stroke="#000"/>'],
    ["texto", "Texto", "Haz clic donde quieras escribir y aprieta Enter.", '<path d="M4 17L10 3l6 14M6.5 12h7" fill="none" stroke="#000" stroke-width="2"/>'],
    ["linea", "Línea", "Arrastra para trazar una línea recta (Shift: en ángulos de 45°).", '<path d="M3 17L17 3" stroke="#000" stroke-width="2"/>'],
    ["rectangulo", "Rectángulo", "Arrastra para dibujar (Shift: cuadrado).", '<rect x="3" y="5" width="14" height="10" fill="none" stroke="#000" stroke-width="2"/>'],
    ["elipse", "Elipse", "Arrastra para dibujar (Shift: círculo).", '<ellipse cx="10" cy="10" rx="7" ry="5" fill="none" stroke="#000" stroke-width="2"/>'],
    ["redondeado", "Rectángulo redondeado", "Arrastra para dibujar (Shift: cuadrado).", '<rect x="3" y="5" width="14" height="10" rx="4" fill="none" stroke="#000" stroke-width="2"/>']
  ];
  const TAMANOS = [1, 4, 9];
  // La paleta de 28 colores de Paint
  const COLORES = [["#000000", "negro"], ["#808080", "gris"], ["#800000", "granate"], ["#808000", "oliva"], ["#008000", "verde"], ["#008080", "verde azulado"],
    ["#000080", "azul marino"], ["#800080", "morado"], ["#808040", "caqui"], ["#004040", "verde petróleo"], ["#0080ff", "azul cielo"], ["#004080", "azul acero"],
    ["#8000ff", "violeta"], ["#804000", "café"], ["#ffffff", "blanco"], ["#c0c0c0", "gris claro"], ["#ff0000", "rojo"], ["#ffff00", "amarillo"],
    ["#00ff00", "verde limón"], ["#00ffff", "cian"], ["#0000ff", "azul"], ["#ff00ff", "fucsia"], ["#ffff80", "amarillo pálido"], ["#00ff80", "verde menta"],
    ["#80ffff", "celeste"], ["#8080ff", "lavanda"], ["#ff0080", "rosado"], ["#ff8040", "naranjo"]];
  let herramienta = "mano", color = "#000000", tamano = TAMANOS[1];

  const caja = nodo("div", "paint-capas");
  caja.setAttribute("aria-hidden", "true");
  const vista = document.createElement("canvas");  // la forma mientras se arrastra, encima de todas las capas
  vista.className = "paint-vista";
  caja.append(vista);
  lienzo.append(caja);
  let W = 0, H = 0, capas = [], activa = 0, contador = 0;
  const MAX_CAPAS = 8, MAX_PASOS = 8;
  const pasos = [];  // para deshacer: la capa y cómo estaba antes del trazo
  const ctxDe = c => c.getContext("2d", { willReadFrequently: true });
  const capa = () => capas[activa];

  function nuevaCapa() {
    if (capas.length >= MAX_CAPAS) return avisar("Llegaste al máximo de " + MAX_CAPAS + " capas.");
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    caja.insertBefore(c, vista);
    capas.push({ lienzo: c, nombre: "Capa " + ++contador, visible: true });
    activa = capas.length - 1;
    pintarLista();
  }
  function borrarCapa(i) {
    if (capas.length === 1) { guardarPaso(); limpiar(capas[0]); return pintarLista(); }
    capas[i].lienzo.remove();
    capas.splice(i, 1);
    for (let k = pasos.length - 1; k >= 0; k--) if (!capas.includes(pasos[k].capa)) pasos.splice(k, 1);
    activa = Math.min(activa, capas.length - 1);
    pintarLista();
  }
  const limpiar = k => ctxDe(k.lienzo).clearRect(0, 0, W, H);
  function guardarPaso() {
    pasos.push({ capa: capa(), datos: ctxDe(capa().lienzo).getImageData(0, 0, W, H) });
    if (pasos.length > MAX_PASOS) pasos.shift();
  }
  function deshacer() {
    const paso = pasos.pop();
    if (!paso) return avisar("No hay nada que deshacer.");
    if (paso.datos.width === W && paso.datos.height === H) ctxDe(paso.capa.lienzo).putImageData(paso.datos, 0, 0);
  }
  // El lienzo cambia de tamaño con la ventana: las capas se agrandan o achican sin perder lo dibujado
  new ResizeObserver(() => {
    const w = caja.clientWidth, h = caja.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    for (const c of [vista, ...capas.map(k => k.lienzo)]) {
      const copia = document.createElement("canvas");
      copia.width = c.width; copia.height = c.height;
      if (c.width && c.height) copia.getContext("2d").drawImage(c, 0, 0);
      c.width = W; c.height = H;
      if (copia.width && copia.height) c.getContext("2d").drawImage(copia, 0, 0);
    }
    if (!capas.length) nuevaCapa();
    mostrarEstado();
  }).observe(caja);

  // Relleno por inundación sobre la capa (cuatro vecinos, con una pila)
  function rellenar(x, y) {
    const ctx = ctxDe(capa().lienzo), img = ctx.getImageData(0, 0, W, H), d = new Uint32Array(img.data.buffer);
    const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const nuevo = new Uint32Array(new Uint8ClampedArray([r, g, b, 255]).buffer)[0];  // mismo orden de bytes que d
    const objetivo = d[y * W + x];
    if (objetivo === nuevo) return;
    const pila = [x, y];
    while (pila.length) {
      const py = pila.pop(), px = pila.pop();
      if (px < 0 || py < 0 || px >= W || py >= H || d[py * W + px] !== objetivo) continue;
      d[py * W + px] = nuevo;
      pila.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
    }
    ctx.putImageData(img, 0, 0);
  }
  // Línea pixelada (Bresenham) con un cuadradito de lado «t» en cada punto: el lápiz y el borrador de Paint
  function pixeles(ctx, x0, y0, x1, y1, t) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, o = Math.floor(t / 2);
    for (;;) {
      ctx.fillRect(x0 - o, y0 - o, t, t);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function forma(ctx, tipo, x0, y0, x1, y1, cuadrada) {
    let w = x1 - x0, h = y1 - y0;
    if (cuadrada && tipo === "linea") {  // a 0°, 45° o 90°
      const a = Math.round(Math.atan2(h, w) / (Math.PI / 4)) * Math.PI / 4, largo = Math.hypot(w, h);
      w = Math.round(Math.cos(a) * largo); h = Math.round(Math.sin(a) * largo);
    } else if (cuadrada) {
      const lado = Math.max(Math.abs(w), Math.abs(h));
      w = Math.sign(w || 1) * lado; h = Math.sign(h || 1) * lado;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = tamano;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    if (tipo === "linea") { ctx.moveTo(x0 + .5, y0 + .5); ctx.lineTo(x0 + w + .5, y0 + h + .5); }
    else if (tipo === "rectangulo") ctx.rect(x0 + .5, y0 + .5, w, h);
    else if (tipo === "elipse") ctx.ellipse(x0 + w / 2, y0 + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
    else ctx.roundRect(Math.min(x0, x0 + w) + .5, Math.min(y0, y0 + h) + .5, Math.abs(w), Math.abs(h), Math.min(16, Math.abs(w) / 3, Math.abs(h) / 3));
    ctx.stroke();
  }
  function escribir(x, y) {
    const tamanoLetra = 12 + tamano * 3;
    const campo = Object.assign(nodo("input", "paint-texto"), { type: "text", maxLength: 80, spellcheck: false });
    campo.setAttribute("aria-label", "Texto para dibujar en el lienzo");
    Object.assign(campo.style, { left: x + "px", top: y + "px", color, fontSize: tamanoLetra + "px" });
    caja.append(campo);
    campo.focus();
    let listo = false;
    const terminar = guardarlo => {
      if (listo) return;
      listo = true;
      if (guardarlo && campo.value.trim()) {
        guardarPaso();
        const ctx = ctxDe(capa().lienzo);
        ctx.fillStyle = color;
        ctx.font = tamanoLetra + 'px "Basura Pixel", monospace';
        ctx.textBaseline = "top";
        ctx.fillText(campo.value, x + 3, y + 3);
      }
      campo.remove();
    };
    campo.addEventListener("keydown", e => { if (e.key === "Enter") terminar(true); if (e.key === "Escape") { e.stopPropagation(); terminar(false); } });
    campo.addEventListener("blur", () => terminar(true));
  }

  let trazo = null, rocio = 0;
  const punto = e => { const r = caja.getBoundingClientRect(); return [Math.floor(e.clientX - r.left), Math.floor(e.clientY - r.top)]; };
  caja.addEventListener("pointerdown", e => {
    if (herramienta === "mano" || e.button > 0 || e.target !== vista) return;  // el campo de texto recibe sus propios clics
    e.preventDefault();
    const [x, y] = punto(e);
    if (!capa().visible) { capa().visible = true; capa().lienzo.hidden = false; pintarLista(); }
    const ctx = ctxDe(capa().lienzo);
    if (herramienta === "gotero") {
      const [r, g, b, a] = ctx.getImageData(x, y, 1, 1).data;
      if (a) elegirColor("#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join(""));
      else avisar("Aquí no hay pintura en la capa elegida.");
      return;
    }
    if (herramienta === "balde") { guardarPaso(); rellenar(x, y); return; }
    if (herramienta === "texto") { escribir(x, y); return; }
    guardarPaso();
    trazo = { x0: x, y0: y, x, y };
    caja.setPointerCapture(e.pointerId);
    if (herramienta === "aerografo") {
      const rociar = () => {
        ctx.fillStyle = color;
        const radio = tamano * 2 + 6;
        for (let k = 0; k < 14; k++) {
          const a = Math.random() * Math.PI * 2, d = Math.random() * radio;
          ctx.fillRect(Math.round(trazo.x + Math.cos(a) * d), Math.round(trazo.y + Math.sin(a) * d), 1, 1);
        }
      };
      rociar();
      rocio = setInterval(rociar, 30);
    } else seguirTrazo(x, y, e.shiftKey);
  });
  function seguirTrazo(x, y, shift) {
    const ctx = ctxDe(capa().lienzo);
    if (herramienta === "lapiz" || herramienta === "borrador") {
      ctx.globalCompositeOperation = herramienta === "borrador" ? "destination-out" : "source-over";
      ctx.fillStyle = color;
      pixeles(ctx, trazo.x, trazo.y, x, y, herramienta === "borrador" ? tamano * 2 + 6 : tamano);
      ctx.globalCompositeOperation = "source-over";
    } else if (herramienta === "pincel") {
      ctx.strokeStyle = color;
      ctx.lineWidth = tamano * 2 + 1;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(trazo.x, trazo.y); ctx.lineTo(x, y); ctx.stroke();
    } else if (herramienta !== "aerografo") {
      const v = vista.getContext("2d");
      v.clearRect(0, 0, W, H);
      forma(v, herramienta, trazo.x0, trazo.y0, x, y, shift);
    }
    trazo.x = x; trazo.y = y;
  }
  caja.addEventListener("pointermove", e => {
    const [x, y] = punto(e);
    mostrarEstado(x, y);
    if (trazo) seguirTrazo(x, y, e.shiftKey);
  });
  const soltar = e => {
    if (!trazo) return;
    clearInterval(rocio);
    if (!["lapiz", "borrador", "pincel", "aerografo"].includes(herramienta)) {
      vista.getContext("2d").clearRect(0, 0, W, H);
      const [x, y] = punto(e);
      forma(ctxDe(capa().lienzo), herramienta, trazo.x0, trazo.y0, x, y, e.shiftKey);
    }
    trazo = null;
  };
  caja.addEventListener("pointerup", soltar);
  caja.addEventListener("pointercancel", soltar);
  caja.addEventListener("pointerleave", () => mostrarEstado());

  // ---- 3. La caja de herramientas, el tamaño y la paleta ----
  const barra = document.getElementById("paint-herramientas");
  barra.setAttribute("role", "toolbar");
  barra.setAttribute("aria-label", "Herramientas de dibujo");
  const grupoHerramientas = nodo("div", "paint-caja-herramientas");
  const botonesHerramienta = HERRAMIENTAS.map(([id, nombre, , icono]) => {
    const b = Object.assign(nodo("button", "paint-herramienta"), { type: "button", title: nombre });
    b.setAttribute("aria-label", nombre);
    b.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${icono}</svg>`;
    b.addEventListener("click", () => elegirHerramienta(id));
    grupoHerramientas.append(b);
    return b;
  });
  const grupoTamanos = nodo("div", "paint-tamanos");
  grupoTamanos.setAttribute("role", "group");
  grupoTamanos.setAttribute("aria-label", "Grosor");
  const botonesTamano = TAMANOS.map(t => {
    const b = Object.assign(nodo("button", "paint-tamano"), { type: "button" });
    b.setAttribute("aria-label", "Grosor " + t);
    b.append(Object.assign(nodo("i"), { style: `height:${Math.min(t, 8)}px` }));
    b.addEventListener("click", () => { tamano = t; pintarBotones(); });
    grupoTamanos.append(b);
    return b;
  });
  const muestra = nodo("span", "paint-color-actual");
  muestra.setAttribute("aria-hidden", "true");
  const grupoColores = nodo("div", "paint-paleta");
  grupoColores.setAttribute("role", "group");
  grupoColores.setAttribute("aria-label", "Colores");
  const botonesColor = COLORES.map(([hex, nombre]) => {
    const b = Object.assign(nodo("button", "paint-color"), { type: "button", title: nombre });
    b.style.background = hex;
    b.setAttribute("aria-label", "Color " + nombre);
    b.addEventListener("click", () => elegirColor(hex));
    grupoColores.append(b);
    return b;
  });
  barra.append(grupoHerramientas, grupoTamanos, muestra, grupoColores);

  function elegirHerramienta(id) {
    herramienta = id;
    paint.dataset.herramienta = id;
    caja.querySelector(".paint-texto")?.blur();
    pintarBotones();
    mostrarEstado();
  }
  function elegirColor(hex) { color = hex; pintarBotones(); }
  function pintarBotones() {
    botonesHerramienta.forEach((b, i) => b.setAttribute("aria-pressed", String(HERRAMIENTAS[i][0] === herramienta)));
    botonesTamano.forEach((b, i) => b.setAttribute("aria-pressed", String(TAMANOS[i] === tamano)));
    botonesColor.forEach((b, i) => b.setAttribute("aria-pressed", String(COLORES[i][0] === color)));
    muestra.style.background = color;
  }
  let avisoHasta = 0;
  function avisar(texto) { avisoHasta = Date.now() + 2500; estado.dataset.aviso = texto; mostrarEstado(); }
  function mostrarEstado(x, y) {
    const ayuda = Date.now() < avisoHasta ? estado.dataset.aviso : HERRAMIENTAS.find(h => h[0] === herramienta)[2];
    estado.replaceChildren(nodo("span", "", ayuda), nodo("span", "", x === undefined ? "" : x + ", " + y + " px"), nodo("span", "", W + " × " + H + " px"));
  }
  addEventListener("keydown", e => {
    if (!enPaint() || e.target.closest("input, textarea, select")) return;
    if (e.key === "Escape" && herramienta !== "mano") elegirHerramienta("mano");
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); deshacer(); }
  });
  elegirHerramienta("mano");

  // ---- 4. Mostrar capas: la lista para elegir, ocultar y borrar capas, y bajar el dibujo ----
  const botonCapas = Object.assign(nodo("button", "paint-boton-capas", "Mostrar capas"), { type: "button" });
  botonCapas.setAttribute("aria-expanded", "false");
  paint.append(botonCapas);
  let ventanaCapas = null;
  const listaCapas = nodo("ul", "paint-lista-capas");
  const accionesCapas = nodo("div", "paint-acciones-capas");
  const accion = (texto, hacer) => {
    const b = Object.assign(nodo("button", "boton-sistema", texto), { type: "button" });
    b.addEventListener("click", hacer);
    accionesCapas.append(b);
  };
  accion("+ Capa nueva", nuevaCapa);
  accion("Deshacer", deshacer);
  accion("Limpiar capa", () => { guardarPaso(); limpiar(capa()); });
  accion("Guardar PNG", () => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    capas.forEach(k => k.visible && c.getContext("2d").drawImage(k.lienzo, 0, 0));
    c.toBlob(b => {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: "laucha-dibujo.png" });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, "image/png");
  });
  // 18.0: lo dibujado pasa a una página del fanzine (js/fanzine.js la pone en la primera libre), sobre papel blanco
  accion("Al fanzine", () => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    capas.forEach(k => k.visible && ctx.drawImage(k.lienzo, 0, 0));
    c.toBlob(b => {
      document.dispatchEvent(new CustomEvent("bm:al-fanzine", { detail: new File([b], "laucha-dibujo.png", { type: "image/png" }) }));
      if (enPaint()) { mostrar("haz-tu-fanzine"); history.replaceState(null, "", "#haz-tu-fanzine"); }
    }, "image/png");
  });
  botonCapas.addEventListener("click", () => {
    if (ventanaCapas?.isConnected) { ventanaCapas.restaurar(); return; }
    const r = botonCapas.getBoundingClientRect(), p = paint.getBoundingClientRect();
    ventanaCapas = ventanaMovil({ titulo: "capas.exe", clase: "paint-ventana-capas", contenido: [listaCapas, accionesCapas], padre: paint,
      x: Math.round(r.right - p.left + 12), y: Math.round(Math.max(8, r.bottom - p.top - 300)),
      alCerrar: () => botonCapas.setAttribute("aria-expanded", "false") });
    botonCapas.setAttribute("aria-expanded", "true");
    pintarLista();
  });
  function pintarLista() {
    if (!ventanaCapas?.isConnected) return;
    listaCapas.replaceChildren(...capas.map((k, i) => {
      const fila = nodo("li", "paint-capa" + (i === activa ? " activa" : ""));
      const elegir = Object.assign(nodo("input"), { type: "radio", name: "paint-capa-activa", checked: i === activa });
      elegir.setAttribute("aria-label", "Dibujar en " + k.nombre);
      elegir.addEventListener("change", () => { activa = i; pintarLista(); });
      const ver = Object.assign(nodo("input"), { type: "checkbox", checked: k.visible });
      ver.setAttribute("aria-label", "Ver " + k.nombre);
      ver.addEventListener("change", () => { k.visible = ver.checked; k.lienzo.hidden = !k.visible; });
      const borrar = Object.assign(nodo("button", "paint-capa-borrar", "✕"), { type: "button" });
      borrar.setAttribute("aria-label", (capas.length === 1 ? "Limpiar " : "Borrar ") + k.nombre);
      borrar.addEventListener("click", () => borrarCapa(i));
      fila.append(elegir, ver, nodo("span", "paint-capa-nombre", k.nombre), borrar);
      return fila;
    }).reverse());  // la de más arriba primero, como en los programas de dibujo
  }
})();
