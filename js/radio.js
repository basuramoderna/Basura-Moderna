// Warén FM (radio): 66.6 EN VIVO, la Frecuencia modulada (la demo y las transmisiones oficiales), la
// Videoteca (con Warén XM y su canal de estática como segunda tele), Rotación semanal y la cabina del DJ.
// YouTube no se carga hasta que alguien aprieta play, y sus imágenes salen de la copia local
// (assets/espejo/) cuando la construcción automática ya la hizo.
function minutos(segundos) {
  const s = Math.floor(segundos);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// 66.6 EN VIVO (13.2, rehecha en 13.7): la lista de YouTube de data/radio.json («enVivo», la llena
// herramientas/en_vivo.py) suena en bucle desde «inicio». Cada navegador calcula con el reloj qué tema toca
// y en qué segundo, así todos oyen lo mismo a la vez, sin servidor.
// 13.7: el reproductor es una sola fila compacta (AL AIRE, el tema, su barra de avance y Sintonizar), con
// un visualizador a todo el ancho y «Lo que sonó» desplegable. El video sale en una ventanita flotante que
// se puede arrastrar (como en Poolsuite), sin controles: la radio no se pausa desde el video, solo se
// sintoniza o se apaga desde el reproductor. El video no recibe el mouse (13.9) y la ventanita es del
// mínimo que permite YouTube, 200 × 200 (14.1).
// 14.1: orden barajado, igual para todxs. El tiempo desde «inicio» se parte en ciclos del largo de la lista
// entera; en cada ciclo cada tema suena una vez, en un orden sorteado con el número del ciclo como semilla
// (todos los navegadores sacan el mismo, sin servidor). Los primeros 10 de un ciclo nunca son de los
// últimos 10 del anterior: así un tema no se repite antes de 10 temas más.
// 18.3: además, dos temas del mismo artista (lo que va antes de « - » en el título) no suenan a menos de 3 temas
// de distancia, cuando se puede. Sigue siendo el mismo orden para todxs: no hay nada al azar fuera del número de ciclo.
const SIN_REPETIR = 10, SEPARAR_ARTISTA = 3;
const artistaDe = tema => (tema?.titulo || "").includes(" - ") ? tema.titulo.split(" - ")[0].trim().toLowerCase() : null;
// Una pasada, de adelante hacia atrás: si el tema k repite artista con los 3 de antes, se trae el primero de más
// adelante que no repita (y que, en los primeros 10, no sea de los últimos del ciclo anterior).
function separarArtistas(orden, artistas, hasta, antes, recientes) {
  const r = [...orden], m = SIN_REPETIR;
  for (let k = 0; k < hasta; k++) {
    const delante = r.slice(hasta, k + SEPARAR_ARTISTA + 1);  // al final del tramo, los primeros de la cola que no se mueve
    const cerca = new Set([...[...antes, ...r.slice(Math.max(0, k - SEPARAR_ARTISTA), k)].slice(-SEPARAR_ARTISTA), ...delante].map(t => artistas[t]).filter(Boolean));
    if (!cerca.has(artistas[r[k]])) continue;
    const j = r.findIndex((t, x) => x > k && x < hasta && !cerca.has(artistas[t]) && !(k < m && recientes.has(t)));
    if (j > 0) [r[k], r[j]] = [r[j], r[k]];
  }
  return r;
}
function barajado(ciclo, n) {
  let semilla = (ciclo * 2654435761 + 1013904223) >>> 0;
  const azar = () => {  // mulberry32
    semilla = (semilla + 0x6D2B79F5) >>> 0;
    let t = Math.imul(semilla ^ semilla >>> 15, semilla | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const orden = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
  return orden;
}
// Los últimos 10 de un ciclo salen solo de su propio barajado (también ordenados por artista): así el ciclo
// siguiente sabe cuáles fueron sin tener que calcular los anteriores
function colaDelCiclo(ciclo, n, artistas) {
  const cola = barajado(ciclo, n).slice(-SIN_REPETIR);
  return artistas.some(Boolean) ? separarArtistas(cola, artistas, cola.length, [], new Set()) : cola;
}
function ordenDelCiclo(ciclo, n, artistas = []) {
  const orden = barajado(ciclo, n), m = SIN_REPETIR;
  // Solo se mueven temas del comienzo (nunca los últimos 10): hace falta n ≥ 3m
  if (n < 3 * m) return orden;
  const anterior = colaDelCiclo(ciclo - 1, n, artistas), recientes = new Set(anterior);
  const cuerpo = orden.slice(0, n - m);
  const primeros = cuerpo.filter(t => !recientes.has(t)).slice(0, m);
  const juntos = [...primeros, ...cuerpo.filter(t => !primeros.includes(t)), ...colaDelCiclo(ciclo, n, artistas)];
  return artistas.some(Boolean) ? separarArtistas(juntos, artistas, n - m, anterior, recientes) : juntos;
}
function enElAire(temas, inicio, ahora = Date.now()) {
  const total = temas.reduce((s, t) => s + t.segundos, 0);
  const pasado = (ahora - Date.parse(inicio)) / 1000, ciclo = Math.floor(pasado / total);
  let segundo = pasado - ciclo * total;
  // 19.5: en la 66.6X (temas de varias frecuencias) se separan las frecuencias en vez de los artistas: no sale una
  // misma frecuencia en 3 temas seguidos (y un artista es de una sola frecuencia, así que tampoco se repite)
  const mezcla = new Set(temas.map(t => t.frecuencia)).size > 1;
  for (const i of ordenDelCiclo(ciclo, temas.length, temas.map(t => mezcla ? t.frecuencia || null : artistaDe(t)))) {
    if (segundo < temas[i].segundos) return { i, segundo, queda: temas[i].segundos - segundo };
    segundo -= temas[i].segundos;
  }
  return { i: 0, segundo: 0, queda: temas[0].segundos };
}

// Lo que sonó antes del tema actual, con la hora (de Chile) en que empezó cada uno
function loQueSono(temas, inicio, cuantos = 8, ahora = Date.now()) {
  const lista = [];
  let t = ahora;
  for (let k = 0; k <= Math.min(cuantos, temas.length - 1); k++) {
    const { i, segundo } = enElAire(temas, inicio, t);
    const empezo = t - segundo * 1000;
    lista.push({ tema: temas[i], empezo, ahora: k === 0 });
    t = empezo - 1;
  }
  return lista;
}
const horaCL = ms => new Date(ms).toLocaleTimeString("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// ---- Visualizador (13.7, señal rehecha en 13.9) ----
// Como los de los reproductores de antes (Winamp, el de Windows, el de Newgrounds): siete modos a elegir.
// YouTube no deja que una página lea el sonido de su reproductor, así que hay dos señales:
//   · Simulada (la de siempre): cada tema tiene su tempo (sacado de su código). 13.9: cada parte del
//     espectro va a otro múltiplo del pulso (bombo en negras, caja en 2 y 4, charles en corcheas, platillos
//     en semicorcheas, un redoble cada 4 compases y una subida cada 32 tiempos) y cada medio tiempo las
//     bandas saltan a un nivel nuevo, para que se sienta vivo. Solo se mueve cuando el video suena.
//   · Real (perilla «Visual reactivo»): si la persona comparte esta pestaña con su audio (Chrome o Edge
//     de computador), se analiza ese sonido en su navegador. No se graba ni se manda a ningún lado.
// 14.1: doce modos. LED en horizontal (una fila por banda), vector en todas las direcciones, tres soles
// (graves, medios y agudos), líneas independientes como sismógrafos, y nuevos: cascada (espectrograma),
// radial, VU de agujas, estrellas y Lissajous.
// 14.2: doce más, cada uno con su idea (y todos con la señal real si se activa): túnel, lluvia de
// caracteres, fuego y plasma de la demoscene, cohetes, gotas, espirógrafo, ciudad de noche, pista de baile,
// monitor de latidos, un ojo y un radar.
const MODOS_VISUAL = [["barras", "Barras"], ["onda", "Onda"], ["led", "LED"], ["vector", "Vector"], ["sol", "Soles"], ["lineas", "Líneas"], ["3d", "3D"],
  ["cascada", "Cascada"], ["radial", "Radial"], ["vu", "VU"], ["estrellas", "Estrellas"], ["lissajous", "Lissajous"],
  ["tunel", "Túnel"], ["matriz", "Matriz"], ["fuego", "Fuego"], ["plasma", "Plasma"], ["cohetes", "Cohetes"], ["gotas", "Gotas"],
  ["espiral", "Espiral"], ["ciudad", "Ciudad"], ["disco", "Disco"], ["latido", "Latido"], ["ojo", "Ojo"], ["radar", "Radar"]];
const BANDAS = 32;
function senalDeTema(id = "") {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bpm = 86 + h % 88;
  const salto = new Float32Array(BANDAS);
  const niveles = new Float32Array(BANDAS), onda = new Float32Array(128), izq = new Float32Array(96), der = new Float32Array(96);
  let medioAnterior = -1;
  return (segundo, energia) => {
    const pulso = segundo * bpm / 60, f1 = pulso % 1, f2 = (pulso * 2) % 1, f4 = (pulso * 4) % 1;
    const tiempo = Math.floor(pulso) % 4, compas = Math.floor(pulso / 4);
    const redoble = compas % 4 === 3 && tiempo >= 2;  // el último medio compás de cada cuatro
    const subida = pulso % 32 < 2 ? 1.35 : 1;  // al empezar cada frase de 32 tiempos
    const bombo = Math.exp(-(redoble ? f2 : f1) * 11);
    const caja = (tiempo % 2 ? Math.exp(-f1 * 13) : 0) + (redoble ? Math.exp(-f4 * 15) * .9 : 0);
    const charles = Math.exp(-f2 * 20), platillo = Math.exp(-f4 * 24);
    const frase = .72 + .28 * Math.sin(pulso / 16 * Math.PI);
    const medio = Math.floor(pulso * 2);
    if (medio !== medioAnterior) {  // saltos bruscos: cada medio tiempo, cada banda cae a un nivel nuevo
      medioAnterior = medio;
      for (let b = 0; b < BANDAS; b++) salto[b] = Math.random() ** 1.6 * (Math.random() < .22 ? 1 : .45);
    }
    for (let b = 0; b < BANDAS; b++) {
      const f = b / (BANDAS - 1);
      const golpe = f < .15 ? bombo * (1.05 - f * 2) : f < .4 ? caja * .85 + bombo * .25 : f < .7 ? charles * .7 + caja * .25 : platillo * .65 + charles * .35;
      niveles[b] = Math.max(0, Math.min(1, ((1 - f) * .22 + golpe + salto[b] * .42) * frase * subida * energia));
    }
    for (let k = 0; k < 128; k++) {
      const x = k / 128 * Math.PI * 2;
      // 14.1: además de los golpes, la onda suma un tono por cada parte del espectro, así no queda plana entre golpe y golpe
      let tonos = 0;
      for (let t = 0; t < 8; t++) tonos += niveles[t * 4] * Math.sin(x * (t * 2 + 1) + pulso * Math.PI * (t + 1) * .5) / (t + 1);
      onda[k] = (Math.sin(x * 2 + pulso * Math.PI) * bombo * .6 + Math.sin(x * 8 + pulso * 2 * Math.PI) * caja * .3 + Math.sin(x * 21 + pulso * 4 * Math.PI) * charles * .18 + (Math.random() - .5) * .1 * platillo) * energia + tonos * .45;
    }
    for (let k = 0; k < 96; k++) {
      const a = (Math.random() - .5) * 2, c = (Math.random() - .5) * 2;
      izq[k] = (a * .8 + c * .2) * (.25 + bombo * .75) * energia * subida;
      der[k] = (a * .6 + c * .4) * (.25 + caja * .55 + charles * .2) * energia * subida;
    }
    return { niveles, onda, izq, der, bombo: bombo * energia, pulso };
  };
}

// Señal real: el sonido de la pestaña compartida, en bandas logarítmicas de 40 Hz a 16 kHz y su onda
// (izquierda y derecha por separado, para el modo vector). «pulso» es solo el reloj, para lo que gira.
function senalReal(flujo) {
  const ctx = new AudioContext();
  const fuente = ctx.createMediaStreamSource(new MediaStream(flujo.getAudioTracks()));
  const divisor = ctx.createChannelSplitter(2), todo = ctx.createAnalyser(), ai = ctx.createAnalyser(), ad = ctx.createAnalyser();
  todo.fftSize = 2048; todo.smoothingTimeConstant = .5; ai.fftSize = ad.fftSize = 2048;
  fuente.connect(todo); fuente.connect(divisor); divisor.connect(ai, 0); divisor.connect(ad, 1);
  const espectro = new Uint8Array(todo.frequencyBinCount), ti = new Float32Array(2048), td = new Float32Array(2048);
  const niveles = new Float32Array(BANDAS), onda = new Float32Array(128), izq = new Float32Array(96), der = new Float32Array(96);
  const hz = espectro.length / (ctx.sampleRate / 2);
  let fondoBajo = 0;
  return {
    leer(segundo) {
      todo.getByteFrequencyData(espectro);
      for (let b = 0; b < BANDAS; b++) {
        const desde = Math.floor(40 * 400 ** (b / BANDAS) * hz), hasta = Math.max(desde + 1, Math.floor(40 * 400 ** ((b + 1) / BANDAS) * hz));
        let suma = 0;
        for (let k = desde; k < hasta; k++) suma += espectro[k];
        niveles[b] = Math.min(1, suma / (hasta - desde) / 255 * 1.2);
      }
      ai.getFloatTimeDomainData(ti); ad.getFloatTimeDomainData(td);
      for (let k = 0; k < 128; k++) onda[k] = (ti[k * 8] + td[k * 8]) * .9;
      for (let k = 0; k < 96; k++) { izq[k] = ti[k * 16] * 1.4; der[k] = td[k * 16] * 1.4; }
      const bajo = (niveles[0] + niveles[1] + niveles[2]) / 3, bombo = Math.max(0, bajo - fondoBajo) * 3;
      fondoBajo += (bajo - fondoBajo) * .12;
      return { niveles, onda, izq, der, bombo: Math.min(1, bombo), pulso: segundo * 2 };
    },
    cerrar() { flujo.getTracks().forEach(t => t.stop()); ctx.close(); }
  };
}

function visualizador(lienzo) {
  const ctx = lienzo.getContext("2d");
  let modo = "barras";
  try { modo = localStorage.getItem("bm-visualizador") || modo; } catch {}
  if (!MODOS_VISUAL.some(([m]) => m === modo)) modo = "barras";
  const picos = new Float32Array(BANDAS), historia = [], rastro = [], LARGO_RASTRO = 120, aguja = [0, 0];
  let ganancia = 1, gananciaOnda = 1;  // 14.1: onda, vector y Lissajous se ajustan solos (de a poco) para llenar el lienzo
  const estrellas = Array.from({ length: 240 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), b: Math.floor(Math.random() * BANDAS) }));
  // los colores del estilo se leen una vez, y de nuevo solo si cambia el estilo
  const leer = v => getComputedStyle(lienzo).getPropertyValue(v).trim();
  let colores = {};
  const releer = () => { colores = { claro: leer("--rojo-claro") || "#ff8c7a", fuerte: leer("--rojo") || "#ff372f", acido: leer("--acido") || "#c6ff1a", fondo: leer("--fondo-visual") || "#07100a" }; };
  releer();
  new MutationObserver(releer).observe(document.documentElement, { attributes: true, attributeFilter: ["data-paleta"] });
  let W = 0, H = 0;
  function medir() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = lienzo.width = Math.max(1, Math.round(lienzo.clientWidth * r));
    H = lienzo.height = Math.max(1, Math.round(lienzo.clientHeight * r));
  }
  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(lienzo);
  medir();
  const mas = modosNuevos(ctx, () => ({ W, H, colores }));
  let bomboAntes = 0;
  function dibujar(senal) {
    const { niveles, onda, izq, der, bombo = 0, pulso = 0 } = senal;
    const { claro, fuerte, acido } = colores;
    ctx.clearRect(0, 0, W, H);
    senal.golpe = bombo > .55 && bomboAntes <= .55;  // el bombo recién entró (cohetes, gotas, latido)
    bomboAntes = bombo;
    for (let b = 0; b < BANDAS; b++) picos[b] = Math.max(niveles[b], picos[b] - .012);
    historia.push(Float32Array.from(niveles));
    if (historia.length > 22) historia.shift();
    rastro.push(historia[historia.length - 1]);
    if (rastro.length > LARGO_RASTRO) rastro.shift();
    let maximo = 0;
    for (const v of onda) maximo = Math.max(maximo, Math.abs(v));
    gananciaOnda += (Math.min(5, .9 / Math.max(.06, maximo)) - gananciaOnda) * .08;
    maximo = 0;
    for (let k = 0; k < izq.length; k++) maximo = Math.max(maximo, Math.abs(izq[k]), Math.abs(der[k]));
    ganancia += (Math.min(4, .9 / Math.max(.08, maximo)) - ganancia) * .05;
    if (mas[modo]) mas[modo](senal);
    else if (modo === "barras") {
      const n = 24, ancho = W / n, g = ctx.createLinearGradient(0, H, 0, 0);
      g.addColorStop(0, fuerte); g.addColorStop(1, claro);
      for (let k = 0; k < n; k++) {
        const b = Math.floor(k * BANDAS / n), alto = niveles[b] * H * .9, x = k * ancho + ancho * .12;
        ctx.fillStyle = g;
        ctx.fillRect(x, H - alto, ancho * .76, alto);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, H - picos[b] * H * .9 - 4, ancho * .76, 3);
      }
      ctx.fillStyle = "rgba(0,0,0,.28)";  // rayado de las barras, como en los reproductores de antes
      for (let y = H - 2; y > 0; y -= 4) ctx.fillRect(0, y, W, 1);
    } else if (modo === "onda") {
      ctx.lineJoin = "round";
      for (const [grosor, alfa] of [[7, .18], [2.5, 1]]) {
        ctx.beginPath();
        onda.forEach((v, k) => { const x = k / (onda.length - 1) * W, y = H / 2 + v * gananciaOnda * H * .46; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.strokeStyle = acido; ctx.globalAlpha = alfa; ctx.lineWidth = grosor * (W > 900 ? 1.5 : 1) * (1 + bombo * .8); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (modo === "led") {  // horizontal: una fila por banda (graves abajo), encendida de izquierda a derecha
      const filas = 12, cols = 32, cw = W / cols, fh = H / filas;
      for (let f = 0; f < filas; f++) {
        const b = Math.floor(f * BANDAS / filas), encendidas = Math.round(niveles[b] * cols), pico = Math.round(picos[b] * cols);
        for (let c = 0; c < cols; c++) {
          const prendida = c < encendidas || c === pico - 1;
          ctx.fillStyle = !prendida ? "rgba(61,255,110,.08)" : c >= cols - 3 ? "#ff3b30" : c >= cols - 8 ? "#ffcf26" : "#3dff6e";
          ctx.fillRect(c * cw + 1.5, (filas - 1 - f) * fh + 1.5, cw - 3, fh - 3);
        }
      }
    } else if (modo === "vector") {  // cada muestra es un vector desde el centro, repartidos en todas las direcciones
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .46, n = izq.length, giro = pulso * Math.PI / 16;
      ctx.strokeStyle = "rgba(61,255,110,.25)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
      const punta = k => { const a = k / n * Math.PI * 2 + giro, r = Math.min(1, (Math.abs(izq[k]) + Math.abs(der[(k + n / 4) % n])) * ganancia * .6 + bombo * .15) * R; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      ctx.strokeStyle = acido; ctx.lineWidth = Math.max(1, W / 700);
      ctx.beginPath();
      for (let k = 0; k < n; k++) { const [x, y] = punta(k); ctx.moveTo(cx, cy); ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = fuerte; ctx.lineWidth = Math.max(1.5, W / 500);
      ctx.beginPath();
      for (let k = 0; k <= n; k++) { const [x, y] = punta(k % n); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    } else if (modo === "sol") {  // tres soles: graves, medios y agudos, cada uno a su múltiplo del pulso
      const R = Math.min(H / 2, W / 6) * .95;
      [[0, 10, fuerte, 1], [10, 21, claro, 2], [21, BANDAS, acido, 4]].forEach(([desde, hasta, color, vel], s) => {
        let nivel = 0;
        for (let b = desde; b < hasta; b++) nivel += niveles[b];
        nivel /= hasta - desde;
        const cx = W * (s + .5) / 3, cy = H / 2, r0 = R * (.28 + nivel * .14 + (s ? 0 : bombo * .1)), rayos = 40 + s * 20;
        const giro = pulso * vel * Math.PI / 24 * (s === 1 ? -1 : 1);
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, W / 650);
        ctx.beginPath();
        for (let k = 0; k < rayos; k++) {
          const a = k / rayos * Math.PI * 2 + giro, largo = r0 + niveles[desde + k % (hasta - desde)] * R * .55;
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * largo, cy + Math.sin(a) * largo);
        }
        ctx.stroke();
        ctx.fillStyle = color; ctx.globalAlpha = .3 + nivel * .6;
        ctx.beginPath(); ctx.arc(cx, cy, r0 * .8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
    } else if (modo === "lineas") {  // siete sismógrafos independientes: cada uno su parte del espectro, su carril y su ritmo
      const lineas = 7, carril = H / lineas;
      ctx.lineWidth = Math.max(1.2, W / 800);
      for (let l = 0; l < lineas; l++) {
        const desde = Math.floor(l * BANDAS / lineas), hasta = Math.floor((l + 1) * BANDAS / lineas), base = carril * (lineas - l - .5), frec = .35 + l * .29;
        ctx.beginPath();
        rastro.forEach((fila, k) => {
          let v = 0;
          for (let b = desde; b < hasta; b++) v += fila[b];
          v /= hasta - desde;
          const x = W - (rastro.length - 1 - k) / (LARGO_RASTRO - 1) * W, y = base - v * carril * .9 * Math.sin((k + rastro.length) * frec + l * 2.1);
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.strokeStyle = [fuerte, claro, acido][l % 3]; ctx.stroke();
      }
    } else if (modo === "cascada") {  // espectrograma: el tiempo corre hacia la izquierda, los graves abajo
      const cw = W / LARGO_RASTRO, bh = H / BANDAS;
      rastro.forEach((fila, k) => {
        const x = W - (rastro.length - k) * cw;
        for (let b = 0; b < BANDAS; b++) {
          const v = fila[b];
          if (v < .06) continue;
          ctx.globalAlpha = Math.min(1, v * 1.3);
          ctx.fillStyle = v > .7 ? acido : v > .4 ? claro : fuerte;
          ctx.fillRect(x, H - (b + 1) * bh, cw + .5, bh + .5);
        }
      });
      ctx.globalAlpha = 1;
    } else if (modo === "radial") {  // el espectro en círculo y en espejo, girando con el pulso
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .2, n = BANDAS * 2, giro = pulso * Math.PI / 32;
      ctx.lineWidth = Math.max(2, Math.PI * R / n);
      for (let k = 0; k < n; k++) {
        const b = k < BANDAS ? k : n - 1 - k, a = k / n * Math.PI * 2 + giro, largo = R + niveles[b] * Math.min(W, H) * .28;
        ctx.strokeStyle = k % 2 ? claro : fuerte;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(cx + Math.cos(a) * largo, cy + Math.sin(a) * largo); ctx.stroke();
      }
      ctx.strokeStyle = acido; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R * (.86 + bombo * .12), 0, Math.PI * 2); ctx.stroke();
    } else if (modo === "vu") {  // dos agujas analógicas, izquierda y derecha, con su luz de pico
      const rms = arr => Math.sqrt(arr.reduce((t, v) => t + v * v, 0) / arr.length);
      [izq, der].forEach((canal, c) => {
        aguja[c] += (Math.min(1, rms(canal) * 2.2) - aguja[c]) * .3;
        const cx = W * (c * 2 + 1) / 4, cy = H * .94, R = Math.min(W / 4.6, H * .82);
        ctx.lineWidth = 1;
        for (let m = 0; m <= 10; m++) {
          const a = Math.PI * (1.15 + .7 * m / 10);
          ctx.strokeStyle = m >= 8 ? "#ff3b30" : "rgba(255,255,255,.6)";
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * .88, cy + Math.sin(a) * R * .88); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
        }
        const a = Math.PI * (1.15 + .7 * aguja[c]);
        ctx.strokeStyle = acido; ctx.lineWidth = Math.max(2, W / 500);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * .95, cy + Math.sin(a) * R * .95); ctx.stroke();
        ctx.fillStyle = aguja[c] > .8 ? "#ff3b30" : "rgba(255,59,48,.18)";
        ctx.fillRect(cx + R * .62, cy - R * .3, 10, 10);
        ctx.fillStyle = claro; ctx.font = Math.round(H * .1) + "px monospace";
        ctx.fillText(c ? "R" : "L", cx - R * .7, cy - R * .2);
      });
    } else if (modo === "estrellas") {  // viaje entre estrellas: la velocidad sigue la energía y el bombo empuja
      let energia = 0;
      for (let b = 0; b < BANDAS; b++) energia += niveles[b];
      const v = .004 + energia / BANDAS * .03 + bombo * .04;
      for (const e of estrellas) {
        e.z -= v;
        if (e.z <= .03) Object.assign(e, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1 });
        const lado = .8 + (1 - e.z) * 4.5;
        ctx.fillStyle = niveles[e.b] > .6 ? acido : e.b < 10 ? fuerte : claro;
        ctx.fillRect(W / 2 + e.x / e.z * W * .22, H / 2 + e.y / e.z * H * .45, lado, lado);
      }
    } else if (modo === "lissajous") {  // osciloscopio XY: izquierda contra derecha, con un cuarto de desfase
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .58, n = izq.length, q = n / 4;
      ctx.strokeStyle = acido; ctx.lineWidth = Math.max(1.2, W / 700);
      ctx.beginPath();
      for (let k = 0; k <= n; k++) { const x = cx + izq[k % n] * ganancia * R, y = cy + der[(k + q) % n] * ganancia * R * .8; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    } else {  // 3d: el espectro de los últimos segundos como un terreno de alambre que avanza hacia ti
      const fondo = colores.fondo;
      historia.forEach((fila, k) => {  // la cámara salta con el bombo
        const z = (k + 1) / historia.length, ancho = W * (.3 + .7 * z), x0 = (W - ancho) / 2, y0 = H * (.12 + .8 * z ** 1.3) - bombo * H * .06 * z;
        ctx.beginPath(); ctx.moveTo(x0, y0);
        for (let b = 0; b < BANDAS; b++) ctx.lineTo(x0 + b / (BANDAS - 1) * ancho, y0 - fila[b] * H * .38 * z);
        ctx.lineTo(x0 + ancho, y0);
        ctx.fillStyle = fondo; ctx.fill();
        ctx.strokeStyle = k === historia.length - 1 ? "#fff" : claro; ctx.globalAlpha = .25 + .75 * z; ctx.lineWidth = Math.max(1, W / 700); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  }
  return {
    dibujar,
    get modo() { return modo; },
    poner(m) { modo = m; try { localStorage.setItem("bm-visualizador", m); } catch {} }
  };
}

// 14.2: los doce modos nuevos del visualizador. Cada uno guarda su propio estado; reciben la señal (simulada
// o real) igual que los de antes: niveles (32 bandas, graves primero), onda, izq/der, bombo, pulso y golpe.
// Los de píxeles gruesos (fuego, plasma) se dibujan en un lienzo chico y se agrandan sin suavizar. Nada
// destella: lo que se prende se apaga de a poco (máximo 3 destellos por segundo, WCAG 2.3.1).
function modosNuevos(ctx, medida) {
  const media = (v, desde = 0, hasta = v.length) => { let t = 0; for (let k = desde; k < hasta; k++) t += v[k]; return t / (hasta - desde); };
  const rgb = color => { const m = /^#?([\da-f]{6})$/i.exec(color || ""); const n = parseInt(m ? m[1] : "ff372f", 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const azar = n => Math.floor(Math.random() * n);
  const chico = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d"), c.getContext("2d").createImageData(w, h)]; };
  const agrandar = (c, W, H) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, W, H); ctx.imageSmoothingEnabled = true; };
  // paleta de 256 tonos con los colores del estilo (de transparente a fuerte, claro, ácido y blanco)
  let paleta = null, paletaDe = "";
  const tonos = colores => {
    const clave = colores.fuerte + colores.claro + colores.acido;
    if (clave === paletaDe) return paleta;
    paletaDe = clave;
    const pasos = [[0, [0, 0, 0], 0], [.3, rgb(colores.fuerte), 210], [.62, rgb(colores.claro), 255], [.86, rgb(colores.acido), 255], [1, [255, 255, 255], 255]];
    paleta = Array.from({ length: 256 }, (_, k) => {
      const t = k / 255, j = pasos.findIndex(p => p[0] >= t), [t1, c1, a1] = pasos[Math.max(1, j)], [t0, c0, a0] = pasos[Math.max(0, j - 1)];
      const f = (t - t0) / (t1 - t0 || 1);
      return [...mezclar(c0, c1, f), Math.round(a0 + (a1 - a0) * f)];
    });
    return paleta;
  };
  const [lienzoFuego, ctxFuego, imgFuego] = chico(128, 24), calor = new Uint8Array(128 * 26);
  const [lienzoPlasma, ctxPlasma, imgPlasma] = chico(96, 16);
  let tPlasma = 0;
  const anillos = Array.from({ length: 16 }, (_, k) => ({ z: (k + 1) / 16, c: k % 3 }));
  let lluvia = [], lluviaDe = "";
  const GLIFOS = "0123456789ABCDEF$#@%&*+=<>?/\\|";
  const cohetes = [], chispas = [], ondas = [];
  let kEsp = .4, lEsp = .6;
  const edificios = [];
  let estrellasCiudad = null;
  const pista = new Float32Array(16);
  const trazo = new Float32Array(260), latidos = [];
  let faseLatido = -1, ahoraLatido = 0;
  const QRS = [0, .08, .14, .06, 0, -.16, 1, -.38, 0, .04, .1, .18, .24, .18, .08, 0];
  let mirada = 0, parpado = 0, proximoPestaneo = 90, cuadroOjo = 0;
  const ecos = [];
  let barridoAntes = 0;
  return {
    tunel({ niveles, bombo, pulso }) {  // anillos que vienen hacia ti, deformados por el espectro
      const { W, H, colores } = medida(), cx = W / 2, cy = H / 2, v = .004 + media(niveles) * .02 + bombo * .012;
      for (const a of anillos) { a.z -= v; if (a.z <= .06) { a.z += 1; a.c = (a.c + 1) % 3; } }
      [...anillos].sort((p, q) => q.z - p.z).forEach(a => {
        const f = .09 / a.z, rx = W * .5 * f, ry = H * .55 * f;
        ctx.beginPath();
        for (let j = 0; j <= 48; j++) {
          const ang = j / 48 * Math.PI * 2 + pulso * Math.PI / 48, b = j % 48 < 24 ? j % 48 : 47 - j % 48, r = 1 + niveles[Math.floor(b * BANDAS / 24)] * .3;
          const x = cx + Math.cos(ang) * rx * r, y = cy + Math.sin(ang) * ry * r;
          j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = [colores.fuerte, colores.claro, colores.acido][a.c];
        ctx.globalAlpha = Math.min(1, (1 - a.z) * 1.5);
        ctx.lineWidth = Math.max(1, 2.5 * f);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    },
    matriz({ niveles }) {  // lluvia de caracteres: cada columna cae al ritmo de su banda
      const { W, H, colores } = medida(), tam = Math.max(10, Math.round(H / 8)), cw = Math.round(tam * .72), cols = Math.ceil(W / cw), filas = Math.ceil(H / tam) + 1;
      if (lluviaDe !== W + "x" + H) {
        lluviaDe = W + "x" + H;
        lluvia = Array.from({ length: cols }, () => ({ y: Math.random() * filas, glifos: Array.from({ length: filas }, () => azar(GLIFOS.length)) }));
      }
      ctx.font = "700 " + tam + "px monospace";
      ctx.textBaseline = "top";
      lluvia.forEach((col, c) => {
        const nivel = niveles[Math.floor(c / cols * BANDAS)], largo = 2 + nivel * filas * 1.2;
        col.y += .06 + nivel * .45;
        if (col.y - largo > filas) col.y = -Math.random() * 4;
        if (Math.random() < .08) col.glifos[azar(filas)] = azar(GLIFOS.length);
        for (let f = Math.max(0, Math.floor(col.y - largo)); f <= Math.min(filas - 1, Math.floor(col.y)); f++) {
          const d = col.y - f;
          ctx.globalAlpha = Math.max(0, 1 - d / largo);
          ctx.fillStyle = d < 1 ? "#fff" : d < 3 ? colores.acido : colores.claro;
          ctx.fillText(GLIFOS[col.glifos[f]], c * cw, f * tam);
        }
      });
      ctx.globalAlpha = 1;
    },
    fuego({ niveles, bombo }) {  // el fuego de los demos de los 90: el calor entra por abajo según cada banda
      const { W, H, colores } = medida(), w = 128, h = 24, lut = tonos(colores);
      for (let x = 0; x < w; x++) {
        const nivel = niveles[Math.floor(x / w * BANDAS)];
        calor[(h + 1) * w + x] = calor[h * w + x] = Math.min(255, nivel * 300 * (.7 + bombo * .5) + azar(40));
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const abajo = (y + 1) * w, i = (x + w - 1) % w, d = (x + 1) % w;
        const v = (calor[abajo + i] + calor[abajo + x] + calor[abajo + d] + calor[(y + 2) * w + x]) / 4.04 - .3;
        calor[y * w + x] = v > 0 ? v : 0;
      }
      const px = imgFuego.data;
      for (let k = 0; k < w * h; k++) { const c = lut[calor[k]]; px[k * 4] = c[0]; px[k * 4 + 1] = c[1]; px[k * 4 + 2] = c[2]; px[k * 4 + 3] = c[3]; }
      ctxFuego.putImageData(imgFuego, 0, 0);
      agrandar(lienzoFuego, W, H);
    },
    plasma({ niveles, bombo }) {  // plasma de la demoscene: anda más rápido con la energía; el bombo lo ondula
      const { W, H, colores } = medida(), w = 96, h = 16, lut = tonos(colores), medios = media(niveles, 8, 20);
      tPlasma += .03 + media(niveles) * .12;
      const px = imgPlasma.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = x - w / 2, dy = (y - h / 2) * 3;
        const v = Math.sin(x * .13 + tPlasma) + Math.sin(y * .5 - tPlasma * 1.3) + Math.sin((x + y * 2) * .07 + tPlasma * .7) + Math.sin(Math.sqrt(dx * dx + dy * dy) * (.25 + bombo * .2) - tPlasma * 2);
        const c = lut[Math.max(0, Math.min(255, Math.round((v + 4) / 8 * 200 + medios * 55)))], k = (y * w + x) * 4;
        px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = Math.round(c[3] * (.45 + medios * .55));
      }
      ctxPlasma.putImageData(imgPlasma, 0, 0);
      agrandar(lienzoPlasma, W, H);
    },
    cohetes({ niveles, bombo, golpe }) {  // con cada bombo sube un cohete; revienta en chispas de su color
      const { W, H, colores } = medida(), energia = media(niveles), paleta = [colores.fuerte, colores.claro, colores.acido];
      if ((golpe || Math.random() < energia * .04) && cohetes.length < 6) cohetes.push({ x: W * (.1 + Math.random() * .8), y: H, vy: -H * (.045 + energia * .03), c: paleta[azar(3)] });
      for (let k = cohetes.length - 1; k >= 0; k--) {
        const q = cohetes[k];
        q.y += q.vy; q.vy += H * .0018;
        ctx.fillStyle = "#fff";
        ctx.fillRect(q.x - 1, q.y, 3, H * .05);
        if (q.vy >= 0) {
          cohetes.splice(k, 1);
          const n = Math.min(80, 24 + Math.round(energia * 60 + bombo * 20));
          for (let j = 0; j < n && chispas.length < 500; j++) {
            const a = Math.random() * Math.PI * 2, v = H * (.008 + Math.random() * .022);
            chispas.push({ x: q.x, y: q.y, vx: Math.cos(a) * v * 1.6, vy: Math.sin(a) * v, vida: 1, c: q.c });
          }
        }
      }
      const lado = Math.max(2, H / 70);
      for (let k = chispas.length - 1; k >= 0; k--) {
        const c = chispas[k];
        c.x += c.vx; c.y += c.vy; c.vy += H * .0007; c.vida -= .022;
        if (c.vida <= 0) { chispas.splice(k, 1); continue; }
        ctx.globalAlpha = c.vida;
        ctx.fillStyle = c.c;
        ctx.fillRect(c.x, c.y, lado, lado);
      }
      ctx.globalAlpha = 1;
    },
    gotas({ niveles, golpe }) {  // cada bombo es una gota que cae en el agua; los agudos, gotitas
      const { W, H, colores } = medida();
      if (golpe) ondas.push({ x: W * Math.random(), y: H * (.3 + Math.random() * .5), r: 0, v: H * .025, a: 1, c: colores.claro, g: 2.5 });
      if (media(niveles, 24) > .45 && Math.random() < .3) ondas.push({ x: W * Math.random(), y: H * (.2 + Math.random() * .7), r: 0, v: H * .012, a: .8, c: colores.acido, g: 1.2 });
      if (media(niveles, 0, 6) > .5 && Math.random() < .1) ondas.push({ x: W * Math.random(), y: H * .6, r: 0, v: H * .035, a: .7, c: colores.fuerte, g: 3 });
      for (let k = ondas.length - 1; k >= 0; k--) {
        const o = ondas[k];
        o.r += o.v; o.a -= .02;
        if (o.a <= 0 || ondas.length > 60) { ondas.splice(k, 1); continue; }
        ctx.globalAlpha = o.a;
        ctx.strokeStyle = o.c;
        ctx.lineWidth = Math.max(1, o.g * H / 150);
        for (const f of [1, .7]) { ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * f * 1.8, o.r * f * .4, 0, 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    },
    espiral({ niveles, bombo, pulso }) {  // espirógrafo: los medios cambian la rueda; los agudos, el lápiz
      const { W, H, colores } = medida(), cx = W / 2, cy = H / 2, R = H * .46, estirar = Math.min(3, W / H / 2);
      kEsp += (.22 + media(niveles, 8, 20) * .5 - kEsp) * .05;
      lEsp += (.35 + media(niveles, 20) * .9 - lEsp) * .05;
      const giro = pulso * Math.PI / 24, escala = 1 + bombo * .12;
      ctx.lineWidth = Math.max(1, W / 900);
      [[colores.fuerte, 0], [colores.acido, Math.PI]].forEach(([color, desfase]) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        for (let j = 0; j <= 720; j++) {
          const t = j / 720 * Math.PI * 14, q = (1 - kEsp) / kEsp * t;
          const x = (1 - kEsp) * Math.cos(t + giro + desfase) + lEsp * kEsp * Math.cos(q - giro), y = (1 - kEsp) * Math.sin(t + giro + desfase) - lEsp * kEsp * Math.sin(q - giro);
          j ? ctx.lineTo(cx + x * R * escala * estirar, cy + y * R * escala) : ctx.moveTo(cx + x * R * escala * estirar, cy + y * R * escala);
        }
        ctx.stroke();
      });
    },
    ciudad({ niveles, bombo }) {  // ciudad de noche que pasa: la altura de cada edificio sale de los graves
      const { W, H, colores } = medida(), v = W * (.0015 + media(niveles) * .006);
      estrellasCiudad ||= Array.from({ length: 40 }, () => [Math.random(), Math.random() * .55]);
      ctx.fillStyle = "rgba(255,255,255,.55)";
      for (const [x, y] of estrellasCiudad) ctx.fillRect(x * W, y * H, 2, 2);
      ctx.fillStyle = colores.claro;
      ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.arc(W * .86, H * .24, H * .12 * (1 + bombo * .15), 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      for (const e of edificios) e.x -= v;
      while (edificios.length && edificios[0].x + edificios[0].w < 0) edificios.shift();
      let borde = edificios.length ? edificios[edificios.length - 1].x + edificios[edificios.length - 1].w : 0;
      while (borde < W) {
        const w = W * (.03 + Math.random() * .045), banda = azar(BANDAS);
        edificios.push({ x: borde + W * .004, w, h: H * (.22 + media(niveles, 0, 8) * .5 + Math.random() * .22), banda, semilla: azar(9999) });
        borde += w + W * .004;
      }
      const vw = Math.max(3, H / 30);
      for (const e of edificios) {
        ctx.fillStyle = "#0a0f0c";
        ctx.fillRect(e.x, H - e.h, e.w, e.h);
        ctx.strokeStyle = colores.fuerte;
        ctx.lineWidth = 1;
        ctx.strokeRect(e.x + .5, H - e.h + .5, e.w - 1, e.h);
        const nivel = niveles[e.banda];
        for (let y = H - e.h + vw; y < H - vw; y += vw * 2) for (let x = e.x + vw; x < e.x + e.w - vw; x += vw * 2) {
          const h = (e.semilla * 31 + Math.round(x - e.x) * 7 + Math.round(y) * 13) % 100;
          if (h < nivel * 90) { ctx.fillStyle = h % 3 ? colores.acido : colores.claro; ctx.fillRect(x, y, vw, vw); }
        }
      }
    },
    disco({ niveles, pulso }) {  // pista de baile: cada columna es una banda y sus baldosas se encienden y se apagan de a poco
      const { W, H } = medida(), cols = 16, filas = 5, gw = W / cols, gh = H / filas;
      for (let c = 0; c < cols; c++) pista[c] = Math.max(media(niveles, c * 2, c * 2 + 2), pista[c] - .03);
      for (let c = 0; c < cols; c++) for (let f = 0; f < filas; f++) {
        const prendida = pista[c] * filas * 1.15 > filas - 1 - f, matiz = (c * 23 + f * 40 + pulso * 8) % 360;
        ctx.fillStyle = prendida ? `hsl(${matiz},95%,${45 + pista[c] * 20}%)` : `hsl(${matiz},40%,10%)`;
        ctx.fillRect(c * gw + 2, f * gh + 2, gw - 4, gh - 4);
        if (prendida) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(c * gw + 4, f * gh + 4, gw * .3, gh * .18); }
      }
    },
    latido({ niveles, bombo, golpe }) {  // monitor de latidos: cada bombo es un latido; arriba, las pulsaciones por minuto
      const { W, H, colores } = medida(), ahora = performance.now();
      if (golpe) { faseLatido = 0; latidos.push(ahora); ahoraLatido = bombo; }
      while (latidos.length && ahora - latidos[0] > 6000) latidos.shift();
      for (let paso = 0; paso < 2; paso++) {
        trazo.copyWithin(0, 1);
        let v = (Math.random() - .5) * media(niveles, 24) * .08;
        if (faseLatido >= 0) { v += QRS[faseLatido] * (.55 + ahoraLatido * .45); if (++faseLatido >= QRS.length) faseLatido = -1; }
        trazo[trazo.length - 1] = v;
      }
      ctx.strokeStyle = "rgba(61,255,110,.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < W; x += H / 6) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = 0; y < H; y += H / 6) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
      ctx.strokeStyle = colores.acido;
      ctx.lineWidth = Math.max(1.5, H / 90);
      ctx.beginPath();
      trazo.forEach((v, k) => { const x = k / (trazo.length - 1) * W, y = H * .6 - v * H * .5; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillRect(W - 4, H * .6 - trazo[trazo.length - 1] * H * .5 - 3, 6, 6);
      ctx.fillStyle = colores.claro;
      ctx.font = Math.round(H * .16) + "px monospace";
      ctx.textBaseline = "top";
      ctx.fillText("♥ " + String(latidos.length * 10).padStart(3, "0") + " LPM", H * .08, H * .06);
    },
    ojo({ niveles, izq, der, bombo }) {  // un ojo que escucha: la pupila con el bombo, el iris con el espectro, mira hacia el canal más fuerte
      const { W, H, colores } = medida(), cx = W / 2, cy = H / 2, w = Math.min(W * .3, H * 1.6), h = H * .44;
      const rms = a => Math.sqrt(a.reduce((t, v) => t + v * v, 0) / a.length);
      mirada += (Math.max(-1, Math.min(1, (rms(izq) - rms(der)) * 4)) - mirada) * .1;
      if (++cuadroOjo >= proximoPestaneo) { parpado = 1; proximoPestaneo = cuadroOjo + 100 + azar(80); }
      parpado = Math.max(0, parpado - .18);
      const abierto = 1 - Math.sin(parpado * Math.PI);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - w, cy);
      ctx.quadraticCurveTo(cx, cy - h * 2 * abierto, cx + w, cy);
      ctx.quadraticCurveTo(cx, cy + h * 2 * abierto, cx - w, cy);
      ctx.fillStyle = "#f4efe6";
      ctx.fill();
      ctx.clip();
      const ix = cx - mirada * w * .45, ri = h * .95;
      for (let b = 0; b < BANDAS; b++) {
        const a = b / BANDAS * Math.PI * 2;
        ctx.strokeStyle = b % 2 ? colores.fuerte : colores.claro;
        ctx.lineWidth = Math.max(2, ri / 10);
        ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * ri * .45, cy + Math.sin(a) * ri * .45); ctx.lineTo(ix + Math.cos(a) * ri * (.75 + niveles[b] * .35), cy + Math.sin(a) * ri * (.75 + niveles[b] * .35)); ctx.stroke();
      }
      ctx.fillStyle = "#050505";
      ctx.beginPath(); ctx.arc(ix, cy, ri * (.3 + bombo * .2), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(ix - ri * .2, cy - ri * .25, ri * .1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = colores.acido;
      ctx.lineWidth = Math.max(2, H / 60);
      ctx.beginPath();
      ctx.moveTo(cx - w, cy);
      ctx.quadraticCurveTo(cx, cy - h * 2 * abierto, cx + w, cy);
      ctx.quadraticCurveTo(cx, cy + h * 2 * abierto, cx - w, cy);
      ctx.stroke();
    },
    radar({ niveles, pulso }) {  // radar: el barrido da una vuelta cada 8 tiempos y marca las bandas encendidas
      const { W, H, colores } = medida(), cx = W / 2, cy = H / 2, R = H * .46, barrido = pulso * Math.PI / 4 % (Math.PI * 2);
      ctx.strokeStyle = "rgba(61,255,110,.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const f of [.33, .66, 1]) { ctx.moveTo(cx + R * f, cy); ctx.arc(cx, cy, R * f, 0, Math.PI * 2); }
      ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.moveTo(0, cy); ctx.lineTo(cx - R - 8, cy); ctx.moveTo(cx + R + 8, cy); ctx.lineTo(W, cy);
      ctx.stroke();
      const desde = barridoAntes, hasta = barrido < desde ? barrido + Math.PI * 2 : barrido;
      for (let b = 0; b < BANDAS; b++) {
        let a = b / BANDAS * Math.PI * 2;
        if (a < desde) a += Math.PI * 2;
        if (a <= hasta && niveles[b] > .3) ecos.push({ a, r: R * (.15 + (1 - niveles[b]) * .8), vida: 1, b });
      }
      barridoAntes = barrido;
      for (let k = 0; k < 14; k++) {  // la estela del barrido
        ctx.fillStyle = `rgba(61,255,110,${.22 * (1 - k / 14)})`;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, barrido - (k + 1) * .06, barrido - k * .06); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = colores.acido;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(barrido) * R, cy + Math.sin(barrido) * R); ctx.stroke();
      for (let k = ecos.length - 1; k >= 0; k--) {
        const e = ecos[k];
        e.vida -= .012;
        if (e.vida <= 0 || ecos.length > 120) { ecos.splice(k, 1); continue; }
        ctx.globalAlpha = e.vida;
        ctx.fillStyle = e.b < 10 ? colores.fuerte : e.b < 21 ? colores.claro : colores.acido;
        const lado = Math.max(3, H / 40);
        ctx.fillRect(cx + Math.cos(e.a) * e.r - lado / 2, cy + Math.sin(e.a) * e.r - lado / 2, lado, lado);
        // a los lados, el eco de cada banda como una lectura en la escala
        ctx.fillRect(e.b < BANDAS / 2 ? (cx - R - 8) * e.b / (BANDAS / 2) : cx + R + 8 + (W - cx - R - 8) * (e.b - BANDAS / 2) / (BANDAS / 2), cy - lado * 2 * e.vida, lado, lado * 4 * e.vida);
      }
      ctx.globalAlpha = 1;
    }
  };
}

// Ventanita flotante del video, que se arrastra por la barra (con el mouse, el dedo o las flechas)
function ventanaFlotante(titulo) {
  const caja = nodo("div", "senal-flotante");
  caja.setAttribute("role", "region");
  caja.setAttribute("aria-label", "Video de la radio en vivo");
  const barra = nodo("div", "senal-flotante-barra", titulo);
  barra.title = "Arrástrala para moverla (o doble clic para cambiarla de esquina, o las flechas)";
  barra.setAttribute("aria-label", "Mover la ventana del video: flechas del teclado");
  const cuerpo = nodo("div", "senal-flotante-cuerpo");
  caja.append(barra, cuerpo);
  const mover = arrastrable(caja, barra);  // js/comun.js, el mismo de las ventanitas
  // Sin arrastrar (WCAG 2.5.7): doble clic o doble toque en la barra la manda a la esquina siguiente
  const esquinas = [[1, 1], [0, 1], [0, 0], [1, 0]];
  let esquina = 0;
  barra.addEventListener("dblclick", () => {
    const [ex, ey] = esquinas[esquina = (esquina + 1) % 4];
    mover(ex ? innerWidth : 0, ey ? innerHeight - (innerWidth < 761 ? 80 : 0) : 60);
  });
  addEventListener("resize", () => { if (caja.style.left) { const r = caja.getBoundingClientRect(); mover(r.left, r.top); } });
  return { caja, cuerpo };
}

// 14.2: una sola cosa suena a la vez en Warén FM (66.6 en vivo, su ventana suelta, frecuencia modulada,
// rotación semanal y su archivo, videoteca): la que empieza avisa y las demás se callan. Entre pestañas y
// ventanas del sitio el aviso va por BroadcastChannel (lo que llega de otra ventana siempre es «otro»).
const canalRadio = "BroadcastChannel" in window ? new BroadcastChannel("bm-radio") : null;
function avisarSonando(quien) {
  document.dispatchEvent(new CustomEvent("bm:sonando", { detail: quien }));
  canalRadio?.postMessage(quien);
}
function alSonarOtro(yo, callar) {
  document.addEventListener("bm:sonando", e => { if (e.detail !== yo) callar(); });
  canalRadio?.addEventListener("message", () => callar());
}

// Volumen como el de los discos: VOL silencia, la barra sube y baja y la cifra lo dice. En iPhone y iPad no
// aparece (Safari no deja que una página cambie el volumen: lo mandan los botones del teléfono).
function perillaVolumen(nombre, aplicar) {
  const caja = nodo("div", "disco-volumen");
  const silenciar = Object.assign(nodo("button", "disco-silenciar", "VOL"), { type: "button" });
  const perilla = Object.assign(nodo("input", "disco-nivel"), { type: "range", min: 0, max: 100, step: 1, value: VOLUMEN_INICIAL });
  const cifra = nodo("span", "disco-tiempo disco-cifra");
  caja.append(silenciar, perilla, cifra);
  const sonido = { nivel: VOLUMEN_INICIAL, mudo: false };
  const pintar = () => {
    perilla.value = sonido.nivel;
    perilla.style.setProperty("--lleno", (sonido.mudo ? 0 : sonido.nivel) + "%");
    silenciar.setAttribute("aria-pressed", String(sonido.mudo));
    cifra.textContent = sonido.mudo ? "MUDO" : String(sonido.nivel).padStart(3, "0");
    aplicar(sonido.nivel, sonido.mudo);
  };
  perilla.addEventListener("input", () => { sonido.nivel = Number(perilla.value); sonido.mudo = false; pintar(); });
  silenciar.addEventListener("click", () => { sonido.mudo = !sonido.mudo; pintar(); });
  caja.rotular = titulo => { silenciar.setAttribute("aria-label", "VOL: silenciar " + titulo); perilla.setAttribute("aria-label", "Volumen de " + titulo); };
  caja.rotular(nombre);
  caja.aplicar = () => aplicar(sonido.nivel, sonido.mudo);
  if (esIOS) caja.hidden = true;
  pintar();
  return caja;
}

// 14.2: el reproductor de la señal en vivo, aparte, para la página de la radio y para su ventana suelta
// (senal.html). El reloj manda (enElAire): todxs oyen el mismo segundo. El video va recortado a 200 × 113
// (14.2): el reproductor sigue de 200 × 200, el mínimo de YouTube, pero solo se ve el rectángulo del video.
// 19.4: el botón 66.6 de la barra negra (js/y2k.js) tintinea mientras la 66.6 suena, aquí o en su ventana aparte
// (senal.html usa este mismo reproductor): se le cuenta por el canal «bm-senal» y contesta cuando pregunta.
const canalSenal = "BroadcastChannel" in window ? new BroadcastChannel("bm-senal") : null;
// 19.5: seis frecuencias. La 66.6X mezcla todos los temas (intercalando frecuencias, ver enElAire); de la A a la E,
// cada tema según su columna «Frecuencia» de la planilla. Los nombres salen de la pestaña «Textos».
const FRECUENCIAS = ["X", "A", "B", "C", "D", "E"];
const NOMBRES_FRECUENCIA = { X: "WARÉN TERMOMIX", A: "TOLOZA SOUNDSYSTEMS", B: "JAHSURA CLASSICS", C: "RADIO MEMZ", D: "JUAN COLTREIN FM", E: "BASURISTÁN SUNSET" };
const nombreFrecuencia = f => window.BM_TEXTOS?.textos?.["radio.frecuencia." + f] || NOMBRES_FRECUENCIA[f];
// [[letra, temas]] de las que tienen algo que sonar (la X primero)
const listasDeFrecuencia = temas => FRECUENCIAS.map(f => [f, f === "X" ? temas : temas.filter(t => t.frecuencia === f)]).filter(([, l]) => l.length);
function reproductorEnVivo(temas, inicio, alCambiar = () => {}) {
  // 19.6: cuenta que suena solo cuando YouTube de verdad está sonando (antes bastaba con el reproductor armado,
  // y si el navegador no dejaba partir solo, el 66.6 tintineaba en silencio)
  const contar = () => canalSenal?.postMessage({ sonando: !!marco && reproduciendo, tema: marco && sonando >= 0 ? temas[sonando].titulo : "" });
  canalSenal?.addEventListener("message", e => { if (e.data?.pregunta && marco) contar(); });
  addEventListener("pagehide", () => { if (marco) canalSenal?.postMessage({ sonando: false }); });
  const recorte = nodo("div", "senal-recorte");
  const bloqueado = nodo("div", "en-vivo-bloqueado");
  bloqueado.hidden = true;
  recorte.append(bloqueado);
  let marco = null, sonando = -1, listo = false, reproduciendo = false, nivel = VOLUMEN_INICIAL, mudo = false;
  const mandar = (func, args = []) => marco?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
  const volumen = () => { mandar("setVolume", [nivel]); mandar(mudo ? "mute" : "unMute"); };
  // 14.1: con el reproductor ya andando, el tema siguiente se carga en el mismo (loadVideoById), como una
  // lista de YouTube: así sigue sonando con la pestaña en segundo plano. Recargar el iframe ahí no arrancaba.
  const poner = (ahora = Date.now()) => {
    const { i, segundo } = enElAire(temas, inicio, ahora);
    sonando = i;
    contar();
    marco.hidden = false;
    bloqueado.hidden = true;
    // 19.6: con la lista de argumentos (id, segundo): con el objeto, YouTube por mensaje ignoraba el segundo y el tema
    // partía de cero (se notaba al cambiar de frecuencia; entre temas parte de cero igual)
    if (listo) { mandar("loadVideoById", [temas[i].id, Math.floor(segundo)]); return; }
    reproduciendo = false;
    marco.src = "https://www.youtube-nocookie.com/embed/" + temas[i].id + "?autoplay=1&start=" + Math.floor(segundo) +
      "&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
  };
  // Mensajes del reproductor (con «listening» YouTube los manda): estado (para que el visualizador se
  // mueva solo cuando suena), pausa desde el video (se retoma: la radio no se pausa) y errores.
  addEventListener("message", e => {
    if (!marco || e.source !== marco.contentWindow) return;
    let datos;
    try { datos = JSON.parse(e.data); } catch { return; }
    const estado = datos.info?.playerState;
    if ((datos.event === "infoDelivery" || datos.event === "onReady") && !listo) { listo = true; volumen(); }
    if (datos.event === "infoDelivery" && estado !== undefined) {
      const antes = reproduciendo;
      reproduciendo = estado === 1;
      if (antes !== reproduciendo) contar();
      // 19.6: al empezar a sonar, si YouTube no quedó en el segundo que toca (al cambiar de frecuencia partía de
      // cero), se corre al segundo de la señal; así todxs siguen en el mismo
      if (reproduciendo && !antes && typeof datos.info.currentTime === "number") {
        const vivo = enElAire(temas, inicio);
        if (vivo.i === sonando && Math.abs(datos.info.currentTime - vivo.segundo) > 4) mandar("seekTo", [Math.floor(vivo.segundo), true]);
      }
      alCambiar();
      if (estado === 2) { mandar("seekTo", [Math.floor(enElAire(temas, inicio).segundo), true]); mandar("playVideo"); }
      // 14.1: terminó el video → el siguiente al tiro. El aviso del reproductor llega aunque la pestaña esté
      // en segundo plano (los relojes ahí se frenan hasta un minuto); se mira 1,5 s adelante por si el
      // video dura un poco menos que lo anotado.
      if (estado === 0) {
        const despues = Date.now() + 1500, { i, queda } = enElAire(temas, inicio, despues);
        if (i !== sonando) poner(despues); else setTimeout(() => poner(Date.now() + 1500), queda * 1000);  // terminó antes de lo anotado
      }
    }
    if (datos.event !== "onError") return;
    // 13.3: si quien tiene los derechos bloquea el tema fuera de YouTube, el reproductor avisa un error;
    // la señal no se salta (todos deben ir al mismo segundo): se tapa con un aviso hasta el tema siguiente.
    const { i, segundo, queda } = enElAire(temas, inicio);
    marco.hidden = true;
    bloqueado.hidden = false;
    window.sonidoEfecto?.("error");
    bloqueado.replaceChildren(
      nodo("p", "meta", "Señal interrumpida"),
      nodo("p", "", "«" + temas[i].titulo + "» está bloqueado fuera de YouTube. Sigue en " + minutos(queda) + "."),
      externo("Oírlo en YouTube", "https://www.youtube.com/watch?v=" + temas[i].id + "&t=" + Math.floor(segundo) + "s", "boton boton-secundario")
    );
  });
  return {
    recorte,
    get encendido() { return !!marco; },
    get reproduciendo() { return !!marco && reproduciendo; },
    encender() {
      marco = document.createElement("iframe");
      listo = false;
      marco.title = "66.6 EN VIVO en YouTube";
      marco.tabIndex = -1;  // 19.7: ni con el teclado se llega al video
      marco.allow = "autoplay; encrypted-media";
      // del mínimo de YouTube (200 × 200), y sin mouse (decisión del colectivo, 24-12): no se puede tocar ni
      // sale la info de YouTube al pasar encima
      marco.width = 200;
      marco.height = 200;
      marco.tabIndex = -1;
      marco.addEventListener("load", () => marco?.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"));
      recorte.prepend(marco);
      poner();
      avisarSonando("envivo");
    },
    apagar() { const habia = !!marco; marco?.remove(); marco = null; reproduciendo = false; bloqueado.hidden = true; alCambiar(); if (habia) contar(); },
    // cada segundo: si el tema cambió (terminó, o el navegador se quedó dormido), se carga el que toca
    revisar(i) { if (marco && i !== sonando) poner(); if (!marco) sonando = i; },
    volumen(n, m) { nivel = n; mudo = m; volumen(); },
    // 19.5: otra frecuencia: misma hora, otra lista; si estaba sonando, salta al tema y segundo que toca ahí
    cambiar(lista) { temas = lista; sonando = -1; if (marco) poner(); }
  };
}

function iniciarEnVivo(vivo = {}) {
  const caja = document.getElementById("en-vivo-radio");
  if (!caja) return;
  let temas = (vivo.temas || []).filter(t => t.id && t.segundos > 0 && !t.bloqueado);  // 18.6: sin duración o bloqueadas fuera de YouTube, no suenan
  const listas = listasDeFrecuencia(temas);
  const letrero = nodo("div", "en-vivo-letrero");
  letrero.setAttribute("aria-hidden", "true");
  const dial = nodo("span", "en-vivo-dial", "66.6X");
  letrero.append(nodo("span", "en-vivo-aire", "AL AIRE"), dial);
  const texto = nodo("div", "en-vivo-texto");
  if (!temas.length || !Date.parse(vivo.inicio)) {
    texto.append(
      nodo("p", "meta", "Señal continua · 24/7"),
      nodo("h3", "", "Warén FM al aire, todo el día"),
      nodo("p", "", "La misma selección sonando para todos al mismo tiempo, de día y de noche. Y cada tanto, en directo desde las tocatas.")
    );
    caja.append(letrero, texto);
    aBinario(texto);
    clausurar(caja);
    return;
  }
  caja.classList.add("al-aire");
  const ahora = nodo("h3", "en-vivo-tema");
  const avance = nodo("div", "en-vivo-avance");
  const relleno = nodo("span");
  avance.append(relleno);
  avance.setAttribute("role", "progressbar");
  avance.setAttribute("aria-label", "Avance del tema");
  avance.setAttribute("aria-valuemin", "0");
  avance.setAttribute("aria-valuemax", "100");
  // 14.2: Sintonizar es el botón de encendido de un equipo: tecla gruesa con su luz y el símbolo de encender
  const sintonizar = nodo("button", "en-vivo-sintonizar");
  sintonizar.type = "button";
  const rotuloSintonizar = nodo("span", "en-vivo-sintonizar-rotulo", "Sintonizar");
  sintonizar.append(nodo("span", "en-vivo-sintonizar-luz"), nodo("span", "en-vivo-sintonizar-icono", "⏻"), rotuloSintonizar);
  sintonizar.querySelectorAll(".en-vivo-sintonizar-luz, .en-vivo-sintonizar-icono").forEach(e => e.setAttribute("aria-hidden", "true"));
  texto.append(ahora, avance);
  // Visualizador a todo el ancho, con sus modos abajo
  const pantallaVisual = nodo("div", "en-vivo-visual");
  const lienzo = nodo("canvas");
  lienzo.setAttribute("aria-hidden", "true");
  pantallaVisual.append(lienzo);
  const visual = visualizador(lienzo);
  const modos = nodo("div", "en-vivo-modos");
  modos.setAttribute("role", "group");
  modos.setAttribute("aria-label", "Tipo de visualizador");
  MODOS_VISUAL.forEach(([m, nombre]) => {
    const b = nodo("button", "en-vivo-modo", nombre);
    b.type = "button";
    b.setAttribute("aria-pressed", String(visual.modo === m));
    b.addEventListener("click", () => {
      visual.poner(m);
      contarHecho("visuales", m, MODOS_VISUAL.length);  // ESTIMULACIÓN (5 distintos) y SINESTESIA (todos)
      modos.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      dibujarUna();
    });
    modos.append(b);
  });
  // 13.9: perilla «Visual reactivo», entre simulado y real (ver senalReal). Antes de pedir permiso, una
  // ventanita explica por qué se pide y qué se hace con el sonido.
  let real = null;
  const perilla = nodo("button", "perilla-visual");
  perilla.type = "button";
  perilla.setAttribute("role", "switch");
  perilla.append(nodo("span", "perilla-rotulo", "VISUAL REACTIVO"), nodo("span", "perilla-lado", "SIMULADO"), nodo("span", "perilla-dial"), nodo("span", "perilla-lado", "REAL"));
  perilla.querySelectorAll(".perilla-rotulo, .perilla-lado, .perilla-dial").forEach(e => e.setAttribute("aria-hidden", "true"));
  const pintarPerilla = () => {
    perilla.setAttribute("aria-checked", String(!!real));
    perilla.setAttribute("aria-label", "Visual reactivo: " + (real ? "real (escucha esta pestaña)" : "simulado"));
  };
  const apagarReal = () => { real?.cerrar(); real = null; pintarPerilla(); };
  const puedeReal = !!navigator.mediaDevices?.getDisplayMedia && matchMedia("(pointer: fine)").matches;
  if (!puedeReal) { perilla.disabled = true; perilla.title = "La señal real funciona en Chrome o Edge de computador"; }
  perilla.addEventListener("click", () => {
    if (real) return apagarReal();
    const r = perilla.getBoundingClientRect();
    window.ventanita?.({ titulo: "visual_reactivo.exe", icono: "ayuda", sonido: "blip", clase: "ventanita-larga",
      donde: { x: Math.max(8, r.left - 410) + scrollX, y: Math.max(60, r.top - 300) + scrollY },  // a la izquierda, sobre el visualizador
      texto: "YouTube no deja que una página escuche su reproductor. Para que el visualizador reaccione al sonido de verdad, el navegador tiene que dejar que esta página escuche su propia pestaña. Al seguir, te pregunta qué compartir: elige esta pestaña y deja marcado «Compartir audio». El sonido se analiza solo en tu computador: no se graba, no se guarda y no se manda a ningún lado. Lo cortas cuando quieras volviendo a «Simulado» o con «Dejar de compartir».",
      acciones: [["Compartir esta pestaña", ({ dice, quitar }) => {
        navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 1 }, audio: { suppressLocalAudioPlayback: false }, preferCurrentTab: true, selfBrowserSurface: "include", surfaceSwitching: "exclude", systemAudio: "exclude" })
          .then(flujo => {
            if (!flujo.getAudioTracks().length) {
              flujo.getTracks().forEach(t => t.stop());
              dice.textContent = "No llegó el audio. Vuelve a intentarlo y deja marcado «Compartir audio de la pestaña».";
              return;
            }
            real = senalReal(flujo);
            pedirLogro("reactivo");
            flujo.getAudioTracks()[0].addEventListener("ended", apagarReal);  // «Dejar de compartir»
            pintarPerilla();
            quitar();
          })
          .catch(() => { dice.textContent = "No se compartió la pestaña. El visualizador sigue simulado."; });
        return true;
      }], ["Cancelar"]] });
  });
  pintarPerilla();
  const historial = nodo("details", "en-vivo-historial");
  const lista = nodo("ol");
  historial.append(nodo("summary", "", "Lo que sonó"), lista);
  const pie = nodo("div", "en-vivo-pie");
  pie.append(modos, perilla, historial);

  let sonando = -1, energia = 0, senal = senalDeTema(temas[0].id), letraVivo = listas[0][0];
  const reproductor = reproductorEnVivo(temas, vivo.inicio);
  const volumen = perillaVolumen("66.6 en vivo", (n, m) => reproductor.volumen(n, m));
  volumen.classList.add("en-vivo-volumen");
  // 19.5: el selector de frecuencia (provisorio: la página de la radio tendrá su remake)
  const frecuencias = nodo("div", "en-vivo-frecuencias");
  frecuencias.setAttribute("role", "group");
  frecuencias.setAttribute("aria-label", "Frecuencia");
  listas.forEach(([f, lista]) => {
    const b = Object.assign(nodo("button", "en-vivo-frecuencia", "66.6" + f), { type: "button", title: nombreFrecuencia(f) });
    b.setAttribute("aria-label", "66.6" + f + ": " + nombreFrecuencia(f));
    b.setAttribute("aria-pressed", String(f === "X"));
    b.addEventListener("click", () => {
      temas = lista;
      letraVivo = f;
      reproductor.cambiar(lista);
      dial.textContent = "66.6" + f;
      sonando = -1;
      frecuencias.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      pintar();
    });
    frecuencias.append(b);
  });
  const mandosVivo = nodo("div", "en-vivo-mandos");
  mandosVivo.append(sintonizar, volumen, frecuencias);
  caja.append(letrero, texto, mandosVivo, pantallaVisual, pie);
  const flotante = ventanaFlotante("señal_66.6.exe");
  // 14.2: sacar la señal a una ventana aparte (senal.html), que sigue sonando al cambiar de página
  const sacar = Object.assign(nodo("button", "senal-flotante-sacar", "⧉"), { type: "button", title: "Sacar a una ventana aparte (sigue sonando al cambiar de página)" });
  sacar.setAttribute("aria-label", "Sacar la señal a una ventana aparte");
  // Aquí sigue sonando hasta que se sintoniza allá (entonces avisa y esta se apaga sola)
  sacar.addEventListener("click", () => { open("senal.html", "senal666", VENTANA_IPOD); pedirLogro("magia"); });  // 15.4: SHADOW WIZARD MONEY GANG
  flotante.caja.querySelector(".senal-flotante-barra").append(sacar);
  flotante.cuerpo.append(reproductor.recorte);

  const pintarHistorial = () => lista.replaceChildren(...loQueSono(temas, vivo.inicio).map(({ tema, empezo, ahora: es }) => {
    const li = nodo("li", es ? "sonando" : "");
    li.append(nodo("time", "", horaCL(empezo)), document.createTextNode(" " + tema.titulo + (es ? " (sonando)" : "")));
    return li;
  }));
  const pintar = () => {
    const { i, segundo } = enElAire(temas, vivo.inicio);
    const pct = Math.min(100, segundo / temas[i].segundos * 100);
    if (i !== sonando || !ahora.textContent) {
      ahora.textContent = temas[i].titulo;
      senal = senalDeTema(temas[i].id);
      pintarHistorial();
      sonando = i;
    }
    relleno.style.clipPath = "inset(0 " + (100 - pct).toFixed(2) + "% 0 0)";  // 18.16: recorte, no ancho (ver css/paginas/radio.css)
    avance.setAttribute("aria-valuenow", String(Math.round(pct)));
    reproductor.revisar(i);
  };
  const dibujarUna = () => {
    const { segundo } = enElAire(temas, vivo.inicio);
    visual.dibujar(real ? real.leer(segundo) : senal(segundo, reproductor.encendido ? Math.max(energia, .5) : .15));
  };
  bucleVisible(pantallaVisual, 24, () => {
    const { segundo } = enElAire(temas, vivo.inicio);
    energia += ((reproductor.reproduciendo ? 1 : reproductor.encendido ? .12 : .06) - energia) * .08;
    visual.dibujar(real ? real.leer(segundo) : senal(segundo, energia));
  });

  const apagar = () => {
    if (!reproductor.encendido) return;
    reproductor.apagar();
    flotante.caja.remove();
    rotuloSintonizar.textContent = "Sintonizar";
    sintonizar.setAttribute("aria-pressed", "false");
    caja.classList.remove("sintonizada");
    document.querySelector("#en-vivo .modelo-3d")?.setAttribute("data-rapidez", "1");  // el CD gira lento apagado
    window.sonidoEfecto?.("cinta_frena");
  };
  sintonizar.setAttribute("aria-pressed", "false");
  sintonizar.addEventListener("click", () => {
    if (reproductor.encendido) return apagar();  // segunda vez: apagar
    document.body.append(flotante.caja);
    reproductor.encender();
    volumen.aplicar();
    rotuloSintonizar.textContent = "Apagar";
    sintonizar.setAttribute("aria-pressed", "true");
    caja.classList.add("sintonizada");
    document.querySelector("#en-vivo .modelo-3d")?.setAttribute("data-rapidez", "3");  // y rápido sonando
    window.sonidoEfecto?.("conexion");
    pedirLogro("sintonia");
  });
  alSonarOtro("envivo", apagar);
  // OYENTE DE FONDO: media hora seguida con la radio en vivo sonando (se cuenta de a un segundo)
  let segundosOyendo = 0;
  setInterval(() => {
    segundosOyendo = reproductor.reproduciendo ? segundosOyendo + 1 : 0;
    if (segundosOyendo === 1800) pedirLogro("oyente30");
    if (segundosOyendo && segundosOyendo % 60 === 0) document.dispatchEvent(new CustomEvent("bm:minuto-en-vivo", { detail: { frecuencia: letraVivo } }));  // 15.4: las 66 horas
  }, 1000);
  pintar();
  dibujarUna();
  setInterval(pintar, 1000);
}

function iniciarRadio(radio, tocatas, datosRadio = {}) {
  iniciarEnVivo(radio?.enVivo);
  // Frecuencia modulada (11.5, más compacta): la pantalla con el medidor y un reproductor como los de la
  // rotación semanal, sin el CD. A la derecha quedan las transmisiones oficiales.
  const equipo = document.getElementById("radio-equipo");
  const panel = nodo("div", "tocadiscos tocadiscos-fm");
  const frente = nodo("div", "disco-equipo radio-frente");
  const pantalla = nodo("div", "pantalla-fm");
  const tipoPrograma = nodo("p", "meta");
  const tituloPrograma = nodo("h3");
  const medidor = nodo("div", "medidor");
  medidor.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 52; i++) {
    const barra = nodo("i");
    barra.style.height = (16 + 76 * Math.abs(Math.sin(i * .66) * Math.cos(i * .21))) + "%";
    barra.style.setProperty("--fase", (-i * .053) + "s");
    medidor.append(barra);
  }
  const mandos = nodo("div", "disco-mandos");
  const play = nodo("button", "tecla-casetera tecla-play");
  const pausa = nodo("button", "tecla-casetera tecla-pausa");
  play.type = pausa.type = "button";
  play.innerHTML = '<span aria-hidden="true">▶</span>';
  pausa.innerHTML = '<span aria-hidden="true">❚❚</span>';
  play.setAttribute("aria-pressed", "false");
  pausa.setAttribute("aria-pressed", "false");
  mandos.append(play, pausa);
  pantalla.append(tipoPrograma, tituloPrograma, medidor, mandos);
  const audio = nodo("audio");
  audio.preload = "metadata";
  const progreso = nodo("div", "disco-progreso");
  const avance = Object.assign(nodo("input", "disco-avance"), { type: "range", min: 0, max: 1000, value: 0, step: 1 });
  const reloj = nodo("span", "disco-tiempo", "0:00 / --:--");
  progreso.append(avance, reloj);
  const volumen = perillaVolumen("la frecuencia modulada", (nivel, mudo) => { audio.volume = nivel / 100; audio.muted = mudo; });
  const estadoAudio = nodo("p", "subdato estado-fm");
  estadoAudio.setAttribute("role", "status");
  frente.append(pantalla, audio, progreso, volumen, estadoAudio);
  panel.append(frente);
  equipo.append(panel);

  let arrastrando = false;
  const pintarTiempo = () => {
    const total = isFinite(audio.duration) ? audio.duration : 0;
    if (!arrastrando) avance.value = total ? Math.round(1000 * audio.currentTime / total) : 0;
    avance.style.setProperty("--lleno", (avance.value / 10) + "%");
    reloj.textContent = minutos(audio.currentTime || 0) + " / " + (total ? minutos(total) : "--:--");
  };
  for (const evento of ["timeupdate", "loadedmetadata", "durationchange", "emptied"]) audio.addEventListener(evento, pintarTiempo);
  avance.addEventListener("input", () => { arrastrando = true; avance.style.setProperty("--lleno", (avance.value / 10) + "%"); });
  avance.addEventListener("change", () => {
    arrastrando = false;
    if (isFinite(audio.duration)) audio.currentTime = audio.duration * avance.value / 1000;
  });
  // Teclas de casetera: la que está sonando queda hundida
  const pintarTeclas = () => {
    const sonando = !audio.paused && !audio.ended;
    play.setAttribute("aria-pressed", String(sonando));
    pausa.setAttribute("aria-pressed", String(audio.paused && audio.currentTime > 0 && !audio.ended));
  };
  play.addEventListener("click", () => audio.play().catch(() => { estadoAudio.textContent = "No se pudo reproducir este audio."; }));
  pausa.addEventListener("click", () => audio.pause());
  for (const evento of ["play", "pause", "ended", "emptied"]) audio.addEventListener(evento, pintarTeclas);

  function cargarPrograma(programa) {
    audio.pause();
    audio.src = ruta(programa.audio);
    estadoAudio.textContent = "";
    tituloPrograma.textContent = programa.titulo;
    tipoPrograma.textContent = programa.tipo || "";
    play.setAttribute("aria-label", "Reproducir " + programa.titulo);
    pausa.setAttribute("aria-label", "Pausar " + programa.titulo);
    avance.setAttribute("aria-label", "Avance de " + programa.titulo);
    volumen.rotular(programa.titulo);
  }
  audio.addEventListener("playing", () => { equipo.classList.add("suena"); estadoAudio.textContent = ""; });
  audio.addEventListener("play", () => avisarSonando("fm"));  // 14.2: una cosa a la vez
  alSonarOtro("fm", () => audio.pause());
  for (const evento of ["pause", "ended", "emptied", "error"]) {
    audio.addEventListener(evento, () => equipo.classList.remove("suena"));
  }
  audio.addEventListener("error", () => { estadoAudio.textContent = "No se pudo cargar este audio."; });
  const programas = radio.programas || [];
  if (programas.length) {
    if (programas.length > 1) {
      const selector = nodo("select", "selector-programa");
      selector.setAttribute("aria-label", "Elegir programa");
      programas.forEach((p, i) => selector.add(new Option(p.titulo, String(i))));
      selector.addEventListener("change", () => cargarPrograma(programas[Number(selector.value)]));
      frente.prepend(selector);
    }
    cargarPrograma(programas[0]);
  } else equipo.replaceChildren(nodo("p", "ticket-vacio", "La próxima emisión se anunciará aquí."));

  iniciarTransmisiones(radio.transmisiones || []);
  iniciarCodec(radio.codec || {}, datosRadio);
  iniciarRotacion(radio, datosRadio.artistas || []);
  iniciarVideoteca(radio);
}

// Videoteca (11.5): arriba de la tele, dos botones. VIDEOTECA BM es la videoteca de siempre; WARÉN XM
// muestra la tele rota en estática y una guía de canales encriptados (0 y 1), clausurada mientras no abre.
function iniciarVideoteca(radio) {
  const bm = document.getElementById("videoteca");
  const xm = document.getElementById("xm");
  iniciarVideos(bm, radio.videos || [], { azar: true, presenta: "VIDEOTECA BM PRESENTA:" });
  // Warén XM siempre tiene un canal de pura estática, al final del dial.
  const estatica = { estatica: true, titulo: radio.estatica?.titulo || "Estática de protesta", texto: radio.estatica?.texto || "" };
  let xmListo = false;
  const montarXm = () => {
    if (xmListo) return;
    xmListo = true;
    if (radio.xmProximamente || !(radio.xm || []).length) {
      // Muchos canales sin sintonizar: el nombre de cada uno en 0 y 1, como Habla Basura
      const canales = Array.from({ length: 18 }, (_, i) => ({
        estatica: true, soloNieve: true, titulo: "Canal pirata " + (i + 1) + " sin sintonizar todavía", credito: "Señal de Warén XM"
      }));
      iniciarVideos(xm, canales, { marca: "WARÉN XM", rota: true, presenta: "WARÉN XM · SIN SEÑAL" });
      xm.querySelector(".tele-osd")?.remove();  // sin número de canal encima: solo nieve
      xm.classList.add("xm-proximamente");
      const guia = xm.querySelector(".tele-guia");
      if (guia) { aBinario(guia); clausurar(guia); }
    } else iniciarVideos(xm, [...radio.xm, estatica], { marca: "WARÉN XM", rota: true, presenta: "EN WARÉN XM:" });
  };
  const botones = [...document.querySelectorAll(".selector-tele-boton")];
  const elegir = cual => {
    for (const b of botones) b.setAttribute("aria-pressed", String(b.dataset.tele === cual));
    const mostrar = cual === "xm" ? xm : bm, ocultar = cual === "xm" ? bm : xm;
    ocultar.querySelector(".tele")?.apagar?.();  // que no siga sonando lo que quedó en la otra tele
    if (cual === "xm") montarXm();
    ocultar.hidden = true;
    mostrar.hidden = false;
  };
  botones.forEach(b => b.addEventListener("click", () => elegir(b.dataset.tele)));
  alSonarOtro("tele", () => [bm, xm].forEach(c => c?.querySelector(".tele")?.apagar?.()));  // 14.2: una cosa a la vez
  // Enlaces de antes de la 11.5: Warén XM tenía su propia sección
  if (/^#(waren-xm|xm)$/.test(location.hash)) {
    elegir("xm");
    history.replaceState(null, "", "#videoteca-seccion");
    document.getElementById("videoteca-seccion")?.scrollIntoView();
  }
}

// Transmisiones oficiales: los programas completos, para descargar desde un sitio externo.
function iniciarTransmisiones(lista) {
  const caja = document.getElementById("transmisiones");
  if (!caja) return;
  const validas = lista.filter(t => t && t.titulo);
  if (!validas.length) {
    // 13.8: carta de ajuste (barras de color de prueba) mientras no hay transmisiones
    const carta = nodo("div", "carta-ajuste");
    carta.append(nodo("p", "transmisiones-vacio", "Sin transmisiones todavía"), nodo("p", "carta-ajuste-pie", "66.6 · PRUEBA DE SEÑAL"));
    caja.append(carta);
    return;
  }
  const ul = nodo("ul", "transmisiones-lista");
  for (const t of validas) {
    const li = nodo("li");
    const texto = nodo("div");
    texto.append(nodo("strong", "", t.titulo));
    if (t.descripcion) texto.append(nodo("p", "", t.descripcion));
    li.append(texto);
    if (urlExterna(t.url)) li.append(externo("Descargar", t.url, "boton rojo"));
    ul.append(li);
  }
  caja.append(ul);
}

// Videos de YouTube: se ve la miniatura y el reproductor se carga solo al pulsar,
// así la página no carga YouTube (ni sus cookies) si nadie lo pide.
function idDeYoutube(url) {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("youtu.be")) return u.pathname.slice(1).split("/")[0];
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const partes = u.pathname.split("/");
    const i = partes.findIndex(p => p === "shorts" || p === "embed" || p === "live");
    return i >= 0 ? partes[i + 1] : "";
  } catch { return ""; }
}
function videoYoutube(video) {
  const tarjeta = nodo("article", "video-tarjeta");
  const id = idDeYoutube(video.url || "");
  const pantalla = nodo("div", "video-pantalla");
  if (!/^[\w-]{6,}$/.test(id)) {
    pantalla.classList.add("video-vacio");
    pantalla.append(nodo("span", "", "VIDEO POR CARGAR"));
    tarjeta.append(pantalla);
    return tarjeta;
  }
  const boton = nodo("button", "video-portada");
  boton.type = "button";
  boton.dataset.video = id;
  boton.setAttribute("aria-label", "Reproducir " + (video.titulo || "video") + " (carga YouTube)");
  const miniatura = imagen(copiaLocal("yt:" + id, "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"), "");
  miniatura.loading = "lazy";
  boton.append(miniatura, nodo("span", "video-play", "▶"));
  boton.addEventListener("click", () => {
    avisarSonando("tele");  // 14.2: una cosa a la vez
    const marco = document.createElement("iframe");
    marco.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    marco.title = video.titulo || "Video de YouTube";
    marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    marco.allowFullscreen = true;
    pantalla.replaceChildren(marco);
  }, { once: true });
  pantalla.append(boton);
  tarjeta.append(pantalla);
  if (video.titulo || video.credito) {
    const pie = nodo("div", "video-pie");
    if (video.titulo) pie.append(nodo("h3", "", video.titulo));
    if (video.credito) pie.append(nodo("p", "", video.credito));
    tarjeta.append(pie);
  }
  return tarjeta;
}
// Estática de protesta: un canal de pura nieve, con su texto encima. No descarga nada.
// La tarjeta trae su propio «detener», para apagar la nieve al cambiar de canal.
function canalDeEstatica(canal) {
  const tarjeta = nodo("article", "video-tarjeta");
  const pantalla = nodo("div", "video-pantalla estatica-protesta");
  const lienzo = nodo("canvas");
  lienzo.width = 320; lienzo.height = 180;
  lienzo.setAttribute("aria-hidden", "true");
  pantalla.append(lienzo);
  if (canal.titulo || canal.texto) {
    const texto = nodo("p", "estatica-texto");
    if (canal.titulo) texto.append(nodo("strong", "", canal.titulo));
    if (canal.texto) texto.append(nodo("span", "", canal.texto));
    pantalla.append(texto);
  }
  tarjeta.append(pantalla);
  const ctx = lienzo.getContext("2d", { alpha: false });
  const nieve = texturasDeRuido(5, 110, 60, 128).map(t => ctx.createPattern(t, "repeat"));
  let cuadro = 0;
  const dibujar = () => {
    ctx.setTransform(1, 0, 0, 1, -Math.random() * 128, -Math.random() * 128);
    ctx.fillStyle = nieve[cuadro++ % nieve.length];
    ctx.fillRect(0, 0, lienzo.width + 128, lienzo.height + 128);
  };
  dibujar();
  // Unos 16 cuadros por segundo, solo con la tele a la vista (10.1: bucleVisible de js/comun.js).
  const bucle = bucleVisible(lienzo, 16, dibujar);
  tarjeta.detener = () => bucle.soltar();
  return tarjeta;
}

// Televisor con canales (7.1): una pantalla y la lista de canales al lado. Cada canal es un video;
// al cambiar de canal hay un golpe de estática y el número de canal aparece en pantalla, como en una tele de verdad.
// YouTube sigue sin cargarse hasta que alguien aprieta play.
// Opciones: marca (nombre en el mueble), guia (lista de canales al lado), rota (pantalla trizada,
// para Warén XM), canal (enlace al canal de YouTube, como un botón más de la tele) y azar (9.10: botón
// «CH ?» que salta a un canal al azar, con nieve y el número dando vueltas como en la tocata aleatoria).
function iniciarVideos(caja, lista, { marca = "BASURA-VISIÓN", guia: conGuia = true, rota = false, canal = "", azar = false, presenta = "" } = {}) {
  if (!caja) return;
  const videos = lista.filter(v => v && (v.url || v.estatica));
  if (!videos.length) { caja.append(nodo("p", "transmisiones-vacio", "Sin señal por ahora.")); return; }
  const numero = i => String(i + 1).padStart(2, "0");
  const nombreDe = v => v.titulo || "Señal sin identificar";
  const tele = nodo("div", "tele");
  const mueble = nodo("div", "tele-mueble");
  const pantalla = nodo("div", "tele-pantalla");
  const osd = nodo("span", "tele-osd");
  osd.setAttribute("aria-hidden", "true");
  const nieve = nodo("span", "tele-nieve");
  nieve.setAttribute("aria-hidden", "true");
  const panelTele = nodo("div", "tele-panel");
  const anterior = nodo("button", "boton-sistema tele-boton", "CH ▼");
  const siguiente = nodo("button", "boton-sistema tele-boton", "CH ▲");
  anterior.type = siguiente.type = "button";
  anterior.setAttribute("aria-label", "CH ▼: canal anterior");
  siguiente.setAttribute("aria-label", "CH ▲: canal siguiente");
  const led = nodo("i", "tele-led");
  led.setAttribute("aria-hidden", "true");
  panelTele.append(nodo("span", "tele-marca", marca), led, anterior, siguiente);
  if (azar && videos.length > 1) {
    const dado = nodo("button", "boton-sistema tele-boton tele-azar", "CH ?");
    dado.type = "button";
    dado.setAttribute("aria-label", "CH ?: canal al azar");
    dado.addEventListener("click", () => canalAlAzar());
    panelTele.append(dado);
  } else if (urlExterna(canal)) {
    const youtube = externo("▶ YouTube", canal, "boton-sistema tele-boton tele-youtube");
    youtube.setAttribute("aria-label", "Ir al canal de YouTube (se abre en otra pestaña)");
    panelTele.append(youtube);
  }
  mueble.append(pantalla, panelTele);
  let trizadura = null;
  if (rota) {
    tele.classList.add("tele-rota");
    trizadura = nodo("span", "tele-trizadura");
    trizadura.setAttribute("aria-hidden", "true");
    trizadura.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-linecap="round" vector-effect="non-scaling-stroke">'
      + '<path vector-effect="non-scaling-stroke" d="M112 26 L160 6 M112 26 L150 0 M112 26 L160 30 M112 26 L138 90 M112 26 L96 90 M112 26 L60 62 L0 70 M112 26 L72 0 M112 26 L40 14 L0 10 M112 26 L126 54 L160 66" stroke-width="1.3" opacity=".6"/>'
      + '<path vector-effect="non-scaling-stroke" d="M104 20 L120 18 L124 32 L108 36 Z M98 12 L104 20 M120 18 L128 12 M124 32 L132 40 M108 36 L100 44" stroke-width="1.1" opacity=".85"/>'
      + '<path vector-effect="non-scaling-stroke" d="M86 34 L94 46 L82 50 M136 18 L144 24 L140 34 M70 60 L76 72 M118 60 L124 74" stroke-width=".8" opacity=".45"/></g>'
      + '<circle cx="112" cy="26" r="2.2" fill="#fff" opacity=".85"/></svg>';
  }
  const guia = nodo("div", "tele-guia");
  const ahora = nodo("div", "tele-ahora");
  ahora.setAttribute("aria-live", "polite");
  const canales = nodo("ol", "tele-canales");
  canales.setAttribute("aria-label", "Canales");
  const botones = videos.map((video, i) => {
    const boton = nodo("button", "tele-canal");
    boton.type = "button";
    boton.append(nodo("span", "tele-canal-numero", "CH " + numero(i)), nodo("span", "tele-canal-nombre", nombreDe(video)));
    if (video.credito) boton.append(nodo("small", "", video.credito));
    boton.addEventListener("click", () => sintonizar(i));
    const item = nodo("li");
    item.append(boton);
    canales.append(item);
    return boton;
  });
  guia.append(nodo("p", "tele-guia-titulo", "Guía de canales"), canales);
  tele.append(mueble);
  if (conGuia) tele.append(guia);
  else tele.classList.add("tele-sola");
  caja.append(tele);
  let actual = -1, esperaNieve = 0, esperaOsd = 0, alAire = null;
  function sintonizar(i, primera = false) {
    actual = (i + videos.length) % videos.length;
    const video = videos[actual];
    alAire?.detener?.();
    // soloNieve (11.5): canal sin sintonizar, la tele muestra pura estática sin texto encima
    const tarjeta = video.estatica ? canalDeEstatica(video.soloNieve ? {} : video) : videoYoutube({ ...video, titulo: video.titulo || "Canal " + numero(actual) });
    alAire = tarjeta;
    const nuevaPantalla = tarjeta.querySelector(".video-pantalla");
    pantalla.replaceChildren(nuevaPantalla, osd, nieve);
    if (trizadura) pantalla.append(trizadura);
    botones.forEach((b, n) => b.setAttribute("aria-pressed", String(n === actual)));
    // La guía se desplaza sola (sin mover la página) hasta dejar el canal elegido a la vista
    if (!primera && conGuia) {
      const caja = canales.getBoundingClientRect(), fila = botones[actual].getBoundingClientRect();
      if (fila.top < caja.top || fila.bottom > caja.bottom) canales.scrollBy({ top: fila.top - caja.top - (caja.height - fila.height) / 2, behavior: movimientoReducido.matches ? "auto" : "smooth" });
    }
    ahora.replaceChildren(nodo("span", "tele-ahora-numero", presenta || "AHORA EN CH " + numero(actual)), nodo("strong", "", nombreDe(video)));
    if (video.credito) ahora.append(nodo("span", "", video.credito));
    osd.textContent = conGuia ? "CH " + numero(actual) : "CH " + numero(actual) + (video.titulo ? " · " + video.titulo : "");
    clearTimeout(esperaOsd); clearTimeout(esperaNieve);
    tele.classList.add("con-osd");
    esperaOsd = setTimeout(() => tele.classList.remove("con-osd"), 2600);
    if (!primera && !movimientoReducido.matches) {
      tele.classList.add("cambiando");
      esperaNieve = setTimeout(() => tele.classList.remove("cambiando"), 380);
    }
  }
  // «CH ?»: nieve con el número girando hasta caer en un canal distinto del actual
  const rotuloAzar = nodo("span", "tele-azar-rotulo");
  rotuloAzar.setAttribute("aria-hidden", "true");
  let girandoAzar = 0;
  function canalAlAzar() {
    const destino = Number(sacarDelMazo("videos", videos.map((_, i) => String(i)), String(actual)));  // sin repetir hasta verlos todos
    if (movimientoReducido.matches) { sintonizar(destino); return; }
    clearInterval(girandoAzar);
    alAire?.detener?.();
    pantalla.querySelector("iframe")?.remove();  // que no siga sonando el video anterior bajo la nieve
    pantalla.append(rotuloAzar);
    tele.classList.add("cambiando", "al-azar");
    const inicio = performance.now();
    girandoAzar = setInterval(() => {
      const fin = performance.now() - inicio > 650;
      rotuloAzar.textContent = "CH " + numero(fin ? destino : Math.floor(Math.random() * videos.length));
      if (!fin) return;
      clearInterval(girandoAzar);
      setTimeout(() => {
        tele.classList.remove("al-azar");
        sintonizar(destino);
      }, 260);
    }, 55);
  }
  anterior.addEventListener("click", () => sintonizar(actual - 1));
  siguiente.addEventListener("click", () => sintonizar(actual + 1));
  sintonizar(0, true);
  guia.prepend(ahora);
  // Apagar (11.5): vuelve a poner la portada del canal actual, así se corta el video si estaba sonando
  tele.apagar = () => { if (pantalla.querySelector("iframe")) sintonizar(actual, true); };
}

// Rotación semanal (9.6; antes «En rotación»): la música de la semana, una semana por fila de la planilla («semanas»).
// Cada disco es un CD con la portada impresa (como en Poolsuite); al darle play gira y suena el tema
// desde YouTube, con el reproductor escondido. Sin YouTube, suena el de Spotify (también escondido).
// Nada de eso se carga hasta que alguien aprieta play.
const PLATAFORMAS_DISCO = [["spotify", "Spotify"], ["bandcamp", "Bandcamp"], ["youtube", "YouTube"]];
function semanasDeRotacion(radio) {
  if (Array.isArray(radio.semanas) && radio.semanas.length) return [...radio.semanas].sort((a, b) => a.semana - b.semana);
  // Formato anterior a la 9.6: una sola lista de temas
  const discos = (radio.rotacion || []).map(t => {
    const de = nombre => (t.enlaces || []).find(e => (e.plataforma || "").toLowerCase() === nombre)?.url || "";
    return { tema: t.tema, banda: t.banda, ciudad: t.ciudad, youtube: t.youtube, spotify: de("spotify"), bandcamp: de("bandcamp"), tocata: t.tocata };
  });
  return discos.length ? [{ semana: 1, discos }] : [];
}
function idDeSpotify(url) {
  const m = /open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/.exec(url || "");
  return m ? m[1] + "/" + m[2] : "";
}
let discoSonando = null;  // solo un disco suena a la vez
// Spotify trae su propio control remoto (iFrame API): se carga una sola vez, al primer play.
let apiSpotify = null;
function cargarApiSpotify() {
  apiSpotify ||= new Promise(listo => {
    window.onSpotifyIframeApiReady = listo;
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.head.append(script);
  });
  return apiSpotify;
}
// Giro del CD con algo de física (9.8): medido en Poolsuite, el disco llega a su velocidad máxima,
// unas 3 vueltas por segundo, en poco menos de 2 segundos, con aceleración pareja como un motor.
// Al pausar se va frenando de a poco. Con movimiento apagado no gira.
function giroDeCd(cd) {
  const VELOCIDAD = 1080;            // grados por segundo a toda marcha (3 vueltas por segundo)
  const ACELERACION = VELOCIDAD / 1.8;  // llega a toda marcha en 1,8 s
  const FRENADO = VELOCIDAD / 1.4;      // se detiene en 1,4 s
  let angulo = 0, velocidad = 0, meta = 0, ultimo = 0, pedido = 0;
  const paso = t => {
    const dt = Math.min(.05, (t - (ultimo || t)) / 1000);
    ultimo = t;
    velocidad = meta > velocidad ? Math.min(meta, velocidad + ACELERACION * dt) : Math.max(meta, velocidad - FRENADO * dt);
    angulo = (angulo + velocidad * dt) % 360;
    cd.style.transform = `rotate(${angulo.toFixed(2)}deg)`;
    if (meta === 0 && velocidad === 0) { pedido = 0; ultimo = 0; return; }
    pedido = requestAnimationFrame(paso);
  };
  return si => {
    meta = si && !movimientoReducido.matches ? VELOCIDAD : 0;
    if (!pedido && (meta || velocidad)) pedido = requestAnimationFrame(paso);
  };
}
// 9.7: un solo equipo manda. El reproductor de YouTube o Spotify queda escondido detrás del equipo
// y solo se oye. (Decisión del colectivo: YouTube y Spotify piden que su reproductor se vea; si algún
// día dejan de sonar escondidos, se vuelve a mostrar en radio.css.)
// 9.8: botones de casetera (play y pausa por separado, el que está apretado queda hundido),
// barra de avance que se puede arrastrar y botones de las plataformas con pictogramas.
// Volumen (11.2): cada disco tiene el suyo. Empieza en 80 y no se guarda entre visitas.
const VOLUMEN_INICIAL = 80;
const VENTANA_IPOD = "popup,width=450,height=710";  // 19.5: el iPod de senal.html cabe entero, sin barra
function discoDeRotacion(disco, artistas, eventos = {}) {
  const titulo = disco.tema + (disco.banda ? " de " + disco.banda : "");
  const youtube = idDeYoutube(urlExterna(disco.youtube) || "");
  const conYoutube = /^[\w-]{6,}$/.test(youtube);
  const spotify = idDeSpotify(urlExterna(disco.spotify) || "");
  const suena = conYoutube || !!spotify;
  const ficha = nodo("article", "disco-rotacion");
  // Portada: la copia local que hace la construcción; si falta, la imagen del video de YouTube.
  const clave = "disco:" + (urlExterna(disco.spotify) || urlExterna(disco.youtube) || urlExterna(disco.bandcamp) || "");
  const portada = copiaLocal(clave, "") || (conYoutube ? copiaLocal("yt:" + youtube, "https://i.ytimg.com/vi/" + youtube + "/hqdefault.jpg") : "");
  // El CD: la portada impresa en todo el disco, el brillo tornasol y el centro de plástico punteado.
  const cd = nodo("div", "cd");
  cd.setAttribute("aria-hidden", "true");
  if (portada) {
    const arte = imagen(portada, "");
    arte.loading = "lazy";
    arte.addEventListener("error", () => { arte.remove(); cd.classList.add("cd-liso"); });
    cd.append(arte);
  } else cd.classList.add("cd-liso");
  cd.append(nodo("span", "cd-brillo"), nodo("span", "cd-centro"));
  const girar = giroDeCd(cd);
  // La pantalla negra: de dónde es (arriba, en color secundario), el tema y la banda, y los mandos.
  const pantalla = nodo("div", "disco-pantalla");
  if (disco.ciudad) pantalla.append(nodo("p", "meta", "Desde " + disco.ciudad));
  // «de [[Banda]]» o «de [[A]] y [[B]]», con los corchetes a la vista (9.10): el nombre de quien tiene
  // ficha en el sitio lleva a ella; las bandas invitadas sin ficha quedan como texto
  const buscar = nombre => artistas.find(a => [a.nombre, ...(a.alias || [])].some(n => claveArtista(n) === claveArtista(nombre)));
  const autores = disco.artistas && disco.artistas.length ? disco.artistas : [disco.banda].filter(Boolean);
  const autoria = nodo("p", "rotacion-banda");
  autores.forEach((nombre, i) => {
    const artista = buscar(nombre);
    const marca = artista ? enlace("[[" + nombre + "]]", fichaArtistaURL(artista.id), "corchetes") : nodo("span", "corchetes", "[[" + nombre + "]]");
    if (artista) marca.title = "Ficha de " + artista.nombre;
    autoria.append(i === 0 ? "de " : i === autores.length - 1 ? " y " : ", ", marca);
  });
  pantalla.append(nodo("h3", "", disco.tema), autoria);
  const mandos = nodo("div", "disco-mandos");
  pantalla.append(mandos);
  const reproductor = nodo("div", "disco-video");
  reproductor.setAttribute("aria-hidden", "true");
  const progreso = nodo("div", "disco-progreso");
  const avance = Object.assign(nodo("input", "disco-avance"), { type: "range", min: 0, max: 1000, value: 0, step: 1 });
  avance.setAttribute("aria-label", "Avance de " + titulo);
  const reloj = nodo("span", "disco-tiempo", "0:00 / --:--");
  progreso.append(avance, reloj);
  // Volumen (9.10), donde antes iba «Ver ficha del artista». Desde la 11.2 cada disco manda solo el
  // suyo. YouTube lo obedece; el control remoto de Spotify no tiene volumen, así que en los discos
  // que suenan desde Spotify queda apagado.
  const sonido = { nivel: VOLUMEN_INICIAL, mudo: false };
  const volumen = nodo("div", "disco-volumen");
  const silenciar = nodo("button", "disco-silenciar", "VOL");
  silenciar.type = "button";
  silenciar.setAttribute("aria-pressed", "false");
  silenciar.setAttribute("aria-label", "VOL: silenciar " + titulo);
  const perilla = Object.assign(nodo("input", "disco-nivel"), { type: "range", min: 0, max: 100, step: 1, value: sonido.nivel });
  perilla.setAttribute("aria-label", "Volumen de " + titulo);
  const cifra = nodo("span", "disco-tiempo disco-cifra");
  volumen.append(silenciar, perilla, cifra);
  // En iPhone y iPad el volumen lo mandan solo los botones del teléfono (Safari no deja que una
  // página lo cambie), así que ahí el control no aparece
  if (esIOS) volumen.hidden = true;
  else if (!conYoutube) {
    perilla.disabled = silenciar.disabled = true;
    volumen.title = "Spotify no deja cambiar el volumen desde aquí: usa el del equipo";
  }
  let aplicarVolumen = () => {};
  const pintarVolumen = () => {
    perilla.value = sonido.nivel;
    perilla.style.setProperty("--lleno", (sonido.mudo ? 0 : sonido.nivel) + "%");
    silenciar.setAttribute("aria-pressed", String(sonido.mudo));
    cifra.textContent = sonido.mudo ? "MUDO" : String(sonido.nivel).padStart(3, "0");
  };
  const fijarVolumen = (nivel, mudo) => { Object.assign(sonido, { nivel, mudo }); pintarVolumen(); aplicarVolumen(); };
  pintarVolumen();
  perilla.addEventListener("input", () => fijarVolumen(Number(perilla.value), false));
  silenciar.addEventListener("click", () => fijarVolumen(sonido.nivel, !sonido.mudo));
  if (suena) {
    const play = nodo("button", "tecla-casetera tecla-play");
    const pausa = nodo("button", "tecla-casetera tecla-pausa");
    play.type = pausa.type = "button";
    play.innerHTML = '<span aria-hidden="true">▶</span>';
    pausa.innerHTML = '<span aria-hidden="true">❚❚</span>';
    play.setAttribute("aria-label", "Reproducir " + titulo);
    pausa.setAttribute("aria-label", "Pausar " + titulo);
    play.setAttribute("aria-pressed", "false");
    pausa.setAttribute("aria-pressed", "false");
    mandos.append(play, pausa);
    let marco = null, spot = null, cargado = false, duracion = 0, arrastrando = false;
    const mandar = (orden, args = []) => marco?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: orden, args }), "*");
    // estado: "parado" (las dos teclas arriba), "sonando" (play hundida) o "pausado" (pausa hundida)
    const poner = estado => {
      if (estado === "sonando" && !ficha.classList.contains("girando")) {
        avisarSonando("rotacion");  // 14.2: una cosa a la vez
        document.dispatchEvent(new CustomEvent("bm:rotacion"));  // 15.4: logros de la rotación semanal
      }
      play.setAttribute("aria-pressed", String(estado === "sonando"));
      pausa.setAttribute("aria-pressed", String(estado === "pausado"));
      ficha.classList.toggle("girando", estado === "sonando");
      girar(estado === "sonando");
      if (estado === "sonando" && discoSonando && discoSonando !== control) discoSonando.pausar();
      if (estado === "sonando") discoSonando = control;
      control.sonando = estado === "sonando";
      eventos.alCambiar?.(control, estado);
    };
    const mostrarTiempo = (actual, total) => {
      if (total > 0) duracion = total;
      if (!arrastrando && duracion) avance.value = Math.round(1000 * actual / duracion);
      avance.style.setProperty("--lleno", (avance.value / 10) + "%");
      reloj.textContent = minutos(actual || 0) + " / " + (duracion ? minutos(duracion) : "--:--");
      control.segundo = actual || 0;
      control.duracion = duracion;
      eventos.alAvanzar?.(control);
    };
    // Lo que el resto de la rotación (pasar al siguiente, la pantalla bloqueada) puede pedirle a este disco
    const control = {
      disco, portada, segundo: 0, duracion: 0,
      reproducir: () => play.click(),
      pausar: () => { if (!cargado) return; if (conYoutube) mandar("pauseVideo"); else spot?.pause(); poner("pausado"); },
      saltar: segundo => { if (!cargado) return; if (conYoutube) mandar("seekTo", [segundo, true]); else spot?.seek(segundo); },
      volumen: () => { if (!cargado || !conYoutube) return; mandar("setVolume", [sonido.mudo ? 0 : sonido.nivel]); }
    };
    aplicarVolumen = control.volumen;
    ficha.control = control;
    // Terminó el tema: las teclas se levantan y la rotación pasa al siguiente disco
    const terminar = () => { poner("parado"); eventos.alTerminar?.(control); };
    const abrir = () => {
      cargado = true;
      if (conYoutube) {
        marco = document.createElement("iframe");
        marco.title = titulo + " en YouTube";
        marco.tabIndex = -1;
        marco.allow = "autoplay; encrypted-media";
        marco.src = "https://www.youtube-nocookie.com/embed/" + youtube + "?autoplay=1&controls=0&disablekb=1&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
        // YouTube cuenta cómo va: estado, segundo actual y duración
        marco.addEventListener("load", () => {
          marco.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
          control.volumen();
        });
        addEventListener("message", e => {
          if (e.source !== marco.contentWindow) return;
          try {
            const info = JSON.parse(e.data).info || {};
            if (info.playerState === 1) { if (!control.conVolumen) { control.conVolumen = true; control.volumen(); } poner("sonando"); }
            else if (info.playerState === 2) poner("pausado");
            else if (info.playerState === 0 && ficha.classList.contains("girando")) terminar();
            if (typeof info.currentTime === "number" || typeof info.duration === "number") mostrarTiempo(info.currentTime ?? 0, info.duration ?? 0);
          } catch {}
        });
        reproductor.append(marco);
      } else {
        const lugar = nodo("div");
        reproductor.append(lugar);
        cargarApiSpotify().then(api => api.createController(lugar, { uri: "spotify:" + spotify.replace("/", ":"), width: 200, height: 80 }, c => {
          spot = c;
          c.addListener("ready", () => c.play());
          let ultimaPosicion = 0;
          c.addListener("playback_update", e => {
            const d = e.data || {};
            // Spotify no avisa «terminó»: se nota porque se detiene al final o vuelve a cero solo
            const fin = d.isPaused && d.duration > 0 && (d.position >= d.duration - 800 || (d.position === 0 && ultimaPosicion > d.duration - 3000));
            ultimaPosicion = d.position || 0;
            if (fin && ficha.classList.contains("girando")) terminar();
            else if (!d.isPaused) poner("sonando");
            else if (cargado && ficha.classList.contains("girando")) poner("pausado");
            mostrarTiempo((d.position || 0) / 1000, (d.duration || 0) / 1000);
          });
        }));
      }
      poner("sonando");
    };
    play.addEventListener("click", () => {
      if (!cargado) { abrir(); return; }
      if (conYoutube) mandar("playVideo"); else spot?.resume();
      poner("sonando");
    });
    pausa.addEventListener("click", () => {
      if (!cargado) return;
      if (conYoutube) mandar("pauseVideo"); else spot?.pause();
      poner("pausado");
    });
    avance.addEventListener("input", () => {
      arrastrando = true;
      avance.style.setProperty("--lleno", (avance.value / 10) + "%");
      if (duracion) reloj.textContent = minutos(duracion * avance.value / 1000) + " / " + minutos(duracion);
    });
    avance.addEventListener("change", () => {
      arrastrando = false;
      if (!duracion) return;
      const segundo = duracion * avance.value / 1000;
      control.saltar(segundo);
    });
  } else progreso.hidden = true;
  // Botones de las plataformas: pictogramas de cromo sobre colores propios, para que no parezcan mandos
  const enlaces = PLATAFORMAS_DISCO.filter(([campo]) => urlExterna(disco[campo]));
  if (enlaces.length) {
    const plataformas = nodo("ul", "plataformas-disco");
    plataformas.setAttribute("aria-label", "Escuchar " + disco.tema + " en");
    for (const [campo, nombre] of enlaces) {
      const li = nodo("li");
      const a = externo("", disco[campo], "plataforma-disco plataforma-" + campo);
      a.innerHTML = iconoCromo(tipoDeRed(nombre, disco[campo])[0]);
      a.append(nodo("span", "solo-lector", nombre));
      a.title = "Escuchar en " + nombre;
      li.append(a);
      plataformas.append(li);
    }
    mandos.append(plataformas);
  }
  const equipo = nodo("div", "disco-equipo");
  equipo.append(pantalla, progreso);
  if (suena) equipo.append(volumen);
  const plato = nodo("div", "tocadiscos");
  plato.append(equipo, cd);
  ficha.append(plato, reproductor);
  return ficha;
}
// Pantalla bloqueada del celular (9.9): título, banda, portada y los botones de reproducir, pausar,
// anterior y siguiente, con la Media Session del navegador. Como el sonido sale de YouTube o Spotify
// escondidos (en otro dominio), la página toca además un audio en silencio para que el teléfono
// le haga caso a ella. En iPhone y iPad no se usa ese silencio: allá un segundo audio puede
// cortar el de YouTube, así que el teléfono muestra los controles que ponga YouTube.
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let audioSilencio = null;
function silencio(si) {
  if (esIOS || !("mediaSession" in navigator)) return;
  if (si && !audioSilencio) {
    // 10 s de silencio hechos aquí mismo (WAV de 8 kHz): no se descarga nada
    const muestras = 80000, cabecera = new DataView(new ArrayBuffer(44));
    const texto = (o, t) => [...t].forEach((c, i) => cabecera.setUint8(o + i, c.charCodeAt(0)));
    texto(0, "RIFF"); cabecera.setUint32(4, 36 + muestras, true); texto(8, "WAVEfmt ");
    cabecera.setUint32(16, 16, true); cabecera.setUint16(20, 1, true); cabecera.setUint16(22, 1, true);
    cabecera.setUint32(24, 8000, true); cabecera.setUint32(28, 8000, true); cabecera.setUint16(32, 1, true);
    cabecera.setUint16(34, 8, true); texto(36, "data"); cabecera.setUint32(40, muestras, true);
    audioSilencio = new Audio(URL.createObjectURL(new Blob([cabecera, new Uint8Array(muestras).fill(128)], { type: "audio/wav" })));
    audioSilencio.loop = true;
  }
  if (!audioSilencio) return;
  if (si) audioSilencio.play().catch(() => {});
  else audioSilencio.pause();
}
function anunciarEnPantalla(control, estado, acciones) {
  if (!("mediaSession" in navigator)) return;
  const sesion = navigator.mediaSession;
  const { disco, portada } = control;
  const arte = portada ? [{ src: new URL(portada, location.href).href, sizes: "512x512", type: portada.endsWith(".webp") ? "image/webp" : "image/jpeg" }] : [];
  sesion.metadata = new MediaMetadata({ title: disco.tema, artist: disco.banda || "", album: "Rotación semanal · Warén FM", artwork: arte });
  sesion.playbackState = estado === "sonando" ? "playing" : estado === "pausado" ? "paused" : "none";
  for (const [accion, f] of Object.entries(acciones)) {
    try { sesion.setActionHandler(accion, f); } catch {}
  }
  silencio(estado === "sonando");
}
function posicionEnPantalla(control) {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState || !control.duracion) return;
  try { navigator.mediaSession.setPositionState({ duration: control.duracion, position: Math.min(control.segundo, control.duracion), playbackRate: 1 }); } catch {}
}

// Los eventos de una lista de discos que suenan en orden (la semana al aire o una semana archivada):
// al terminar un tema suena el siguiente (9.9) y la pantalla bloqueada ofrece anterior y siguiente.
function eventosDeLista(lista, extra = {}) {
  const sonables = () => lista().filter(Boolean);
  const vecino = (control, paso) => { const l = sonables(); return l[l.indexOf(control) + paso]; };
  return {
    alTerminar: control => vecino(control, 1)?.reproducir(),
    alAvanzar: control => { posicionEnPantalla(control); extra.alAvanzar?.(control); },
    alCambiar: (control, estado) => {
      extra.alCambiar?.(control, estado);
      anunciarEnPantalla(control, estado, {
        play: () => control.reproducir(),
        pause: () => control.pausar(),
        previoustrack: vecino(control, -1) ? () => vecino(control, -1).reproducir() : null,
        nexttrack: vecino(control, 1) ? () => vecino(control, 1).reproducir() : null,
        seekto: e => control.saltar(e.seekTime)
      });
    }
  };
}
const autoriaEnTexto = disco => {
  const autores = disco.artistas && disco.artistas.length ? disco.artistas : [disco.banda].filter(Boolean);
  return autores.length > 1 ? autores.slice(0, -1).join(", ") + " y " + autores[autores.length - 1] : autores[0] || "";
};
function iniciarRotacion(radio, artistas) {
  const caja = document.getElementById("rotaciones");
  if (!caja) return;
  alSonarOtro("rotacion", () => { if (discoSonando?.sonando) discoSonando.pausar(); });  // 14.2: una cosa a la vez (también el archivo semanal)
  const semanas = semanasDeRotacion(radio);
  if (!semanas.length) { caja.append(nodo("p", "transmisiones-vacio", "La selección de la semana se anunciará aquí.")); return; }
  // Arriba, solo la semana al aire (las que vienen son sorpresa); las anteriores bajan al archivo (9.10)
  const alAire = semanaAlAire(radio, semanas.length);
  const semana = semanas[alAire - 1];
  const rotulo = nodo("p", "semana-rotulo");
  rotulo.append(nodo("span", "semana-numero", "SEMANA " + String(semana.semana).padStart(2, "0")), nodo("span", "semana-estado", "AL AIRE"));
  let fichas = [];
  const eventos = eventosDeLista(() => fichas.map(f => f.control));
  fichas = (semana.discos || []).filter(d => d && d.tema).map(d => discoDeRotacion(d, artistas, eventos));
  const lista = nodo("div", "discos-rotacion");
  lista.append(...fichas);
  // Bajo el rótulo, una sola línea suelta (11.2: reemplaza la ventana rotación.txt)
  const invitacion = nodo("p", "semana-invitacion", "Sintoniza todos los lunes para enterarte de la nueva selección semanal, en exclusiva y en ");
  invitacion.append(nodo("span", "corchetes", "[[¡¡¡PRIMERA FILA!!!]]"));
  caja.append(rotulo, invitacion, lista);
  archivoSemanal(semanas.slice(0, alAire - 1), artistas);
}
// Archivo semanal (9.10): las semanas que ya pasaron, en formato simple. Cada tema es un botón del
// color complementario a su portada, con autor y título; suena ahí mismo con el mismo motor de los
// CD (el reproductor escondido va detrás del botón) y pasa solo al siguiente tema de esa semana.
function archivoSemanal(pasadas, artistas) {
  const caja = document.getElementById("archivo-semanal");
  if (!caja) return;
  caja.append(nodo("h3", "archivo-titulo", "ARCHIVO SEMANAL"));
  if (!pasadas.length) {
    caja.append(nodo("p", "archivo-vacio", "Archivo vacío por ahora."));
    return;
  }
  const colores = window.datosColores || {};
  for (const semana of pasadas) {
    const grupo = nodo("section", "archivo-semana");
    const nombre = "Semana " + semana.semana;
    grupo.setAttribute("aria-label", nombre);
    grupo.append(nodo("h4", "archivo-rotulo", nombre.toUpperCase()));
    const botones = nodo("div", "archivo-discos");
    let controles = [];
    const porControl = new Map();
    const eventos = eventosDeLista(() => controles, {
      alCambiar: (control, estado) => {
        const boton = porControl.get(control);
        if (!boton) return;
        boton.setAttribute("aria-pressed", String(estado === "sonando"));
        boton.classList.toggle("pausado", estado === "pausado");
        boton.querySelector(".archivo-icono").textContent = estado === "sonando" ? "❚❚" : "▶";
      },
      alAvanzar: control => porControl.get(control)?.style.setProperty("--avance", (control.duracion ? 100 * control.segundo / control.duracion : 0) + "%")
    });
    for (const disco of (semana.discos || []).filter(d => d && d.tema)) {
      const motor = discoDeRotacion(disco, artistas, eventos);
      const autor = autoriaEnTexto(disco);
      const item = nodo("div", "archivo-disco");
      const boton = nodo("button", "archivo-boton");
      boton.type = "button";
      const clave = "disco:" + (urlExterna(disco.spotify) || urlExterna(disco.youtube) || urlExterna(disco.bandcamp) || "");
      const color = colores[clave];
      if (color) { boton.style.setProperty("--fondo-disco", color.fondo); boton.style.setProperty("--texto-disco", color.texto); }
      boton.append(nodo("span", "archivo-icono", "▶"), nodo("span", "archivo-autor", autor), nodo("span", "archivo-tema", disco.tema));
      boton.setAttribute("aria-label", "Reproducir " + disco.tema + ", de " + autor);
      if (motor.control) {
        controles.push(motor.control);
        porControl.set(motor.control, boton);
        boton.setAttribute("aria-pressed", "false");
        boton.addEventListener("click", () => boton.getAttribute("aria-pressed") === "true" ? motor.control.pausar() : motor.control.reproducir());
        item.append(motor.querySelector(".disco-video"));
      } else {
        // Sin YouTube ni Spotify no suena aquí: el botón lleva a donde esté (Bandcamp)
        const destino = urlExterna(disco.bandcamp);
        if (destino) boton.addEventListener("click", () => open(destino, "_blank", "noopener"));
        else boton.disabled = true;
        boton.querySelector(".archivo-icono").textContent = "↗";
      }
      item.append(boton);
      botones.append(item);
    }
    grupo.append(botones);
    caja.append(grupo);
  }
}


// ------------------------------------------------------------------
// Cabina del DJ (codec): una llamada al estilo de Metal Gear. Retratos a los lados,
// la frecuencia al medio y el texto que se escribe solo. El DJ da la pista de un logro
// que falte (js/logros.js). Una frecuencia impresa abre aquí su transmisión secreta.
// El audio (campo «voz») es opcional: todo se entiende sin sonido.
// ------------------------------------------------------------------
const RETRATO_DJ = [
  "..kk............kk..",
  ".kbbk..........kbbk.",
  ".kbcbk.kkkkkk.kbcbk.",
  ".kbbbkkaaaaaakkbbbk.",
  "..kkkaabbbbbbaakkk..",
  "..kddkabbbbbbbakddk.",
  "..kddkbkkbbkkbbkddk.",
  "..kddkbkcbbkcbbkddk.",
  "..kddkbbbbbbbbbkddk.",
  "...kkkbbbbbbbbbkkk..",
  ".....kbbbbkkbbbk....",
  ".....kcbbbkkbbck....",
  "......kbbbbbbbk.kk..",
  "......kbkkkkkbk.kdk.",
  ".......kbbbbbk.kdk..",
  "........kkkkk.kk....",
  "......kaaaaaaak.....",
  "....kaaaaaaaaaaak...",
  "...kaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaaak."
];
const RETRATO_TU = [
  "....................",
  "......kkkkkkkk......",
  ".....kaaaaaaaak.....",
  "....kaaaaaaaaaak....",
  "....kaaaakkaaaak....",
  "....kaaakaakaaak....",
  "....kaaaaaakaaak....",
  "....kaaaaakaaaak....",
  ".....kaaaakaaak.....",
  "......kaaaaaak......",
  ".......kaakaak......",
  "........kkkk........",
  "....................",
  "......kaaaaaak......",
  "....kaaaaaaaaaak....",
  "...kaaaaaaaaaaaak...",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak..",
  "..kaaaaaaaaaaaaaak.."
];
const TINTAS_CODEC = { k: "#041a06", a: "#1f6b2a", b: "#3fa64f", c: "#9dff8a", d: "#c6ff1a" };
function retratoCodec(mapa) {
  const rects = mapa.flatMap((fila, y) => [...fila].map((c, x) => TINTAS_CODEC[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${TINTAS_CODEC[c]}"/>` : "")).join("");
  return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
const elegirUna = lista => lista[Math.floor(Math.random() * lista.length)];

// Íconos de 7 × 7 para los botones de la cabina (toman el color del texto).
const ICONOS_CODEC = {
  llamar: ["dd.....", "ddd....", ".dd....", ".dd....", "..dd...", "...dddd", "....ddd"],
  colgar: [".......", ".......", ".ddddd.", "ddddddd", "dd...dd", "dd...dd", "......."],
  seguir: ["d......", "ddd....", "ddddd..", "ddddddd", "ddddd..", "ddd....", "d......"],
  pista: ["..ddd..", ".d...d.", ".....d.", "....d..", "...d...", ".......", "...d..."],
  recomendacion: ["..ddddd", "..d...d", "..d...d", "..d...d", "ddd.ddd", "ddd.ddd", "......."],
  personal: ["..ddd..", "..ddd..", "..ddd..", ".......", ".ddddd.", "ddddddd", "ddddddd"],
  efemerides: ["ddddddd", "d.....d", "ddddddd", "d.d.d.d", "ddddddd", "d.d.d.d", "ddddddd"],
  correo: [".......", "ddddddd", "dd...dd", "d.d.d.d", "d..d..d", "d.....d", "ddddddd"],
  horoscopo: ["..ddd..", ".dd....", "dd.....", "dd.....", "dd.....", ".dd....", "..ddd.."],
  boletin: ["ddddddd", "d.....d", "d.ddd.d", "d.....d", "d.dd..d", "d.....d", "ddddddd"],
  anecdota: ["ddd.ddd", "d.ddd.d", "d..d..d", "d..d..d", "d..d..d", "ddddddd", "......."]
};
function iconoCodec(nombre) {
  const rects = ICONOS_CODEC[nombre].flatMap((fila, y) => [...fila].map((c, x) => c === "d" ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : "")).join("");
  return `<svg class="codec-icono" viewBox="0 0 7 7" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
function rotularBoton(boton, icono, texto) {
  boton.innerHTML = iconoCodec(icono);
  boton.append(nodo("span", "", texto));
}
// Quien llama mientras conecta: su silueta, un teléfono y tres puntos que van cargando.
function retratoConectando() {
  const silueta = RETRATO_TU.flatMap((fila, y) => [...fila].map((c, x) => c !== "." ? `<rect x="${x}" y="${y}" width="1" height="1" fill="#0d3a12"/>` : "")).join("");
  const telefono = ICONOS_CODEC.llamar.flatMap((fila, y) => [...fila].map((c, x) => c === "d" ? `<rect x="${x + 12}" y="${y + 12}" width="1" height="1" fill="#c6ff1a"/>` : "")).join("");
  const puntos = [11, 14, 17].map((x, i) => `<rect class="codec-punto p${i}" x="${x}" y="8" width="2" height="2" fill="#9dff8a"/>`).join("");
  return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${silueta}${telefono}${puntos}</svg>`;
}

// La cabina, paso a paso:
//   1. Sin llamada, el DJ dice una frase de locutor (porDefecto).
//   2. «Llamar»: un saludo y una frase para que hable quien llama (conversacion).
//   3. Aparecen los temas: Pista, Recomendación, Personal, Efemérides, Correo, Horóscopo, Boletín y Anécdota
//      (9.10: Consejo se fue, porque repetía lo que ya dicen las pistas; los nuevos son cosas que solo da el DJ).
//   4. Cada tema tiene su secuencia; todas terminan con un cierre (se acaba el tiempo) y después solo queda colgar (9.10: sin despedida aparte).
// Todas las frases se editan en el panel (Radio → La cabina). Una línea puede llevar [[corchetes]]:
// se ven como en el resto del sitio y, si se sabe adónde, son enlace.
const TEMAS_CODEC = [["pista", "Pista"], ["recomendacion", "Recomendación"], ["personal", "Personal"], ["efemerides", "Efemérides"],
  ["correo", "Correo"], ["horoscopo", "Horóscopo"], ["boletin", "Boletín"], ["anecdota", "Anécdota"]];
const SIGNOS = ["ARIES", "TAURO", "GÉMINIS", "CÁNCER", "LEO", "VIRGO", "LIBRA", "ESCORPIO", "SAGITARIO", "CAPRICORNIO", "ACUARIO", "PISCIS"];
const COLORES_SUERTE = ["ROJO BRASA", "VERDE REACTOR", "AZUL PECERA", "GRIS CENICERO", "AMARILLO CINTA DE OBRA", "MORADO SECRETO", "NEGRO FOTOCOPIA", "CROMO"];
// Un número fijo para un texto (el horóscopo de un signo es el mismo para todos durante el día)
function semilla(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h;
}

function iniciarCodec(codec, datos = {}) {
  const caja = document.getElementById("codec-cabina");
  if (!caja) return;
  const nombreDJ = codec.nombre || "DJ Toloza";
  const lista = (clave, porDefecto) => {
    const frases = (codec[clave] || []).filter(Boolean);
    return frases.length ? frases : porDefecto;
  };
  const una = (clave, porDefecto) => elegirUna(lista(clave, porDefecto));

  const retrato = (clase, mapa, nombre) => {
    const marco = nodo("figure", "codec-retrato " + clase);
    marco.innerHTML = retratoCodec(mapa);
    marco.append(nodo("figcaption", "", nombre));
    return marco;
  };
  const centro = nodo("div", "codec-centro");
  centro.setAttribute("aria-hidden", "true");
  const frecuencia = nodo("span", "codec-frecuencia", "66.6");
  const barras = nodo("span", "codec-barras");
  for (let i = 0; i < 9; i++) barras.append(nodo("i"));
  centro.append(nodo("span", "codec-ptt", "PTT"), frecuencia, barras, nodo("span", "codec-memoria", "MEMORY"));
  const dj = retrato("codec-dj", RETRATO_DJ, nombreDJ.toUpperCase());
  const tu = retrato("codec-tu", RETRATO_TU, "[[tú]]");
  // El cuadro de quien llama: estática verde sin llamada, «conectando...» y después la persona.
  let bucleEstatica = null;
  function estaticaVerde(lienzo) {
    const ctx = lienzo.getContext("2d");
    const img = ctx.createImageData(lienzo.width, lienzo.height);
    const pintar = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v * .25; img.data[i + 1] = v * .9; img.data[i + 2] = v * .3; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };
    pintar();
    // Unos 12 cuadros por segundo, solo con el códec a la vista (10.1: bucleVisible de js/comun.js).
    bucleEstatica = bucleVisible(lienzo, 12, () => { if (lienzo.isConnected) pintar(); else bucleEstatica.soltar(); });
  }
  function ponerTu(modo) {
    if (bucleEstatica) bucleEstatica.soltar();
    const pie = tu.querySelector("figcaption");
    tu.classList.toggle("tu-sin-senal", modo === "libre");  // («sin-senal» ya es la ventana del minijuego)
    tu.classList.toggle("conectando", modo === "conectando");
    if (modo === "libre") {
      const lienzo = nodo("canvas", "codec-estatica");
      lienzo.width = 40; lienzo.height = 40;
      lienzo.setAttribute("aria-hidden", "true");
      tu.replaceChildren(lienzo, pie);
      estaticaVerde(lienzo);
      pie.textContent = "[[SIN SEÑAL]]";
    } else if (modo === "conectando") {
      tu.innerHTML = retratoConectando();
      tu.append(pie);
      pie.textContent = "[[conectando...]]";
    } else {
      // 13.9: con imagen de perfil (memory card), quien llama aparece con su foto, pasada a verde de codec
      const foto = window.BM_LOGROS?.perfil?.();
      if (foto) tu.replaceChildren(Object.assign(nodo("img", "codec-foto"), { src: foto, alt: "", width: 96, height: 96 }));
      else tu.innerHTML = retratoCodec(RETRATO_TU);
      tu.append(pie);
      pie.textContent = "[[" + (window.BM_LOGROS?.nombre?.() || "tú") + "]]";
    }
  }
  const dialogo = nodo("div", "codec-dialogo");
  const cabeza = nodo("p", "codec-quien");
  const pantalla = nodo("p", "codec-texto");
  pantalla.setAttribute("aria-hidden", "true");
  const lector = nodo("p", "solo-lector");
  lector.setAttribute("aria-live", "polite");
  dialogo.append(cabeza, pantalla, lector);
  const botones = nodo("div", "codec-botones");
  const llamar = nodo("button", "boton-sistema codec-llamar");
  const seguir = nodo("button", "boton-sistema codec-seguir");
  const colgar = nodo("button", "boton-sistema codec-colgar");
  rotularBoton(llamar, "llamar", "Llamar");
  rotularBoton(seguir, "seguir", "Siguiente");
  rotularBoton(colgar, "colgar", "Colgar");
  const temas = nodo("div", "codec-temas");
  temas.setAttribute("role", "group");
  temas.setAttribute("aria-label", "¿De qué quieres hablar?");
  const botonesTema = TEMAS_CODEC.map(([clave, texto]) => {
    const b = nodo("button", "boton-sistema codec-tema");
    rotularBoton(b, clave, texto);
    b.addEventListener("click", () => conversar(clave));
    temas.append(b);
    return b;
  });
  [llamar, seguir, colgar, ...botonesTema].forEach(b => { b.type = "button"; });
  botones.append(temas, llamar, seguir, colgar);
  caja.append(dj, centro, tu, dialogo, botones);

  // Una línea es texto, o un objeto { texto, enlaces: { "Nombre": url }, nivel } para las que llevan formato
  // (nivel: la pista va del color del nivel de su logro).
  const textoDe = linea => typeof linea === "string" ? linea : linea.texto;
  function pintarLinea(linea) {
    const destino = typeof linea === "string" ? pantalla : nodo("span", linea.nivel ? "codec-pista codec-nivel-" + linea.nivel : linea.secreto ? "codec-pista codec-nivel-5" : "");
    for (const parte of textoDe(linea).split(/(\[\[[^\]]+\]\])/)) {
      const nombre = /^\[\[([^\]]+)\]\]$/.exec(parte)?.[1];
      if (!nombre) { if (parte) destino.append(document.createTextNode(parte)); continue; }
      const href = linea.enlaces?.[nombre];
      const marca = href ? enlace(parte, href, "corchetes") : nodo("span", "corchetes", parte);
      if (href && /^https?:/.test(href)) { marca.target = "_blank"; marca.rel = "noopener"; }
      destino.append(marca);
    }
    if (destino !== pantalla) pantalla.append(destino);
  }

  let lineas = [], paso = 0, escribiendo = 0, voz = null, alTerminar = null;
  const estado = modo => {
    caja.classList.toggle("en-llamada", modo !== "libre");
    llamar.hidden = modo !== "libre";
    seguir.hidden = modo !== "hablando";
    colgar.hidden = modo === "libre";
    temas.hidden = modo !== "temas";
  };
  // Texto que se escribe solo (de golpe si el movimiento está apagado); al terminar se le da formato.
  function escribir(linea) {
    clearInterval(escribiendo);
    const texto = textoDe(linea);
    lector.textContent = texto.replace(/\[\[|\]\]/g, "");
    const terminar = () => { clearInterval(escribiendo); escribiendo = 0; pantalla.replaceChildren(); pintarLinea(linea); };
    if (movimientoReducido.matches) { terminar(); return; }
    let n = 0;
    pantalla.textContent = "";
    escribiendo = setInterval(() => {
      n += 2;
      pantalla.textContent = texto.slice(0, n);
      if (n >= texto.length) terminar();
    }, 28);
  }
  let alMostrar = null;
  function mostrar() {
    // En la última línea la única opción es terminar: solo queda «Colgar» (9.6)
    const ultima = paso >= lineas.length - 1 && !alTerminar;
    rotularBoton(seguir, "seguir", "Siguiente");
    seguir.hidden = ultima;
    if (ultima && document.activeElement === seguir) colgar.focus({ preventScroll: true });
    escribir(lineas[paso]);
    alMostrar?.(paso);
  }
  function hablar(nuevas, despues = null, cadaLinea = null) {
    lineas = nuevas;
    paso = 0;
    alTerminar = despues;
    alMostrar = cadaLinea;
    estado("hablando");
    mostrar();
    (seguir.hidden ? colgar : seguir).focus({ preventScroll: true });
  }
  // Arriba del texto siempre: DJ TOLOZA · AL AIRE (el «· AL AIRE» parpadea).
  function rotularCabeza() {
    cabeza.replaceChildren(nombreDJ.toUpperCase(), nodo("span", "codec-aire", " · AL AIRE"));
  }
  function abrir(texto, frec = "66.6", despues = null, cadaLinea = null) {
    rotularCabeza();
    frecuencia.textContent = frec;
    hablar(texto, despues, cadaLinea);
    if (codec.voz) {
      try { voz = voz || new Audio(ruta(codec.voz)); voz.currentTime = 0; voz.play().catch(() => {}); } catch {}
    }
  }
  // Sin llamada: el DJ sigue al aire con una frase de locutor.
  function cortar(conFoco = true) {
    clearInterval(escribiendo);
    voz?.pause();
    estado("libre");
    ponerTu("libre");
    rotularCabeza();
    frecuencia.textContent = "66.6";
    escribir(una("porDefecto", ["¡WARÉN FM, AL AIRE!!!"]));
    if (conFoco) llamar.focus({ preventScroll: true });
  }
  seguir.addEventListener("click", () => {
    if (escribiendo) {  // primero termina de escribir
      clearInterval(escribiendo); escribiendo = 0;
      pantalla.replaceChildren(); pintarLinea(lineas[paso]);
      return;
    }
    if (++paso < lineas.length) { mostrar(); return; }
    if (alTerminar) { const f = alTerminar; alTerminar = null; f(); } else cortar();
  });
  colgar.addEventListener("click", () => cortar());
  llamar.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("bm:llamada"));  // logros DJ TOLOZA, OYENTE FRECUENTE y SPAM
    ponerTu("conectando");
    // Saludo mientras conecta; con la frase de conversación ya aparece quien llama y los temas.
    abrir([una("saludos", ["¡LLEGÓ UNA LLAMADA A LA CABINA!!!"]), una("conversacion", ["¿CÓMO TE PODEMOS AYUDAR, QUERIDO AUDITOR?"])], "66.6", null, linea => {
      if (linea !== 1) return;
      ponerTu("conectado");
      estado("temas");
      botonesTema[0].focus({ preventScroll: true });
    });
  });

  const cierre = () => [una("cierres", ["¡SE NOS ACABÓ EL TIEMPO!!! ¡CAMBIO Y FUERA!!!"])];
  const TEMA = {
    pista() {
      const faltan = window.BM_LOGROS?.bloqueados() || [];
      if (faltan.length) {
        const logro = elegirUna(faltan);
        document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "pistas", valor: logro.id } }));
        // 9.10: la pista sale del color del nivel de su logro (verde, azul, rojo, amarillo o morado)
        return [una("pistaInicio", ["¿UNA PISTA???"]), una("pistaFuente", ["ME DIJERON ALGO ASÍ COMO..."]), { texto: "«" + logro.pista + "»", nivel: logro.nivel }];
      }
      // Basura de platino: el DJ cuenta la pista de un secreto, en morado.
      const secretos = window.BM_LOGROS?.secretosBloqueados?.() || [];
      const inicio = [una("pistaPlatino", ["¿UNA PISTA PARA UNA BASURA DE PLATINO???"]), una("pistaPlatinoFuente", ["EJEM..."]), una("pistaPlatinoRaro", ["...quizás a ti sí te haga algo de sentido..."])];
      if (!secretos.length) return [...inicio, una("pistaNadaMas", ["...aunque ya lo sabes todo."])];
      const secreto = elegirUna(secretos);
      document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "pistas", valor: secreto.id } }));
      return [...inicio, { texto: "«" + secreto.pista + "»", nivel: secreto.nivel || 5 }];
    },
    // 14.2: siempre un artista y algo de su discografía (solo entran lxs que tienen discos anotados)
    recomendacion() {
      const conDiscos = (datos.artistas || []).filter(a => (a.tipo || "musical") === "musical" && (a.discografia || []).some(d => d.titulo));
      const artista = elegirUna(conDiscos);
      if (!artista) return [una("recomendacionInicio", ["¡UNA RECOMENDACIÓN!!!"]), "...EL ARCHIVO ESTÁ VACÍO. ¡ANDA A UNA TOCATA Y DESPUÉS ME CUENTAS!!!"];
      const nombre = artista.nombre.toUpperCase();
      const disco = elegirUna(artista.discografia.filter(d => d.titulo));
      const titulo = disco.titulo.toUpperCase();
      const enlaces = { [nombre]: fichaArtistaURL(artista.id) };
      if (disco.url) enlaces[titulo] = disco.url;
      const linea = { texto: "[[" + titulo + "]]" + (disco.anio ? " (" + disco.anio + ")" : "") + ", ¡DE [[" + nombre + "]]!!!", enlaces };
      return [una("recomendacionInicio", ["¡UNA RECOMENDACIÓN!!!"]), una("recomendacionPresenta", ["TE PRESENTO A..."]), linea];
    },
    personal: () => [una("personalInicio", ["¡UNA PREGUNTA PERSONAL!!!"]), una("personal", ["TRANSMITO DESDE EL SUBSUELO."])],
    // Efemérides (9.10): una tocata del archivo de un día como hoy (o de esa semana) en años anteriores
    efemerides() {
      const inicio = una("efemeridesInicio", ["¡EFEMÉRIDES!!!"]);
      const hoy = hoyEnChile();
      const anio = Number(hoy.slice(0, 4));
      const alDia = f => new Date(anio + f.slice(4) + "T12:00");
      const candidatas = (datos.tocatas || []).filter(t => !t.simulada && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || "") && Number(t.fecha.slice(0, 4)) < anio)
        .map(t => ({ t, distancia: Math.round(Math.abs(alDia(t.fecha) - new Date(hoy + "T12:00")) / 864e5) }))
        .filter(c => Number.isFinite(c.distancia) && c.distancia <= 7);
      if (!candidatas.length) return [inicio, una("efemeridesNada", ["...NADA POR ESTAS FECHAS."])];
      const exactas = candidatas.filter(c => c.distancia === 0);
      const { t, distancia } = elegirUna(exactas.length ? exactas : candidatas);
      const hace = anio - Number(t.fecha.slice(0, 4));
      const titulo = t.titulo.toUpperCase();
      const enlaces = { [titulo]: fichaURL(t.id) };
      const bandas = (t.bandas || []).slice(0, 4).map(nombre => {
        const artista = (datos.artistas || []).find(a => [a.nombre, ...(a.alias || [])].some(n => claveArtista(n) === claveArtista(nombre)));
        const mayus = nombre.toUpperCase();
        if (artista) enlaces[mayus] = fichaArtistaURL(artista.id);
        return "[[" + mayus + "]]";
      });
      const masBandas = (t.bandas || []).length > 4 ? " Y MÁS" : "";
      const lista = bandas.length > 1 ? bandas.slice(0, -1).join(", ") + (masBandas ? ", " + bandas.at(-1) + masBandas : " Y " + bandas.at(-1)) : bandas[0] || "";
      const lugar = [t.sala, t.ciudad].filter(Boolean).join(", ").toUpperCase();
      const cuando = distancia === 0 ? "¡UN DÍA COMO HOY" : "¡POR ESTAS FECHAS (EL " + fechaCL(t.fecha, { day: "numeric", month: "long" }).toUpperCase() + ")";
      const texto = cuando + ", HACE " + hace + (hace === 1 ? " AÑO" : " AÑOS") + ", [[" + titulo + "]] " + (lista ? "JUNTABA A " + lista : "ABRÍA SUS PUERTAS") + (lugar ? " EN " + lugar : "") + "!!!";
      return [inicio, { texto, enlaces }, una("efemeridesReaccion", ["¡CÓMO PASA EL TIEMPO!!!"])];
    },
    // Correo de los oyentes (9.10): una carta inventada y la respuesta del DJ
    correo() {
      const cartas = (codec.correo || []).filter(c => c && c.carta && c.respuesta);
      const inicio = una("correoInicio", ["¡LLEGÓ CORREO!!!"]);
      if (!cartas.length) return [inicio, "...ESTÁ VACÍO. ¡ESCRÍBANNOS, QUERIDOS AUDITORES!!!"];
      const { carta, respuesta } = elegirUna(cartas);
      return [inicio, "«" + carta.trim() + "»", respuesta];
    },
    // Horóscopo de la cañería (9.10): cada llamada lee un signo; para cada signo, la predicción es la misma todo el día
    horoscopo() {
      const signo = elegirUna(SIGNOS);
      const n = semilla(hoyEnChile() + signo);
      const de = (clave, respaldo, salto) => { const l = lista(clave, respaldo); return l[(n >>> salto) % l.length]; };
      return [
        una("horoscopoInicio", ["¡EL HORÓSCOPO!!!"]),
        "[[" + signo + "]]: " + de("horoscopoA", ["HOY VA A SONAR ALGO BUENO,"], 0) + " " + de("horoscopoB", ["ASÍ QUE SUBE EL VOLUMEN."], 7),
        "COLOR DE LA SUERTE: [[" + COLORES_SUERTE[(n >>> 14) % COLORES_SUERTE.length] + "]]. NÚMERO DE LA SUERTE: [[" + ((n >>> 3) % 667) + "]].",
        una("horoscopoCierre", ["ESO DICEN LOS ASTROS."])
      ];
    },
    // Boletín del subsuelo (9.10): noticias absurdas del mundo rata
    boletin: () => [una("boletinInicio", ["¡BOLETÍN URGENTE!!!"]), una("boletin", ["SIN NOVEDADES EN LA CAÑERÍA."]), una("boletinRemate", ["¡SEGUIREMOS INFORMANDO!!!"])],
    anecdota() {
      // 12.10: «notaRadio» en data/tocatas.json: "seguida" = notas que se responden, se leen todas
      // en orden; "no" = la radio no la cuenta (temas delicados). Sin el campo, una nota al azar.
      const conNota = (datos.tocatas || []).filter(t => t.notaRadio !== "no" && notasDeArchivo(t.nota).length);
      const inicio = una("anecdotaInicio", ["¡UNA ANÉCDOTA!!!"]);
      if (!conNota.length) return [inicio, "...EL ARCHIVO NO TIENE ANÉCDOTAS TODAVÍA. ¡VAYAN A MÁS TOCATAS PARA QUE PASEN COSAS!!!"];
      const t = elegirUna(conNota);
      const todas = notasDeArchivo(t.nota);
      const citadas = t.notaRadio === "seguida" ? todas : [elegirUna(todas)];
      const titulo = t.titulo.toUpperCase();
      const lugar = [t.sala, t.ciudad].filter(Boolean).join(", ").toUpperCase();
      return [
        inicio,
        { texto: "FUE EN [[" + titulo + "]], EL " + fechaCL(t.fecha).toUpperCase() + (lugar ? ", EN " + lugar : "") + (citadas.length > 1 ? ". LAS NOTAS DE ARCHIVO DICEN..." : ". LA NOTA DE ARCHIVO DICE..."), enlaces: { [titulo]: fichaURL(t.id) } },
        ...citadas.map(nota => "«" + nota.texto + "»" + (nota.autor ? " —" + nota.autor.toUpperCase() : "")),
        una("anecdotaReaccion", ["¡QUÉ TIEMPOS AQUELLOS!!!"])
      ];
    }
  };
  function conversar(clave) {
    hablar([...TEMA[clave](), ...cierre()]);
  }

  // Transmisión secreta que llega desde el buscador (frecuencia impresa)
  function transmisionPendiente() {
    let transmision = null;
    try { transmision = JSON.parse(sessionStorage.getItem("bm-transmision") || "null"); sessionStorage.removeItem("bm-transmision"); } catch {}
    if (!transmision?.lineas?.length) return;
    document.getElementById("codec")?.scrollIntoView({ block: "start" });
    ponerTu("conectado");
    abrir(transmision.lineas, "??.?");
  }
  document.addEventListener("bm:transmision", transmisionPendiente);
  cortar(false);
  transmisionPendiente();
}

window.datosListos?.then(datos => iniciarRadio(datos.radio, datos.tocatas, datos));  // senal.html no carga datos.js
