// ==========================================================================
// CAPA PS2 — versión 7.1
// Interfaz de juego dosmilero sobre el sitio: HUD en los banners, cintas,
// anotaciones, 3D low poly dibujado a mano, filtros de relieve y LOGROS.
// Todo se guarda solo en el navegador de cada persona: no hay rastreo.
// Para apagar la capa, quita capa-ps2.css y ps2.js de cada HTML.
// ==========================================================================
(() => {
  // Sin movimiento si el sistema lo pide o si la persona apagó el movimiento del sitio (js/comun.js).
  const quieto = typeof movimientoReducido !== "undefined" ? movimientoReducido : matchMedia("(prefers-reduced-motion: reduce)");
  const crear = (etiqueta, clase, texto) => {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  };
  const decorativo = e => { e.setAttribute("aria-hidden", "true"); return e; };
  const pagina = (() => {
    const c = document.body.classList;
    if (c.contains("pagina-inicio")) return "inicio";
    if (c.contains("pagina-ficha")) return "ficha";
    if (c.contains("pagina-colectivo")) return "tocatas";
    if (c.contains("pagina-editorial")) return "editorial";
    if (c.contains("pagina-radio")) return "radio";
    if (c.contains("pagina-ficha-artista")) return "artista";
    if (c.contains("pagina-artistas")) return "artistas";
    return "otra";
  })();

  // ------------------------------------------------------------------
  // Motor 3D low poly: dibuja en un canvas chiquito que el CSS agranda
  // sin suavizar, así los bordes quedan dentados como en la PS2.
  // ------------------------------------------------------------------
  function rotar([x, y, z], ay, ax) {
    const cy = Math.cos(ay), sy = Math.sin(ay);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    const cx = Math.cos(ax), sx = Math.sin(ax);
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    return [x, y, z];
  }
  function proyectar(v, ancho, alto, escala, distancia = 3.2) {
    const z = v[2] + distancia;
    // Redondear al píxel imita el temblor de vértices de las consolas de esa época.
    return [Math.round(ancho / 2 + v[0] / z * escala), Math.round(alto / 2 + v[1] / z * escala), z];
  }
  function animar(lienzo, dibujar, cuadrosPorSegundo = 14) {
    const ctx = lienzo.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    let visible = true, ultimo = 0, pedido = 0;
    const paso = 1000 / cuadrosPorSegundo;
    function bucle(t) {
      pedido = requestAnimationFrame(bucle);
      if (t - ultimo < paso) return;
      ultimo = t;
      dibujar(ctx, t / 1000);
    }
    function encender() {
      cancelAnimationFrame(pedido);
      if (quieto.matches || !visible || document.hidden) { dibujar(ctx, 1.2); return; }
      pedido = requestAnimationFrame(bucle);
    }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; encender(); }).observe(lienzo);
    document.addEventListener("visibilitychange", encender);
    quieto.addEventListener("change", encender);
    encender();
  }
  // Pinta caras planas ordenadas de atrás hacia adelante, con luz cuantizada en pocos tonos.
  function pintarMalla(ctx, vertices, caras, colorDe, opciones) {
    const { ancho, alto, escala, ay, ax, borde = "#050505" } = opciones;
    const rotados = vertices.map(v => rotar(v, ay, ax));
    const puntos = rotados.map(v => proyectar(v, ancho, alto, escala));
    const visibles = [];
    caras.forEach((cara, i) => {
      const [a, b, c] = cara.map(k => rotados[k]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const largo = Math.hypot(...n) || 1;
      const centro = cara.reduce((s, k) => [s[0] + rotados[k][0], s[1] + rotados[k][1], s[2] + rotados[k][2] + 3.2], [0, 0, 0]).map(x => x / cara.length);
      if (n[0] * centro[0] + n[1] * centro[1] + n[2] * centro[2] >= 0) return;  // cara de espaldas
      const luz = Math.max(0, (n[0] * -.45 + n[1] * -.6 + n[2] * -.66) / largo);
      visibles.push({ cara, i, z: centro[2], luz: Math.round(luz * 4) / 4 });
    });
    visibles.sort((p, q) => q.z - p.z);
    for (const { cara, i, luz } of visibles) {
      ctx.beginPath();
      cara.forEach((k, j) => j ? ctx.lineTo(puntos[k][0], puntos[k][1]) : ctx.moveTo(puntos[k][0], puntos[k][1]));
      ctx.closePath();
      ctx.fillStyle = colorDe(i, luz);
      ctx.fill();
      ctx.strokeStyle = borde;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Globo de alambre para el radar «V-SCAN»
  // Latitud y longitud (grados) a un punto de la esfera; el norte queda arriba.
  function enEsfera(latitud, longitud) {
    const fi = latitud * Math.PI / 180, la = longitud * Math.PI / 180;
    return [Math.cos(fi) * Math.sin(la), -Math.sin(fi), -Math.cos(fi) * Math.cos(la)];
  }
  // Contorno simplificado de Sudamérica (latitud, longitud)
  const SUDAMERICA = [[12.4, -71.7], [10.6, -64], [8.6, -60], [5.5, -54], [1.8, -50], [-2.5, -44], [-5.2, -35.5], [-8.5, -34.9],
    [-13, -38.5], [-18, -39.6], [-22.9, -42], [-24, -46.4], [-28.5, -48.8], [-33.7, -53.4], [-34.9, -56.2], [-36.4, -56.8],
    [-38.9, -62.2], [-41.1, -63], [-42.8, -64.4], [-46.4, -67.5], [-50.1, -68.4], [-52.4, -68.6], [-54.9, -67.2], [-53.8, -70.9],
    [-50.5, -75.3], [-46, -74.6], [-41.5, -73.8], [-37.2, -73.6], [-33, -71.7], [-27, -70.9], [-18.4, -70.3], [-14.8, -75.9],
    [-6.6, -80.9], [-2.6, -80.4], [1.1, -78.9], [6.9, -77.6], [8.8, -79.5], [9.6, -76], [12.4, -71.7]];
  const LA_CALERA = [-32.79, -71.21];
  function radarGlobo(lienzo) {
    const lat = [], lon = [];
    for (let i = 1; i < 7; i++) {
      const fi = -Math.PI / 2 + i * Math.PI / 7, anillo = [];
      for (let j = 0; j <= 12; j++) { const te = j * Math.PI * 2 / 12; anillo.push([Math.cos(fi) * Math.cos(te), Math.sin(fi), Math.cos(fi) * Math.sin(te)]); }
      lat.push(anillo);
    }
    for (let j = 0; j < 12; j++) {  // meridianos alrededor de todo el globo
      const te = j * Math.PI * 2 / 12, meridiano = [];
      for (let i = 0; i <= 14; i++) { const fi = -Math.PI / 2 + i * Math.PI / 14; meridiano.push([Math.cos(fi) * Math.cos(te), Math.sin(fi), Math.cos(fi) * Math.sin(te)]); }
      lon.push(meridiano);
    }
    animar(lienzo, (ctx, t) => {
      const W = lienzo.width, H = lienzo.height;
      ctx.fillStyle = "#020a03"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(198,255,26,.16)";
      for (let x = 0; x < W; x += 10) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 10) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
      for (const linea of [...lat, ...lon]) {
        let anterior = null;
        for (const v of linea) {
          const r = rotar(v, t * .7, -.42), p = proyectar(r, W, H, H * 1.25);
          if (anterior) {
            ctx.strokeStyle = r[2] > 0 ? "rgba(198,255,26,.25)" : "#c6ff1a";
            ctx.beginPath(); ctx.moveTo(anterior[0] + .5, anterior[1] + .5); ctx.lineTo(p[0] + .5, p[1] + .5); ctx.stroke();
          }
          anterior = p;
        }
      }
      // Sudamérica: solo se dibuja la parte que mira hacia adelante
      let previo = null;
      ctx.strokeStyle = "#ffffff";
      for (const [la, lo] of SUDAMERICA) {
        const r = rotar(enEsfera(la, lo), t * .7, -.42), p = proyectar(r, W, H, H * 1.25);
        if (previo && r[2] < 0 && previo.z < 0) {
          ctx.beginPath(); ctx.moveTo(previo.p[0] + .5, previo.p[1] + .5); ctx.lineTo(p[0] + .5, p[1] + .5); ctx.stroke();
        }
        previo = { p, z: r[2] };
      }
      const barrido = (t * 22) % H;
      ctx.fillStyle = "rgba(198,255,26,.28)"; ctx.fillRect(0, Math.round(barrido), W, 1);
      // Punto rojo que parpadea sobre La Calera
      const calera = rotar(enEsfera(...LA_CALERA), t * .7, -.42);
      const punto = proyectar(calera, W, H, H * 1.25);
      if (Math.floor(t * 2) % 2 && calera[2] < 0) { ctx.fillStyle = "#ff372f"; ctx.fillRect(punto[0] - 1, punto[1] - 1, 3, 3); }
    }, 12);
  }

  // CD roto en low poly, iridiscente
  function cdRoto(lienzo) {
    const N = 18, vertices = [], caras = [], tonos = [];
    for (let i = 0; i < N; i++) {
      if (i === 4 || i === 5) continue;  // pedazo que falta
      const a0 = i * Math.PI * 2 / N, a1 = (i + 1) * Math.PI * 2 / N;
      const suelto = i === 6 ? .28 : 0;  // pedazo despegado
      const dx = Math.cos((a0 + a1) / 2) * suelto, dy = Math.sin((a0 + a1) / 2) * suelto;
      const base = vertices.length;
      for (const [r, a] of [[.3, a0], [1, a0], [1, a1], [.3, a1]]) vertices.push([Math.cos(a) * r + dx, Math.sin(a) * r + dy, 0]);
      caras.push([base, base + 1, base + 2, base + 3], [base + 3, base + 2, base + 1, base]);
      tonos.push(i, i);
    }
    animar(lienzo, (ctx, t) => {
      const W = lienzo.width, H = lienzo.height;
      ctx.clearRect(0, 0, W, H);
      pintarMalla(ctx, vertices, caras, (i, luz) => {
        const tono = (tonos[i] * 24 + t * 90 + luz * 160) % 360;
        return `hsl(${Math.round(tono)} 85% ${Math.round(32 + luz * 48)}%)`;
      }, { ancho: W, alto: H, escala: W * 1.2, ay: t * 1.4, ax: .5 + Math.sin(t * .8) * .25 });
    }, 14);
  }

  // Estrella tallada en low poly, dorada, para el panel de logros
  function estrellaDorada(lienzo) {
    const vertices = [[0, 0, .38], [0, 0, -.38]], caras = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? .44 : 1, a = -Math.PI / 2 + k * Math.PI / 5;
      vertices.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
    }
    for (let k = 0; k < 10; k++) {
      const a = 2 + k, b = 2 + (k + 1) % 10;
      caras.push([0, a, b], [1, b, a]);
    }
    animar(lienzo, (ctx, t) => {
      const W = lienzo.width, H = lienzo.height;
      ctx.clearRect(0, 0, W, H);
      pintarMalla(ctx, vertices, caras, (i, luz) => `hsl(${44 + luz * 8} ${90 - luz * 20}% ${Math.round(22 + luz * 58)}%)`,
        { ancho: W, alto: H, escala: W * 1.35, ay: t * 1.6, ax: .25 });
    }, 14);
  }

  // ------------------------------------------------------------------
  // HUD de los banners
  // ------------------------------------------------------------------
  const ALERTAS = {
    inicio: ["AUTORIZANDO SEÑAL ENTRANTE", "REVISA NUESTRA CARTELERA", "HAZ CLIC AQUÍ", "TE ESTAMOS MIRANDO (MENTIRA)", "LARGA VIDA A LA AUTOGESTIÓN", "RESISTENCIA CULTURAL ACTIVA", "APOYA EL ARTE LOCAL"],
    tocatas: ["RUIDO EXCESIVO (VECINOS ALERTADOS)", "DESMONTAJE EN CURSO", "HAZ CLIC AQUÍ", "CAJA ACTIVA AL 600%", "LOS LOCALES NO SON TUS AMIGOS", "APUESTA POR TUS COLEGAS", "FERIA GRÁFICA OBLIGATORIA"],
    editorial: ["PUBLICACIONES ORIGINALES", "LA INDUSTRIA DE LAS IMPRESORAS ES UNA ESTAFA", "HAZ CLIC AQUÍ", "COMO DESATASCAR PAPEL GOOGLE BUSCAR", "TRABAJO EDITORIAL GRÁFICO", "RGB VS CMYK DUELO A MUERTE", "GRACIAS POR TANTO TELKEN"],
    radio: ["TRANSMISIÓN NO AUTORIZADA", "FRECUENCIA INTERVENIDA", "HAZ CLIC AQUÍ", "NO CAMBIES DE DIAL", "HIDEO KOJIMA LO HIZO OTRA VEZ", "ESTAMOS EN TUS PAREDES", "PIRATEA TODO, NO COMPRES NADA"],
    artistas: ["AMIGXS DEL CIRCUITO", "SIGUE A TUS BANDAS", "HAZ CLIC AQUÍ", "FICHA EN CONSTRUCCIÓN", "ESCUCHA LO LOCAL", "TODO ARTISTA ES TRABAJADORX", "PÁGALES A TUS MÚSICOS"]
  };
  const CINTAS = {
    inicio: "VALPARAÍSO ANTIFASCISTA",
    tocatas: "LA REGIÓN TAMBIÉN SUENA",
    editorial: "HAZLO TÚ MISMO",
    radio: "SINTONIZA ANTES DE QUE NOS CLAUSUREN",
    artistas: "LA ESCENA SOMOS TODXS"
  };
  // Cada anotación tiene su propio lugar: dónde va la caja (en % del dibujo) y desde dónde hasta dónde va la línea.
  const ANOTACIONES = {
    inicio: { textos: ["DESDE 2022", "TRABAJO AUTOGESTIONADO PARA LAS ARTES INDEPENDIENTES"], caja: "right:86%;top:74%", linea: [14, 80, 48, 60] },
    tocatas: { textos: ["REVISA NUESTRA TRAYECTORIA", "COLABORACIÓN, GESTIÓN Y ORGANIZACIÓN DE TOCATAS"], caja: "left:4%;bottom:97%", linea: [10, 3, 40, 50] },
    editorial: { textos: ["EDITORIAL INDEPENDIENTE", "DISTRIBUCIÓN PRESENCIAL"], caja: "right:76%;bottom:94%", linea: [24, 6, 56, 40] },
    radio: { textos: ["ESTACIÓN [[AUTORIZADA]] 66.6", "ORIGEN: [[DESCONOCIDO]]"], caja: "left:58%;bottom:96%", linea: [64, 4, 46, 42] },
    artistas: { textos: ["DIRECTORIO DEL CIRCUITO", "MÚSICA Y GRÁFICA DE LA REGIÓN"], caja: "right:91%;top:60%", linea: [9, 66, 44, 46] }
  };
  // Pasa «[[texto]]» a la letra pixelada verde, igual que en los textos de los banners.
  function conCorchetes(texto, clase) {
    const contenedor = crear("span", clase);
    for (const parte of String(texto).split(/(\[\[[^\]]+\]\])/)) {
      if (/^\[\[.+\]\]$/.test(parte)) contenedor.append(crear("span", "corchetes", parte));
      else if (parte) contenedor.append(document.createTextNode(parte));
    }
    return contenedor;
  }
  function horaChile() {
    return new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date());
  }
  function montarHUD(banner) {
    const hud = decorativo(crear("div", "hud-ps2"));
    // Barra de estado
    const estado = crear("div", "hud-estado");
    const reloj = crear("span", "hud-reloj", horaChile());
    estado.append(crear("span", "hud-envivo", "● EN VIVO"), crear("span", "", "CH 66.6"),
      Object.assign(crear("span", "hud-senal"), { innerHTML: "<i></i><i></i><i></i><i></i>" }),
      Object.assign(crear("span", "hud-bateria"), { innerHTML: "<i></i>" }), reloj);
    setInterval(() => { if (!document.hidden) reloj.textContent = horaChile(); }, 1000);
    // Alerta
    const alertas = ALERTAS[pagina] || ALERTAS.inicio;
    const alerta = crear("div", "hud-alerta");
    const textoAlerta = crear("span", "", alertas[0]);
    alerta.append(crear("b", "hud-alerta-icono", "!"), textoAlerta);
    let n = 0;
    // Logro OBEDIENCIA: la alerta «HAZ CLIC AQUÍ» se puede apretar mientras se ve.
    const PIDE = "HAZ CLIC AQUÍ";
    const mostrarAlerta = texto => {
      textoAlerta.textContent = texto;
      alerta.classList.toggle("pidiendo", texto === PIDE);
    };
    alerta.addEventListener("click", () => { if (textoAlerta.textContent === PIDE) desbloquear("obediencia"); });
    setInterval(() => {
      if (document.hidden) return;
      // Con movimiento reducido no hay parpadeo, pero el texto igual cambia (más lento) para que la alerta aparezca.
      if (quieto.matches && Date.now() % 3 !== 0) return;
      n = (n + 1) % alertas.length;
      if (!quieto.matches) { alerta.classList.remove("parpadeo"); void alerta.offsetWidth; alerta.classList.add("parpadeo"); }
      mostrarAlerta(alertas[n]);
    }, 4200);
    // Radar
    const radar = crear("div", "hud-radar");
    const lienzo = crear("canvas"); lienzo.width = 112; lienzo.height = 80;
    radar.append(crear("span", "hud-radar-titulo", "BM-SCAN"), lienzo, crear("span", "hud-radar-pie", "32°47'S 71°12'O"));
    // Cinta diagonal
    const cinta = crear("div", "cinta-diagonal");
    const frase = CINTAS[pagina] || CINTAS.inicio;
    cinta.textContent = Array(4).fill(frase).join("  ★  ");
    // Dos estrellas de cromo en los bordes
    [["estrella-cromo.png", "3.5%", "34%", 46], ["estrella-cromo-anillo.png", "93%", "58%", 64]].forEach(([archivo, x, y, tam]) => {
      const e = crear("img", "estrella-cromo");
      e.src = "assets/decoracion/" + archivo; e.alt = "";
      e.style.cssText = `left:${x};top:${y};width:${tam}px`;
      hud.append(e);
    });
    // Desde la 7.1 el «EN VIVO / reloj» vive en la barra de sistema de arriba (js/y2k.js).
    if (document.querySelector(".barra-sistema")) hud.append(alerta, radar, cinta);
    else hud.append(estado, alerta, radar, cinta);
    banner.append(hud);
    radarGlobo(lienzo);
    // Anotación con línea que apunta al dibujo
    const dibujo = banner.querySelector(".raton-portada, .banner-arte");
    const anotacion = ANOTACIONES[pagina];
    if (dibujo && anotacion) {
      const nota = decorativo(crear("div", "anotacion"));
      const [x1, y1, x2, y2] = anotacion.linea;
      nota.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" vector-effect="non-scaling-stroke"/></svg><i class="anotacion-punto" style="left:${x2}%;top:${y2}%"></i>`;
      const caja = crear("div", "anotacion-caja");
      caja.style.cssText = anotacion.caja;
      caja.append(conCorchetes(anotacion.textos[0], "anotacion-titulo"), conCorchetes(anotacion.textos[1]));
      nota.append(caja);
      dibujo.append(nota);
    }
  }
  document.querySelectorAll(".portada, .cab-seccion").forEach(montarHUD);

  // ------------------------------------------------------------------
  // Filtros SVG: relieve (como el filtro de Photoshop) y posterizado
  // ------------------------------------------------------------------
  const filtros = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  filtros.setAttribute("aria-hidden", "true");
  filtros.setAttribute("class", "filtros-ps2");
  filtros.innerHTML = `
    <filter id="relieve-ps2" color-interpolation-filters="sRGB">
      <feConvolveMatrix order="3" kernelMatrix="-2 -1 0 -1 1 1 0 1 2" preserveAlpha="true"/>
      <feComponentTransfer><feFuncR type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncG type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncB type="discrete" tableValues="0 .25 .5 .75 1"/></feComponentTransfer>
      <feColorMatrix type="saturate" values="1.7"/>
    </filter>
    <filter id="posterizar-ps2" color-interpolation-filters="sRGB">
      <feComponentTransfer><feFuncR type="discrete" tableValues="0 .33 .66 1"/><feFuncG type="discrete" tableValues="0 .33 .66 1"/><feFuncB type="discrete" tableValues="0 .33 .66 1"/></feComponentTransfer>
      <feColorMatrix type="saturate" values="1.9"/>
    </filter>`;
  document.body.append(filtros);

  // Polvo y rayas de escáner sobre todo el sitio
  // (el polvo ahora es el fondo de la página, entre el banner y el pie: ver capa-ps2.css)

  // Estrellas de cromo sueltas por los márgenes, entre el banner y el pie, sin abusar:
  // más o menos una cada pantalla y media de alto, alternando lados.
  function cromoEnCostados() {
    document.querySelector(".cromo-costados")?.remove();
    const banner = document.querySelector(".portada, .cab-seccion, .marquesina");
    const pie = document.querySelector("footer");
    if (!pie) return;
    const desde = banner ? banner.getBoundingClientRect().bottom + scrollY + 80 : 300;
    const hasta = pie.getBoundingClientRect().top + scrollY - 80;
    const cantidad = Math.max(1, Math.min(8, Math.round((hasta - desde) / 1300)));
    const capa = decorativo(crear("div", "cromo-costados"));
    let semilla = [...location.pathname].reduce((s, c) => s + c.charCodeAt(0), 7);
    const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < cantidad; i++) {
      const e = crear("img", "estrella-cromo");
      e.src = "assets/decoracion/" + (azar() < .5 ? "estrella-cromo.png" : "estrella-cromo-anillo.png");
      e.alt = "";
      const izquierda = i % 2 === 0;
      const x = izquierda ? .8 + azar() * 1.8 : 95.6 + azar() * 1.8;
      const y = desde + (i + .2 + azar() * .6) * (hasta - desde) / cantidad;
      const tam = 26 + Math.round(azar() * 22);
      e.style.cssText = `left:${x.toFixed(1)}%;top:${Math.round(y)}px;width:${tam}px;animation-duration:${14 + Math.round(azar() * 12)}s`;
      capa.append(e);
    }
    document.body.append(capa);
  }
  setTimeout(cromoEnCostados, 900);
  let esperaCromo;
  addEventListener("resize", () => { clearTimeout(esperaCromo); esperaCromo = setTimeout(cromoEnCostados, 300); });

  // Títulos repetidos con contorno (eco)
  function eco(elemento) {
    if (!elemento || elemento.dataset.eco) return;
    elemento.dataset.eco = elemento.textContent.trim();
    elemento.classList.add("con-eco");
  }
  document.querySelectorAll(".obra-contenido h2, .error-404 h1").forEach(eco);  // solo títulos grandes (7.1)

  // ------------------------------------------------------------------
  // LOGROS: medallas que se desbloquean usando el sitio.
  // Se guardan en este navegador (localStorage). No salen de aquí.
  // ------------------------------------------------------------------
  // nombre · como: cómo se consigue · texto: frase que se ve siempre, incluso bloqueado
  const LOGROS = [
    { id: "bienvenida", nombre: "DONDE EMANA LA BASURA", como: "Entra por primera vez al sitio.", texto: "¡Bienvenidx!!!!!!", forma: "hex", color: "rojo", icono: "BM" },
    { id: "turista", nombre: "TURISTA DE LA V", como: "Visita todas las páginas del sitio.", texto: "Desde La Calera hasta Playa Ancha.", forma: "escudo", color: "acido", icono: "V" },
    { id: "archivista", nombre: "SE HACEN TOCATAS", como: "Abre la ficha de una tocata.", texto: "Esta tocata efectivamente pasó.", forma: "ticket", color: "cromo", icono: "01" },
    { id: "coleccionista", nombre: "CATADOR DEL UNDER", como: "Abre la ficha de 10 tocatas distintas.", texto: "Larga trayectoria.", forma: "afiche", color: "cian", icono: "10" },
    { id: "fichas20", nombre: "CÓMO SALGO DE AQUÍ", como: "Abre la ficha de 20 tocatas distintas.", texto: "Hay más cosas en el sitio...", forma: "afiche", color: "magenta", icono: "20" },
    { id: "fichas30", nombre: "YO SOY ARCHIVO", como: "Abre la ficha de 30 tocatas distintas.", texto: "MAMÁ, SOY ARCHIVO.", forma: "afiche", color: "oro", icono: "30" },
    { id: "fichas40", nombre: "BASURA Y LOS MODERNOS", como: "Abre la ficha de 40 tocatas distintas.", texto: "¿Te gusta esto?", forma: "afiche", color: "rojo", icono: "40" },
    { id: "fichas50", nombre: "ACTIVIDAD OPCIONAL", como: "Abre la ficha de 50 tocatas distintas.", texto: "Bastante tiempo invertido aquí.", forma: "afiche", color: "acido", icono: "50" },
    { id: "fichastodas", nombre: "UN RATÓN PARA ACABAR CON TODOS LOS RATONES", como: "Abre todas las fichas del archivo.", texto: "Me he convertido en Basura, el hacedor de tocatas.", forma: "rata", color: "oro", icono: "★" },
    { id: "ojo", nombre: "LA IA NUNCA PODRÁ", como: "Abre un afiche en tamaño completo.", texto: "Pirateen todo lo de Adobe.", forma: "ojo", color: "magenta", icono: "IA" },
    { id: "detective", nombre: "FAN REAL", como: "Busca una banda en el archivo.", texto: "Y de antes de que fueran famosos.", forma: "lupa", color: "cian", icono: "?!" },
    { id: "primera", nombre: "BASURA BEGINS", como: "Revisa nuestra primera tocata.", texto: "Al día siguiente nos pusimos nombre.", forma: "estrella5", color: "cromo", icono: "22" },
    { id: "fomo", nombre: "FOMO", como: "Revisa las tocatas pasadas.", texto: "La pasamos bien en esa.", forma: "circulo", color: "magenta", icono: "<<" },
    { id: "entrada", nombre: "UN VERDADERO BASURA", como: "Ve a comprar una entrada.", texto: "¡Gracias por el apoyo!", forma: "ticket", color: "rojo", icono: "$" },
    { id: "sintonizadx", nombre: "PI-RATA", como: "Escucha la señal filtrada de Warén FM.", texto: "Las oficiales salen caro.", forma: "casete", color: "acido", icono: "FM" },
    { id: "pirata", nombre: "LO VI ANTES DE QUE LO BORRARAN", como: "Mira un video de Warén XM.", texto: "Y no me gustó.", forma: "pantalla", color: "rojo", icono: "XM" },
    { id: "escenero", nombre: "ESCENERO", como: "Mira 3 videos distintos en la videoteca.", texto: "Pero de buen gusto.", forma: "pantalla", color: "magenta", icono: "x3" },
    { id: "sigilo", nombre: "CÁLLATE", como: "Silencia el sitio.", texto: "Perdón.", forma: "parlante", color: "cromo", icono: "♪" },
    { id: "roguelike", nombre: "ROGUELIKE", como: "Llega a la página de inicio de tres formas distintas.", texto: "Redundante pero funcional.", forma: "puerta", color: "oro", icono: "x3" },
    { id: "huevo", nombre: "ÉSTER EX", como: "Encuentra un huevo de cromo.", texto: "Para echarle al pan.", forma: "huevo", color: "cromo", icono: "0" },
    { id: "huevos", nombre: "VERDADERO HUEVÓN", como: "Encuentra todos los huevos de cromo.", texto: "¡Feliz Pascua!", forma: "huevo", color: "cromo", icono: "00" },
    { id: "rastreame", nombre: "RASTRÉAME", como: "Presiona el botón «Sin rastreo».", texto: "Si insistes...", forma: "escudo", color: "acido", icono: "!" },
    { id: "contacto", nombre: "NADA COMO VERNOS LAS CARAS", como: "Abre una de nuestras redes sociales.", texto: "Mándame un zumbido.", forma: "globo", color: "cian", icono: "@" },
    { id: "noctambulx", nombre: "NÓCTULO", como: "Visita el sitio en un horario indecente (entre las 00:00 y las 05:00).", texto: "A esta hora salen mobs.", forma: "luna", color: "cian", icono: "Zz" },
    { id: "habitue", nombre: "LE BASURE HABITUÉL", como: "Visita el sitio en tres días distintos.", texto: "Mi casa, su casa.", forma: "corazon", color: "oro", icono: "♥" },
    { id: "obediencia", nombre: "OBEDIENCIA", como: "Haz clic cuando te lo pidan.", texto: "Preguntas sobre el libre albedrío.", forma: "triangulo", color: "cian", icono: "OK?" },
    { id: "tas", nombre: "TAS ANY%", como: "Visita todas las páginas del sitio en menos de 5 segundos.", texto: "El rayo macuín.", forma: "rayo", color: "oro", icono: "5s" },
    { id: "plagas", nombre: "CONTROL DE PLAGAS", como: "Aplasta todas las ratitas.", texto: "Llamen al exorcista.", forma: "rata", color: "rojo", icono: "x6" },
    { id: "newgrounds", nombre: "ORIGINAL WEB USER", como: "Haz clic en un enlace que lleve a Newgrounds.", texto: "De aquí salieron leyendas.", forma: "hex", color: "oro", icono: "NG" },
    { id: "logro", nombre: "LOGRO DESBLOQUEADO", como: "Haz clic en esta medalla.", texto: "Logro desbloqueado.", forma: "rombo", color: "acido", icono: "OK" },
    { id: "recarga", nombre: "QUÉ QUIERES DE MÍ", como: "Recarga la página 4 veces seguidas.", texto: "Se siente como que te hundan la cabeza en el agua.", forma: "circulo", color: "cian", icono: "F5" },
    { id: "diablo", nombre: "EL DIABLO EN LOS DETALLES", como: "Haz clic en la estrella que gira al revés.", texto: "No se le escapa ni una.", forma: "diablo", color: "rojo", icono: "666" },
    { id: "marisenal", nombre: "LA RATASEÑAL", como: "Vuelve a la página en el momento justo.", texto: "Problemas de abandono aquí.", forma: "estrella", color: "magenta", icono: "!!" },
    { id: "bipolaridad", nombre: "LA RATA ES UN REPTIL", como: "Cambia al ratón de color 20 veces.", texto: "¿Quién te lo dijo?", forma: "rata", color: "magenta", icono: "20" },
    { id: "copion", nombre: "PILLÍN PILLUELO", como: "Copia un texto del sitio.", texto: "Recuerda citar la fuente.", forma: "copia", color: "cromo", icono: "C+V" },
    // 7.1: fila de logros para lo nuevo de la 6.x (mapa, artistas, compartir, Laucha, movimiento). Nombres y frases de Noctan.
    { id: "pin", nombre: "ZONA DE BATALLA", como: "Abre un local en el mapa del circuito.", texto: "De aquí salen duendes.", forma: "globo", color: "rojo", icono: "M1" },
    { id: "gira", nombre: "BASURA WORLD TOUR", como: "Recorre todos los mapas, de M1 a M7.", texto: "Hasta a tu living llegamos si queremos.", forma: "estrella", color: "acido", icono: "M7" },
    { id: "locales", nombre: "FISCALIZADOR", como: "Abre todos los locales del mapa.", texto: "Un poco de todo en el abanico de calidad.", forma: "puerta", color: "cromo", icono: "✓" },
    { id: "groupie", nombre: "CAZADOR DE TALENTOS", como: "Abre la ficha de un artista.", texto: "Oye, yo a ti te he visto en internet...", forma: "estrella5", color: "cian", icono: "FAN" },
    { id: "porteno", nombre: "ESTE PUERTO ESCURRE CULTURA", como: "Abre la ficha de 15 artistas de la región de Valparaíso.", texto: "SANTIAGO, NUNCA TE HEMOS NECESITADO.", forma: "escudo", color: "acido", icono: "V" },
    { id: "manager", nombre: "MANAGER", como: "Abre la ficha de 30 artistas distintos.", texto: "Te pagamos con visibilidad.", forma: "afiche", color: "oro", icono: "30" },
    { id: "compartir", nombre: "BOCA A BOCA", como: "Comparte una tocata.", texto: "Como un buen beso.", forma: "globo", color: "acido", icono: "↗" },
    { id: "fanzine", nombre: "HAZLO TÚ MISMX", como: "Genera tu propio fanzine en Haz tu fanzine.", texto: "Imprime, reparte y repite.", forma: "copia", color: "magenta", icono: "DIY" },
    { id: "habla", nombre: "DÍMELO, BASURA", como: "Haz clic en el formulario de Habla Basura.", texto: "Todxs tienen algo que decir.", forma: "globo", color: "cromo", icono: "..." },
    { id: "sacrilegio", nombre: "SACRILEGIO", como: "Hojea un fanzine de principio a fin.", texto: "Definitivamente se siente mejor en físico.", forma: "afiche", color: "cian", icono: "1/8" },
    { id: "campeones", nombre: "CIUDAD DE CAMPEONES", como: "Haz clic en el vagón.", texto: "Calera querida, siempre en mi corazón.", forma: "corazon", color: "rojo", icono: "LC" },
    { id: "quietos", nombre: "UY, QUIETOS", como: "Desactiva el movimiento del sitio.", texto: "Si no te mueves, no te ve.", forma: "ojo", color: "cromo", icono: "||" },
    { id: "platino", nombre: "DEAD GOD", como: "Desbloquea todos los logros.", texto: "BASURA DE PLATINO.", forma: "corona", color: "platino", icono: "P" }
  ];
  const COLORES = {
    rojo: ["#ff8a80", "#ff372f", "#7a0f0b"], acido: ["#f3ffb0", "#c6ff1a", "#4a6600"], cromo: ["#ffffff", "#9aa6b4", "#2b3038"],
    oro: ["#fff2a8", "#f5b821", "#6b4300"], magenta: ["#ffc2f1", "#ff2fd0", "#6b0058"], cian: ["#c9fbff", "#2ff3ff", "#005a63"],
    platino: ["#ffffff", "#d9e6ff", "#6f7c99"]
  };
  const FORMAS = {
    hex: "50,4 90,27 90,73 50,96 10,73 10,27",
    rombo: "50,3 95,50 50,97 5,50",
    escudo: "12,8 88,8 88,52 50,96 12,52",
    estrella: Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 26 : 48, a = -Math.PI / 2 + k * Math.PI / 8; return (50 + r * Math.cos(a)).toFixed(1) + "," + (50 + r * Math.sin(a)).toFixed(1); }).join(" "),
    estrella5: "50,4 62,38 98,38 69,60 80,95 50,74 20,95 31,60 2,38 38,38",
    triangulo: "50,5 97,91 3,91",
    rayo: "60,2 14,58 44,58 34,98 88,38 56,38 70,2",
    corona: "5,84 10,22 32,50 50,10 68,50 90,22 95,84",
    // Formas con curvas (trazos SVG)
    huevo: "M50 4C28 4 13 38 13 60a37 37 0 0 0 74 0C87 38 72 4 50 4Z",
    ticket: "M6 22h88v18a10 10 0 0 0 0 20v18H6V60a10 10 0 0 0 0-20Z",
    afiche: "M18 4h48l16 16v76H18Z",
    pantalla: "M33 24 19 8l5-4 16 20h20l16-20 5 4-14 16h24v62H6V24Z",
    casete: "M4 22h92v60H4Z",
    corazon: "M50 92 12 54C-2 38 8 10 30 10c10 0 16 6 20 14 4-8 10-14 20-14 22 0 32 28 18 44Z",
    luna: "M60 4A46 46 0 1 0 96 66 37 37 0 1 1 60 4Z",
    rata: "M10 74c2-24 20-40 42-40 10 0 18 3 24 8l8-4c6-1 11 5 13 11 1 5-2 9-7 9l-8 2c-5 10-16 18-34 18H12ZM60 34a11 11 0 1 1 20 8ZM12 74C4 74 2 82 8 90l3-2c-4-5-2-10 3-10Z",
    ojo: "M2 50C20 16 80 16 98 50 80 84 20 84 2 50Z",
    lupa: "M42 4a36 36 0 1 1 0 72 36 36 0 1 1 0-72ZM68 62l30 30-8 8-30-30Z",
    parlante: "M8 34h22L58 8v84L30 66H8Z",
    puerta: "M12 96V42a38 38 0 0 1 76 0v54Z",
    globo: "M8 10h84v58H48L24 92V68H8Z",
    diablo: "M18 4l18 24h28L82 4l4 32c7 9 9 19 6 30-6 18-23 30-42 30S14 84 8 66c-3-11-1-21 6-30Z",
    copia: "M6 30h54v64H6ZM40 6h54v64H66V30H40Z"
  };
  window.BM_LOGROS = { total: LOGROS.length };  // lo lee la pantalla de arranque (js/y2k.js)
  const CLAVE = "bm-logros";
  let estado = { logros: {}, paginas: [], fichas: [], dias: [] };
  try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") }; } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch {} };

  let numeroMedalla = 0;
  function medalla(logro, desbloqueado) {
    const [claro, medio, oscuro] = COLORES[logro.color];
    const g = "g" + logro.id + "-" + (++numeroMedalla);  // id único: la misma medalla puede estar en el aviso y en el panel
    const forma = FORMAS[logro.forma] || "";
    const figura = logro.forma === "circulo" ? '<circle cx="50" cy="50" r="44"/>'
      : forma.startsWith("M") ? `<path d="${forma}"/>` : `<polygon points="${forma}"/>`;
    if (!desbloqueado) {
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="medalla-bloqueada">${figura}</g><text x="50" y="58" text-anchor="middle">?</text></svg>`;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${claro}"/><stop offset=".45" stop-color="${medio}"/><stop offset=".52" stop-color="${oscuro}"/><stop offset=".6" stop-color="${claro}"/><stop offset="1" stop-color="${medio}"/>
      </linearGradient></defs>
      <g fill="url(#${g})" stroke="#050505" stroke-width="5" stroke-linejoin="round">${figura}</g>
      <text x="50" y="59" text-anchor="middle">${logro.icono}</text></svg>`;
  }

  // Sonido de logro (respeta el botón de silencio del sitio)
  let audio = null;
  function fanfarria() {
    try { if (localStorage.getItem("bm-sonido") === "no") return; } catch {}
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    audio = audio || new C();
    if (audio.state !== "running") return;
    const t = audio.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = "square"; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + i * .08);
      g.gain.exponentialRampToValueAtTime(.05, t + i * .08 + .01);
      g.gain.exponentialRampToValueAtTime(.0001, t + i * .08 + (i === 3 ? .4 : .12));
      o.connect(g).connect(audio.destination);
      o.start(t + i * .08); o.stop(t + i * .08 + .45);
    });
  }

  // Avisos «LOGRO DESBLOQUEADO», uno tras otro
  const avisos = crear("div", "avisos-logro");
  avisos.setAttribute("role", "status");
  avisos.setAttribute("aria-live", "polite");
  document.body.append(avisos);
  const cola = [];
  let mostrando = false;
  function siguienteAviso() {
    if (mostrando || !cola.length) return;
    mostrando = true;
    const logro = cola.shift();
    const aviso = crear("div", "aviso-logro");
    const icono = crear("div", "aviso-medalla");
    icono.innerHTML = medalla(logro, true);
    const texto = crear("div", "aviso-texto");
    texto.append(crear("span", "aviso-etiqueta", "LOGRO DESBLOQUEADO"), crear("strong", "", logro.nombre), crear("small", "", logro.texto));
    aviso.append(icono, texto);
    avisos.append(aviso);
    fanfarria();
    setTimeout(() => aviso.classList.add("saliendo"), 3600);
    setTimeout(() => { aviso.remove(); mostrando = false; siguienteAviso(); }, 4100);
  }
  function desbloquear(id) {
    if (estado.logros[id]) return;
    const logro = LOGROS.find(l => l.id === id);
    if (!logro) return;
    estado.logros[id] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());  // fecha de Chile
    guardar();
    cola.push(logro);
    siguienteAviso();
    pintarPanel();
    const resto = LOGROS.filter(l => l.id !== "platino");
    if (resto.every(l => estado.logros[l.id])) desbloquear("platino");
  }

  // Panel de logros (inicio)
  function pintarPanel() {
    const lista = document.getElementById("lista-logros");
    if (!lista) return;
    const total = LOGROS.length, hechos = LOGROS.filter(l => estado.logros[l.id]).length;
    const contador = document.getElementById("contador-logros");
    if (contador) {
      contador.querySelector(".contador-numero").textContent = String(hechos).padStart(2, "0") + " / " + total;
      contador.querySelector(".contador-barra i").style.width = Math.round(hechos / total * 100) + "%";
    }
    lista.replaceChildren();
    LOGROS.forEach(logro => {
      const hecho = estado.logros[logro.id];
      const item = crear("li", "logro" + (hecho ? " hecho" : ""));
      const boton = crear("button", "logro-medalla");
      boton.type = "button";
      const idInfo = "info-" + logro.id;
      boton.setAttribute("aria-describedby", idInfo);
      boton.setAttribute("aria-label", hecho ? "Logro desbloqueado: " + logro.nombre : "Logro bloqueado");
      boton.innerHTML = medalla(logro, !!hecho);
      if (logro.id === "logro") boton.addEventListener("click", () => desbloquear("logro"));
      const info = crear("div", "logro-info");
      info.id = idInfo;
      info.setAttribute("role", "tooltip");
      if (hecho) {
        info.append(crear("strong", "", logro.nombre), crear("em", "logro-frase", logro.texto), crear("span", "logro-como", logro.como),
          crear("small", "", "Desbloqueado el " + hecho.split("-").reverse().join("/")));
      } else {
        info.append(crear("strong", "", "???"), crear("em", "logro-frase", logro.texto), crear("small", "", "Bloqueado"));
      }
      item.append(boton, info);
      lista.append(item);
    });
  }
  function montarPanel() {
    const panel = document.getElementById("panel-logros");
    if (!panel) return;
    const lienzo = panel.querySelector("canvas");
    if (lienzo) estrellaDorada(lienzo);
    const borrar = panel.querySelector(".borrar-logros");
    let armado = false, espera;
    borrar?.addEventListener("click", () => {
      if (!armado) {
        armado = true; borrar.textContent = "¿Seguro? Pulsa otra vez";
        espera = setTimeout(() => { armado = false; borrar.textContent = "Borrar mi progreso"; }, 3500);
        return;
      }
      clearTimeout(espera);
      estado = { logros: {}, paginas: [], fichas: [], dias: [] };
      try { ["recargas", "speedrun", "camino"].forEach(c => sessionStorage.removeItem("bm-" + c)); } catch {}
      guardar(); pintarPanel();
      armado = false; borrar.textContent = "Progreso borrado";
    });
    pintarPanel();
    // Memory card plegable (7.1): se ve el contador y la barra; las medallas se abren con el botón.
    const lista = document.getElementById("lista-logros");
    const abrir = panel.querySelector(".abrir-memoria");
    if (lista && abrir) {
      const poner = abierta => {
        lista.hidden = !abierta;
        abrir.setAttribute("aria-expanded", String(abierta));
        abrir.lastChild.textContent = abierta ? "Cerrar memory card ▴" : "Abrir memory card ▾";
        try { localStorage.setItem("bm-memoria", abierta ? "abierta" : "cerrada"); } catch {}
      };
      let abierta = false;
      try { abierta = localStorage.getItem("bm-memoria") === "abierta"; } catch {}
      poner(abierta);
      abrir.addEventListener("click", () => poner(lista.hidden));
    }
  }
  montarPanel();

  // Qué se desbloquea y cuándo
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
  const hora = +new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", hourCycle: "h23" }).format(new Date());
  const primeraVez = !Object.keys(estado.logros).length && !estado.paginas.length;
  const seccion = pagina === "ficha" || pagina === "artista" ? "tocatas" : pagina;
  // Foro (hasta la 6.0) y Artistas (6.1 a 6.3) ya no son páginas del menú: no cuentan.
  estado.paginas = estado.paginas.filter(p => p !== "foro" && p !== "artistas");
  if (estado.ratitas) estado.ratitas = estado.ratitas.filter(p => p !== "foro" && p !== "artistas");
  if (["inicio", "tocatas", "editorial", "radio"].includes(seccion) && !estado.paginas.includes(seccion)) estado.paginas.push(seccion);
  if (!estado.dias.includes(hoy)) estado.dias.push(hoy);
  guardar();
  setTimeout(() => {
    if (!estado.logros.bienvenida) desbloquear("bienvenida");
    if (estado.paginas.length >= 4) desbloquear("turista");
    if (hora < 5) desbloquear("noctambulx");
    if (estado.dias.length >= 3) desbloquear("habitue");
  }, 900);

  document.addEventListener("click", e => {
    const t = e.target;
    if (t.closest(".afiche-completo")) desbloquear("ojo");
    if (t.closest(".ticket-acciones a")) desbloquear("entrada");
    if (t.closest('a[href*="newgrounds.com"]')) desbloquear("newgrounds");
    const red = t.closest(".contacto-enlace");
    if (red && !red.href.startsWith("mailto:")) desbloquear("contacto");
    if (t.closest('.botones-88 img[src*="sin-rastreo"]')) desbloquear("rastreame");
    const sonido = t.closest(".boton-sonido");
    if (sonido && sonido.getAttribute("aria-pressed") === "false") desbloquear("sigilo");
  });
  document.addEventListener("play", e => { if (e.target.closest && e.target.closest("#radio-equipo")) desbloquear("sintonizadx"); }, true);
  // Videos: se escucha en la fase de captura, porque el botón del video se reemplaza por el reproductor al hacer clic.
  document.addEventListener("click", e => {
    const video = e.target.closest?.(".video-portada");
    if (!video) return;
    if (video.closest("#xm")) desbloquear("pirata");
    if (video.closest("#videoteca")) {
      const id = video.dataset.video;
      estado.videos = estado.videos || [];
      if (id && !estado.videos.includes(id)) { estado.videos.push(id); guardar(); }
      if (estado.videos.length >= 3) desbloquear("escenero");
    }
  }, true);
  document.addEventListener("copy", () => { if (String(getSelection()).trim().length >= 3) desbloquear("copion"); });
  document.addEventListener("toggle", e => { if (e.target.matches?.(".eventos-pasados") && e.target.open) desbloquear("fomo"); }, true);
  document.addEventListener("input", e => { if (e.target.name === "consulta" && e.target.value.trim().length >= 3) desbloquear("detective"); });
  // 7.1: logros de la fila nueva
  document.addEventListener("bm:local", e => {
    desbloquear("pin");
    if (agregarA("locales", e.detail.sigla) >= e.detail.total) desbloquear("locales");
  });
  document.addEventListener("bm:zona", e => { if (agregarA("zonas", e.detail.zona) >= e.detail.total) desbloquear("gira"); });
  document.addEventListener("bm:fanzine", () => desbloquear("fanzine"));
  document.addEventListener("bm:hojeado", () => desbloquear("sacrilegio"));
  document.addEventListener("bm:quieto", e => { if (e.detail.quieto) desbloquear("quietos"); });
  document.addEventListener("click", e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest(".boton-compartir")) desbloquear("compartir");
    if (t.closest("#habla-contenido a[href*='docs.google'], #habla-contenido .habla-intro a")) desbloquear("habla");
    const vagon = t.closest(".vagon-calera");
    if (vagon) {
      desbloquear("campeones");
      vagon.classList.add("pitando");
      sonar([660, 523, 660, 523], "square", .12);  // ¡chu-chu!
      setTimeout(() => vagon.classList.remove("pitando"), 700);
    }
  }, true);

  // ------------------------------------------------------------------
  // Logros secretos (5.2): huevos de cromo, ratitas, estrella al revés (Laucha),
  // ratón de colores, recargas, pestaña abandonada y speedrun.
  // ------------------------------------------------------------------
  const sesion = {
    leer(clave, base) { try { return JSON.parse(sessionStorage.getItem("bm-" + clave)) ?? base; } catch { return base; } },
    escribir(clave, valor) { try { sessionStorage.setItem("bm-" + clave, JSON.stringify(valor)); } catch {} }
  };
  const agregarA = (lista, valor) => {
    estado[lista] = estado[lista] || [];
    if (!estado[lista].includes(valor)) { estado[lista].push(valor); guardar(); }
    return estado[lista].length;
  };
  const LUGARES_SECRETOS = ["inicio", "tocatas", "ficha", "artista", "editorial", "radio"];
  const lugar = LUGARES_SECRETOS.includes(pagina) ? pagina : null;
  const sonar = (frecuencias, tipo = "square", largo = .09) => {
    try { if (localStorage.getItem("bm-sonido") === "no") return; } catch {}
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    audio = audio || new C();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime;
    frecuencias.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t + i * largo);
      g.gain.setValueAtTime(.05, t + i * largo);
      g.gain.exponentialRampToValueAtTime(.0001, t + (i + 1) * largo);
      o.connect(g).connect(audio.destination);
      o.start(t + i * largo); o.stop(t + (i + 1) * largo + .02);
    });
  };

  // QUÉ QUIERES DE MÍ: cuatro recargas seguidas de la misma página.
  const navegacion = performance.getEntriesByType?.("navigation")[0];
  const recargas = navegacion?.type === "reload" ? sesion.leer("recargas", 0) + 1 : 0;
  sesion.escribir("recargas", recargas);
  if (recargas >= 4) setTimeout(() => desbloquear("recarga"), 1000);

  // TAS ANY%: las cuatro páginas del menú en menos de 5 segundos.
  const MENU = ["inicio", "tocatas", "editorial", "radio"];
  if (MENU.includes(pagina)) {
    const ahora = Date.now();
    const visitas = { ...sesion.leer("speedrun", {}), [pagina]: ahora };
    sesion.escribir("speedrun", visitas);
    const tiempos = MENU.filter(p => visitas[p]).map(p => visitas[p]);
    if (tiempos.length === MENU.length && ahora - Math.min(...tiempos) <= 5000) setTimeout(() => desbloquear("tas"), 600);
  }

  // ROGUELIKE: llegar al inicio por tres caminos distintos (menú, logo del pie, botón 88×31, página 404...).
  document.addEventListener("click", e => {
    const enlace = e.target.closest('a[href="index.html"], a[href="./"], a[href="/"]');
    if (!enlace) return;
    const camino = enlace.closest("nav") ? "menu"
      : enlace.closest(".botones-88") ? "boton"
      : enlace.closest("footer") ? "pie"
      : enlace.closest(".error-404") ? "error"
      : enlace.closest("header") ? "cabecera" : "otro";
    sesion.escribir("camino", camino);
  });
  if (pagina === "inicio") {
    const camino = sesion.leer("camino", null);
    sesion.escribir("camino", null);
    if (camino && agregarA("caminos", camino) >= 3) setTimeout(() => desbloquear("roguelike"), 900);
  }

  // LA RATASEÑAL: la pestaña llama de vuelta; hay que volver justo cuando dice «AHORA!».
  // Después del «AHORA!» se resigna y, al final, el título vuelve a ser el de siempre.
  const tituloOriginal = document.title;
  let salida = 0, relojTitulo = 0;
  const LLAMADOS = [[0, "Te fuiste?"], [3, "Está bien..."], [6, "oye pero..."], [9, "hay un secreto"], [12, "si vuelves en..."],
    [15, "3..."], [16, "2..."], [17, "1..."], [18, "AHORA!"], [20.5, "fua.."], [23, "bueno ya fue"], [26, "en que estabamos?"], [29, tituloOriginal]];
  const AHORA = [18, 20.5];  // ventana para volver
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      salida = Date.now();
      relojTitulo = setInterval(() => {
        const s = (Date.now() - salida) / 1000;
        document.title = LLAMADOS.filter(([desde]) => s >= desde).pop()[1];
        if (s >= LLAMADOS[LLAMADOS.length - 1][0]) clearInterval(relojTitulo);
      }, 250);
    } else {
      clearInterval(relojTitulo);
      document.title = tituloOriginal;
      const s = (Date.now() - salida) / 1000;
      if (salida && s >= AHORA[0] && s < AHORA[1]) desbloquear("marisenal");
      salida = 0;
    }
  });

  // EL DIABLO EN LOS DETALLES: una estrella del banner de Editorial Laucha gira al revés (es la misma, en espejo).
  if (pagina === "editorial") setTimeout(() => {
    const estrellas = [...document.querySelectorAll(".capa-estrellas .estrella-sembrada")];
    const elegida = estrellas[estrellas.length - 1];
    if (!elegida) return;
    elegida.classList.add("estrella-contraria");
    elegida.addEventListener("click", () => { sonar([1400, 700]); desbloquear("diablo"); });
  }, 1200);

  // LA RATA ES UN REPTIL: la rata del inicio cambia de color con cada clic.
  const rata = document.querySelector(".raton-portada > img:first-child");
  if (rata) {
    let giro = 0;
    rata.classList.add("rata-tocable");
    rata.addEventListener("click", () => {
      giro = (giro + 40 + Math.floor(Math.random() * 100)) % 360;
      rata.parentElement.style.filter = `hue-rotate(${giro}deg) saturate(1.4)`;  // en el contenedor: la imagen ya tiene su propia animación de filtro
      sonar([300 + giro, 500 + giro], "triangle", .05);
      estado.colores = (estado.colores || 0) + 1;
      guardar();
      if (estado.colores >= 20) desbloquear("bipolaridad");
    });
  }

  // ÉSTER EX / VERDADERO HUEVÓN: doce huevos de cromo medio escondidos, cada uno en un lugar distinto.
  // Uno en cada página del menú y siete en fichas especiales (festivales y las fechas de Phuyu y la Fantasma).
  const NIDOS = {
    "inicio": ["section.portales", "left:4px;bottom:4px;--giro:-24deg"],
    "tocatas": ["#archivo", "right:6px;top:4px;--giro:14deg"],
    "editorial": ["#mesa", "left:-6px;top:58%;--giro:-80deg"],
    "radio": ["#rotacion", "left:47%;bottom:2px;--giro:180deg"],
    "artista": ["#ficha-artista", "right:4px;top:4px;--giro:8deg"],
    "ficha:2022-11-19-festival-no-somos-indies": [".figura-afiche", "right:-10px;bottom:22%;--giro:30deg"],
    "ficha:2023-04-14-festival-no-somos-indies-2": [".nota-archivo", "right:2px;bottom:2px;--giro:-12deg"],
    "ficha:2024-11-01-festival-rizoma": [".desc-evento", "right:0;top:0;--giro:20deg"],
    "ficha:2026-09-05-festival-basura": [".columna-afiche", "left:-8px;top:10px;--giro:-35deg"],
    "ficha:2023-09-16-antifonda-basura-moderna": [".nota-archivo", "left:2px;bottom:2px;--giro:200deg"],
    "ficha:2025-04-12-antropofagia-en-valparaiso": [".figura-afiche", "left:-8px;top:-8px;--giro:-150deg"],
    "ficha:2026-08-01-phuyu-y-la-fantasma-en-valpo": [".desc-evento dl", "right:2px;bottom:-2px;--giro:95deg"]
  };
  const TOTAL_HUEVOS = Object.keys(NIDOS).length;
  function esconderHuevo() {
    const clave = pagina === "ficha" ? "ficha:" + new URLSearchParams(location.search).get("id") : pagina;
    if (!NIDOS[clave] || (estado.huevos || []).includes(clave)) return;
    const [selector, lugarHuevo] = NIDOS[clave];
    const nido = document.querySelector(selector);
    if (!nido) return;
    if (getComputedStyle(nido).position === "static") nido.style.position = "relative";
    const huevo = crear("button", "huevo-cromo");
    huevo.type = "button";
    huevo.style.cssText = lugarHuevo;
    huevo.setAttribute("aria-label", "Un huevo de cromo");
    huevo.innerHTML = '<svg viewBox="0 0 40 52" aria-hidden="true"><defs><linearGradient id="cromo-huevo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9aa6b4"/><stop offset=".5" stop-color="#2b3038"/><stop offset=".58" stop-color="#e8edf3"/><stop offset="1" stop-color="#6f7c99"/></linearGradient></defs><path d="M20 2C9 2 2 20 2 32a18 18 0 0 0 36 0C38 20 31 2 20 2Z" fill="url(#cromo-huevo)" stroke="#050505" stroke-width="2.5"/><ellipse cx="13" cy="18" rx="4" ry="7" fill="#fff" opacity=".8"/></svg>';
    huevo.addEventListener("click", () => {
      sonar([880, 1320, 1760]);
      huevo.classList.add("encontrado");
      setTimeout(() => huevo.remove(), 600);
      desbloquear("huevo");
      agregarA("huevos", clave);
      const encontrados = estado.huevos.filter(k => NIDOS[k]).length;
      if (encontrados >= TOTAL_HUEVOS) desbloquear("huevos");
      else avisoHuevos(encontrados);
    }, { once: true });
    nido.append(huevo);
  }
  // Contador discreto: «HUEVO 3/12» en un aviso corto.
  function avisoHuevos(cuantos) {
    const aviso = crear("div", "aviso-huevos", "HUEVO " + Math.min(cuantos, TOTAL_HUEVOS) + "/" + TOTAL_HUEVOS);
    aviso.setAttribute("role", "status");
    document.body.append(aviso);
    setTimeout(() => aviso.remove(), 2200);
  }

  // CONTROL DE PLAGAS: una ratita cruza cada página de vez en cuando; hay que aplastar las seis.
  function soltarRatita() {
    if (!lugar || (estado.ratitas || []).includes(lugar)) return;
    const ratita = crear("button", "ratita");
    ratita.type = "button";
    ratita.setAttribute("aria-label", "Aplastar a la ratita");
    ratita.innerHTML = '<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M6 22c-4 0-6-2-5-3s3 1 6 1c2 0 3-1 5-2" fill="none" stroke="#ff372f" stroke-width="2.5" stroke-linecap="round"/><path d="M12 22c0-8 9-14 21-14 6 0 10 2 14 4l7-2c3 0 5 3 7 6 1 2 0 4-3 4l-6 1c-3 4-9 6-19 6H16c-3 0-4-1-4-3Z" fill="#ff372f" stroke="#050505" stroke-width="2"/><circle cx="50" cy="12" r="4.5" fill="#ff8a80" stroke="#050505" stroke-width="1.5"/><circle cx="56" cy="16" r="1.6" fill="#050505"/><path d="M22 28v3M30 28v3M40 28v3M46 27v3" stroke="#050505" stroke-width="2.5" stroke-linecap="round"/></svg>';
    let vuelta = 0;
    const cruzar = () => {
      if (document.hidden || !ratita.isConnected) { vuelta = setTimeout(cruzar, 5000); return; }
      ratita.classList.remove("corriendo"); void ratita.offsetWidth; ratita.classList.add("corriendo");
      vuelta = setTimeout(cruzar, 25000 + Math.random() * 25000);
    };
    ratita.addEventListener("click", () => {
      clearTimeout(vuelta);
      sonar([180, 90], "sawtooth", .08);
      const x = ratita.getBoundingClientRect().left;
      ratita.classList.remove("corriendo");
      ratita.classList.add("aplastada");
      ratita.style.left = x + "px";
      ratita.disabled = true;
      setTimeout(() => ratita.remove(), 2500);
      if (agregarA("ratitas", lugar) >= LUGARES_SECRETOS.length) desbloquear("plagas");
    }, { once: true });
    document.body.append(ratita);
    if (quieto.matches) ratita.classList.add("asomada");  // sin movimiento: se queda asomada en una esquina
    else vuelta = setTimeout(cruzar, 6000 + Math.random() * 9000);
  }
  setTimeout(() => { esconderHuevo(); soltarRatita(); }, 1500);

  window.datosListos?.then(datos => {
    if (pagina === "ficha") {
      const id = new URLSearchParams(location.search).get("id");
      if (datos.tocatas.some(t => t.id === id)) {
        desbloquear("archivista");
        if (!estado.fichas.includes(id)) { estado.fichas.push(id); guardar(); }
        const vistas = estado.fichas.filter(f => datos.tocatas.some(t => t.id === f)).length;
        [[10, "coleccionista"], [20, "fichas20"], [30, "fichas30"], [40, "fichas40"], [50, "fichas50"]].forEach(([n, logro]) => { if (vistas >= n) desbloquear(logro); });
        if (vistas >= datos.tocatas.length) desbloquear("fichastodas");
        const primera = [...datos.tocatas].sort((x, y) => x.fecha.localeCompare(y.fecha))[0];
        if (primera && primera.id === id) desbloquear("primera");
      }
      eco(document.querySelector(".desc-evento h1"));
    }
    if (pagina === "artista") {
      const id = new URLSearchParams(location.search).get("id");
      if ((datos.artistas || []).some(a => a.id === id)) {
        desbloquear("groupie");
        if (agregarA("artistas", id) >= 30) desbloquear("manager");
        // ESTE PUERTO ESCURRE CULTURA: 15 fichas distintas de artistas de la región de Valparaíso
        const porRegion = new Map((datos.artistas || []).map(a => [a.id, a.region]));
        if (estado.artistas.filter(a => porRegion.get(a) === "Región de Valparaíso").length >= 15) desbloquear("porteno");
      }
    }
    if (pagina === "radio") montarRadio();
  }).catch(() => {});

  // ------------------------------------------------------------------
  // Warén FM: CD roto girando en la pantalla y «vida de la señal»
  // ------------------------------------------------------------------
  function montarRadio() {
    const pantalla = document.querySelector(".pantalla-fm");
    const audioRadio = document.querySelector("#radio-equipo audio");
    if (pantalla) {
      const lienzo = decorativo(crear("canvas", "cd-ps2"));
      lienzo.width = lienzo.height = 64;
      pantalla.append(lienzo);
      cdRoto(lienzo);
    }
    if (audioRadio) {
      const barra = decorativo(crear("div", "vida-senal"));
      barra.innerHTML = '<span>VIDA DE LA SEÑAL</span><b><i></i></b>';
      audioRadio.before(barra);
      const relleno = barra.querySelector("i");
      const actualizar = () => {
        const resto = audioRadio.duration ? 1 - audioRadio.currentTime / audioRadio.duration : 1;
        relleno.style.width = Math.max(0, resto * 100).toFixed(1) + "%";
        barra.classList.toggle("critica", resto < .25);
      };
      audioRadio.addEventListener("timeupdate", actualizar);
      audioRadio.addEventListener("ended", actualizar);
      actualizar();
    }
  }
})();
