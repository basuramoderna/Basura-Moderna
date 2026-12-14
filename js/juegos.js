// ==========================================================================
// JUEGOS — versión 8.1
// Sin señal: si se cae internet mientras se navega, aparece sin_señal.exe con un
// minijuego: la rata corre por el cerro y salta bolsas de basura. Espacio, flecha
// arriba, Enter o un toque para saltar. Funciona sin conexión porque no descarga nada:
// todo se dibuja con código. El mejor puntaje se anota en la memory card.
// ==========================================================================
(() => {
  const ANCHO = 360, ALTO = 120, SUELO = 100;
  let ventana = null;

  function abrir() {
    if (ventana) return;
    const anterior = document.activeElement;
    ventana = nodo("div", "ventana sin-senal");
    ventana.setAttribute("role", "dialog");
    ventana.setAttribute("aria-label", "Sin señal");
    ventana.setAttribute("aria-modal", "true");
    const barra = nodo("div", "ventana-barra");
    barra.append(nodo("span", "", "sin_señal.exe"));
    const cuerpo = nodo("div", "ventana-cuerpo");
    const aviso = nodo("p", "", "Se cortó internet. Mientras vuelve la señal, ayuda a la rata a cruzar el cerro: salta con espacio o tocando la pantalla.");
    aviso.setAttribute("aria-live", "polite");
    const lienzo = nodo("canvas");
    lienzo.width = ANCHO; lienzo.height = ALTO;
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "Minijuego: la rata salta bolsas de basura");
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
    let rata, bolsas, velocidad, puntos, vivo, pedido = 0, ultimo = 0, mejor = 0;
    const reiniciar = () => {
      rata = { y: SUELO, vy: 0 };
      bolsas = [];
      velocidad = 3.2;
      puntos = 0;
      vivo = true;
    };
    const saltar = () => {
      if (!vivo) { reiniciar(); return; }
      if (rata.y >= SUELO) rata.vy = -7.4;
    };
    const dibujarRata = (x, y) => {
      ctx.fillStyle = "#ff372f";
      ctx.fillRect(x, y - 12, 22, 10);           // cuerpo
      ctx.fillRect(x + 18, y - 16, 10, 9);       // cabeza
      ctx.fillStyle = "#ff8a80";
      ctx.fillRect(x + 20, y - 20, 4, 4);        // oreja
      ctx.fillStyle = "#050505";
      ctx.fillRect(x + 24, y - 13, 2, 2);        // ojo
      ctx.fillRect(x + (Math.floor(puntos / 4) % 2 ? 3 : 7), y - 2, 3, 2);  // patas
      ctx.fillRect(x + (Math.floor(puntos / 4) % 2 ? 15 : 11), y - 2, 3, 2);
      ctx.fillStyle = "#ff372f";
      ctx.fillRect(x - 8, y - 8, 9, 2);          // cola
    };
    const dibujarBolsa = b => {
      ctx.fillStyle = "#0b0b0b";
      ctx.fillRect(b.x, SUELO - b.alto, b.ancho, b.alto);
      ctx.fillRect(b.x + b.ancho / 2 - 2, SUELO - b.alto - 4, 4, 4);  // nudo
      ctx.fillStyle = "#c6ff1a";
      ctx.fillRect(b.x + 3, SUELO - b.alto + 4, 2, 2);
    };
    const cuadro = t => {
      pedido = requestAnimationFrame(cuadro);
      if (t - ultimo < 16) return;
      ultimo = t;
      if (vivo) {
        puntos++;
        velocidad = Math.min(8, 3.2 + puntos / 600);
        rata.vy += .42;
        rata.y = Math.min(SUELO, rata.y + rata.vy);
        if (!bolsas.length || bolsas[bolsas.length - 1].x < ANCHO - 120 - Math.random() * 160) {
          const alto = 10 + Math.floor(Math.random() * 3) * 6;
          bolsas.push({ x: ANCHO + 10, ancho: 12 + Math.floor(Math.random() * 2) * 8, alto });
        }
        bolsas.forEach(b => { b.x -= velocidad; });
        bolsas = bolsas.filter(b => b.x > -30);
        const choca = bolsas.some(b => b.x < 40 + 26 && b.x + b.ancho > 44 && rata.y > SUELO - b.alto);
        if (choca) {
          vivo = false;
          mejor = Math.max(mejor, Math.floor(puntos / 10));
          document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "sinSenal", valor: mejor } }));
        }
        marcador.textContent = "PUNTOS " + Math.floor(puntos / 10) + (mejor ? "  ·  MEJOR " + mejor : "");
      }
      ctx.fillStyle = "#f1f0e9";
      ctx.fillRect(0, 0, ANCHO, ALTO);
      ctx.fillStyle = "#9d9a92";
      for (let x = -(puntos * velocidad / 3) % 24; x < ANCHO; x += 24) ctx.fillRect(x, SUELO + 6, 10, 2);  // tierra
      ctx.fillStyle = "#0b0b0b";
      ctx.fillRect(0, SUELO, ANCHO, 2);
      bolsas.forEach(dibujarBolsa);
      dibujarRata(40, rata.y);
      if (!vivo) {
        ctx.fillStyle = "#0b0b0b";
        ctx.font = "16px 'BM Sistema', monospace";
        ctx.textAlign = "center";
        ctx.fillText("SIN SEÑAL · toca para seguir", ANCHO / 2, 40);
      }
    };
    reiniciar();
    pedido = requestAnimationFrame(cuadro);

    const teclas = e => {
      if (e.key === "Escape") { e.preventDefault(); salir(); return; }
      if (e.target === cerrar) return;
      if ([" ", "ArrowUp", "Enter"].includes(e.key)) { e.preventDefault(); saltar(); }
      if (e.key === "Tab") {  // el foco no sale de la ventana
        e.preventDefault();
        (document.activeElement === lienzo ? cerrar : lienzo).focus();
      }
    };
    lienzo.addEventListener("pointerdown", e => { e.preventDefault(); saltar(); });
    ventana.addEventListener("keydown", teclas);
    function salir() {
      cancelAnimationFrame(pedido);
      ventana.remove();
      ventana = null;
      removeEventListener("online", volvio);
      anterior?.focus?.({ preventScroll: true });
    }
    cerrar.addEventListener("click", salir);
    function volvio() { aviso.textContent = "Volvió la señal. Puedes cerrar la ventana o seguir jugando."; }
    addEventListener("online", volvio);
  }
  addEventListener("offline", abrir);
})();
