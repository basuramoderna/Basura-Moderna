// ==========================================================================
// JUEGOS — versión 8.5
// Sin señal: si se cae internet mientras se navega (o con el botón [[GAMER]] del pie), aparece sin_señal.exe con un
// minijuego al estilo The Binding of Isaac: la rata limpia salas del basural, una tras
// otra. Cada sala limpia vale 1 punto y cada 10 salas hay un jefe. Funciona sin
// conexión porque no descarga nada: todo se dibuja con código. El mejor puntaje se
// anota en la memory card (lista «salasSinSenal»), para los logros de puntaje. La lista vieja
// «sinSenal» era del corredor de antes de la 8.5 (otros puntos) y ya no se usa.
//
// Controles: WASD para moverse y flechas para disparar. En pantallas táctiles, arrastrar
// en la mitad izquierda mueve y en la mitad derecha dispara. Escape cierra.
//
// El juego avanza en pasos fijos de 1/60 s, así corre igual en cualquier pantalla.
//
// Índice
//   1. Ajustes (tamaños, dificultad)
//   2. Ventana
//   3. Salas, enemigos y jefes
//   4. Paso del juego
//   5. Dibujo
//   6. Controles
// ==========================================================================
(() => {
  // ------------------------------------------------------------------
  // 1. Ajustes
  // ------------------------------------------------------------------
  const W = 272, H = 176, PARED = 16;
  const IZQ = PARED, ARR = PARED, DER = W - PARED, ABA = H - PARED;
  const CENTRO = W / 2;
  const PASO = 1000 / 60;
  // Dificultad: sube cada 10 salas, rápido hasta la sala 100 y después lento hasta la 400.
  // Logros: NOOB a los 30 puntos, PRO a los 100 y HACKER (secreto) a los 666.
  const multiplicador = sala => {
    const ciclo = Math.floor((sala - 1) / 10);
    return ciclo <= 10 ? 1 + ciclo * .07 : Math.min(2.3, 1.7 + (ciclo - 10) * .02);
  };
  const enemigosPorSala = sala => Math.min(7, 2 + Math.floor(sala / 5));
  const JEFES = ["madre", "camion", "rey"];
  const NOMBRE_JEFE = { madre: "BOLSA MADRE", camion: "EL CAMIÓN", rey: "RATA REY" };
  const MEJORAS = [
    ["+CADENCIA", j => { j.cadencia = Math.max(8, j.cadencia - 3); }],
    ["+DAÑO", j => { j.dano += .5; }],
    ["+VELOCIDAD", j => { j.vel = Math.min(2.1, j.vel + .15); }],
    ["+CORAZÓN", j => { j.vidaMax = Math.min(12, j.vidaMax + 2); j.vida += 2; }]
  ];
  const azar = (a, b) => a + Math.random() * (b - a);
  const elegir = lista => lista[Math.floor(Math.random() * lista.length)];

  let ventana = null;

  function mejorGuardado() {
    try {
      const lista = JSON.parse(localStorage.getItem("bm-logros") || "{}").salasSinSenal;
      return Array.isArray(lista) ? Math.max(0, ...lista.map(Number).filter(Number.isFinite)) : 0;
    } catch { return 0; }
  }

  // ------------------------------------------------------------------
  // 2. Ventana
  // ------------------------------------------------------------------
  // porCorte: se abrió porque se cayó internet (si no, desde el botón [[GAMER]] del pie).
  function abrir(porCorte = true) {
    if (ventana) return;
    const anterior = document.activeElement;
    ventana = nodo("div", "ventana sin-senal");
    ventana.setAttribute("role", "dialog");
    ventana.setAttribute("aria-label", "Sin señal");
    ventana.setAttribute("aria-modal", "true");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "sin_señal.exe"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    const tactil = matchMedia("(pointer: coarse)").matches;
    const aviso = nodo("p", "", (porCorte ? "Se cortó internet. Mientras vuelve la señal, limpia el basural: " : "Limpia el basural: ") +
      (tactil ? "arrastra en la mitad izquierda para moverte y en la derecha para disparar." : "muévete con WASD y dispara con las flechas.") +
      " Cada sala vale un punto; cada diez, un jefe.");
    aviso.setAttribute("aria-live", "polite");
    const lienzo = nodo("canvas");
    lienzo.width = W; lienzo.height = H;
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "Minijuego: la rata limpia salas del basural");
    const pie = nodo("div", "sin-senal-pie");
    const marcador = nodo("span", "", "PUNTOS 0");
    const cerrar = nodo("button", "boton-sistema", "Cerrar");
    cerrar.type = "button";
    pie.append(marcador, cerrar);
    cuerpo.append(aviso, lienzo, pie);
    ventana.append(barra, cuerpo);
    document.body.append(ventana);
    lienzo.focus();

    const ctx = lienzo.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // ------------------------------------------------------------------
    // 3. Salas, enemigos y jefes
    // ------------------------------------------------------------------
    let fase = "espera";           // espera · jugando · muerta
    let jugador, sala, puntos, mejor = mejorGuardado(), cuadros = 0, esperaMuerte = 0;
    let enemigos = [], lagrimas = [], balas = [], rocas = [], corazones = [], chispas = [];
    let limpia = false, mensaje = null, jefe = null;

    function nuevoJugador() {
      return { x: CENTRO, y: ABA - 14, r: 5, vel: 1.45, cadencia: 16, dano: 1, alcance: 44, vida: 6, vidaMax: 6, inv: 0, enfriar: 0, dir: [0, -1] };
    }
    function empezar() {
      jugador = nuevoJugador();
      sala = 0;
      puntos = 0;
      fase = "jugando";
      siguienteSala();
      actualizarMarcador();
    }
    function chocaRoca(x, y, r = 0) {
      return rocas.some(k => x + r > k.x && x - r < k.x + k.w && y + r > k.y && y - r < k.y + k.h);
    }
    // Saca un círculo de las rocas y lo deja dentro de la sala.
    function empujar(o, r) {
      for (const k of rocas) {
        const cx = Math.max(k.x, Math.min(o.x, k.x + k.w)), cy = Math.max(k.y, Math.min(o.y, k.y + k.h));
        const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy);
        if (d < r) {
          if (d > 0) { o.x = cx + dx / d * r; o.y = cy + dy / d * r; } else { o.y = k.y - r; }
        }
      }
      o.x = Math.max(IZQ + r, Math.min(DER - r, o.x));
      o.y = Math.max(ARR + r, Math.min(ABA - r, o.y));
    }
    function lugarLibre(r) {
      for (let intento = 0; intento < 40; intento++) {
        const x = azar(IZQ + 16, DER - 16), y = azar(ARR + 14, ABA - 56);
        if (!chocaRoca(x, y, r + 10) && Math.hypot(x - jugador.x, y - jugador.y) > 75) return { x, y };
      }
      return { x: azar(IZQ + 30, DER - 30), y: ARR + 24 };
    }
    function crearEnemigo(tipo, m, extraVida, lugar) {
      const base = {
        bolsa: { r: 7, vida: 3, vel: .45 },
        mosca: { r: 4, vida: 1, vel: .72 },
        lata: { r: 6, vida: 3, vel: 0 },
        rata: { r: 6, vida: 4, vel: .5 }
      }[tipo];
      const { x, y } = lugar || lugarLibre(base.r);
      return { tipo, x, y, r: base.r, vida: base.vida + extraVida, vel: base.vel * m, m, t: Math.floor(azar(0, 90)), golpe: 0, vx: 0, vy: 0 };
    }
    function crearJefe(tipo, m, ciclo) {
      const vida = 28 + ciclo * 12;
      return { tipo, jefe: true, x: CENTRO, y: ARR + 34, r: tipo === "madre" ? 15 : 12, vida, vidaMax: vida, m, t: 0, golpe: 0, estado: "apunta", vx: 0, vy: 0, giro: 0, angulo: 0, crias: 0 };
    }
    function siguienteSala() {
      sala++;
      limpia = false;
      enemigos = []; lagrimas = []; balas = []; rocas = []; corazones = []; chispas = [];
      jugador.x = CENTRO; jugador.y = ABA - 14;
      const m = multiplicador(sala), ciclo = Math.floor((sala - 1) / 10);
      if (sala % 10 === 0) {
        const tipo = JEFES[(sala / 10 - 1) % JEFES.length];
        jefe = crearJefe(tipo, m, ciclo);
        enemigos.push(jefe);
        mensaje = { texto: NOMBRE_JEFE[tipo], t: 100 };
        aviso.textContent = "Sala " + sala + ": jefe, " + NOMBRE_JEFE[tipo].toLowerCase() + ".";
        return;
      }
      jefe = null;
      // Rocas en pares simétricos, lejos de la entrada y de la puerta.
      const pares = Math.floor(azar(0, 3));
      for (let i = 0; i < pares; i++) {
        const c = Math.floor(azar(1, 6)), f = Math.floor(azar(1, 6));
        for (const col of [c, 14 - c]) rocas.push({ x: IZQ + col * 16, y: ARR + f * 16, w: 16, h: 16 });
      }
      const tipos = ["bolsa"];
      if (sala >= 2) tipos.push("mosca");
      if (sala >= 5) tipos.push("lata");
      if (sala >= 12) tipos.push("rata");
      const extraVida = Math.floor(ciclo / 3);
      for (let i = 0; i < enemigosPorSala(sala); i++) enemigos.push(crearEnemigo(elegir(tipos), m, extraVida));
    }
    function disparar(e, angulo, vel) {
      balas.push({ x: e.x, y: e.y, vx: Math.cos(angulo) * vel, vy: Math.sin(angulo) * vel, vida: 300 });
    }
    function anillo(e, n, vel, desfase = 0) {
      for (let i = 0; i < n; i++) disparar(e, desfase + i * Math.PI * 2 / n, vel);
    }
    function haciaJugador(e, vel) {
      const dx = jugador.x - e.x, dy = jugador.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += dx / d * vel; e.y += dy / d * vel;
    }

    // Camina hacia la rata; si una roca lo frena, la rodea de lado por un rato.
    function caminar(e, vel) {
      const x = e.x, y = e.y;
      if (e.rodeo > 0) {
        e.rodeo--;
        const dx = jugador.x - e.x, dy = jugador.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += -dy / d * vel * e.lado; e.y += dx / d * vel * e.lado;
      } else {
        haciaJugador(e, vel);
      }
      empujar(e, e.r);
      if (vel > 0 && !e.rodeo && Math.hypot(e.x - x, e.y - y) < vel * .3) { e.rodeo = 50; e.lado = e.lado || (Math.random() < .5 ? -1 : 1); }
    }

    // Lo que hace cada enemigo en un paso.
    const CONDUCTA = {
      bolsa(e) { caminar(e, e.vel); },
      mosca(e) {
        haciaJugador(e, e.vel);
        e.x += Math.sin(e.t / 7) * .6; e.y += Math.cos(e.t / 9) * .6;
        e.x = Math.max(IZQ + e.r, Math.min(DER - e.r, e.x)); e.y = Math.max(ARR + e.r, Math.min(ABA - e.r, e.y));
      },
      lata(e) {
        const cada = Math.round(130 / e.m);
        if (e.t % cada === 0 && e.t > 40) anillo(e, 4, 1.25 * e.m, (e.t / cada) % 2 ? Math.PI / 4 : 0);
      },
      rata(e) {
        const ciclo = e.t % 110;
        if (ciclo < 70) { e.x += Math.cos(e.t / 25) * e.vel; e.y += Math.sin(e.t / 31) * e.vel; }
        else if (ciclo === 90) { const dx = jugador.x - e.x, dy = jugador.y - e.y, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 2.8 * e.m; e.vy = dy / d * 2.8 * e.m; }
        else if (ciclo > 90) { e.x += e.vx; e.y += e.vy; }
        e.aviso = ciclo >= 70 && ciclo < 90;
        empujar(e, e.r);
      },
      madre(e) {
        caminar(e, .32 * e.m);
        if (e.t % 150 === 75) anillo(e, 8, 1.15 * e.m, (e.t / 150) % 2 ? Math.PI / 8 : 0);
        if (e.t % 240 === 200 && e.crias < 6) {
          for (let i = 0; i < 2; i++) enemigos.push(crearEnemigo("mosca", e.m, 0, { x: e.x + (i ? 14 : -14), y: e.y + 8 }));
          e.crias += 2;
        }
      },
      camion(e) {
        if (e.estado === "apunta") {
          e.t2 = (e.t2 || 0) + 1;
          if (e.t2 >= Math.round(65 / e.m)) {
            const dx = jugador.x - e.x, dy = jugador.y - e.y;
            if (Math.abs(dx) > Math.abs(dy)) { e.vx = Math.sign(dx) * 3 * e.m; e.vy = 0; } else { e.vx = 0; e.vy = Math.sign(dy) * 3 * e.m; }
            e.estado = "carga"; e.t2 = 0;
          }
        } else {
          e.x += e.vx; e.y += e.vy;
          const antes = { x: e.x, y: e.y };
          empujar(e, e.r);
          if (antes.x !== e.x || antes.y !== e.y) {
            const atras = Math.atan2(-e.vy, -e.vx);
            for (let i = -2; i <= 2; i++) disparar(e, atras + i * .32, 1.3 * e.m);
            e.estado = "apunta"; e.vx = e.vy = 0;
          }
        }
      },
      rey(e) {
        e.angulo += .011 * e.m;
        e.x = CENTRO + Math.cos(e.angulo) * 70;
        e.y = (ARR + ABA) / 2 - 12 + Math.sin(e.angulo * 2) * 26;
        if (e.t % 10 === 0) { e.giro += .42; disparar(e, e.giro, 1.05 * e.m); }
        if (e.t % 220 === 110) anillo(e, 12, 1.2 * e.m);
      }
    };

    // ------------------------------------------------------------------
    // 4. Paso del juego
    // ------------------------------------------------------------------
    const entrada = { teclas: new Set(), ultimaFlecha: null, mover: null, apuntar: null };
    const FLECHAS = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };

    function direccionMovimiento() {
      if (entrada.mover) return entrada.mover;
      const t = entrada.teclas;
      let x = (t.has("d") ? 1 : 0) - (t.has("a") ? 1 : 0), y = (t.has("s") ? 1 : 0) - (t.has("w") ? 1 : 0);
      const d = Math.hypot(x, y);
      return d ? [x / d, y / d] : [0, 0];
    }
    function direccionDisparo() {
      if (entrada.apuntar) return entrada.apuntar;
      if (entrada.ultimaFlecha && entrada.teclas.has(entrada.ultimaFlecha)) return FLECHAS[entrada.ultimaFlecha];
      for (const k of Object.keys(FLECHAS)) if (entrada.teclas.has(k)) return FLECHAS[k];
      return null;
    }
    function herir(cantidad) {
      if (jugador.inv > 0) return;
      jugador.vida -= cantidad;
      jugador.inv = 75;
      if (jugador.vida <= 0) morir();
    }
    function morir() {
      fase = "muerta";
      esperaMuerte = 40;
      mejor = Math.max(mejor, puntos);
      document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "salasSinSenal", valor: mejor } }));
      aviso.textContent = "Perdiste en la sala " + sala + " con " + puntos + (puntos === 1 ? " punto" : " puntos") + ". Toca la pantalla o aprieta una tecla para volver a jugar.";
      actualizarMarcador();
    }
    function salaLimpia() {
      limpia = true;
      puntos = sala;
      // NOOB, PRO y HACKER se dan en el momento, sin esperar a perder.
      if ([30, 100, 666].includes(puntos)) {
        mejor = Math.max(mejor, puntos);
        document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "salasSinSenal", valor: puntos } }));
      }
      if (jefe) {
        const [texto, aplicar] = MEJORAS[(sala / 10 - 1) % MEJORAS.length];
        aplicar(jugador);
        jugador.vida = Math.min(jugador.vidaMax, jugador.vida + 4);
        mensaje = { texto, t: 110 };
        jefe = null;
      } else if (jugador.vida < jugador.vidaMax && Math.random() < .16) {
        corazones.push({ x: CENTRO, y: (ARR + ABA) / 2 });
      }
      actualizarMarcador();
    }
    function estallar(x, y, color) {
      if (movimientoReducido.matches) return;
      for (let i = 0; i < 5; i++) chispas.push({ x, y, vx: azar(-1.2, 1.2), vy: azar(-1.2, 1.2), t: 14, color });
    }

    function paso() {
      cuadros++;
      if (mensaje && --mensaje.t <= 0) mensaje = null;
      if (fase === "muerta") { if (esperaMuerte > 0) esperaMuerte--; return; }
      if (fase !== "jugando") return;
      const j = jugador;

      // Rata
      const [mx, my] = direccionMovimiento();
      j.x += mx * j.vel; j.y += my * j.vel;
      empujar(j, j.r);
      if (mx || my) j.dir = [mx, my];
      if (j.inv > 0) j.inv--;
      if (j.enfriar > 0) j.enfriar--;
      const apunta = direccionDisparo();
      if (apunta && j.enfriar === 0) {
        lagrimas.push({ x: j.x + apunta[0] * 4, y: j.y + apunta[1] * 4, vx: apunta[0] * 3 + mx * .4, vy: apunta[1] * 3 + my * .4, vida: j.alcance });
        j.enfriar = j.cadencia;
      }

      // Puerta: se abre al limpiar la sala
      if (limpia && j.y <= ARR + j.r + 1 && Math.abs(j.x - CENTRO) < 10) { siguienteSala(); return; }

      // Lágrimas
      for (const l of lagrimas) {
        l.x += l.vx; l.y += l.vy; l.vida--;
        if (l.x < IZQ || l.x > DER || l.y < ARR || l.y > ABA || chocaRoca(l.x, l.y)) l.vida = 0;
        for (const e of enemigos) {
          if (l.vida > 0 && Math.hypot(l.x - e.x, l.y - e.y) < e.r + 2) {
            e.vida -= j.dano; e.golpe = 6; l.vida = 0;
            if (!e.jefe) { e.x += l.vx * 1.2; e.y += l.vy * 1.2; }
          }
        }
      }
      lagrimas = lagrimas.filter(l => l.vida > 0);

      // Enemigos
      for (const e of enemigos) {
        e.t++;
        if (e.golpe > 0) e.golpe--;
        CONDUCTA[e.tipo](e);
        if (Math.hypot(e.x - j.x, e.y - j.y) < e.r + j.r - 2) herir(1);
      }
      for (const e of enemigos) if (e.vida <= 0) estallar(e.x, e.y, e.jefe ? "#c6ff1a" : "#ff2fd0");
      enemigos = enemigos.filter(e => e.vida > 0);
      if (!limpia && !enemigos.length) salaLimpia();

      // Balas enemigas
      for (const b of balas) {
        b.x += b.vx; b.y += b.vy; b.vida--;
        if (b.x < IZQ || b.x > DER || b.y < ARR || b.y > ABA || chocaRoca(b.x, b.y)) b.vida = 0;
        if (b.vida > 0 && Math.hypot(b.x - j.x, b.y - j.y) < j.r + 1) { b.vida = 0; herir(1); }
      }
      balas = balas.filter(b => b.vida > 0);
      if (limpia) balas = [];

      // Corazones y chispas
      corazones = corazones.filter(c => {
        if (Math.hypot(c.x - j.x, c.y - j.y) < 9) { j.vida = Math.min(j.vidaMax, j.vida + 2); return false; }
        return true;
      });
      for (const c of chispas) { c.x += c.vx; c.y += c.vy; c.t--; }
      chispas = chispas.filter(c => c.t > 0);
    }

    function actualizarMarcador() {
      marcador.textContent = "PUNTOS " + (puntos || 0) + (mejor ? "  ·  MEJOR " + mejor : "");
    }

    // ------------------------------------------------------------------
    // 5. Dibujo
    // ------------------------------------------------------------------
    const CORAZON = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
    function dibujarCorazon(x, y, lleno) {   // lleno: 0, 1 (medio) o 2
      CORAZON.forEach((fila, f) => [...fila].forEach((c, k) => {
        if (c !== "X") return;
        ctx.fillStyle = lleno === 2 || (lleno === 1 && k <= 3) ? "#ff372f" : "#3a3934";
        ctx.fillRect(x + k, y + f, 1, 1);
      }));
    }
    function dibujarSala() {
      ctx.fillStyle = "#0b0b0b";
      ctx.fillRect(0, 0, W, H);
      for (let x = IZQ; x < DER; x += 16) for (let y = ARR; y < ABA; y += 16) {
        ctx.fillStyle = ((x + y) / 16) % 2 ? "#1d1c1a" : "#232220";
        ctx.fillRect(x, y, 16, 16);
      }
      ctx.fillStyle = "#3a3934";
      ctx.fillRect(IZQ - 2, ARR - 2, DER - IZQ + 4, 2); ctx.fillRect(IZQ - 2, ABA, DER - IZQ + 4, 2);
      ctx.fillRect(IZQ - 2, ARR, 2, ABA - ARR); ctx.fillRect(DER, ARR, 2, ABA - ARR);
      // Puerta de arriba
      ctx.fillStyle = limpia ? "#c6ff1a" : "#3a3934";
      ctx.fillRect(CENTRO - 10, 2, 20, ARR - 2);
      if (!limpia) { ctx.fillStyle = "#0b0b0b"; for (let i = 0; i < 4; i++) ctx.fillRect(CENTRO - 8 + i * 5, 4, 2, ARR - 6); }
      // Rocas: bolsas apiladas
      for (const k of rocas) {
        ctx.fillStyle = "#050505"; ctx.fillRect(k.x, k.y, k.w, k.h);
        ctx.fillStyle = "#4a4844"; ctx.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 3);
        ctx.fillStyle = "#6b6862"; ctx.fillRect(k.x + 3, k.y + 2, 6, 2);
        ctx.fillStyle = "#c6ff1a"; ctx.fillRect(k.x + 7, k.y + 6, 2, 2);
      }
    }
    function dibujarRata(j) {
      if (j.inv > 0 && Math.floor(j.inv / 4) % 2) return;
      const x = Math.round(j.x), y = Math.round(j.y);
      ctx.fillStyle = "#ff372f";
      ctx.fillRect(x - 5, y - 4, 10, 9);                  // cuerpo
      ctx.fillStyle = "#ff8a80";
      ctx.fillRect(x - 6, y - 7, 4, 4); ctx.fillRect(x + 2, y - 7, 4, 4);  // orejas
      ctx.fillStyle = "#050505";
      ctx.fillRect(x - 3, y - 2, 2, 2); ctx.fillRect(x + 1, y - 2, 2, 2);  // ojos
      ctx.fillStyle = "#ff372f";
      ctx.fillRect(x - 1, y + 5, 2, 3); ctx.fillRect(x + 1, y + 7, 3, 2);  // cola
    }
    function dibujarEnemigo(e) {
      const x = Math.round(e.x), y = Math.round(e.y), r = e.r, blanco = e.golpe > 0;
      const color = c => blanco ? "#ffffff" : c;
      if (e.tipo === "bolsa") {
        ctx.fillStyle = color("#0b0b0b"); ctx.fillRect(x - r, y - r + 2, r * 2, r * 2 - 2);
        ctx.fillStyle = color("#2b2a27"); ctx.fillRect(x - r + 2, y - r + 4, 3, 3);
        ctx.fillStyle = "#c6ff1a"; ctx.fillRect(x - 1, y - r - 1, 3, 3);
      } else if (e.tipo === "mosca") {
        ctx.fillStyle = color("#ff2fd0"); ctx.fillRect(x - 2, y - 2, 4, 4);
        ctx.fillStyle = "#f1f0e9"; if (Math.floor(e.t / 3) % 2) { ctx.fillRect(x - 4, y - 3, 2, 2); ctx.fillRect(x + 2, y - 3, 2, 2); }
      } else if (e.tipo === "lata") {
        ctx.fillStyle = color("#9aa6b4"); ctx.fillRect(x - 5, y - 6, 10, 12);
        ctx.fillStyle = "#2b3038"; ctx.fillRect(x - 5, y - 2, 10, 3);
        ctx.fillStyle = "#ff372f"; ctx.fillRect(x - 1, y - 1, 2, 1);
      } else if (e.tipo === "rata") {
        ctx.fillStyle = color(e.aviso && Math.floor(e.t / 3) % 2 ? "#ff372f" : "#7d7a72");
        ctx.fillRect(x - 5, y - 4, 10, 9); ctx.fillRect(x - 6, y - 7, 4, 4); ctx.fillRect(x + 2, y - 7, 4, 4);
        ctx.fillStyle = "#ff372f"; ctx.fillRect(x - 3, y - 2, 2, 2); ctx.fillRect(x + 1, y - 2, 2, 2);
      } else if (e.tipo === "madre") {
        ctx.fillStyle = color("#0b0b0b"); ctx.fillRect(x - 15, y - 12, 30, 27);
        ctx.fillStyle = color("#2b2a27"); ctx.fillRect(x - 12, y - 9, 6, 6);
        ctx.fillStyle = "#c6ff1a"; ctx.fillRect(x - 3, y - 17, 6, 6); ctx.fillRect(x - 8, y + 2, 4, 3); ctx.fillRect(x + 4, y + 2, 4, 3);
      } else if (e.tipo === "camion") {
        const vertical = e.vy !== 0;
        const w = vertical ? 20 : 28, h = vertical ? 28 : 20;
        ctx.fillStyle = color(e.estado === "apunta" && Math.floor(e.t / 4) % 2 ? "#ff372f" : "#9aa6b4");
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
        ctx.fillStyle = "#2b3038"; ctx.fillRect(x - w / 2 + 3, y - h / 2 + 3, w - 6, 4);
        ctx.fillStyle = "#c6ff1a"; ctx.fillRect(x - 2, y - 2, 4, 4);
      } else if (e.tipo === "rey") {
        ctx.fillStyle = color("#f5b821");
        ctx.fillRect(x - 10, y - 8, 20, 18); ctx.fillRect(x - 12, y - 13, 7, 7); ctx.fillRect(x + 5, y - 13, 7, 7);
        ctx.fillStyle = "#c6ff1a"; for (let i = 0; i < 3; i++) ctx.fillRect(x - 6 + i * 5, y - 14, 3, 4);
        ctx.fillStyle = "#050505"; ctx.fillRect(x - 5, y - 3, 3, 3); ctx.fillRect(x + 2, y - 3, 3, 3);
      }
    }
    function texto(t, y, tam = 16) {
      ctx.font = tam + "px 'BM Sistema', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#050505";
      ctx.fillText(t, CENTRO + 1, y + 1);
      ctx.fillStyle = "#f1f0e9";
      ctx.fillText(t, CENTRO, y);
    }
    function dibujar() {
      if (fase === "espera") {
        ctx.fillStyle = "#0b0b0b"; ctx.fillRect(0, 0, W, H);
        texto("SIN SEÑAL", 70);
        texto("toca o aprieta una tecla", 100);
        return;
      }
      dibujarSala();
      for (const c of corazones) dibujarCorazon(Math.round(c.x) - 3, Math.round(c.y) - 3, 2);
      enemigos.forEach(dibujarEnemigo);
      dibujarRata(jugador);
      ctx.fillStyle = "#c6ff1a";
      for (const l of lagrimas) ctx.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 1, 3, 3);
      ctx.fillStyle = "#ff2fd0";
      for (const b of balas) ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 2, 4, 4);
      for (const c of chispas) { ctx.fillStyle = c.color; ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2); }
      // Vidas (arriba a la izquierda) y vida del jefe (abajo)
      for (let i = 0; i < jugador.vidaMax / 2; i++) dibujarCorazon(4 + i * 9, 5, Math.max(0, Math.min(2, jugador.vida - i * 2)));
      const jefeVivo = enemigos.find(e => e.jefe);
      if (jefeVivo) {
        ctx.fillStyle = "#3a3934"; ctx.fillRect(CENTRO - 60, ABA + 6, 120, 5);
        ctx.fillStyle = "#ff372f"; ctx.fillRect(CENTRO - 60, ABA + 6, Math.ceil(120 * jefeVivo.vida / jefeVivo.vidaMax), 5);
      }
      if (mensaje) texto(mensaje.texto, 64);
      if (fase === "muerta") {
        ctx.fillStyle = "rgba(0, 0, 0, .65)"; ctx.fillRect(0, 0, W, H);
        texto("SIN SEÑAL", 66);
        texto("SALA " + sala + " · " + puntos + " PUNTOS", 90);
        if (!esperaMuerte) texto("toca para seguir", 118);
      }
    }

    let pedido = 0, ultimo = 0, acumulado = 0;
    const cuadro = t => {
      pedido = requestAnimationFrame(cuadro);
      if (document.hidden) { ultimo = 0; return; }
      if (!ultimo) ultimo = t;
      acumulado += Math.min(100, t - ultimo);
      ultimo = t;
      while (acumulado >= PASO) { paso(); acumulado -= PASO; }
      dibujar();
    };
    actualizarMarcador();
    pedido = requestAnimationFrame(cuadro);

    // ------------------------------------------------------------------
    // 6. Controles
    // ------------------------------------------------------------------
    function accion() {
      if (fase === "espera") { empezar(); return true; }
      if (fase === "muerta" && !esperaMuerte) { empezar(); return true; }
      return false;
    }
    const JUEGO = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "enter"]);
    const bajar = e => {
      if (e.key === "Escape") { e.preventDefault(); salir(); return; }
      if (e.target === cerrar) return;
      if (e.key === "Tab") {  // el foco no sale de la ventana
        e.preventDefault();
        (document.activeElement === lienzo ? cerrar : lienzo).focus();
        return;
      }
      const k = e.key.toLowerCase();
      if (!JUEGO.has(k)) return;
      e.preventDefault();
      if (accion()) return;
      entrada.teclas.add(k);
      if (FLECHAS[k]) entrada.ultimaFlecha = k;
    };
    const soltar = e => entrada.teclas.delete(e.key.toLowerCase());
    const limpiarTeclas = () => { entrada.teclas.clear(); entrada.mover = entrada.apuntar = null; punteros.clear(); };

    // Pantalla táctil: mitad izquierda mueve, mitad derecha dispara (en cuatro direcciones).
    const punteros = new Map();
    function leerPunteros() {
      entrada.mover = entrada.apuntar = null;
      for (const p of punteros.values()) {
        const dx = p.x - p.x0, dy = p.y - p.y0, d = Math.hypot(dx, dy);
        if (p.lado === "mover" && d > 4) entrada.mover = [dx / Math.max(d, 18), dy / Math.max(d, 18)];
        if (p.lado === "apuntar" && d > 6) entrada.apuntar = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      }
    }
    lienzo.addEventListener("pointerdown", e => {
      e.preventDefault();
      if (accion()) return;
      const caja = lienzo.getBoundingClientRect();
      lienzo.setPointerCapture?.(e.pointerId);
      punteros.set(e.pointerId, { lado: e.clientX - caja.left < caja.width / 2 ? "mover" : "apuntar", x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    });
    lienzo.addEventListener("pointermove", e => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      leerPunteros();
    });
    const fuera = e => { punteros.delete(e.pointerId); leerPunteros(); };
    lienzo.addEventListener("pointerup", fuera);
    lienzo.addEventListener("pointercancel", fuera);

    ventana.addEventListener("keydown", bajar);
    ventana.addEventListener("keyup", soltar);
    addEventListener("blur", limpiarTeclas);

    function salir() {
      cancelAnimationFrame(pedido);
      if (fase === "jugando" && puntos > mejor) {
        mejor = puntos;
        document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "salasSinSenal", valor: mejor } }));
      }
      ventana.remove();
      ventana = null;
      removeEventListener("online", volvio);
      removeEventListener("blur", limpiarTeclas);
      anterior?.focus?.({ preventScroll: true });
    }
    cerrar.addEventListener("click", salir);
    function volvio() { aviso.textContent = "Volvió la señal. Puedes cerrar la ventana o seguir jugando."; }
    addEventListener("online", volvio);
  }
  addEventListener("offline", () => abrir(true));

  // [[GAMER]]: el último botón de la fila del pie abre el juego cuando se quiera.
  const fila = document.querySelector(".botones-88");
  if (fila) {
    const gamer = nodo("button", "boton-88 boton-gamer");
    gamer.type = "button";
    gamer.setAttribute("aria-label", "Jugar Sin señal, el minijuego del sitio");
    gamer.title = "Sin señal";
    gamer.append(nodo("span", "", "[[GAMER]]"));
    gamer.addEventListener("click", () => abrir(false));
    fila.append(gamer);
  }
})();
