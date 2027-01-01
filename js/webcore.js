// Capa webcore (13.4, rehecha en 13.6): la estética del video «meow mix» (análisis en el proyecto,
// «estetica-meow-mix»), con código y material propios. Todo es adorno: nada tapa texto que haya que
// leer, y con «Movimiento: no» (o reducir movimiento del sistema) no se mueve ni parpadea nada.
//   1. Filtros SVG: fotocopia de 4 tintas, quemado con aberración y línea temblorosa (rotoscopia)
//   2. Chorreo: pixel sorting vertical de verdad en los logos (y el 404), que se derrite más al pasar
//   3. Franjas de macrobloques con los colores del estilo bajo los banners y sobre el pie
//   3. Corte duro entre páginas: fundido a macrobloques, corte, y la página nueva los suelta
//   4. CAPTCHA «No soy una rata» del 404
(() => {
  const quieto = () => movimientoReducido.matches;
  const raiz = document.documentElement;
  const azar = n => Math.floor(Math.random() * n);
  // Colores del estilo elegido (BM//OS → propiedades de pantalla), más blanco y negro
  const coloresEstilo = () => ["--rojo", "--rojo-luz", "--rojo-brillo", "--rojo-claro", "--rojo-medio", "--rojo-oscuro", "--rojo-sombra"]
    .map(v => getComputedStyle(raiz).getPropertyValue(v).trim()).filter(Boolean).concat("#ffffff", "#0b0b0b");

  // Lo que se anima solo corre mientras se ve, con la pestaña al frente y con movimiento
  const aLaVista = new Set();
  const vista = "IntersectionObserver" in window ? new IntersectionObserver(entradas => entradas.forEach(e => {
    if (seVe(e)) aLaVista.add(e.target); else aLaVista.delete(e.target);  // 17.3: tocar el borde no cuenta (js/comun.js)
  }), SE_VE) : null;
  const mirar = e => { if (vista) vista.observe(e); else aLaVista.add(e); };
  const anda = e => aLaVista.has(e) && !quieto() && !document.hidden;

  // ---- 1. Filtros (una sola vez por página) ----
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  // Fotocopia ácida: brillo → 4 tintas planas (cian, magenta, amarillo, blanco), como la impresora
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
  const temblando = [];
  let semilla = 1;
  setInterval(() => {
    if (!temblando.some(anda)) return;
    ruido.setAttribute("seed", String(semilla = semilla % 8 + 1));  // 8 dibujos que se repiten, como animación a mano
  }, 125);
  const temblar = e => { e.classList.add("tiembla"); temblando.push(e); mirar(e); };

  // ---- 2. Chorreo: pixel sorting vertical ----
  // Por cada columna del dibujo se toma un tramo desde algún punto de abajo hasta su último píxel, se
  // ordena por brillo (oscuros arriba, claros abajo) y se estira hacia abajo: chorros hechos con los
  // colores reales del logo. Las columnas que se derriten van en grupos (ruido suave), no sueltas.
  function derretible(fuente, anchoMax) {
    const nw = fuente.naturalWidth || fuente.width, nh = fuente.naturalHeight || fuente.height;
    if (!nw || !nh) return null;
    const w = Math.min(anchoMax || 720, nw), h = Math.round(nh * w / nw), extra = Math.round(h * .9), H = h + extra;
    const previo = document.createElement("canvas");
    previo.width = w; previo.height = h;
    const px = previo.getContext("2d");
    px.drawImage(fuente, 0, 0, w, h);
    let original;
    try { original = px.getImageData(0, 0, w, h).data; } catch { return null; }
    const lienzo = document.createElement("canvas");
    lienzo.className = "chorreo";
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.width = w; lienzo.height = H;
    const lx = lienzo.getContext("2d");
    const salida = lx.createImageData(w, H), d = salida.data;
    const luz = i => original[i] * .299 + original[i + 1] * .587 + original[i + 2] * .114;
    // Rotoscopia hecha aquí y no con el filtro SVG (que en un logo grande se come los cuadros): 5 copias
    // del logo con el trazo corrido ±2,5 px por un ruido suave distinto cada una, que se turnan 8 veces
    // por segundo. Se arman de a una, sin trabar la carga.
    const copias = [original];
    const temblor = () => {
      const G = 24, gw = Math.ceil(w / G) + 2, gh = Math.ceil(h / G) + 2;
      const nx = Float32Array.from({ length: gw * gh }, () => (Math.random() * 2 - 1) * 2.5);
      const ny = Float32Array.from({ length: gw * gh }, () => (Math.random() * 2 - 1) * 2.5);
      const copia = new Uint8ClampedArray(original.length);
      for (let y = 0; y < h; y++) {
        const gy = y / G, j = Math.floor(gy), fy = gy - j;
        for (let x = 0; x < w; x++) {
          const gx = x / G, i = Math.floor(gx), fx = gx - i, a = j * gw + i, b = a + gw;
          const dx = (nx[a] * (1 - fx) + nx[a + 1] * fx) * (1 - fy) + (nx[b] * (1 - fx) + nx[b + 1] * fx) * fy;
          const dy = (ny[a] * (1 - fx) + ny[a + 1] * fx) * (1 - fy) + (ny[b] * (1 - fx) + ny[b + 1] * fx) * fy;
          const sx = Math.min(w - 1, Math.max(0, Math.round(x + dx))), sy = Math.min(h - 1, Math.max(0, Math.round(y + dy)));
          const o = (y * w + x) * 4, src = (sy * w + sx) * 4;
          copia[o] = original[src]; copia[o + 1] = original[src + 1]; copia[o + 2] = original[src + 2]; copia[o + 3] = original[src + 3];
        }
      }
      copias.push(copia);
      if (copias.length < 6) setTimeout(temblor, 60);  // 5 dibujos además del original: el temblor se nota igual y ocupa menos memoria
    };
    if (!quieto()) setTimeout(temblor, 300);
    // Columnas: dónde parte cada chorro y sus píxeles ordenados, una sola vez. Tramo «corto» (el último
    // tercio del trazo) para el reposo, y «largo» (desde la mitad) al pasar: así en reposo el logo se lee
    // entero y solo gotea por abajo.
    const tramoDesde = (x, desde, abajo) => {
      const tramo = [];
      for (let y = desde; y <= abajo; y++) { const i = (y * w + x) * 4; if (original[i + 3] > 40) tramo.push(i); }
      return tramo.sort((a, b) => luz(a) - luz(b));
    };
    const columnas = [];
    for (let x = 0; x < w; x++) {
      let arriba = -1, abajo = -1;
      for (let y = 0; y < h; y++) if (original[(y * w + x) * 4 + 3] > 100) { if (arriba < 0) arriba = y; abajo = y; }
      if (abajo < 0) continue;
      const largo = Math.round(arriba + (abajo - arriba) * (.5 + .45 * Math.random()));
      const corto = Math.round(abajo - (abajo - largo) * .35);
      columnas.push({ x, abajo, r: 0, corto: [corto, tramoDesde(x, corto, abajo)], largo: [largo, tramoDesde(x, largo, abajo)] });
    }
    // Cuáles chorrean y cuánto: ruido suave (un valor al azar cada 4–12 columnas, interpolado, más grano),
    // para que caigan en grupos y no sueltas. Se revuelve cada ~3 s.
    function revolver() {
      const ruidoCol = new Float32Array(w);
      for (let x = 0, a = Math.random(); x < w;) {
        const paso = 4 + azar(9), b = Math.random();
        for (let k = 0; k < paso && x < w; k++, x++) ruidoCol[x] = a + (b - a) * k / paso + (Math.random() - .5) * .12;
        a = b;
      }
      for (const c of columnas) c.r = ruidoCol[c.x];
    }
    let copia = 0;
    function pintar(fuerza) {
      const base = copias[copia = (copia + 1) % copias.length];
      d.set(base);
      d.fill(0, original.length);
      for (const c of columnas) {
        if (c.r < 1 - (.1 + .65 * fuerza)) continue;  // en reposo se derrite ~1 de cada 3 columnas; al pasar, casi todas
        const [desde, tramo] = fuerza > .6 ? c.largo : c.corto;
        if (!tramo.length) continue;
        const largo = Math.min(H - desde, Math.round(tramo.length * (1 + c.r * (1.5 + 7 * fuerza))));
        for (let y = desde; y <= c.abajo; y++) d[(y * w + c.x) * 4 + 3] = 0;
        for (let k = 0; k < largo; k++) {
          const i = tramo[Math.floor(k * tramo.length / largo)], o = ((desde + k) * w + c.x) * 4;
          d[o] = base[i]; d[o + 1] = base[i + 1]; d[o + 2] = base[i + 2];
          d[o + 3] = k > largo * .8 ? 255 * (1 - (k - largo * .8) / (largo * .2)) : 255;
        }
      }
      lx.putImageData(salida, 0, 0);
    }
    revolver();
    pintar(.35);
    // En reposo respira a 4 cuadros por segundo (se revuelve cada ~3 s); al pasar se derrite entero a 8
    let objetivo = .35, fuerza = .35, cuadro = 0;
    const reloj = setInterval(() => {
      if (!anda(lienzo)) return;
      if (++cuadro % 24 === 0) revolver();
      if (objetivo < .5 && Math.abs(fuerza - .35) < .2 && cuadro % 2) return;
      const reposo = .3 + .12 * Math.sin(cuadro / 6);
      fuerza += ((objetivo > .5 ? objetivo : reposo) - fuerza) * .35;
      pintar(fuerza);
    }, 125);
    mirar(lienzo);
    return { lienzo, derretir: si => { objetivo = si ? 1 : .35; }, parar: () => { clearInterval(reloj); vista?.unobserve(lienzo); aLaVista.delete(lienzo); } };
  }

  // Logos de los banners y de la portada: el lienzo derretido calza encima y el logo queda invisible
  // debajo (sigue siendo el que leen los lectores de pantalla, con su texto alternativo).
  // 18.1: deja en el logo «quitarChorreo», que lo devuelve a como estaba (el muro de Tocatas lo pone y lo saca al
  // cambiar de año: así no se juntan lienzos de todos los años en la memoria).
  function chorrearLogo(img) {
    let quitado = false;
    img.quitarChorreo = () => { quitado = true; delete img.quitarChorreo; };
    const armar = () => {
      if (quitado) return;
      // a la resolución con que se ve (no más): menos píxeles que mover en cada cuadro
      const hecho = derretible(img, Math.ceil((img.offsetWidth || 720) * Math.min(devicePixelRatio || 1, 2)));
      if (!hecho) return;
      const marco = img.parentElement;
      marco.classList.add("con-chorreo");
      img.classList.add("derretida");
      marco.append(hecho.lienzo);
      // 15.3: el logo puede ir estirado para llenar su caja: el chorreo se estira igual (alto del logo × lo que agrega abajo)
      const sobra = hecho.lienzo.height / (hecho.lienzo.width * img.naturalHeight / img.naturalWidth);
      const calzar = () => Object.assign(hecho.lienzo.style, { width: img.offsetWidth + "px", height: img.offsetHeight * sobra + "px", left: img.offsetLeft + "px", top: img.offsetTop + "px" });
      calzar();
      // se recalza si cambia el logo o lo que lo rodea (en la portada, la cinta de arriba carga después)
      const ro = "ResizeObserver" in window ? new ResizeObserver(calzar) : null;
      ro?.observe(img); ro?.observe(marco);
      addEventListener("load", calzar, { once: true });
      const zona = marco.closest(".cab-seccion, .portada, .muro-cabeza") || marco;
      const entra = () => hecho.derretir(true), sale = () => hecho.derretir(false);
      zona.addEventListener("pointerenter", entra);
      zona.addEventListener("pointerleave", sale);
      img.quitarChorreo = () => {
        hecho.parar(); ro?.disconnect();
        zona.removeEventListener("pointerenter", entra); zona.removeEventListener("pointerleave", sale);
        hecho.lienzo.remove(); img.classList.remove("derretida");
        if (!marco.querySelector(".chorreo")) marco.classList.remove("con-chorreo");
        delete img.quitarChorreo;
      };
    };
    if (img.complete && img.naturalWidth) armar(); else img.addEventListener("load", armar, { once: true });
  }
  document.querySelectorAll(".cab-seccion .titulo-marca img, .logo-portada img, .cartel-titulo img").forEach(chorrearLogo);  // 20.0: y el título del cartel de Artistas
  window.bmChorrear = chorrearLogo;
  // Los logos ya tiemblan dentro del chorreo; el filtro SVG queda para cosas chicas, como el afiche roto
  // del 404 (no para el dibujo de la rata de la portada: lleva adentro una anotación que se tiene que leer)
  document.querySelectorAll(".tarjeta-rota").forEach(temblar);

  // 404: un «404» grande que se derrite, encima del aviso (adorno: el aviso dice lo mismo en texto)
  const aviso404 = document.querySelector(".error-404");
  if (aviso404) {
    document.fonts.ready.then(() => {
      const t = document.createElement("canvas");
      t.width = 520; t.height = 170;
      const tx = t.getContext("2d");
      tx.font = "150px " + getComputedStyle(raiz).getPropertyValue("--letra-pixel");
      tx.textAlign = "center"; tx.textBaseline = "middle";
      tx.fillStyle = "#0b0b0b"; tx.fillText("404", 266, 90);
      tx.fillStyle = getComputedStyle(raiz).getPropertyValue("--rojo").trim() || "#ff372f"; tx.fillText("404", 260, 85);
      const hecho = derretible(t);
      if (!hecho) return;
      const caja = document.createElement("div");
      caja.className = "derrite-404";
      caja.setAttribute("aria-hidden", "true");
      caja.append(hecho.lienzo);
      aviso404.before(caja);
      caja.addEventListener("pointerenter", () => hecho.derretir(true));
      caja.addEventListener("pointerleave", () => hecho.derretir(false));
    });
  }

  // ---- Fondo por estilo (13.7) ----
  // Una capa fija detrás de todo, dibujada una sola vez (y de nuevo si cambia el estilo o la ventana):
  // macrobloques de compresión rota con los colores del estilo, más tupidos en los bordes que al centro
  // (donde va el contenido), con algunos bloques rayados como los de un JPEG que se rompe. Frutiger y
  // Ventanas suman un cielo Y2K: horizonte con grilla en perspectiva y burbujas o cerros de polígonos.
  const fondo = document.createElement("canvas");
  fondo.className = "fondo-webcore";
  fondo.setAttribute("aria-hidden", "true");
  document.body.prepend(fondo);
  function pintarFondo() {
    const paleta = raiz.dataset.paleta || "noctan", colores = coloresEstilo().slice(0, 7);
    const W = Math.ceil(innerWidth / 8), H = Math.ceil(innerHeight / 8);
    fondo.width = W; fondo.height = H;
    fondo.dataset.paleta = paleta;
    const x = fondo.getContext("2d");
    x.clearRect(0, 0, W, H);
    if (paleta === "w2k") return;  // 17.0: Ventanas es verde azulado liso (temas.css), sin lienzo
    const lado = W < 100 ? .2 : .16;  // ancho de cada borde, en proporción
    for (let k = 0; k < W * H / 9; k++) {
      const bx = Math.random() * W, by = Math.random() * H;
      const borde = Math.min(bx / W, 1 - bx / W);
      if (borde > lado && Math.random() > .04) continue;
      const pw = [1, 1, 2, 2, 3, 4][azar(6)], ph = [1, 1, 2][azar(3)];
      x.globalAlpha = (borde < lado * .5 ? .42 : .2) * Math.random();
      x.fillStyle = colores[azar(colores.length)];
      x.fillRect(Math.floor(bx), Math.floor(by), pw, ph);
      if (Math.random() < .08) {  // bloque rayado (una «base DCT» del JPEG)
        x.globalAlpha *= .8;
        x.fillStyle = "#000";
        for (let r = 0; r < ph * 2; r++) if (r % 2) x.fillRect(Math.floor(bx), Math.floor(by) + r / 2, pw, .5);
      }
    }
    // tirones horizontales de datamosh: una fila corrida unos bloques
    for (let k = 0; k < 6; k++) {
      const fy = azar(H), largo = 4 + azar(12), desde = Math.random() < .5 ? azar(Math.ceil(W * lado)) : W - azar(Math.ceil(W * lado)) - largo;
      x.globalAlpha = .18;
      x.fillStyle = colores[azar(colores.length)];
      x.fillRect(desde, fy, largo, 1);
    }
    if (paleta === "aero") {
      // horizonte Y2K: grilla en perspectiva abajo y burbujas (Frutiger)
      const hy = Math.round(H * .78);
      x.globalAlpha = .16;
      x.strokeStyle = colores[2] || "#7fd8ff";
      x.lineWidth = .5;
      for (let k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(W / 2 + k * 2, hy); x.lineTo(W / 2 + k * W / 10, H); x.stroke(); }
      for (let k = 0; k < 6; k++) { const yy = hy + (H - hy) * (k / 6) ** 1.8; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
      for (let k = 0; k < 14; k++) {
        const bx = Math.random() < .5 ? Math.random() * W * lado : W - Math.random() * W * lado, by = Math.random() * H * .75, r = 1.5 + Math.random() * 4;
        x.globalAlpha = .22;
        x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.strokeStyle = "#e8fbff"; x.stroke();
        x.globalAlpha = .3; x.fillStyle = "#ffffff"; x.fillRect(bx - r * .4, by - r * .5, Math.max(.6, r * .3), Math.max(.6, r * .2));
      }
    }
    x.globalAlpha = 1;
  }
  pintarFondo();
  new MutationObserver(pintarFondo).observe(raiz, { attributes: true, attributeFilter: ["data-paleta"] });
  let esperaFondo = 0;
  addEventListener("resize", () => { clearTimeout(esperaFondo); esperaFondo = setTimeout(pintarFondo, 300); });

  // Fondo en capas (16.5): tres capas que se repiten hacia abajo y suben a distinta velocidad al bajar la página.
  // Las imágenes las pone cada estilo en CSS (--fondo-capa1..3, ver temas.css); sin imagen, la capa no se ve.
  // Con movimiento apagado se quedan quietas.
  const ALTO_CAPA = 1440, VELOCIDAD = [.1, .3, .6];
  let antes = fondo;
  const capas = VELOCIDAD.map((_, i) => {
    const c = document.createElement("div");
    c.className = `fondo-capa fondo-capa${i + 1}`;
    c.setAttribute("aria-hidden", "true");
    antes.after(c);  // en orden: la más cercana queda encima
    return antes = c;
  });
  let pidioCapas = 0;
  const moverCapas = () => {
    pidioCapas = 0;
    capas.forEach((c, i) => { c.style.transform = quieto() ? "" : `translate3d(0, ${-(scrollY * VELOCIDAD[i] % ALTO_CAPA)}px, 0)`; });
  };
  addEventListener("scroll", () => { pidioCapas ||= requestAnimationFrame(moverCapas); }, { passive: true });
  movimientoReducido.addEventListener("change", moverCapas);
  moverCapas();  // por si la página abre ya bajada (recarga a media página)

  // ---- 3. Corte duro entre páginas ----
  // Tiempo fijo y corto: la página se funde a macrobloques en 120 ms, a los 150 ms se cambia de página, y
  // la nueva parte con esos mismos bloques (la cabeza de cada página los pone antes del primer cuadro) y
  // los suelta en 180 ms. Los bloques son de los colores del estilo elegido. Nunca destellos: todo es un fundido.
  function bloques(lienzo) {
    // celdas de ~28 px, sea cual sea la forma de la pantalla (en celular no quedan estiradas)
    const ANCHO = Math.ceil(innerWidth / 28), ALTO = Math.ceil(innerHeight / 28);
    lienzo.width = ANCHO; lienzo.height = ALTO;
    const x = lienzo.getContext("2d");
    const colores = coloresEstilo();
    // macrobloques de varios tamaños, como una compresión que se rompe; cada uno con su color
    const piezas = [];
    const ocupado = new Uint8Array(ANCHO * ALTO);
    for (let y = 0; y < ALTO; y++) for (let k = 0; k < ANCHO; k++) {
      if (ocupado[y * ANCHO + k]) continue;
      const pw = Math.min(ANCHO - k, [1, 1, 2, 2, 4, 6][azar(6)]), ph = Math.min(ALTO - y, [1, 1, 2, 3][azar(4)]);
      for (let a = 0; a < ph; a++) for (let b = 0; b < pw; b++) ocupado[(y + a) * ANCHO + k + b] = 1;
      piezas.push([k, y, pw, ph, colores[azar(colores.length)], Math.random()]);
    }
    piezas.sort((a, b) => a[5] - b[5]);
    // Variante «mosaico ASCII» (como el final del video: todo se vuelve MMMM): en el estilo Consola siempre,
    // en los demás uno de cada tres cortes. Celdas de 1 bloque con una letra encima, a 4× de resolución.
    const ascii = raiz.dataset.paleta === "mate" || Math.random() < .33;
    if (ascii) { lienzo.width = ANCHO * 4; lienzo.height = ALTO * 4; x.font = "bold 4px monospace"; x.textBaseline = "top"; }
    return parte => {  // parte 0..1: cuántas piezas se ven
      x.clearRect(0, 0, lienzo.width, lienzo.height);
      const hasta = Math.round(piezas.length * parte);
      for (let i = 0; i < hasta; i++) {
        const [k, y, pw, ph, c] = piezas[i];
        x.fillStyle = c;
        if (!ascii) { x.fillRect(k, y, pw, ph); continue; }
        x.fillRect(k * 4, y * 4, pw * 4, ph * 4);
        x.fillStyle = "#000";
        for (let a = 0; a < ph; a++) for (let b = 0; b < pw; b++) x.fillText("MX0#"[(k + b + y + a) % 4], (k + b) * 4 + .5, (y + a) * 4);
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

  // Llegada: la cabeza dejó los bloques en window.bmCorte (y la clase «cortando» los muestra desde el
  // primer cuadro). Aquí se pasan a un lienzo y se sueltan.
  if (window.bmCorte) {
    const lienzo = cortina();
    const x = lienzo.getContext("2d");
    const foto = new Image();
    foto.onload = () => {
      lienzo.width = foto.width; lienzo.height = foto.height;
      x.drawImage(foto, 0, 0);
      raiz.classList.remove("cortando");
      // celdas del tamaño de un bloque (en el mosaico ASCII el lienzo va a 4× y cada bloque mide 4 px)
      const lado = foto.width > Math.ceil(innerWidth / 28) * 2 ? 4 : 1;
      const celdas = [];
      for (let y = 0; y < foto.height; y += lado) for (let k = 0; k < foto.width; k += lado) celdas.push([k, y]);
      celdas.sort(() => Math.random() - .5);
      setTimeout(() => {
        lienzo.classList.add("soltando");  // fundido de 180 ms en el CSS
        [.33, .66].forEach((v, i) => setTimeout(() => {
          celdas.slice(Math.round(celdas.length * (v - .33)), Math.round(celdas.length * v)).forEach(([k, y]) => x.clearRect(k, y, lado, lado));
        }, 60 * (i + 1)));
        setTimeout(() => lienzo.remove(), 200);
      }, 30);
    };
    foto.onerror = () => { raiz.classList.remove("cortando"); lienzo.remove(); };
    foto.src = window.bmCorte;
  }
  addEventListener("pageshow", e => {
    if (e.persisted) { document.querySelectorAll(".corte-duro").forEach(c => c.remove()); raiz.classList.remove("cortando"); }
  });

  // Varios sonidos: cada corte elige uno, todos de menos de 200 ms (terminan antes del cambio de página).
  // Sin ruido blanco: la estática era molesta (13.7).
  const SONIDOS_CORTE = [
    () => sonidoEfecto("tartamudeo", { largo: .18 }),
    () => sonidoEfecto("blip", { volumen: .3 }),
    () => sonidoEfecto("cinta_frena", { largo: .18, velocidad: 1.8 }),
    () => sonidoEfecto("error", { largo: .18, volumen: .3 }),
    () => sonidoEfecto("conexion", { desde: .25, largo: .18, volumen: .3 }),
    () => sonidoEfecto("blip", { volumen: .3, velocidad: .7 })
  ];
  let ultimoSonido = -1;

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
    if (window.sonidoEfecto) {
      let i;
      do { i = azar(SONIDOS_CORTE.length); } while (i === ultimoSonido);
      SONIDOS_CORTE[ultimoSonido = i]();
    }
    const lienzo = cortina(), pintar = bloques(lienzo);
    lienzo.classList.add("entrando");  // fundido de 120 ms en el CSS
    [.33, .66, 1].forEach((v, i) => setTimeout(() => pintar(v), 50 * i));
    setTimeout(() => {
      try { sessionStorage.setItem("bm-corte", JSON.stringify({ t: Date.now(), img: lienzo.toDataURL() })); } catch {}
      location.href = destino.href;
    }, 150);
    setTimeout(() => lienzo.remove(), 1600);  // si la navegación no ocurre, no deja la pantalla tapada
  });

  // ---- Diálogo de jefe de RPG en el 404 (13.7) ----
  // La bolsa de basura (que gira arriba, js/poligonos.js) reta a quien se perdió, letra por letra, con la
  // palabra clave en rojo. El texto entero está también en un párrafo para lectores de pantalla.
  if (aviso404) {
    const LINEAS = [["¿Y tú qué haces ", "AQUÍ", "?"], ["Esta página ", "NO EXISTE", ". Nunca existió."], ["¿Vas a volver al ", "INICIO", " o qué?"]];
    const caja = nodo("div", "dialogo-rpg");
    const visible = nodo("p", "dialogo-rpg-texto");
    visible.setAttribute("aria-hidden", "true");
    const lector = nodo("p", "solo-lector", LINEAS.map(l => l.join("")).join(" "));
    const seguir = nodo("button", "dialogo-rpg-seguir", "▼");
    seguir.type = "button";
    seguir.dataset.sonidoPropio = "";  // 18.8: suena el diálogo; antes sonaban dos
    seguir.setAttribute("aria-label", "Seguir leyendo");
    caja.append(visible, lector, seguir);
    aviso404.after(caja);
    let linea = 0, escribiendo = 0;
    const mostrar = () => {
      clearInterval(escribiendo);
      const [a, b, c] = LINEAS[linea];
      const total = a.length + b.length + c.length;
      const pintar = n => {
        visible.replaceChildren(document.createTextNode(a.slice(0, n)), nodo("b", "", b.slice(0, Math.max(0, n - a.length))), document.createTextNode(c.slice(0, Math.max(0, n - a.length - b.length))));
      };
      if (quieto()) { pintar(total); return; }
      let n = 0;
      escribiendo = setInterval(() => { pintar(++n); if (n >= total) clearInterval(escribiendo); }, 55);
      window.sonidoEfecto?.("blip", { volumen: .1, velocidad: .6 });
    };
    seguir.addEventListener("click", () => { linea = (linea + 1) % LINEAS.length; mostrar(); });
    mostrar();
  }

  // ---- 4. CAPTCHA «No soy una rata» (404) ----
  const captcha = document.querySelector(".captcha-rata input");
  if (captcha) {
    const dice = document.querySelector(".captcha-rata-dice");
    captcha.addEventListener("change", () => {
      dice.textContent = captcha.checked ? "Verificación fallida: sí eres una rata. Pasa igual, estás en tu casa." : "";
      if (captcha.checked) window.sonidoEfecto?.("error");
    });
  }
})();
