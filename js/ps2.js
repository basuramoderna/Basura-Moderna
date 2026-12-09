// ==========================================================================
// CAPA PS2 — versión 4.4
// Interfaz de juego dosmilero sobre el sitio: HUD en los banners, cintas,
// anotaciones, 3D low poly dibujado a mano, filtros de relieve y LOGROS.
// Todo se guarda solo en el navegador de cada persona: no hay rastreo.
// Para apagar la capa, quita capa-ps2.css y ps2.js de cada HTML.
// ==========================================================================
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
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
    if (c.contains("pagina-foro")) return "foro";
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
  function radarGlobo(lienzo) {
    const lat = [], lon = [];
    for (let i = 1; i < 7; i++) {
      const fi = -Math.PI / 2 + i * Math.PI / 7, anillo = [];
      for (let j = 0; j <= 12; j++) { const te = j * Math.PI * 2 / 12; anillo.push([Math.cos(fi) * Math.cos(te), Math.sin(fi), Math.cos(fi) * Math.sin(te)]); }
      lat.push(anillo);
    }
    for (let j = 0; j < 8; j++) {
      const te = j * Math.PI / 8, meridiano = [];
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
          const r = rotar(v, t * .7, .42), p = proyectar(r, W, H, H * 1.25);
          if (anterior) {
            ctx.strokeStyle = r[2] > 0 ? "rgba(198,255,26,.25)" : "#c6ff1a";
            ctx.beginPath(); ctx.moveTo(anterior[0] + .5, anterior[1] + .5); ctx.lineTo(p[0] + .5, p[1] + .5); ctx.stroke();
          }
          anterior = p;
        }
      }
      const barrido = (t * 22) % H;
      ctx.fillStyle = "rgba(198,255,26,.28)"; ctx.fillRect(0, Math.round(barrido), W, 1);
      // un punto rojo que parpadea en la superficie: «te encontramos»
      const punto = proyectar(rotar([.45, -.55, .7], t * .7, .42), W, H, H * 1.25);
      if (Math.floor(t * 2) % 2 && punto[2] < 3.2) { ctx.fillStyle = "#ff372f"; ctx.fillRect(punto[0] - 1, punto[1] - 1, 3, 3); }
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
    inicio: ["SEÑAL NO AUTORIZADA DETECTADA", "VIRUS DE AUTOGESTIÓN DETECTADO", "TE ESTAMOS MIRANDO (MENTIRA: AQUÍ NO HAY RASTREO)", "CARPETA: NO ABRIR"],
    tocatas: ["RUIDO EXCESIVO DETECTADO", "DESMONTAJE EN CURSO", "PARLANTE AL 666%"],
    editorial: ["TINTA INSUFICIENTE", "FOTOCOPIADORA SOBRECALENTADA", "PAPEL ATASCADO EN BANDEJA 2"],
    radio: ["TRANSMISIÓN NO AUTORIZADA", "FRECUENCIA INTERVENIDA", "NO CAMBIES DE DIAL"],
    foro: ["MENSAJE ENTRANTE", "CANAL SIN MODERAR", "ESCRIBIENDO..."]
  };
  const CINTAS = {
    inicio: "NO REPLIQUES LA LÓGICA DE LA INDUSTRIA",
    tocatas: "LA REGIÓN TAMBIÉN SUENA",
    editorial: "HAZLO TÚ MISMO",
    radio: "SINTONIZA ANTES DE QUE NOS CLAUSUREN",
    foro: "HABLA BASURA"
  };
  const ANOTACIONES = {
    inicio: ["ESPÉCIMEN 001", "RATA MODERNA · HÁBITAT: V REGIÓN"],
    tocatas: ["EQUIPO DE AMPLIFICACIÓN", "VOLUMEN: ILEGAL"],
    editorial: ["PAPEL RECUPERADO", "TINTA: 100% FOTOCOPIA"],
    radio: ["TRANSMISOR 66.6", "ORIGEN: DESCONOCIDO"],
    foro: ["SEÑAL ENTRANTE", "CONTENIDO: SIN FILTRO"]
  };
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
    setInterval(() => {
      if (document.hidden || quieto.matches) return;
      n = (n + 1) % alertas.length;
      alerta.classList.remove("parpadeo"); void alerta.offsetWidth; alerta.classList.add("parpadeo");
      textoAlerta.textContent = alertas[n];
    }, 4200);
    // Radar
    const radar = crear("div", "hud-radar");
    const lienzo = crear("canvas"); lienzo.width = 112; lienzo.height = 80;
    radar.append(crear("span", "hud-radar-titulo", "V-SCAN"), lienzo, crear("span", "hud-radar-pie", "33°02'S 71°37'O"));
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
    hud.append(estado, alerta, radar, cinta);
    banner.append(hud);
    radarGlobo(lienzo);
    // Anotación con línea que apunta al dibujo
    const dibujo = banner.querySelector(".raton-portada, .banner-arte");
    const textos = ANOTACIONES[pagina];
    if (dibujo && textos) {
      const nota = decorativo(crear("div", "anotacion"));
      nota.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="8" y1="14" x2="52" y2="46" vector-effect="non-scaling-stroke"/><circle cx="52" cy="46" r="1.6"/></svg>';
      const caja = crear("div", "anotacion-caja");
      caja.append(crear("b", "", textos[0]), crear("span", "", textos[1]));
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
  document.body.append(decorativo(crear("div", "polvo-ps2")));

  // Títulos repetidos con contorno (eco)
  function eco(elemento) {
    if (!elemento || elemento.dataset.eco) return;
    elemento.dataset.eco = elemento.textContent.trim();
    elemento.classList.add("con-eco");
  }
  document.querySelectorAll(".portal-txt h3, .obra-contenido h2, .error-404 h1").forEach(eco);

  // ------------------------------------------------------------------
  // LOGROS: medallas que se desbloquean usando el sitio.
  // Se guardan en este navegador (localStorage). No salen de aquí.
  // ------------------------------------------------------------------
  const LOGROS = [
    { id: "bienvenida", nombre: "Bienvenidx a la basura", desc: "Entra al sitio por primera vez.", forma: "hex", color: "rojo", icono: "BM" },
    { id: "turista", nombre: "Turista de la V", desc: "Visita las cinco secciones del sitio.", forma: "escudo", color: "acido", icono: "V" },
    { id: "archivista", nombre: "Archivista", desc: "Abre la ficha de una tocata.", forma: "circulo", color: "cromo", icono: "01" },
    { id: "coleccionista", nombre: "Coleccionista", desc: "Abre diez fichas de tocatas distintas.", forma: "estrella", color: "oro", icono: "10" },
    { id: "ojo", nombre: "Ojo de afiche", desc: "Mira un afiche en tamaño completo.", forma: "rombo", color: "magenta", icono: "◉" },
    { id: "detective", nombre: "Detective", desc: "Busca una banda en el archivo de tocatas.", forma: "hex", color: "cian", icono: "?!" },
    { id: "fondo", nombre: "Hasta el fondo", desc: "Llega al final del archivo de tocatas.", forma: "escudo", color: "cromo", icono: "22" },
    { id: "entrada", nombre: "Con entrada", desc: "Ve a comprar la entrada de una tocata.", forma: "circulo", color: "rojo", icono: "$" },
    { id: "sintonizadx", nombre: "Sintonizadx", desc: "Escucha la señal de Warén FM.", forma: "circulo", color: "acido", icono: "FM" },
    { id: "pirata", nombre: "Canal pirata", desc: "Reproduce un video en la página de Warén FM.", forma: "rombo", color: "rojo", icono: "▶" },
    { id: "sigilo", nombre: "Modo sigilo", desc: "Silencia los sonidos del sitio.", forma: "hex", color: "cromo", icono: "♪" },
    { id: "inutil", nombre: "Clic inútil", desc: "Haz clic en un botón que no lleva a ninguna parte.", forma: "estrella", color: "magenta", icono: "×" },
    { id: "contacto", nombre: "En contacto", desc: "Abre nuestro Instagram, correo o YouTube.", forma: "escudo", color: "cian", icono: "@" },
    { id: "noctambulx", nombre: "Noctámbulx", desc: "Visita el sitio entre las 00:00 y las 05:00 (hora de Chile).", forma: "circulo", color: "cian", icono: "☾" },
    { id: "habitue", nombre: "Habitué", desc: "Vuelve al sitio en tres días distintos.", forma: "hex", color: "oro", icono: "x3" },
    { id: "platino", nombre: "Basura de platino", desc: "Desbloquea todos los demás logros.", forma: "estrella", color: "platino", icono: "P" }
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
    estrella: Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 26 : 48, a = -Math.PI / 2 + k * Math.PI / 8; return (50 + r * Math.cos(a)).toFixed(1) + "," + (50 + r * Math.sin(a)).toFixed(1); }).join(" ")
  };
  const CLAVE = "bm-logros";
  let estado = { logros: {}, paginas: [], fichas: [], dias: [] };
  try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") }; } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch {} };

  function medalla(logro, desbloqueado) {
    const [claro, medio, oscuro] = COLORES[logro.color];
    const g = "g" + logro.id;
    const figura = logro.forma === "circulo"
      ? '<circle cx="50" cy="50" r="44"/>'
      : `<polygon points="${FORMAS[logro.forma]}"/>`;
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
    texto.append(crear("span", "aviso-etiqueta", "LOGRO DESBLOQUEADO"), crear("strong", "", logro.nombre), crear("small", "", logro.desc));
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
      boton.setAttribute("aria-label", (hecho ? "Logro desbloqueado: " : "Logro bloqueado: ") + logro.nombre);
      boton.innerHTML = medalla(logro, !!hecho);
      const info = crear("div", "logro-info");
      info.id = idInfo;
      info.setAttribute("role", "tooltip");
      info.append(crear("strong", "", logro.nombre), crear("span", "", logro.desc),
        crear("small", "", hecho ? "Desbloqueado el " + hecho.split("-").reverse().join("/") : "Bloqueado"));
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
      guardar(); pintarPanel();
      armado = false; borrar.textContent = "Progreso borrado";
    });
    pintarPanel();
  }
  montarPanel();

  // Qué se desbloquea y cuándo
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
  const hora = +new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", hourCycle: "h23" }).format(new Date());
  const primeraVez = !Object.keys(estado.logros).length && !estado.paginas.length;
  const seccion = pagina === "ficha" ? "tocatas" : pagina;
  if (["inicio", "tocatas", "editorial", "radio", "foro"].includes(seccion) && !estado.paginas.includes(seccion)) estado.paginas.push(seccion);
  if (!estado.dias.includes(hoy)) estado.dias.push(hoy);
  guardar();
  setTimeout(() => {
    if (primeraVez || !estado.logros.bienvenida) desbloquear("bienvenida");
    if (estado.paginas.length >= 5) desbloquear("turista");
    if (hora < 5) desbloquear("noctambulx");
    if (estado.dias.length >= 3) desbloquear("habitue");
  }, 900);

  document.addEventListener("click", e => {
    const t = e.target;
    if (t.closest(".afiche-completo")) desbloquear("ojo");
    if (t.closest(".video-portada")) desbloquear("pirata");
    if (t.closest(".ticket-acciones a")) desbloquear("entrada");
    if (t.closest(".contacto-enlace")) desbloquear("contacto");
    if (t.closest(".botones-88 > img")) desbloquear("inutil");
    const sonido = t.closest(".boton-sonido");
    if (sonido && sonido.getAttribute("aria-pressed") === "false") desbloquear("sigilo");
  });
  document.addEventListener("play", e => { if (e.target.closest && e.target.closest("#radio-equipo")) desbloquear("sintonizadx"); }, true);
  document.addEventListener("input", e => { if (e.target.name === "consulta" && e.target.value.trim().length >= 3) desbloquear("detective"); });

  window.datosListos?.then(datos => {
    if (pagina === "ficha") {
      const id = new URLSearchParams(location.search).get("id");
      if (datos.tocatas.some(t => t.id === id)) {
        desbloquear("archivista");
        if (!estado.fichas.includes(id)) { estado.fichas.push(id); guardar(); }
        if (estado.fichas.length >= 10) desbloquear("coleccionista");
      }
      eco(document.querySelector(".desc-evento h1"));
    }
    if (pagina === "tocatas") {
      const pie = document.querySelector("footer");
      const muro = document.getElementById("muro-archivo");
      if (pie && muro) new IntersectionObserver(([e]) => {
        if (e.isIntersecting && muro.querySelectorAll(".afiche-card").length >= datos.tocatas.length) desbloquear("fondo");
      }).observe(pie);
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
