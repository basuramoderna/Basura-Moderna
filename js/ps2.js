// ==========================================================================
// CAPA PS2 — versión 20.0
// Interfaz de juego dosmilero sobre el sitio: HUD en los banners, cintas,
// anotaciones, 3D low poly dibujado a mano y filtros de relieve.
// Los logros y la memory card viven en js/logros.js (usan el motor 3D de aquí).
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
  // Pide un logro a js/logros.js sin depender de que ya esté cargado.
  const logro = id => document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id } }));
  const pagina = paginaActual();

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
    // Quieto, fuera de la pantalla o con el juego abierto queda en la pose de 1,2 s (10.1: bucleVisible de js/comun.js).
    dibujar(ctx, 1.2);
    quieto.addEventListener("change", () => { if (quieto.matches) dibujar(ctx, 1.2); });
    bucleVisible(lienzo, cuadrosPorSegundo, t => dibujar(ctx, t / 1000));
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
    artistas: ["AMIGXS DEL CIRCUITO", "SIGUE A TUS BANDAS", "HAZ CLIC AQUÍ", "FICHA EN CONSTRUCCIÓN", "ESCUCHA LO LOCAL", "TODO ARTISTA ES TRABAJADORX", "PÁGALES A TUS MÚSICOS"],
    ticketera: ["VALIDANDO PASE", "ACCESO CONCEDIDO", "HAZ CLIC AQUÍ", "NO A LA REVENTA", "AFORO LIMITADO", "SIN CARGO POR SERVICIO ABUSIVO", "TU QR ES TU LLAVE"]
  };
  const CINTAS = {
    inicio: "VALPARAÍSO ANTIFASCISTA",
    tocatas: "LA REGIÓN TAMBIÉN SUENA",
    editorial: "HAZLO TÚ MISMO",
    radio: "SINTONIZA ANTES DE QUE NOS CLAUSUREN",
    artistas: "LA ESCENA SOMOS TODXS",
    ticketera: "ENTRADA JUSTA PARA TODXS"
  };
  // Cada anotación tiene su propio lugar: dónde va la caja (en % del dibujo) y desde dónde hasta dónde va la línea.
  const ANOTACIONES = {
    inicio: { textos: ["DESDE 2022", "TRABAJO AUTOGESTIONADO PARA LAS ARTES INDEPENDIENTES"], caja: "right:86%;top:74%", linea: [14, 80, 48, 60] },
    tocatas: { textos: ["REVISA NUESTRA TRAYECTORIA", "COLABORACIÓN, GESTIÓN Y ORGANIZACIÓN DE TOCATAS"], caja: "left:4%;bottom:97%", linea: [10, 3, 40, 50] },
    editorial: { textos: ["EDITORIAL INDEPENDIENTE", "DISTRIBUCIÓN PRESENCIAL"], caja: "right:76%;bottom:94%", linea: [24, 6, 56, 40] },
    radio: { textos: ["ESTACIÓN [[AUTORIZADA]] 66.6", "ORIGEN: [[DESCONOCIDO]]"], caja: "left:58%;bottom:96%", linea: [64, 4, 46, 42] },
    artistas: { textos: ["DIRECTORIO DEL CIRCUITO", "MÚSICA Y GRÁFICA DE LA REGIÓN"], caja: "left:4%;bottom:97%", linea: [10, 3, 40, 50] },  // 15.3: arriba, el título ahora llega hasta el dibujo
    ticketera: { textos: ["PASE [[FIRMADO]]", "UNA ENTRADA, UNA PERSONA"], caja: "left:62%;top:78%", linea: [64, 82, 40, 52] }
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
  const FORMATO_HORA = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const horaChile = () => FORMATO_HORA.format(new Date());  // 17.3: el formateador se arma una vez, no cada segundo
  // Las piezas del HUD, sueltas (18.1: Tocatas las reparte por la página en vez de juntarlas en un banner)
  function crearAlerta() {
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
    // 19.7: y cada clic, mientras la pide, hace estallar la explosión de Deltarune en un lugar al azar de la pantalla
    alerta.addEventListener("click", () => {
      if (textoAlerta.textContent !== PIDE) return;
      logro("obediencia");
      window.explotar?.(80 + Math.random() * Math.max(0, innerWidth - 160), 140 + Math.random() * Math.max(0, innerHeight - 280));
    });
    setInterval(() => {
      if (document.hidden) return;
      // Con movimiento reducido no hay parpadeo, pero el texto igual cambia (más lento) para que la alerta aparezca.
      if (quieto.matches && Date.now() % 3 !== 0) return;
      n = (n + 1) % alertas.length;
      if (!quieto.matches) { alerta.classList.remove("parpadeo"); void alerta.offsetWidth; alerta.classList.add("parpadeo"); }
      mostrarAlerta(alertas[n]);
    }, 4200);
    return alerta;
  }
  function crearRadar() {
    const radar = crear("div", "hud-radar");
    const lienzo = crear("canvas"); lienzo.width = 112; lienzo.height = 80;
    radar.append(crear("span", "hud-radar-titulo", "BM-SCAN"), lienzo, crear("span", "hud-radar-pie", "32°47'S 71°12'O"));
    return { radar, lienzo };
  }
  // Cinta diagonal
  function crearCinta(frase, veces = 4) {
    const cinta = crear("div", "cinta-diagonal");
    cinta.textContent = Array(veces).fill(frase).join("  ★  ");
    return cinta;
  }
  function estrellasCromo() {
    return [["estrella-cromo.png", "3.5%", "34%", 46], ["estrella-cromo-anillo.png", "93%", "58%", 64]].map(([archivo, x, y, tam]) => {
      const e = crear("img", "estrella-cromo");
      e.src = "assets/decoracion/" + archivo; e.alt = "";
      e.style.cssText = `left:${x};top:${y};width:${tam}px`;
      return e;
    });
  }
  // Anotación con línea: una caja con dos textos y una línea que apunta a algo
  function crearAnotacion({ textos, caja: lugarCaja, linea: [x1, y1, x2, y2] }) {
    const nota = decorativo(crear("div", "anotacion"));
    nota.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" vector-effect="non-scaling-stroke"/></svg><i class="anotacion-punto" style="left:${x2}%;top:${y2}%"></i>`;
    const caja = crear("div", "anotacion-caja");
    caja.style.cssText = lugarCaja;
    caja.append(conCorchetes(textos[0], "anotacion-titulo"), conCorchetes(textos[1]));
    nota.append(caja);
    return nota;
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
    const alerta = crearAlerta(), { radar, lienzo } = crearRadar(), cinta = crearCinta(CINTAS[pagina] || CINTAS.inicio);
    // Dos estrellas de cromo en los bordes
    hud.append(...estrellasCromo());
    // Desde la 7.1 el «EN VIVO / reloj» vive en la barra de sistema de arriba (js/y2k.js).
    if (document.querySelector(".barra-sistema")) hud.append(alerta, radar, cinta);
    else hud.append(estado, alerta, radar, cinta);
    banner.append(hud);
    radarGlobo(lienzo);
    // Anotación con línea que apunta al dibujo
    const dibujo = banner.querySelector(".raton-portada, .banner-arte");
    const anotacion = ANOTACIONES[pagina];
    if (!dibujo || !anotacion) return;
    const nota = crearAnotacion(anotacion);
    if (!dibujo.classList.contains("raton-portada")) return dibujo.append(nota);
    // 20.0: la rata del inicio se tiñe con un filtro en su contenedor (js/logros.js) que también teñía la caja;
    // la anotación va en una capa hermana que calza con la rata, encima del chorreo del título
    const capa = decorativo(crear("div", "anotacion-capa"));
    dibujo.after(capa);
    capa.append(nota);
    const calzar = () => { capa.style.cssText = `left:${dibujo.offsetLeft}px;top:${dibujo.offsetTop}px;width:${dibujo.offsetWidth}px;height:${dibujo.offsetHeight}px`; };
    const mirar = new ResizeObserver(calzar);
    mirar.observe(dibujo); mirar.observe(dibujo.parentElement);
  }
  document.querySelectorAll(".portada, .cab-seccion").forEach(montarHUD);
  // 18.1: Tocatas no tiene banner. La alerta va arriba del mapa, el BM-SCAN en la línea de tiempo y la cinta, el aviso
  // y las estrellas en el muro de cada año (js/poste.js los pide con bmHUD.muro, con los datos de ese año).
  // 18.5: se busca el muro (en la 18.3 se fue la caja de mandos que se buscaba antes y con ella se perdían la
  // alerta, el BM-SCAN y la cinta)
  if (document.querySelector("main.poste")) {
    document.querySelector(".poste-plano")?.prepend(crearAlerta());
    const { radar, lienzo } = crearRadar();
    document.querySelector(".poste-scan")?.append(radar);
    radarGlobo(lienzo);
    window.bmHUD = {
      // 18.3: la cinta dice una sola frase, de punta a punta
      muro: () => [decorativo(crearCinta("SANTIAGO NO ES CHILE", 14)), crearAnotacion({ ...ANOTACIONES.tocatas, caja: "left:5%;bottom:calc(3% + 64px)", linea: [52, 90, 63, 80] }), ...estrellasCromo().map(decorativo)]
    };
  }

  // ------------------------------------------------------------------
  // Filtros SVG: posterizado (el relieve de los afiches pasó a la fotocopia de js/webcore.js, 13.6)
  // ------------------------------------------------------------------
  const filtros = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  filtros.setAttribute("aria-hidden", "true");
  filtros.setAttribute("class", "filtros-ps2");
  filtros.innerHTML = `
    <filter id="relieve-ps2" color-interpolation-filters="sRGB">
      <!-- 19.2: vuelve (era el de antes de la 13.6) para el hover de los afiches de Tocatas: relieve, posterizado y colores a tope -->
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
    const banner = document.querySelector(".portada, .cab-seccion, .franja-localidades");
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

  // ------------------------------------------------------------------
  // Piezas PS2 (12.6, con sentido en 12.7): una sola pieza sobre la cinta de los titulares donde
  // cuenta algo verdadero de esa sección (cuántas tocatas, cuántos logros llevas, la próxima fecha…).
  // Son etiquetas: no se ven como botones ni se pueden apretar.
  // ------------------------------------------------------------------
  const pieza = (clase, texto) => decorativo(crear("div", "pz pz-cinta " + clase, texto));
  function enCinta(idTitulo, elemento) {
    const titular = document.getElementById(idTitulo)?.closest(".titular");
    if (!titular || !titular.querySelector(".cinta-titulo")) return;
    titular.append(elemento);
  }
  const aDosDigitos = n => String(n).padStart(2, "0");
  window.datosListos?.then(datos => setTimeout(() => {
    const tocatas = datos.tocatas || [];
    const anios = tocatas.map(t => Number(t.fecha.slice(0, 4))).filter(Boolean);
    if (tocatas.length) enCinta("titulo-archivo", pieza("pz-cromo-texto", tocatas.length + " TOCATAS · " + Math.min(...anios) + "–" + Math.max(...anios)));
    const locales = new Set(tocatas.map(t => t.sala).filter(Boolean)).size;
    if (locales) enCinta("titulo-circuito", pieza("pz-mira", String(locales)));
    if (datos.artistas?.length) enCinta("titulo-artistas", pieza("pz-cromo-texto", datos.artistas.length + " ARTISTAS"));
    const hoy = hoyEnChile();
    const proxima = (datos.cartelera || []).filter(t => t.fecha >= hoy && t.visibleCartelera !== false).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    if (proxima) enCinta("cartelera-titulo", pieza("pz-start", "PRÓXIMA ▸ " + proxima.fecha.slice(8) + "." + proxima.fecha.slice(5, 7)));
    const conCodigo = proxima && window.datosCodigos?.tocatas?.[proxima.id]?.codigo;
    if (conCodigo) enCinta("titulo-venta", pieza("pz-codigo", conCodigo));
    enCinta("titulo-fm", pieza("pz-disco", "66.6"));
    // Logros: el nivel es cuántos llevas; la memory card, cuántos de cuántos
    const logros = window.BM_LOGROS;
    if (logros) {
      enCinta("logros-titulo", pieza("pz-nivel", "LV." + aDosDigitos(logros.hechos())));
      const tarjeta = pieza("pz-memoria pz-derecha");
      tarjeta.innerHTML = "<b>MEMORY<br>CARD</b><i>" + logros.hechos() + "/" + logros.total + "</i>";
      enCinta("logros-titulo", tarjeta);
    }
  }));
  let esperaCromo;
  addEventListener("resize", () => { clearTimeout(esperaCromo); esperaCromo = setTimeout(cromoEnCostados, 300); });

  // Etiquetas de sistema bajo cada titular de sección (12.5), en la línea del BM-SCAN: «SEC.02 ▸
  // CARTELERA.DAT» y una barra que se carga cuando la sección entra en pantalla. Chicas y sin tapar nada.
  const cargar = "IntersectionObserver" in window
    ? new IntersectionObserver(entradas => entradas.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("cargada"); cargar.unobserve(e.target); }
    }), { threshold: .6 })
    : null;
  document.querySelectorAll(":is(main, .techo-inicio) .titular").forEach((titular, i) => {  // 16.0: la cartelera del inicio va antes del main  // 16.0: la cartelera del inicio va antes del main
    const h2 = titular.querySelector("h1, h2");
    // el recorte de letras duplica el texto: se lee la copia para lectores de pantalla
    const nombre = (h2?.querySelector(".solo-lector")?.textContent || h2?.textContent || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 20).toUpperCase();
    const etiqueta = decorativo(crear("div", "hud-seccion"));
    const barra = crear("span", "hud-seccion-barra");
    barra.append(crear("i"));
    etiqueta.append(crear("span", "hud-seccion-num", "SEC." + String(i + 1).padStart(2, "0")), crear("span", "", "▸ " + (nombre || "DATOS") + ".DAT"), barra, crear("span", "hud-seccion-pct"));
    titular.append(etiqueta);
    if (cargar) cargar.observe(etiqueta); else etiqueta.classList.add("cargada");
  });

  // Esquinas de visor en la pantalla (12.5): como la mira de una cámara, fijas y casi transparentes.
  // 12.6: más notorio, con REC y contador, y siempre debajo de la barra roja cuando queda pegada arriba.
  const visor = decorativo(crear("div", "visor-esquinas"));
  const contador = crear("b", "visor-tiempo", "00:00:00");
  visor.innerHTML = "<i></i><i></i><i></i><i></i>";
  visor.append(crear("b", "visor-rec", "● REC"), contador, crear("b", "visor-iso", "ISO 800 · F2.8"), crear("b", "visor-bat", "▮▮▮▯"));
  document.body.append(visor);
  const franja = document.querySelector(".franja-localidades");
  let pendiente = false;
  const ubicarVisor = () => {
    pendiente = false;
    // debajo de lo que esté pegado arriba: la barra roja si quedó fija, o la barra negra del sistema
    const r = franja?.getBoundingClientRect();
    const sistema = document.querySelector(".barra-sistema")?.getBoundingClientRect();
    const abajoSistema = sistema ? sistema.bottom : 0;
    const tapa = Math.max(r && r.top <= abajoSistema + 1 ? r.bottom : 0, abajoSistema);  // 18.3: la roja va pegada bajo la negra
    visor.style.top = Math.round(Math.max(0, tapa)) + 8 + "px";
  };
  addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(ubicarVisor); } }, { passive: true });
  addEventListener("resize", ubicarVisor);
  ubicarVisor();
  const inicio = Date.now();
  setInterval(() => {
    if (document.hidden) return;
    const t = Math.floor((Date.now() - inicio) / 1000);
    contador.textContent = [t / 3600, t / 60 % 60, t % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":");
  }, 1000);

  // Títulos repetidos con contorno (eco)
  function eco(elemento) {
    if (!elemento || elemento.dataset.eco) return;
    elemento.dataset.eco = elemento.textContent.trim();
    elemento.classList.add("con-eco");
  }
  document.querySelectorAll(".obra-contenido h2").forEach(eco);  // solo títulos grandes de contenido (7.1); los errores no llevan eco (9.5)


  // ------------------------------------------------------------------
  // Warén FM: CD roto girando en la pantalla y «vida de la señal»
  // (el equipo lo arma js/radio.js cuando cargan los datos)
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
  if (pagina === "radio") window.datosListos?.then(() => setTimeout(montarRadio)).catch(() => {});
  if (pagina === "ficha") window.datosListos?.then(() => setTimeout(() => eco(document.querySelector(".desc-evento h1")))).catch(() => {});

  // El motor 3D queda disponible para la memory card (js/logros.js).
  window.BM3D = { animar, pintarMalla, estrellaDorada };
})();
