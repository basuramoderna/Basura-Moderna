// Tragamonedas (13.9). 14.2: es el botón RANDOM del pie y puede llevar a cualquier página pública (la lista
// la arma js/comun.js). Se baja recién al primer uso (cargarScript). Tres rodillos de casillas (una por tipo
// de página: el afiche si es una tocata, una carpeta para el archivo, un disco para la radio…) giran y frenan,
// uno tras otro, en el destino que eligió la bolsa barajada (sacarDelMazo): siempre se gana el mismo destino
// en los tres. Una de cada 25 tiradas los tres frenan en la rata: JACKPOT. Ahí no se va a ninguna parte:
// explota, da el logro 777 y la palanca queda lista para otra tirada.
// 18.7: textos de la planilla (pestaña «Textos»): título, dos subtítulos, varias «probabilidades» (sale una al
// azar) y «perdio»: una de cada 3 tiradas los rodillos no coinciden, se pierde y se puede tirar otra vez.
// Se tira con la palanca (o con la barra espaciadora); con «Movimiento: no», los rodillos no giran.
(() => {
  const ALTO = 98;  // alto de cada casilla del rodillo (igual que en juguetes.css)
  const RATA = { icono: "assets/decoracion/sticker-rata-roja.webp", tipo: "rata" };
  const probabilidad = () => {
    const claves = Object.keys(window.BM_TEXTOS?.textos || {}).filter(k => k.startsWith("tragamonedas.probabilidad"));
    return claves.length ? texto(claves[Math.floor(Math.random() * claves.length)]) : "Probabilidad de ir: 0,0000034 %";
  };
  const casilla = d => {
    const c = nodo("span", "rodillo-casilla casilla-" + d.tipo);
    c.append(Object.assign(nodo("img"), { src: d.icono, alt: "", decoding: "async" }));
    return c;
  };
  window.tragamonedas = ({ destinos, destino }) => {
    document.querySelector(".tragamonedas")?.remove();
    const volverA = document.activeElement;
    const caja = nodo("div", "tragamonedas");
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Súper tragamonedas: tira la palanca para ir a una página al azar");
    const barra = nodo("div", "tragamonedas-barra");
    const cerrar = Object.assign(nodo("button", "ventanita-cerrar", "✕"), { type: "button" });
    cerrar.setAttribute("aria-label", "Cerrar la tragamonedas");
    barra.append(nodo("span", "", "súper_tragamonedas.exe"), cerrar);
    // «¡PUEDES GANAR!» con cada letra de otro color, como en el video
    const titulo = nodo("p", "tragamonedas-titulo");
    titulo.setAttribute("aria-hidden", "true");
    [...texto("tragamonedas.titulo", "¡PUEDES GANAR!")].forEach((letra, i) => titulo.append(nodo("span", "letra-" + (i % 6), letra)));
    const subtitulos = ["tragamonedas.subtítulo", "tragamonedas.subtítulo2"].map((clave, i) => texto(clave, "") && nodo("p", "tragamonedas-sub" + (i + 1), texto(clave, ""))).filter(Boolean);
    const ventana = nodo("div", "tragamonedas-rodillos");
    ventana.setAttribute("aria-hidden", "true");
    const rodillos = [0, 1, 2].map(() => {
      const r = nodo("div", "rodillo");
      const cinta = nodo("div", "rodillo-cinta");
      r.append(cinta);
      ventana.append(r);
      return cinta;
    });
    const estado = nodo("p", "tragamonedas-estado", probabilidad());
    estado.setAttribute("role", "status");
    const palanca = Object.assign(nodo("button", "tragamonedas-palanca", texto("tragamonedas.palanca", "TIRAR LA PALANCA")), { type: "button" });
    const cuerpo = nodo("div", "tragamonedas-cuerpo");
    cuerpo.append(titulo, ...subtitulos, ventana, estado, palanca);
    caja.append(barra, cuerpo);
    document.body.append(caja);
    arrastrable(caja, barra);
    palanca.focus();

    const llenar = (cinta, final) => {
      const azar = Array.from({ length: 11 }, () => destinos[Math.floor(Math.random() * destinos.length)]);
      cinta.replaceChildren(...[...azar, final].map(casilla));
      cinta.style.transition = "none";
      cinta.style.transform = "translateY(0)";
    };
    rodillos.forEach(c => llenar(c, destino));
    let tirada = false;
    const quitar = () => { caja.remove(); removeEventListener("keydown", tecla, true); volverA?.focus?.(); };
    cerrar.addEventListener("click", quitar);
    function tecla(e) {
      if (e.key === "Escape") { e.preventDefault(); quitar(); }
      else if (e.key === " " && !tirada && document.activeElement !== cerrar) { e.preventDefault(); tirar(); }
    }
    addEventListener("keydown", tecla, true);
    palanca.addEventListener("click", () => tirar());

    function tirar() {
      if (tirada) return;
      tirada = true;
      palanca.disabled = true;
      caja.classList.remove("jackpot");
      caja.classList.add("tirando");
      contarHecho("tiradas");
      const suerte = Math.random(), jackpot = suerte < 1 / 25, pierde = !jackpot && suerte < 1 / 25 + 1 / 3;
      // al perder, cada rodillo frena en una casilla distinta (si hay con qué)
      const otros = destinos.filter(d => d.icono !== destino.icono), perdida = [destino, ...otros.sort(() => Math.random() - .5)].slice(0, 3);
      rodillos.forEach((c, i) => llenar(c, jackpot ? RATA : pierde ? perdida[i % perdida.length] : destino));
      const quieto = movimientoReducido.matches;
      window.sonidoEfecto?.("cinta_frena", { volumen: .25, velocidad: 1.6 });
      rodillos.forEach((cinta, i) => {
        void cinta.offsetWidth;
        cinta.style.transition = quieto ? "none" : `transform ${1.1 + i * .45}s cubic-bezier(.12, .7, .2, 1)`;
        cinta.style.transform = `translateY(-${11 * ALTO}px)`;
        setTimeout(() => window.sonidoEfecto?.("blip", { volumen: .35, velocidad: 1 + i * .25 }), quieto ? 0 : (1.1 + i * .45) * 1000);
      });
      setTimeout(() => {
        caja.classList.remove("tirando");
        if (jackpot) {
          caja.classList.add("jackpot");
          estado.textContent = texto("tragamonedas.jackpot", "¡¡JACKPOT!! 777. Esta vez no te vas a ninguna parte.");
          pedirLogro("jackpot");
          explotar(innerWidth / 2, innerHeight / 2);
          window.pantallaPuntaje?.({ titulo: "TRAGAMONEDAS", filas: [["Ratas en línea", 3], ["Páginas visitadas", 0]], rango: "S", frase: "¡JACKPOT!" });
          setTimeout(() => { tirada = false; palanca.disabled = false; }, 2400);
          return;
        }
        if (pierde) {
          estado.textContent = texto("tragamonedas.perdio", "PERDISTE: inténtalo de nuevo");
          window.sonidoEfecto?.("error");
          setTimeout(() => { tirada = false; palanca.disabled = false; palanca.focus(); }, 900);
          return;
        }
        estado.textContent = texto("tragamonedas.gano", "¡GANASTE! Te vas a «{destino}».", { destino: destino.nombre, tocata: destino.nombre });
        window.sonidoEfecto?.("conexion", { volumen: .3, largo: .4 });
        contarHecho("random");  // TURISTA ACCIDENTAL
        setTimeout(() => { quitar(); zappingA(destino.url, "CH ?"); }, 1300);
      }, quieto ? 300 : (1.1 + 2 * .45) * 1000 + 150);
    }
  };
})();
