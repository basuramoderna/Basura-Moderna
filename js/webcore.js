// Capa webcore (13.4, rehecha en 13.6): la estética del video «meow mix» (análisis en el proyecto,
// «estetica-meow-mix»), con código y material propios. Todo es adorno: nada tapa texto que haya que
// leer, y con «Movimiento: no» (o reducir movimiento del sistema) no se mueve ni parpadea nada.
//   1. Filtros SVG: fotocopia de 4 tintas, quemado con aberración y línea temblorosa (rotoscopia)
//   2. Chorreo: pixel sorting vertical de verdad en los logos (y el 404), que se derrite más al pasar
//   3. Franjas de macrobloques con los colores del estilo bajo los banners y sobre el pie
//   4. Corte duro entre páginas: fundido a macrobloques, corte, y la página nueva los suelta
//   5. CAPTCHA «No soy una rata» del 404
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
    if (e.isIntersecting) aLaVista.add(e.target); else aLaVista.delete(e.target);
  })) : null;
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
    // Rotoscopia hecha aquí y no con el filtro SVG (que en un logo grande se come los cuadros): 8 copias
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
      if (copias.length < 9) setTimeout(temblor, 60);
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
    setInterval(() => {
      if (!anda(lienzo)) return;
      if (++cuadro % 24 === 0) revolver();
      if (objetivo < .5 && Math.abs(fuerza - .35) < .2 && cuadro % 2) return;
      const reposo = .3 + .12 * Math.sin(cuadro / 6);
      fuerza += ((objetivo > .5 ? objetivo : reposo) - fuerza) * .35;
      pintar(fuerza);
    }, 125);
    mirar(lienzo);
    return { lienzo, derretir: si => { objetivo = si ? 1 : .35; } };
  }

  // Logos de los banners y de la portada: el lienzo derretido calza encima y el logo queda invisible
  // debajo (sigue siendo el que leen los lectores de pantalla, con su texto alternativo).
  function chorrearLogo(img) {
    const armar = () => {
      // a la resolución con que se ve (no más): menos píxeles que mover en cada cuadro
      const hecho = derretible(img, Math.ceil((img.offsetWidth || 720) * Math.min(devicePixelRatio || 1, 2)));
      if (!hecho) return;
      const marco = img.parentElement;
      marco.classList.add("con-chorreo");
      img.classList.add("derretida");
      marco.append(hecho.lienzo);
      const calzar = () => Object.assign(hecho.lienzo.style, { width: img.offsetWidth + "px", left: img.offsetLeft + "px", top: img.offsetTop + "px" });
      calzar();
      if ("ResizeObserver" in window) new ResizeObserver(calzar).observe(img);
      const zona = marco.closest(".cab-seccion, .portada") || marco;
      zona.addEventListener("pointerenter", () => hecho.derretir(true));
      zona.addEventListener("pointerleave", () => hecho.derretir(false));
    };
    if (img.complete && img.naturalWidth) armar(); else img.addEventListener("load", armar, { once: true });
  }
  document.querySelectorAll(".cab-seccion .titulo-marca img, .logo-portada img").forEach(chorrearLogo);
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

  // ---- 3. Franjas de macrobloques ----
  // Bajo cada banner y sobre el pie, como si la imagen se rompiera al pasar a la página: bloques de los
  // colores del estilo, que se reordenan 2 veces por segundo mientras se ven.
  function franja(donde, arriba) {
    const lienzo = document.createElement("canvas");
    lienzo.className = "franja-macro" + (arriba ? " arriba" : "");
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.width = 120; lienzo.height = 4;
    const x = lienzo.getContext("2d");
    const pintar = () => {
      const colores = coloresEstilo();
      x.clearRect(0, 0, 120, 4);
      for (let k = 0; k < 120;) {
        const ancho = 1 + azar(azar(3) ? 3 : 9), alto = 1 + azar(4);
        if (Math.random() < .35) { k += ancho; continue; }  // huecos: se ve lo de atrás
        x.fillStyle = colores[azar(colores.length)];
        x.fillRect(k, arriba ? 0 : 4 - alto, ancho, alto);
        k += ancho;
      }
    };
    pintar();
    donde.append(lienzo);
    mirar(lienzo);
    setInterval(() => { if (anda(lienzo)) pintar(); }, 500);
  }
  document.querySelectorAll(".cab-seccion, .portada").forEach(b => franja(b, false));
  const pie = document.querySelector("footer.pie");
  if (pie) franja(pie, true);

  // ---- 4. Corte duro entre páginas ----
  // Tiempo fijo: la página se funde a macrobloques en 200 ms, a los 300 ms se cambia de página, y la nueva
  // parte con esos mismos bloques (la cabeza de cada página los pone antes del primer cuadro) y los suelta
  // en 300 ms. Los bloques son de los colores del estilo elegido. Nunca destellos: todo es un fundido.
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
    return parte => {  // parte 0..1: cuántas piezas se ven
      x.clearRect(0, 0, ANCHO, ALTO);
      const hasta = Math.round(piezas.length * parte);
      for (let i = 0; i < hasta; i++) { const [k, y, pw, ph, c] = piezas[i]; x.fillStyle = c; x.fillRect(k, y, pw, ph); }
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
      const ANCHO = lienzo.width = foto.width, ALTO = lienzo.height = foto.height;
      x.drawImage(foto, 0, 0);
      raiz.classList.remove("cortando");
      const celdas = [];
      for (let y = 0; y < ALTO; y++) for (let k = 0; k < ANCHO; k++) celdas.push([k, y]);
      celdas.sort(() => Math.random() - .5);
      setTimeout(() => {
        lienzo.classList.add("soltando");  // fundido de 300 ms en el CSS
        [.25, .5, .75].forEach((v, i) => setTimeout(() => {
          celdas.slice(Math.round(celdas.length * (v - .25)), Math.round(celdas.length * v)).forEach(([k, y]) => x.clearRect(k, y, 1, 1));
        }, 75 * (i + 1)));
        setTimeout(() => lienzo.remove(), 320);
      }, 80);
    };
    foto.onerror = () => { raiz.classList.remove("cortando"); lienzo.remove(); };
    foto.src = window.bmCorte;
  }
  addEventListener("pageshow", e => {
    if (e.persisted) { document.querySelectorAll(".corte-duro").forEach(c => c.remove()); raiz.classList.remove("cortando"); }
  });

  // Varios sonidos: cada corte elige uno, todos de menos de 300 ms para que terminen antes del cambio
  const SONIDOS_CORTE = [
    () => sonidoEfecto("tartamudeo", { largo: .3 }),
    () => { sonidoEfecto("estatica", { desde: .1, largo: .28, volumen: .35 }); sonidoEfecto("blip", { volumen: .3 }); },
    () => sonidoEfecto("cinta_frena", { largo: .3, velocidad: 1.6 }),
    () => { sonidoEfecto("error", { largo: .3, volumen: .35 }); sonidoEfecto("estatica", { largo: .12, volumen: .3 }); },
    () => sonidoEfecto("conexion", { desde: .25, largo: .3, volumen: .35 }),
    () => sonidoEfecto("tartamudeo", { largo: .3, velocidad: .8 })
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
    lienzo.classList.add("entrando");  // fundido de 200 ms en el CSS
    [.2, .4, .6, .8, 1].forEach((v, i) => setTimeout(() => pintar(v), 50 * i));
    setTimeout(() => {
      try { sessionStorage.setItem("bm-corte", JSON.stringify({ t: Date.now(), img: lienzo.toDataURL() })); } catch {}
    }, 210);
    setTimeout(() => { location.href = destino.href; }, 300);
    setTimeout(() => lienzo.remove(), 1600);  // si la navegación no ocurre, no deja la pantalla tapada
  });

  // ---- 5. CAPTCHA «No soy una rata» (404) ----
  const captcha = document.querySelector(".captcha-rata input");
  if (captcha) {
    const dice = document.querySelector(".captcha-rata-dice");
    captcha.addEventListener("change", () => {
      dice.textContent = captcha.checked ? "Verificación fallida: sí eres una rata. Pasa igual, estás en tu casa." : "";
      if (captcha.checked) window.sonidoEfecto?.("error");
    });
  }
})();
