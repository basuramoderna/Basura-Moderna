// Editorial Laucha como Paint de Windows 98 (17.1; 17.2: en todos los estilos; 18.8: rehecho). En pantallas grandes (lo
// decide css/paginas/paint.css) la página no se scrollea: los botones de la izquierda cambian lo que muestra el lienzo,
// con la pasada de luz de la fotocopiadora, y abajo hay herramientas, opciones, colores y acciones para dibujar encima,
// en capas. Cada sección tiene su dibujo: al cambiar de sección se borra con un barrido de arriba abajo (18.8).
// Los dibujos viven solo mientras la página está abierta: no se guardan en ninguna parte (se pueden bajar en PNG).
// 18.8: se puede dibujar sin mouse (Tab hasta el lienzo; las flechas mueven la mira y Espacio baja o sube el lápiz), cada
// herramienta tiene su tecla (solo mientras el foco está en el Paint), y lo que cambia se avisa a los lectores de pantalla.
(() => {
  const paint = document.querySelector("main.paint");
  if (!paint) return;
  const lienzo = paint.querySelector(".paint-lienzo");
  const hoja = paint.querySelector(".paint-hoja");
  const estado = document.getElementById("paint-estado");
  const botonesSeccion = [...paint.querySelectorAll(".paint-boton[href]")];  // 18.3: los clausurados no son enlaces
  const secciones = botonesSeccion.map(b => document.getElementById(b.hash.slice(1)));
  const enPaint = () => getComputedStyle(paint).display === "grid";
  const quieto = () => movimientoReducido.matches || document.documentElement.classList.contains("quieto");
  // lo que cambia, dicho para los lectores de pantalla (la barra de estado cambia a cada movimiento: no se lee)
  const lector = nodo("p", "solo-lector");
  lector.setAttribute("aria-live", "polite");
  paint.append(lector);
  const decir = texto => { lector.textContent = ""; requestAnimationFrame(() => { lector.textContent = texto; }); };

  // ---- 1. Secciones: una a la vez en el lienzo ----
  let actual = null, pedida = null, barriendo = false;
  function mostrar(id, conLuz = true) {
    const i = Math.max(0, secciones.findIndex(s => s.id === id));
    if (secciones[i] === actual && !barriendo) return;
    pedida = { i, conLuz };
    if (barriendo) return;  // se muestra la última que se pidió, cuando termina el barrido
    if (herramienta !== "mano") elegirHerramienta("mano", { callado: true });
    if (dibujado && enPaint() && actual) borrarConBarrido();
    else cambiar();
  }
  function cambiar() {
    const { i, conLuz } = pedida;
    pedida = null;
    if (secciones[i] === actual) return;
    actual = secciones[i];
    secciones.forEach((s, k) => s.classList.toggle("paint-activa", k === i));
    botonesSeccion.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    hoja.scrollTop = 0;
    if (conLuz && enPaint() && !movimientoReducido.matches) {
      lienzo.classList.remove("escaneando");
      void lienzo.offsetWidth;  // reinicia la pasada de luz
      lienzo.classList.add("escaneando");
      window.sonidoEfecto?.("blip", { volumen: .114, velocidad: .8 });
    }
  }
  // 18.8 (pedido de Ignacio): un dibujo por sección. Al irse, lo dibujado desaparece de arriba abajo y después cambia.
  function borrarConBarrido() {
    const terminar = () => {
      barriendo = false;
      caja.classList.remove("barriendo");
      nuevoDibujo();
      decir("Se borró el dibujo al cambiar de sección.");
      cambiar();
    };
    if (quieto()) { terminar(); return; }
    barriendo = true;
    caja.classList.add("barriendo");
    setTimeout(terminar, 340);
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

  // Sonido y movimiento viven en el banner; en el Paint el banner no siempre se ve, así que bajan a la columna.
  const pieIzquierdo = nodo("div", "paint-pie-izq");
  const abajo = nodo("div", "paint-abajo");
  abajo.append(document.getElementById("paint-herramientas"));
  paint.append(pieIzquierdo, abajo);
  // html.en-paint: sin scroll no hay barra de anclas (js/y2k.js) ni adornos a los costados
  const ajustarModo = () => {
    const si = enPaint();
    document.documentElement.classList.toggle("en-paint", si);
    // 18.5: sonido y movimiento vuelven abajo a la izquierda del Paint (el menú rojo sigue arriba)
    const controles = document.querySelector(".controles-banner");
    if (controles) si ? pieIzquierdo.prepend(controles) : secciones[0].append(controles);
  };
  matchMedia("(min-width: 1000px)").addEventListener("change", ajustarModo);
  new MutationObserver(ajustarModo).observe(document.documentElement, { attributes: true, attributeFilter: ["data-paleta"] });
  ajustarModo();
  setTimeout(ajustarModo);  // comun.js arma sonido y movimiento al cargar

  // ---- 2. Herramientas, sellos, colores y letras ----
  // id, nombre, ayuda, tecla, ícono
  const HERRAMIENTAS = [
    ["mano", "Usar la página", "La página funciona normal: botones, enlaces y fanzines.", "Escape", '<path d="M5 2v15l4-4 3 6 2-1-3-6h5z" fill="#fff" stroke="#000"/>'],
    ["lapiz", "Lápiz", "Línea fina y pixelada, como el lápiz de Paint.", "L", '<path d="M3 17l2-5 9-9 3 3-9 9z" fill="#ffd94a" stroke="#000"/><path d="M3 17l2-5 3 3z" fill="#000"/>'],
    ["pincel", "Pincel", "Trazo redondo y suave.", "P", '<path d="M12 3l5 5-6 3-2-2z" fill="#8a5a2b" stroke="#000"/><path d="M9 9l2 2c-1 4-4 6-8 6 1-3 2-7 6-8z" fill="#000"/>'],
    ["aerografo", "Aerógrafo", "Mantén apretado para rociar.", "A", '<rect x="9" y="7" width="6" height="11" fill="#bbb" stroke="#000"/><rect x="10" y="4" width="4" height="3" fill="#000"/><g fill="#000"><circle cx="5" cy="4" r="1"/><circle cx="3" cy="7" r="1"/><circle cx="6" cy="8" r="1"/><circle cx="4" cy="11" r="1"/></g>'],
    ["borrador", "Borrador", "Borra lo dibujado en la capa elegida.", "B", '<path d="M2 13l8-8 7 7-5 5H6z" fill="#ffb3c7" stroke="#000"/><path d="M6 17l-4-4 3-3 7 7z" fill="#fff" stroke="#000"/>'],
    ["balde", "Relleno", "Rellena una zona cerrada de la capa con el color.", "R", '<path d="M4 9l6-6 7 7-6 6z" fill="#ddd" stroke="#000"/><path d="M17 10c1 2 2 4 1 6-2 0-2-3-1-6z" fill="#f22" stroke="#000"/>'],
    ["gotero", "Gotero", "Toma un color de lo que ya dibujaste.", "G", '<path d="M14 2l4 4-2 2-4-4z" fill="#000"/><path d="M12 6l2 2-8 8-3 1 1-3z" fill="#9ee" stroke="#000"/>'],
    ["texto", "Texto", "Haz clic donde quieras escribir y aprieta Enter. Abajo eliges la letra y el tamaño.", "T", '<path d="M4 17L10 3l6 14M6.5 12h7" fill="none" stroke="#000" stroke-width="2"/>'],
    ["sellos", "Sellos", "Haz clic para estampar el sello elegido, en el color puesto.", "S", '<path d="M8 2h4v6H8z" fill="#8a5a2b" stroke="#000"/><path d="M4 9h12v4H4z" fill="#ddd" stroke="#000"/><path d="M3 15h14v3H3z" fill="#f22" stroke="#000"/>'],
    ["linea", "Línea", "Arrastra para trazar una línea recta (Mayús: en ángulos de 45°).", "I", '<path d="M3 17L17 3" stroke="#000" stroke-width="2"/>'],
    ["rectangulo", "Rectángulo", "Arrastra para dibujar (Mayús: cuadrado).", "C", '<rect x="3" y="5" width="14" height="10" fill="none" stroke="#000" stroke-width="2"/>'],
    ["elipse", "Elipse", "Arrastra para dibujar (Mayús: círculo).", "E", '<ellipse cx="10" cy="10" rx="7" ry="5" fill="none" stroke="#000" stroke-width="2"/>'],
    ["redondeado", "Rectángulo redondeado", "Arrastra para dibujar (Mayús: cuadrado).", "D", '<rect x="3" y="5" width="14" height="10" rx="4" fill="none" stroke="#000" stroke-width="2"/>']
  ];
  const datoHerramienta = id => HERRAMIENTAS.find(h => h[0] === id);
  const A_MANO = ["lapiz", "pincel", "aerografo", "borrador"];  // a mano alzada: con grosor y espejo
  const FORMAS = ["linea", "rectangulo", "elipse", "redondeado"];
  const GROSORES = [1, 3, 6, 10, 16];
  // La paleta de 28 colores de Paint
  const COLORES = [["#000000", "negro"], ["#808080", "gris"], ["#800000", "granate"], ["#808000", "oliva"], ["#008000", "verde"], ["#008080", "verde azulado"],
    ["#000080", "azul marino"], ["#800080", "morado"], ["#808040", "caqui"], ["#004040", "verde petróleo"], ["#0080ff", "azul cielo"], ["#004080", "azul acero"],
    ["#8000ff", "violeta"], ["#804000", "café"], ["#ffffff", "blanco"], ["#c0c0c0", "gris claro"], ["#ff0000", "rojo"], ["#ffff00", "amarillo"],
    ["#00ff00", "verde limón"], ["#00ffff", "cian"], ["#0000ff", "azul"], ["#ff00ff", "fucsia"], ["#ffff80", "amarillo pálido"], ["#00ff80", "verde menta"],
    ["#80ffff", "celeste"], ["#8080ff", "lavanda"], ["#ff0080", "rosado"], ["#ff8040", "naranjo"]];
  // Diez sellos originales (18.8), en una grilla de 100 × 100: «relleno» va con la regla evenodd (los huecos son
  // subtrazados), «trazos» son líneas con su grosor y «texto», una palabra en Basura Pixel. Se estampan del color puesto.
  const circulo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const puntas = (n, ext, int, giro) => Array.from({ length: n * 2 }, (_, k) => {
    const a = giro + k * Math.PI / n, r = k % 2 ? int : ext;
    return (k ? "L" : "M") + (50 + Math.cos(a) * r).toFixed(1) + " " + (50 + Math.sin(a) * r).toFixed(1);
  }).join(" ") + "Z";
  const SELLOS = [
    { nombre: "Ratita", relleno: "M14 64C12 46 30 34 50 36C58 30 70 30 76 38C84 40 92 48 96 58C92 62 86 64 80 64C78 68 72 70 66 70L66 78L60 78L59 70L40 70L40 78L34 78L33 69C24 68 16 68 14 64Z" + circulo(70, 34, 8) + circulo(84, 50, 2.6),
      trazos: [["M16 62C2 60 0 82 14 86C26 90 32 80 24 76", 5]] },
    { nombre: "Sello BM", relleno: circulo(50, 50, 47) + circulo(50, 50, 39) + circulo(50, 50, 35) + circulo(50, 50, 33), texto: { t: "BM", tamano: 38, y: 54 } },
    { nombre: "Destello", relleno: "M50 2C54 38 62 46 98 50C62 54 54 62 50 98C46 62 38 54 2 50C38 46 46 38 50 2Z" },
    { nombre: "Explosión", relleno: puntas(12, 49, 30, .2) + puntas(12, 26, 14, .5) },
    { nombre: "Rayo", relleno: "M60 2L16 58L44 58L34 98L84 38L56 38L68 2Z" },
    { nombre: "Ojo", relleno: "M2 50C22 16 78 16 98 50C78 84 22 84 2 50Z" + circulo(50, 50, 20) + circulo(50, 50, 11) + circulo(45, 45, 3.5) },
    { nombre: "Calavera", relleno: "M50 6C26 6 12 22 12 44C12 57 19 65 27 69L27 88L73 88L73 69C81 65 88 57 88 44C88 22 74 6 50 6Z" + circulo(34, 46, 10) + circulo(66, 46, 10) + "M50 56L43 68L57 68Z M38 76h4v12h-4Z M48 76h4v12h-4Z M58 76h4v12h-4Z" },
    { nombre: "Corazón", relleno: "M50 92C20 70 4 52 4 33C4 16 16 6 30 6C40 6 47 12 50 21C53 12 60 6 70 6C84 6 96 16 96 33C96 52 80 70 50 92Z M28 22C20 22 14 28 14 36C14 38 16 38 16 36C16 30 21 25 28 25C30 25 30 22 28 22Z" },
    { nombre: "Casete", relleno: "M10 18h80a8 8 0 0 1 8 8v52a8 8 0 0 1 -8 8h-80a8 8 0 0 1 -8 -8v-52a8 8 0 0 1 8 -8Z M22 30h56v24h-56Z" + circulo(36, 42, 8) + circulo(64, 42, 8) + circulo(36, 42, 3.5) + circulo(64, 42, 3.5) + "M26 86L32 70L68 70L74 86Z" + circulo(9, 25, 2.5) + circulo(91, 25, 2.5) },
    { nombre: "Chorreo", relleno: "M6 30C6 14 20 6 50 6C80 6 94 14 94 30C94 40 89 45 85 47L85 72C85 79 75 79 75 72L75 52C71 54 68 54 66 52L66 88C66 96 54 96 54 88L54 54C50 56 47 56 45 54L45 66C45 73 35 73 35 66L35 52C30 52 27 51 25 49L25 78C25 85 15 85 15 78L15 45C9 42 6 37 6 30Z" + circulo(70, 22, 5) }
  ];
  for (const s of SELLOS) { s.camino = new Path2D(s.relleno); s.lineas = (s.trazos || []).map(([d, g]) => [new Path2D(d), g]); }
  const TAMANOS_SELLO = [["Chico", 48], ["Mediano", 96], ["Grande", 160]];
  const TAMANOS_LETRA = [16, 24, 36, 56, 80];
  // Letras para la herramienta Texto: las del colectivo (Tipografías) y una de lectura. Las que no tienen minúsculas
  // escriben en mayúsculas. Se cargan la primera vez que se elige Texto.
  const LETRAS = [{ nombre: "Basura Pixel", familia: '"Basura Pixel"', mayusculas: false }];
  let letrasCargadas = false;
  function cargarLetras() {
    if (letrasCargadas) return;
    letrasCargadas = true;
    window.datosListos?.then(({ editorial }) => {
      for (const tipo of editorial?.tipografias || []) {
        if (tipo.nombre === "Basura Pixel" || !tipo.web) continue;  // esa ya está en el sitio
        const familia = "Paint " + tipo.nombre;
        new FontFace(familia, `url("${new URL(ruta(tipo.web), document.baseURI).href}")`).load().then(f => document.fonts.add(f)).catch(() => {});
        LETRAS.push({ nombre: tipo.nombre, familia: `"${familia}"`, mayusculas: /[a-z]/.test(tipo.faltan || "") });
      }
      LETRAS.push({ nombre: "Roboto (de lectura)", familia: "Roboto", mayusculas: false });
      pintarLetras();
    }).catch(() => {});
  }

  let herramienta = "mano", color = "#000000", nombreColor = "negro", grosor = 3, lleno = false, espejo = false;
  let letra = 0, tamanoLetra = 36, sello = 0, tamanoSello = 96;

  // ---- 3. Dibujo en capas ----
  const caja = nodo("div", "paint-capas");
  caja.setAttribute("role", "application");
  caja.setAttribute("aria-roledescription", "lienzo de dibujo");
  caja.setAttribute("aria-label", "Lienzo. Flechas: mover la mira (con Mayús, más rápido). Espacio: bajar o subir el lápiz, o marcar las puntas de una forma. Enter: usar la herramienta donde está la mira. Escape: volver a usar la página.");
  const vista = document.createElement("canvas");  // la forma mientras se arrastra, encima de todas las capas
  vista.className = "paint-vista";
  const mira = nodo("span", "paint-mira");  // dónde dibuja el teclado
  mira.setAttribute("aria-hidden", "true");
  caja.append(vista, mira);
  lienzo.append(caja);
  const cinta = nodo("p", "paint-cinta");  // 18.8: avisa que la página no responde mientras se dibuja
  cinta.setAttribute("aria-hidden", "true");
  lienzo.append(cinta);
  let W = 0, H = 0, capas = [], activa = 0, contador = 0, dibujado = false;
  const punta = { x: 0, y: 0 };  // la mira del teclado
  const MAX_CAPAS = 8, MAX_PASOS = 10;
  let pasos = [], rehechos = [];  // cada paso: las capas que cambió, con cómo estaban antes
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
    for (const lista of [pasos, rehechos]) for (let k = lista.length - 1; k >= 0; k--) {
      lista[k] = lista[k].filter(c => capas.includes(c.capa));
      if (!lista[k].length) lista.splice(k, 1);
    }
    activa = Math.min(activa, capas.length - 1);
    pintarLista();
  }
  // Un dibujo nuevo: una sola capa vacía, sin pasos para deshacer (al cambiar de sección)
  function nuevoDibujo() {
    for (const k of capas) k.lienzo.remove();
    capas = []; activa = 0; contador = 0; pasos = []; rehechos = []; dibujado = false;
    vista.getContext("2d").clearRect(0, 0, W, H);
    if (W && H) nuevaCapa();
  }
  const limpiar = k => ctxDe(k.lienzo).clearRect(0, 0, W, H);
  // shortcut: cada paso guarda las capas que cambió enteras (unos 4 MB por capa en una pantalla grande; el peor caso,
  // 10 «Limpiar» seguidos con 8 capas, ronda los 300 MB). Si pesa, guardar solo el rectángulo que cambió.
  const foto = k => ({ capa: k, datos: ctxDe(k.lienzo).getImageData(0, 0, W, H) });
  function guardarPaso(cuales = [capa()]) {
    pasos.push(cuales.map(foto));
    if (pasos.length > MAX_PASOS) pasos.shift();
    rehechos = [];
    dibujado = true;
  }
  function volver(desde, hacia, siVacio, dicho) {
    const paso = desde.pop();
    if (!paso) return avisar(siVacio);
    hacia.push(paso.map(c => foto(c.capa)));
    for (const { capa: k, datos } of paso) if (datos.width === W && datos.height === H) ctxDe(k.lienzo).putImageData(datos, 0, 0);
    decir(dicho);
  }
  const deshacer = () => volver(pasos, rehechos, "No hay nada que deshacer.", "Deshecho.");
  const rehacer = () => volver(rehechos, pasos, "No hay nada que rehacer.", "Rehecho.");
  function limpiarTodo() {
    guardarPaso(capas);
    capas.forEach(limpiar);
    decir("Lienzo limpio. Se puede deshacer.");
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
    moverMira(punta.x, punta.y);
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
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = grosor;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    if (tipo === "linea") { ctx.moveTo(x0 + .5, y0 + .5); ctx.lineTo(x0 + w + .5, y0 + h + .5); }
    else if (tipo === "rectangulo") ctx.rect(x0 + .5, y0 + .5, w, h);
    else if (tipo === "elipse") ctx.ellipse(x0 + w / 2, y0 + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
    else ctx.roundRect(Math.min(x0, x0 + w) + .5, Math.min(y0, y0 + h) + .5, Math.abs(w), Math.abs(h), Math.min(16, Math.abs(w) / 3, Math.abs(h) / 3));
    if (lleno && tipo !== "linea") ctx.fill(); else ctx.stroke();  // 18.8: formas rellenas
  }
  function estampar(ctx, cx, cy, espejado) {
    const s = SELLOS[sello], k = tamanoSello / 100;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(espejado ? -k : k, k);
    ctx.translate(-50, -50);
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.fill(s.camino, "evenodd");
    for (const [camino, g] of s.lineas) { ctx.lineWidth = g; ctx.lineCap = ctx.lineJoin = "round"; ctx.stroke(camino); }
    if (s.texto) {
      ctx.font = s.texto.tamano + 'px "Basura Pixel", monospace';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(s.texto.t, 50, s.texto.y);
    }
    ctx.restore();
  }
  const espejoX = x => W - 1 - x;
  function escribir(x, y, alTerminar) {
    const l = LETRAS[letra] || LETRAS[0];
    const campo = Object.assign(nodo("input", "paint-texto"), { type: "text", maxLength: 80, spellcheck: false });
    campo.setAttribute("aria-label", "Texto para dibujar en el lienzo, en " + l.nombre + ". Enter lo pone, Escape lo descarta.");
    Object.assign(campo.style, { left: x + "px", top: y + "px", color, fontSize: tamanoLetra + "px", fontFamily: l.familia, textTransform: l.mayusculas ? "uppercase" : "none" });
    caja.append(campo);
    campo.focus();
    let listo = false;
    const terminar = guardarlo => {
      if (listo) return;
      listo = true;
      const texto = l.mayusculas ? campo.value.toUpperCase() : campo.value;
      campo.remove();
      if (guardarlo && texto.trim()) {
        guardarPaso();
        const fuente = tamanoLetra + "px " + l.familia + ", sans-serif";
        const k = capa();
        const pintar = () => {
          const ctx = ctxDe(k.lienzo);
          ctx.fillStyle = color;
          ctx.font = fuente;
          ctx.textBaseline = "top";
          ctx.fillText(texto, x + 3, y + 3);
          decir("Texto puesto.");
        };
        (document.fonts ? document.fonts.load(fuente).catch(() => {}) : Promise.resolve()).then(pintar);
      }
      alTerminar?.();
    };
    campo.addEventListener("keydown", e => { if (e.key === "Enter") terminar(true); if (e.key === "Escape") { e.stopPropagation(); terminar(false); } });
    campo.addEventListener("blur", () => terminar(true));
  }
  function rociar(x, y) {
    const ctx = ctxDe(capa().lienzo), radio = grosor * 2 + 6;
    ctx.fillStyle = color;
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * radio, px = Math.round(x + Math.cos(a) * d), py = Math.round(y + Math.sin(a) * d);
      ctx.fillRect(px, py, 1, 1);
      if (espejo) ctx.fillRect(espejoX(px), py, 1, 1);
    }
  }
  // Un tramo a mano alzada, de (x0, y0) a (x1, y1), y su reflejo si el espejo está puesto
  function tramo(x0, y0, x1, y1) {
    const ctx = ctxDe(capa().lienzo);
    const uno = (a, b, c, d) => {
      if (herramienta === "lapiz" || herramienta === "borrador") {
        ctx.globalCompositeOperation = herramienta === "borrador" ? "destination-out" : "source-over";
        ctx.fillStyle = color;
        pixeles(ctx, a, b, c, d, herramienta === "borrador" ? grosor * 2 + 6 : grosor);
        ctx.globalCompositeOperation = "source-over";
      } else if (herramienta === "pincel") {
        ctx.strokeStyle = color;
        ctx.lineWidth = grosor * 2 + 1;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
      }
    };
    uno(x0, y0, x1, y1);
    if (espejo) uno(espejoX(x0), y0, espejoX(x1), y1);
  }
  // Lo que hace un toque (o Enter) en un punto, con las herramientas de un solo punto
  function enPunto(x, y, alTerminar) {
    if (!capa().visible) { capa().visible = true; capa().lienzo.hidden = false; pintarLista(); }
    if (herramienta === "gotero") {
      const [r, g, b, a] = ctxDe(capa().lienzo).getImageData(x, y, 1, 1).data;
      if (!a) return avisar("Aquí no hay pintura en la capa elegida.");
      const hex = "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
      elegirColor(hex, COLORES.find(c => c[0] === hex)?.[1] || "tomado (" + hex + ")");
      return;
    }
    if (herramienta === "balde") { guardarPaso(); rellenar(x, y); decir("Rellenado."); return; }
    if (herramienta === "texto") { escribir(x, y, alTerminar); return; }
    if (herramienta === "sellos") {
      guardarPaso();
      const ctx = ctxDe(capa().lienzo);
      estampar(ctx, x, y, false);
      if (espejo) estampar(ctx, espejoX(x), y, true);
      window.sonidoEfecto?.("grapa", { volumen: .16 });  // la corchetera de las fichas, a volumen de clic
      decir("Sello «" + SELLOS[sello].nombre + "» puesto.");
    }
  }

  // Mouse, lápiz o dedo
  let trazo = null, rocio = 0;
  const punto = e => { const r = caja.getBoundingClientRect(); return [Math.floor(e.clientX - r.left), Math.floor(e.clientY - r.top)]; };
  caja.addEventListener("pointerdown", e => {
    if (herramienta === "mano" || e.button > 0 || e.target !== vista) return;  // el campo de texto recibe sus propios clics
    e.preventDefault();
    caja.focus({ preventScroll: true });  // las teclas de las herramientas siguen funcionando
    const [x, y] = punto(e);
    moverMira(x, y);
    if (["gotero", "balde", "texto", "sellos"].includes(herramienta)) { enPunto(x, y); return; }
    if (!capa().visible) { capa().visible = true; capa().lienzo.hidden = false; pintarLista(); }
    guardarPaso();
    trazo = { x0: x, y0: y, x, y };
    caja.setPointerCapture(e.pointerId);
    if (herramienta === "aerografo") {
      rociar(x, y);
      rocio = setInterval(() => trazo && rociar(trazo.x, trazo.y), 30);
    } else seguirTrazo(x, y, e.shiftKey);
  });
  function seguirTrazo(x, y, shift) {
    if (A_MANO.includes(herramienta)) {
      if (herramienta !== "aerografo") tramo(trazo.x, trazo.y, x, y);
    } else {
      const v = vista.getContext("2d");
      v.clearRect(0, 0, W, H);
      forma(v, herramienta, trazo.x0, trazo.y0, x, y, shift);
    }
    trazo.x = x; trazo.y = y;
  }
  caja.addEventListener("pointermove", e => {
    const [x, y] = punto(e);
    mostrarEstado(x, y);
    if (trazo && !trazo.teclado) seguirTrazo(x, y, e.shiftKey);
  });
  function terminarTrazo(x, y, shift) {
    clearInterval(rocio);
    if (FORMAS.includes(herramienta)) {
      vista.getContext("2d").clearRect(0, 0, W, H);
      forma(ctxDe(capa().lienzo), herramienta, trazo.x0, trazo.y0, x, y, shift);
    }
    trazo = null;
  }
  const soltar = e => {
    if (!trazo || trazo.teclado) return;
    const [x, y] = punto(e);
    terminarTrazo(x, y, e.shiftKey);
  };
  caja.addEventListener("pointerup", soltar);
  caja.addEventListener("pointercancel", soltar);
  caja.addEventListener("pointerleave", () => mostrarEstado());

  // 18.8: con el teclado. La mira empieza al centro; las flechas la mueven (Mayús: de a 20 px).
  function moverMira(x, y) {
    punta.x = Math.max(0, Math.min(W - 1, Math.round(x || 0)));
    punta.y = Math.max(0, Math.min(H - 1, Math.round(y || 0)));
    mira.style.translate = punta.x + "px " + punta.y + "px";
  }
  caja.addEventListener("focus", () => { if (!punta.x && !punta.y) moverMira(W / 2, H / 2); });
  caja.addEventListener("keydown", e => {
    if (herramienta === "mano" || e.target !== caja || e.ctrlKey || e.metaKey || e.altKey) return;
    const paso = e.shiftKey ? 20 : 4;
    const flecha = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (flecha) {
      e.preventDefault();
      moverMira(punta.x + flecha[0], punta.y + flecha[1]);
      mostrarEstado(punta.x, punta.y);
      if (trazo) {
        if (herramienta === "aerografo") rociar(punta.x, punta.y);
        seguirTrazo(punta.x, punta.y, false);
      }
      return;
    }
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (["gotero", "balde", "texto", "sellos"].includes(herramienta)) { enPunto(punta.x, punta.y, () => caja.focus({ preventScroll: true })); return; }
    if (!trazo) {  // baja el lápiz (o marca la primera punta de la forma)
      if (!capa().visible) { capa().visible = true; capa().lienzo.hidden = false; pintarLista(); }
      guardarPaso();
      trazo = { x0: punta.x, y0: punta.y, x: punta.x, y: punta.y, teclado: true };
      if (herramienta === "aerografo") rociar(punta.x, punta.y);
      else seguirTrazo(punta.x, punta.y, false);
      decir(FORMAS.includes(herramienta) ? "Primera punta marcada. Mueve la mira y aprieta Espacio otra vez." : "Lápiz abajo: las flechas dibujan.");
    } else {
      terminarTrazo(punta.x, punta.y, false);
      decir(FORMAS.includes(herramienta) ? "Forma dibujada." : "Lápiz arriba.");
    }
  });

  // ---- 4. La barra: herramientas, opciones, colores y acciones ----
  const barra = document.getElementById("paint-herramientas");
  barra.setAttribute("role", "group");
  barra.setAttribute("aria-label", "Herramientas de dibujo");
  const boton = (clase, texto = "") => Object.assign(nodo("button", clase, texto), { type: "button" });
  // Una parada de Tab por grupo: las flechas se mueven entre sus botones (18.8; antes eran 43 paradas)
  function grupo(clase, nombre, columnas = 0) {
    const g = nodo("div", clase);
    g.setAttribute("role", "toolbar");
    g.setAttribute("aria-label", nombre);
    g.addEventListener("keydown", e => {
      const lista = [...g.querySelectorAll("button")].filter(b => !b.closest("[hidden]"));
      const i = lista.indexOf(document.activeElement);
      const salto = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columnas || 1, ArrowUp: -(columnas || 1), Home: -i, End: lista.length - 1 - i }[e.key];
      if (i < 0 || salto === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      lista[Math.max(0, Math.min(lista.length - 1, i + salto))].focus();
    });
    g.addEventListener("focusin", e => { if (e.target.matches("button")) for (const b of g.querySelectorAll("button")) b.tabIndex = b === e.target ? 0 : -1; });
    return g;
  }
  // el que está elegido es la parada de Tab de su grupo
  const paradaEn = (botones, elegido) => botones.forEach(b => { b.tabIndex = b === elegido ? 0 : -1; });

  const usar = boton("paint-usar");  // abajo a la izquierda, donde antes estaba «Mostrar capas»
  usar.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${HERRAMIENTAS[0][4]}</svg><span>Usar la página</span>`;
  usar.title = "Usar la página (Escape)";
  usar.setAttribute("aria-keyshortcuts", "Escape");
  usar.addEventListener("click", () => elegirHerramienta("mano"));
  paint.insertBefore(usar, abajo);  // en el orden de Tab, antes que las herramientas (como se ve: a su izquierda)

  const grupoHerramientas = grupo("paint-caja-herramientas", "Herramientas", 6);
  const botonesHerramienta = HERRAMIENTAS.slice(1).map(([id, nombre, , tecla, icono]) => {
    const b = boton("paint-herramienta");
    b.title = nombre + " (" + tecla + ")";
    b.setAttribute("aria-label", nombre);
    b.setAttribute("aria-keyshortcuts", tecla);
    b.dataset.herramienta = id;
    b.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${icono}</svg>`;
    b.addEventListener("click", () => elegirHerramienta(id));
    grupoHerramientas.append(b);
    return b;
  });

  // Opciones de la herramienta, como la cajita bajo las herramientas del Paint de verdad: cada control dice para cuáles va
  const opciones = nodo("div", "paint-opciones");
  opciones.setAttribute("role", "group");
  opciones.setAttribute("aria-label", "Opciones de la herramienta");
  const paraHerramientas = (el, lista) => { el.dataset.para = lista.join(" "); return el; };
  const grupoGrosor = paraHerramientas(grupo("paint-grosores", "Grosor"), [...A_MANO, ...FORMAS]);
  const botonesGrosor = GROSORES.map(t => {
    const b = boton("paint-grosor");
    b.setAttribute("aria-label", "Grosor " + t);
    b.title = "Grosor " + t + " ([ y ] lo cambian)";
    b.append(Object.assign(nodo("i"), { style: `width:${Math.min(t + 2, 16)}px;height:${Math.min(t + 2, 16)}px` }));
    b.addEventListener("click", () => elegirGrosor(t));
    grupoGrosor.append(b);
    return b;
  });
  const grupoRelleno = paraHerramientas(grupo("paint-relleno", "Borde o relleno"), FORMAS.slice(1));
  const botonesRelleno = [[false, "Solo borde", '<rect x="3" y="5" width="14" height="10" fill="none" stroke="currentColor" stroke-width="2"/>'],
    [true, "Rellena", '<rect x="3" y="5" width="14" height="10" fill="currentColor"/>']].map(([valor, nombre, icono]) => {
    const b = boton("paint-opcion");
    b.innerHTML = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">${icono}</svg><span>${nombre}</span>`;
    b.addEventListener("click", () => { lleno = valor; pintarBotones(); decir(nombre + "."); });
    grupoRelleno.append(b);
    return b;
  });
  const botonEspejo = paraHerramientas(boton("paint-opcion paint-espejo"), [...A_MANO, "sellos"]);
  botonEspejo.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2v16" stroke="currentColor" stroke-dasharray="2 2"/><path d="M8 5L3 10l5 5z" fill="currentColor"/><path d="M12 5l5 5-5 5z" fill="none" stroke="currentColor"/></svg>';
  botonEspejo.title = "Espejo (M): lo que dibujas a un lado se repite al otro";
  botonEspejo.setAttribute("aria-label", "Espejo");  // con ícono solo: no cabía al lado de los sellos (la cinta dice si está puesto)
  botonEspejo.setAttribute("aria-keyshortcuts", "M");
  botonEspejo.addEventListener("click", () => elegirEspejo(!espejo));
  // Texto: letra y tamaño
  const filaLetra = paraHerramientas(nodo("div", "paint-letra"), ["texto"]);
  const etiqueta = (texto, control) => { const l = nodo("label", "paint-etiqueta"); l.append(nodo("span", "", texto), control); return l; };
  const selectorLetra = nodo("select");
  selectorLetra.addEventListener("change", () => { letra = Number(selectorLetra.value); decir("Letra " + LETRAS[letra].nombre + "."); });
  const selectorTamano = nodo("select");
  for (const t of TAMANOS_LETRA) selectorTamano.append(new Option(t + " px", t, t === tamanoLetra, t === tamanoLetra));
  selectorTamano.addEventListener("change", () => { tamanoLetra = Number(selectorTamano.value); });
  filaLetra.append(etiqueta("Letra", selectorLetra), etiqueta("Tamaño", selectorTamano));
  function pintarLetras() {
    selectorLetra.replaceChildren(...LETRAS.map((l, i) => new Option(l.nombre, i, i === letra, i === letra)));
  }
  pintarLetras();
  // Sellos: cuál y de qué tamaño
  const filaSellos = paraHerramientas(nodo("div", "paint-fila-sellos"), ["sellos"]);
  const grupoSellos = grupo("paint-sellos", "Sellos", 5);
  const botonesSello = SELLOS.map((s, i) => {
    const b = boton("paint-sello");
    b.setAttribute("aria-label", "Sello " + s.nombre);
    b.title = s.nombre;
    b.innerHTML = `<svg viewBox="0 0 100 100" width="20" height="20" aria-hidden="true"><path d="${s.relleno}" fill="currentColor" fill-rule="evenodd"/>`
      + (s.trazos || []).map(([d, g]) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round"/>`).join("")
      + (s.texto ? `<text x="50" y="${s.texto.y + 13}" font-size="${s.texto.tamano}" text-anchor="middle" font-family="Basura Pixel, monospace" fill="currentColor">${s.texto.t}</text>` : "") + "</svg>";
    b.addEventListener("click", () => { sello = i; pintarBotones(); decir("Sello " + s.nombre + "."); });
    grupoSellos.append(b);
    return b;
  });
  const grupoTamanoSello = grupo("paint-tamanos-sello", "Tamaño del sello");
  const botonesTamanoSello = TAMANOS_SELLO.map(([nombre, lado], i) => {
    const b = boton("paint-opcion paint-tamano-sello");
    b.setAttribute("aria-label", "Sello " + nombre.toLowerCase());
    b.title = nombre;
    b.append(Object.assign(nodo("i"), { style: `width:${6 + i * 4}px;height:${6 + i * 4}px` }));  // tres cuadritos que crecen
    b.addEventListener("click", () => { tamanoSello = lado; pintarBotones(); decir("Sello " + nombre.toLowerCase() + "."); });
    grupoTamanoSello.append(b);
    return b;
  });
  filaSellos.append(grupoSellos, grupoTamanoSello);
  const pista = paraHerramientas(nodo("p", "paint-pista"), ["mano", "balde", "gotero"]);
  opciones.append(grupoGrosor, grupoRelleno, botonEspejo, filaLetra, filaSellos, pista);

  // Colores: el puesto (con su nombre), la paleta y uno libre
  const grupoColor = nodo("div", "paint-colores");
  const muestra = nodo("span", "paint-color-actual");
  muestra.setAttribute("aria-hidden", "true");
  const nombreMuestra = nodo("span", "paint-color-nombre");
  const puesto = nodo("div", "paint-color-puesto");
  puesto.append(muestra, nombreMuestra);
  const grupoPaleta = grupo("paint-paleta", "Colores", 14);
  const botonesColor = COLORES.map(([hex, nombre]) => {
    const b = boton("paint-color");
    b.title = nombre;
    b.style.background = hex;
    b.setAttribute("aria-label", "Color " + nombre);
    b.addEventListener("click", () => elegirColor(hex, nombre));
    grupoPaleta.append(b);
    return b;
  });
  const libre = Object.assign(nodo("input", "paint-color-libre"), { type: "color", value: "#ff372f" });
  libre.title = "Otro color";
  libre.setAttribute("aria-label", "Otro color, el que quieras");
  libre.addEventListener("input", () => elegirColor(libre.value, "a elección (" + libre.value + ")"));
  grupoColor.append(puesto, grupoPaleta, libre);

  // Acciones: lo que antes estaba escondido en «Mostrar capas», y lo nuevo
  const grupoAcciones = grupo("paint-acciones", "Acciones");
  const accion = (texto, titulo, hacer, clase = "") => {
    const b = boton("paint-accion " + clase, texto);
    b.title = titulo;
    if (texto.length <= 2) b.setAttribute("aria-label", titulo);
    b.addEventListener("click", hacer);
    grupoAcciones.append(b);
    return b;
  };
  accion("↶", "Deshacer (Ctrl+Z)", deshacer, "solo-icono").setAttribute("aria-keyshortcuts", "Control+Z");
  accion("↷", "Rehacer (Ctrl+Y)", rehacer, "solo-icono").setAttribute("aria-keyshortcuts", "Control+Y");
  accion("Limpiar", "Limpiar todo el dibujo (se puede deshacer)", limpiarTodo);
  accion("Fotocopiar", "Fotocopiar la capa elegida: blanco y negro, con grano", fotocopiar);
  const botonCapas = accion("Capas", "Capas: elegir, ocultar, sumar y borrar", () => abrirCapas());
  botonCapas.setAttribute("aria-expanded", "false");
  accion("Guardar PNG", "Bajar el dibujo como imagen PNG", guardarPNG);
  accion("Al fanzine", "Poner el dibujo en la primera página libre de Haz tu fanzine", alFanzine);
  accion("?", "Atajos de teclado y cómo dibujar sin mouse", () => abrirAtajos(), "solo-icono");
  barra.append(grupoHerramientas, opciones, grupoColor, grupoAcciones);

  function elegirHerramienta(id, { callado = false } = {}) {
    if (trazo) terminarTrazo(punta.x, punta.y, false);
    herramienta = id;
    paint.dataset.herramienta = id;
    caja.querySelector(".paint-texto")?.blur();
    const dibuja = id !== "mano";
    caja.tabIndex = dibuja ? 0 : -1;
    if (dibuja) caja.removeAttribute("aria-hidden"); else caja.setAttribute("aria-hidden", "true");
    if (id === "texto") cargarLetras();
    pintarBotones();
    mostrarEstado();
    const [, nombre, ayuda] = datoHerramienta(id);
    if (!callado) decir(dibuja ? nombre + " elegido. " + ayuda : "Usar la página: los botones y enlaces funcionan.");
    if (!dibuja && caja.contains(document.activeElement)) usar.focus({ preventScroll: true });
  }
  function elegirColor(hex, nombre) {
    color = hex;
    nombreColor = nombre;
    pintarBotones();
    decir("Color " + nombre + ".");
  }
  function elegirGrosor(t) {
    grosor = t;
    pintarBotones();
    decir("Grosor " + t + ".");
  }
  function elegirEspejo(si) {
    espejo = si;
    pintarBotones();
    decir(si ? "Espejo puesto: lo que dibujes se repite al otro lado." : "Espejo sacado.");
  }
  function pintarBotones() {
    usar.setAttribute("aria-pressed", String(herramienta === "mano"));
    botonesHerramienta.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.herramienta === herramienta)));
    paradaEn(botonesHerramienta, botonesHerramienta.find(b => b.dataset.herramienta === herramienta) || botonesHerramienta[0]);
    botonesGrosor.forEach((b, i) => b.setAttribute("aria-pressed", String(GROSORES[i] === grosor)));
    paradaEn(botonesGrosor, botonesGrosor[GROSORES.indexOf(grosor)]);
    botonesRelleno.forEach((b, i) => b.setAttribute("aria-pressed", String(Boolean(i) === lleno)));
    paradaEn(botonesRelleno, botonesRelleno[lleno ? 1 : 0]);
    botonEspejo.setAttribute("aria-pressed", String(espejo));
    botonesSello.forEach((b, i) => b.setAttribute("aria-pressed", String(i === sello)));
    paradaEn(botonesSello, botonesSello[sello]);
    botonesTamanoSello.forEach((b, i) => b.setAttribute("aria-pressed", String(TAMANOS_SELLO[i][1] === tamanoSello)));
    paradaEn(botonesTamanoSello, botonesTamanoSello[TAMANOS_SELLO.findIndex(t => t[1] === tamanoSello)]);
    const iColor = COLORES.findIndex(c => c[0] === color);
    botonesColor.forEach((b, i) => b.setAttribute("aria-pressed", String(i === iColor)));
    paradaEn(botonesColor, botonesColor[Math.max(0, iColor)]);
    paradaEn([...grupoAcciones.querySelectorAll("button")], grupoAcciones.querySelector("button[tabindex='0']") || grupoAcciones.querySelector("button"));
    muestra.style.background = color;
    nombreMuestra.textContent = nombreColor;
    for (const el of opciones.children) el.hidden = !el.dataset.para.split(" ").includes(herramienta);
    pista.textContent = herramienta === "mano" ? "Elige una herramienta para dibujar encima." : herramienta === "balde" ? "Haz clic en una zona cerrada." : "Haz clic en algo que hayas dibujado.";
    const reflejo = espejo && (A_MANO.includes(herramienta) || herramienta === "sellos");
    caja.dataset.espejo = String(reflejo);
    cinta.textContent = "Modo dibujo · " + datoHerramienta(herramienta)[1] + (reflejo ? " · espejo" : "") + " · Esc: usar la página";
  }
  let avisoHasta = 0;
  function avisar(texto) { avisoHasta = Date.now() + 2500; estado.dataset.aviso = texto; mostrarEstado(); decir(texto); }
  function mostrarEstado(x, y) {
    const [, nombre, ayuda, tecla] = datoHerramienta(herramienta);
    const texto = Date.now() < avisoHasta ? estado.dataset.aviso : nombre + " (" + (tecla === "Escape" ? "Esc" : tecla) + "): " + ayuda;
    estado.replaceChildren(nodo("span", "", texto), nodo("span", "", x === undefined ? "" : x + ", " + y + " px"), nodo("span", "", W + " × " + H + " px"));
  }
  // Las teclas: Escape y deshacer/rehacer siempre en el Paint (fuera de los campos de texto); las letras, solo con el foco
  // en el marco del Paint, para que no se crucen con nada más (WCAG 2.1.4)
  const TECLAS = Object.fromEntries(HERRAMIENTAS.slice(1).map(h => [h[3].toLowerCase(), h[0]]));
  addEventListener("keydown", e => {
    if (!enPaint() || e.target.closest?.("input, textarea, select")) return;
    if (e.key === "Escape" && herramienta !== "mano" && !document.querySelector("dialog[open]")) {
      if (trazo) { terminarTrazo(punta.x, punta.y, false); deshacer(); decir("Cancelado."); return; }
      elegirHerramienta("mano");
      return;
    }
    const tecla = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (tecla === "z" && !e.shiftKey) { e.preventDefault(); deshacer(); }
      else if (tecla === "y" || (tecla === "z" && e.shiftKey)) { e.preventDefault(); rehacer(); }
      return;
    }
    if (e.altKey || !e.target.closest?.(".paint-abajo, .paint-usar, .paint-capas, .paint-ventana-capas, .paint-ventana-atajos")) return;
    if (TECLAS[tecla]) { e.preventDefault(); elegirHerramienta(TECLAS[tecla]); }
    else if (tecla === "m") { e.preventDefault(); elegirEspejo(!espejo); }
    else if (e.key === "[" || e.key === "]") {
      e.preventDefault();
      elegirGrosor(GROSORES[Math.max(0, Math.min(GROSORES.length - 1, GROSORES.indexOf(grosor) + (e.key === "]" ? 1 : -1)))]);
    }
  });

  // ---- 5. Acciones: fotocopiar, guardar, al fanzine, capas y atajos ----
  // Fotocopiar: lo oscuro sale negro con grano y lo claro desaparece, como en la fotocopiadora (el amarillo no se copia)
  function fotocopiar() {
    const ctx = ctxDe(capa().lienzo), img = ctx.getImageData(0, 0, W, H), d = img.data;
    let hay = false;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      hay = true;
      const a = d[i + 3] / 255, luz = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * a + 255 * (1 - a) + (Math.random() - .5) * 110;
      if (luz < 150) { d[i] = d[i + 1] = d[i + 2] = 12; d[i + 3] = 255; } else d[i + 3] = 0;
    }
    if (!hay) return avisar("La capa elegida está vacía: no hay nada que fotocopiar.");
    guardarPaso();
    ctx.putImageData(img, 0, 0);
    if (!quieto()) { lienzo.classList.remove("escaneando"); void lienzo.offsetWidth; lienzo.classList.add("escaneando"); }
    window.sonidoEfecto?.("blip", { volumen: .1, velocidad: .6 });
    decir("Capa fotocopiada en blanco y negro. Se puede deshacer.");
  }
  function juntar(fondo) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    if (fondo) { ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H); }
    capas.forEach(k => k.visible && ctx.drawImage(k.lienzo, 0, 0));
    return c;
  }
  function guardarPNG() {
    juntar().toBlob(b => {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: "laucha-dibujo.png" });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      decir("Dibujo bajado como laucha-dibujo.png.");
    }, "image/png");
  }
  // 18.0: lo dibujado pasa a una página del fanzine (js/fanzine.js la pone en la primera libre), sobre papel blanco
  function alFanzine() {
    juntar("#fff").toBlob(b => {
      document.dispatchEvent(new CustomEvent("bm:al-fanzine", { detail: new File([b], "laucha-dibujo.png", { type: "image/png" }) }));
      decir("El dibujo pasó a la primera página libre de Haz tu fanzine.");
      if (enPaint()) { mostrar("haz-tu-fanzine"); history.replaceState(null, "", "#haz-tu-fanzine"); }
    }, "image/png");
  }
  // capas.exe: la lista para elegir, ocultar y borrar capas
  let ventanaCapas = null;
  const listaCapas = nodo("ul", "paint-lista-capas");
  const accionesCapas = nodo("div", "paint-acciones-capas");
  const accionCapa = (texto, hacer) => { const b = boton("boton-sistema", texto); b.addEventListener("click", hacer); accionesCapas.append(b); };
  accionCapa("+ Capa nueva", () => { nuevaCapa(); decir(capa().nombre + " nueva, elegida."); });
  accionCapa("Limpiar capa", () => { guardarPaso(); limpiar(capa()); decir(capa().nombre + " limpia."); });
  // 18.8: las ventanas del Paint abren dentro de la hoja (capas arriba a la derecha, atajos arriba a la izquierda):
  // no se tapan entre ellas ni tapan las herramientas; si no caben, su contenido se desplaza
  function enLaHoja(ventana, derecha) {
    const h = hoja.getBoundingClientRect(), p = paint.getBoundingClientRect();
    ventana.querySelector(".ventana-movil-cuerpo").style.maxHeight = Math.max(60, h.height - 16 - ventana.querySelector(".ventanita-barra").offsetHeight) + "px";
    const x = derecha ? h.right - p.left - ventana.offsetWidth - 8 : h.left - p.left + 8;
    Object.assign(ventana.style, { left: Math.round(Math.max(h.left - p.left, x)) + "px", top: Math.round(h.top - p.top + 8) + "px" });
  }
  function abrirCapas() {
    if (ventanaCapas?.isConnected) { ventanaCapas.restaurar(); return; }
    ventanaCapas = ventanaMovil({ titulo: "capas.exe", clase: "paint-ventana-capas", contenido: [listaCapas, accionesCapas], padre: paint,
      alCerrar: () => { botonCapas.setAttribute("aria-expanded", "false"); botonCapas.focus({ preventScroll: true }); } });
    botonCapas.setAttribute("aria-expanded", "true");
    pintarLista();
    enLaHoja(ventanaCapas, true);
    ventanaCapas.querySelector("input")?.focus({ preventScroll: true });
  }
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
      const borrar = boton("paint-capa-borrar", "✕");
      borrar.setAttribute("aria-label", (capas.length === 1 ? "Limpiar " : "Borrar ") + k.nombre);
      borrar.addEventListener("click", () => borrarCapa(i));
      fila.append(elegir, ver, nodo("span", "paint-capa-nombre", k.nombre), borrar);
      return fila;
    }).reverse());  // la de más arriba primero, como en los programas de dibujo
  }
  // atajos.txt
  let ventanaAtajos = null;
  function abrirAtajos() {
    if (ventanaAtajos?.isConnected) { ventanaAtajos.restaurar(); return; }
    const lista = nodo("dl", "paint-atajos");
    const fila = (tecla, que) => lista.append(nodo("dt", "", tecla), nodo("dd", "", que));
    fila("Esc", "Usar la página (y cancelar lo que se está dibujando)");
    for (const [, nombre, , tecla] of HERRAMIENTAS.slice(1)) fila(tecla, nombre);
    fila("[  ]", "Menos y más grosor");
    fila("M", "Espejo");
    fila("Ctrl+Z", "Deshacer");
    fila("Ctrl+Y", "Rehacer");
    const nota = nodo("p", "paint-atajos-nota", "Las letras funcionan con el foco en las herramientas o en el lienzo. Para dibujar sin mouse: elige una herramienta, llega al lienzo con Tab, mueve la mira con las flechas (con Mayús, más rápido) y aprieta Espacio para bajar o subir el lápiz, o para marcar las dos puntas de una forma. Enter pone el relleno, el texto, el sello o toma el color donde está la mira.");
    ventanaAtajos = ventanaMovil({ titulo: "atajos.txt", clase: "paint-ventana-atajos", contenido: [nota, lista], padre: paint,
      alCerrar: () => grupoAcciones.querySelector("button:last-child")?.focus({ preventScroll: true }) });
    enLaHoja(ventanaAtajos, false);
    ventanaAtajos.querySelector(".ventanita-cerrar")?.focus({ preventScroll: true });
  }

  elegirHerramienta("mano", { callado: true });
  addEventListener("hashchange", () => mostrar(location.hash.slice(1)));  // el buscador lleva a editorial#tipografias
  mostrar(location.hash.slice(1), false);
})();
