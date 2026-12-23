// Capa webcore (13.4): la estética del video «meow mix» (análisis en el proyecto, «estetica-meow-mix»),
// rehecha con código y material propios. Todo es adorno: nada tapa texto ni cambia lo que se puede hacer,
// y con «Movimiento: no» (o reducir movimiento del sistema) no se mueve ni parpadea nada.
//   1. Corte duro: al ir a otra página del sitio, la pantalla se llena de macrobloques en 4 pasos y la
//      nueva página los suelta (datamosh). Nunca más de 3 destellos por segundo.
//   2. Filtros SVG: fotocopia de 4 tintas, quemado con aberración y línea temblorosa (rotoscopia).
//   3. Chorreo: el logo de cada banner gotea (pixel sorting hacia abajo), y gotea más al pasar el mouse.
(() => {
  const quieto = () => movimientoReducido.matches;
  const raiz = document.documentElement;

  // ---- 2. Filtros (una sola vez por página) ----
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  // Fotocopia ácida: brillo → 4 tintas planas (cian, magenta, amarillo, blanco), sin negro, como la impresora
  // sin cartucho negro. Quemado: blancos reventados y el rojo y el azul corridos unos píxeles.
  // Tiembla: el contorno se desplaza con ruido que cambia de semilla 8 veces por segundo (line boil).
  svg.innerHTML = `
    <filter id="fotocopia" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values=".3 .59 .11 0 0  .3 .59 .11 0 0  .3 .59 .11 0 0  0 0 0 1 0"/>
      <feComponentTransfer>
        <feFuncR type="discrete" tableValues="0 1 1 1"/>
        <feFuncG type="discrete" tableValues=".9 .17 .9 1"/>
        <feFuncB type="discrete" tableValues="1 .84 0 1"/>
      </feComponentTransfer>
    </filter>
    <filter id="quemado" color-interpolation-filters="sRGB">
      <feComponentTransfer result="claro"><feFuncR type="linear" slope="1.6" intercept=".12"/><feFuncG type="linear" slope="1.6" intercept=".12"/><feFuncB type="linear" slope="1.6" intercept=".16"/></feComponentTransfer>
      <feOffset in="claro" dx="-5" result="izq"/><feOffset in="claro" dx="5" result="der"/>
      <feColorMatrix in="izq" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feColorMatrix in="claro" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="der" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>
      <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>
    </filter>
    <filter id="tiembla" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="1"/>
      <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`;
  document.body.append(svg);
  const ruido = svg.querySelector("#tiembla feTurbulence");
  // La semilla solo cambia mientras haya algo temblando a la vista (los logos de los banners)
  const temblando = new Set();
  const vista = "IntersectionObserver" in window ? new IntersectionObserver(entradas => entradas.forEach(e => {
    if (e.isIntersecting) temblando.add(e.target); else temblando.delete(e.target);
  })) : null;
  let semilla = 1;
  setInterval(() => {
    if (!temblando.size || quieto() || document.hidden) return;
    ruido.setAttribute("seed", String(semilla = semilla % 8 + 1));  // 8 dibujos que se repiten, como animación a mano
  }, 125);

  // ---- 3. Chorreo del logo de cada banner ----
  function chorrear(img) {
    const marco = img.parentElement;
    const lienzo = document.createElement("canvas");
    lienzo.className = "chorreo";
    lienzo.setAttribute("aria-hidden", "true");
    marco.append(lienzo);
    let fuente = null;
    const pintar = (largo = 1) => {
      const ancho = img.naturalWidth, alto = img.naturalHeight;
      if (!ancho) return;
      const escala = Math.min(1, 600 / ancho);  // basta con 600 px de ancho
      const w = Math.round(ancho * escala), h = Math.round(alto * escala), extra = Math.round(h * .6);
      if (!fuente) {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0, w, h);
        try { fuente = x.getImageData(0, 0, w, h).data; } catch { return; }
      }
      lienzo.width = w; lienzo.height = h + extra;
      const x = lienzo.getContext("2d");
      const salida = x.createImageData(w, h + extra), d = salida.data;
      for (let col = 0; col < w; col++) {
        // el último píxel opaco de la columna es de donde cae la gota
        let y = h - 1;
        while (y >= 0 && fuente[(y * w + col) * 4 + 3] < 128) y--;
        if (y < 0 || Math.random() > .22 * largo) continue;
        const o = (y * w + col) * 4;
        const caida = Math.round((Math.random() ** 3) * extra * largo + 3);
        for (let k = 1; k <= caida && y + k < h + extra; k++) {
          const p = ((y + k) * w + col) * 4;
          d[p] = fuente[o]; d[p + 1] = fuente[o + 1]; d[p + 2] = fuente[o + 2];
          d[p + 3] = 255 * (1 - k / (caida + 1)) ** .6;
        }
      }
      x.putImageData(salida, 0, 0);
    };
    // el lienzo calza encima del logo, mida lo que mida en cada pantalla
    const calzar = () => Object.assign(lienzo.style, { width: img.offsetWidth + "px", left: img.offsetLeft + "px", top: img.offsetTop + "px" });
    if ("ResizeObserver" in window) new ResizeObserver(calzar).observe(img);
    const listo = () => { pintar(); calzar(); };
    if (img.complete) listo(); else img.addEventListener("load", listo, { once: true });
    marco.addEventListener("pointerenter", () => { if (!quieto()) pintar(2.2); });
    marco.addEventListener("pointerleave", () => pintar());
  }
  // El filtro va en el título y no en la imagen: la animación de corte digital de la imagen pisa su «filter»
  document.querySelectorAll(".cab-seccion .titulo-marca img").forEach(img => {
    img.parentElement.classList.add("tiembla");
    vista?.observe(img.parentElement);
    chorrear(img);
  });
  // El afiche roto del 404 también tiembla (el collage del banner no: es grande y cuesta cuadros)
  document.querySelectorAll(".tarjeta-rota").forEach(e => { e.classList.add("tiembla"); vista?.observe(e); });

  // ---- 1. Corte duro entre páginas ----
  function bloques(lienzo) {
    // se leen en cada corte: el estilo puede haber cambiado desde que cargó la página
    const COLORES = ["--acido", "--rojo", "--magenta", "--cian", "--amarillo"].map(v => getComputedStyle(raiz).getPropertyValue(v).trim()).filter(Boolean);
    lienzo.width = 32; lienzo.height = 18;
    const x = lienzo.getContext("2d");
    // cada bloque: un color de la paleta, blanco, negro o gris de compresión
    const celdas = [];
    for (let y = 0; y < 18; y++) for (let k = 0; k < 32; k++) celdas.push([k, y, Math.random()]);
    celdas.sort((a, b) => a[2] - b[2]);
    return paso => {  // paso 0..1: cuántas celdas ya cayeron
      const hasta = Math.floor(celdas.length * paso);
      for (let i = 0; i < hasta; i++) {
        const [k, y, v] = celdas[i];
        x.fillStyle = v < .12 ? "#fff" : v < .2 ? "#000" : v < .55 ? COLORES[i % COLORES.length] || "#c6ff1a" : `rgb(${60 + y * 6},${60 + k * 3},${90 + (i % 7) * 20})`;
        x.fillRect(k, y, 1, 1);
      }
    };
  }
  function cortina() {
    const lienzo = document.createElement("canvas");
    lienzo.className = "corte-duro";
    lienzo.setAttribute("aria-hidden", "true");
    document.body.append(lienzo);
    return lienzo;
  }
  // Llegada: si la página anterior hizo el corte, esta parte cubierta y suelta los bloques en 3 pasos
  let llegada = false;
  try { llegada = sessionStorage.getItem("bm-corte") === "1"; sessionStorage.removeItem("bm-corte"); } catch {}
  if (llegada && !quieto()) {
    const lienzo = cortina(), pintar = bloques(lienzo);
    pintar(1);
    [.6, .25, 0].forEach((v, i) => setTimeout(() => {
      if (!v) { lienzo.remove(); return; }
      lienzo.getContext("2d").clearRect(0, 0, 32, 18);
      bloques(lienzo)(v);
    }, 70 * (i + 1)));
  }
  addEventListener("pageshow", e => { if (e.persisted) document.querySelectorAll(".corte-duro").forEach(c => c.remove()); });

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || quieto()) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const destino = new URL(a.href, location.href);
    // Solo páginas del sitio, y no un salto dentro de la misma página
    if (destino.origin !== location.origin || (destino.pathname === location.pathname && destino.search === location.search)) return;
    // Archivos sueltos (imágenes, descargas) no cargan este script: no habría quien suelte los bloques
    if (/\.(ics|zip|pdf|mp3|wav|otf|ttf|woff2?|webp|jpe?g|png|gif|svg)$/i.test(destino.pathname)) return;
    e.preventDefault();
    try { sessionStorage.setItem("bm-corte", "1"); } catch {}
    const lienzo = cortina(), pintar = bloques(lienzo);
    window.sonidoEfecto?.("tartamudeo");
    [.3, .6, .85, 1].forEach((v, i) => setTimeout(() => pintar(v), 45 * i));
    setTimeout(() => { location.href = destino.href; }, 200);
    setTimeout(() => lienzo.remove(), 1500);  // si la navegación no ocurre (sin conexión), no deja la pantalla tapada
  });
})();
