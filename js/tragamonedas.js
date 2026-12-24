// Tragamonedas (13.9): la «tocata aleatoria» como la «SUPAH SLOTZ MACHINE» del video meow mix. Se baja recién
// al primer uso (cargarScript, js/comun.js). Tres rodillos de afiches giran y frenan, uno tras otro, en la
// tocata que eligió la bolsa barajada (sacarDelMazo): siempre se gana la misma tocata en los tres. Una de
// cada 25 tiradas los tres frenan en la rata: JACKPOT (logro 777), y después se va igual a la tocata.
// Se tira con la palanca (o con la barra espaciadora); con «Movimiento: no», los rodillos no giran.
(() => {
  const ALTO = 132;  // alto de cada afiche en el rodillo (igual que en juguetes.css)
  const RATA = "assets/decoracion/sticker-rata-roja.webp";
  window.tragamonedas = ({ tocatas, destino, canal }) => {
    document.querySelector(".tragamonedas")?.remove();
    const volverA = document.activeElement;
    const caja = nodo("div", "tragamonedas");
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Súper tragamonedas: tira la palanca para ir a una tocata al azar");
    const barra = nodo("div", "tragamonedas-barra");
    const cerrar = Object.assign(nodo("button", "ventanita-cerrar", "✕"), { type: "button" });
    cerrar.setAttribute("aria-label", "Cerrar la tragamonedas");
    barra.append(nodo("span", "", "súper_tragamonedas.exe"), cerrar);
    // «¡PUEDES GANAR!» con cada letra de otro color, como en el video
    const titulo = nodo("p", "tragamonedas-titulo");
    titulo.setAttribute("aria-hidden", "true");
    [...texto("tragamonedas.titulo", "¡PUEDES GANAR!")].forEach((letra, i) => titulo.append(nodo("span", "letra-" + (i % 6), letra)));
    const ventana = nodo("div", "tragamonedas-rodillos");
    ventana.setAttribute("aria-hidden", "true");
    const rodillos = [0, 1, 2].map(() => {
      const r = nodo("div", "rodillo");
      const cinta = nodo("div", "rodillo-cinta");
      r.append(cinta);
      ventana.append(r);
      return cinta;
    });
    const estado = nodo("p", "tragamonedas-estado", texto("tragamonedas.probabilidad", "Probabilidad de ir: 0,0000034 %"));
    estado.setAttribute("role", "status");
    const palanca = Object.assign(nodo("button", "tragamonedas-palanca", texto("tragamonedas.palanca", "TIRAR LA PALANCA")), { type: "button" });
    const cuerpo = nodo("div", "tragamonedas-cuerpo");
    cuerpo.append(titulo, ventana, estado, palanca);
    caja.append(barra, cuerpo);
    document.body.append(caja);
    arrastrable(caja, barra);
    palanca.focus();

    const afiche = t => t.mini || t.afiche || RATA;
    const llenar = (cinta, final) => {
      const azar = Array.from({ length: 11 }, () => afiche(tocatas[Math.floor(Math.random() * tocatas.length)]));
      cinta.replaceChildren(...[...azar, final].map(src => Object.assign(nodo("img"), { src, alt: "", width: 98, height: ALTO, decoding: "async" })));
      cinta.style.transition = "none";
      cinta.style.transform = "translateY(0)";
    };
    rodillos.forEach(c => llenar(c, afiche(destino)));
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
      caja.classList.add("tirando");
      contarHecho("tiradas");
      const jackpot = Math.random() < 1 / 25;
      rodillos.forEach(c => llenar(c, jackpot ? RATA : afiche(destino)));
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
          estado.textContent = texto("tragamonedas.jackpot", "¡¡JACKPOT!! 777. Igual te vas a «{tocata}».", { tocata: destino.titulo });
          pedirLogro("jackpot");
          explotar(innerWidth / 2, innerHeight / 2);
          window.pantallaPuntaje?.({ titulo: "TRAGAMONEDAS", filas: [["Ratas en línea", 3], ["Entradas ganadas", 0]], rango: "S", frase: "¡JACKPOT!" });
        } else estado.textContent = texto("tragamonedas.gano", "¡GANASTE! Te vas a «{tocata}».", { tocata: destino.titulo });
        window.sonidoEfecto?.("conexion", { volumen: .3, largo: .4 });
        setTimeout(() => { quitar(); zappingA(fichaURL(destino.id), canal); }, jackpot ? 2600 : 1300);
      }, quieto ? 300 : (1.1 + 2 * .45) * 1000 + 150);
    }
  };
})();
