// 14.2: la ventana aparte de la señal (senal.html). 19.5: es un iPod. Arriba la pantallita con el video (sin
// controles), «EN VIVO» y el logo de Warén girando; la franja roja es el avance del tema; la cinta negra pasa
// «66.6X · NOMBRE DE LA FRECUENCIA · ARTISTA - TEMA»; la rueda: FREQ arriba (X → A → … → E), VOL − y VOL + a los
// lados, MUTE abajo (se prende en rojo silenciado) y al centro sintonizar/apagar. Parte solo al abrirse; si el
// navegador no deja sonar sin un toque, el botón del centro late hasta que lo toquen.
// Usa el reproductor de js/radio.js (reproductorEnVivo, enElAire, frecuencias). js/comun.js no se carga aquí:
// estas dos son sus versiones mínimas.
function nodo(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}
function externo(texto, destino, clase) {
  return Object.assign(nodo("a", clase, texto), { href: destino, target: "_blank", rel: "noopener noreferrer" });
}

addEventListener("DOMContentLoaded", () => fetch("data/radio.json").then(r => r.json()).then(({ enVivo: vivo = {} }) => {
  const $ = s => document.querySelector(s);
  const pantalla = $(".ipod-video"), cinta = $(".ipod-cinta-texto"), relleno = $(".ipod-avance span"), avance = $(".ipod-avance");
  const play = $(".ipod-play"), freq = $(".ipod-freq"), mute = $(".ipod-mute");
  const listas = listasDeFrecuencia((vivo.temas || []).filter(t => t.id && t.segundos > 0 && !t.bloqueado));
  if (!listas.length || !Date.parse(vivo.inicio)) { cinta.textContent = "66.6 · SIN SEÑAL"; document.body.classList.add("sin-senal"); return; }
  let k = 0, [letra, temas] = listas[0], nivel = VOLUMEN_INICIAL, mudo = false, aviso = null;
  const reproductor = reproductorEnVivo(temas, vivo.inicio, () => pintarPlay());
  // 19.7: el dial de letras bajo la franja roja: las frecuencias que hay, con la que suena prendida
  const dial = [...document.querySelectorAll(".ipod-dial li")];
  dial.forEach(li => { li.hidden = !listas.some(([f]) => f === li.textContent); });
  const pintarDial = () => dial.forEach(li => li.classList.toggle("en-esta", li.textContent === letra));
  pintarDial();
  pantalla.append(reproductor.recorte);

  // La cinta: el texto pasa como un letrero; sin movimiento, va cambiando de a un pedazo
  const quieto = () => document.documentElement.classList.contains("quieto") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tema = "", pedazo = 0;
  const pintarCinta = () => {
    if (aviso) return;
    const partes = ["66.6" + letra, nombreFrecuencia(letra), tema];
    const largo = partes.join("  ·  ");
    if (quieto()) { cinta.textContent = partes[pedazo % 3]; cinta.classList.remove("corre"); return; }
    if (cinta.dataset.largo === largo) return;
    cinta.dataset.largo = largo;
    cinta.textContent = largo + "  ·  " + largo + "  ·  ";
    cinta.style.setProperty("--dura", Math.max(8, largo.length * .28) + "s");
    cinta.classList.add("corre");
  };
  setInterval(() => { pedazo++; if (quieto()) pintarCinta(); }, 3500);
  // VOL y MUTE se muestran un momento en la cinta
  const avisar = texto => {
    clearTimeout(aviso);
    cinta.classList.remove("corre");
    cinta.dataset.largo = "";
    cinta.textContent = texto;
    aviso = setTimeout(() => { aviso = null; pintarCinta(); }, 1400);
  };

  // 19.6: el botón dice lo que de verdad pasa: rojo solo si YouTube está sonando. Si el navegador no dejó partir
  // solo, queda verde latiendo, y el primer toque la prende (antes ese toque la apagaba: parecía que no prendía).
  const pintarPlay = () => {
    const si = reproductor.reproduciendo;
    if (si) play.classList.remove("esperando");
    document.body.classList.toggle("sonando", si);  // 19.7: el ecualizador de la pantallita se mueve
    play.classList.toggle("sonando", si);
    play.setAttribute("aria-pressed", String(si));
    play.setAttribute("aria-label", si ? "Apagar la radio" : "Sintonizar la radio");
  };
  const encender = () => { if (reproductor.encendido) reproductor.apagar(); reproductor.encender(); reproductor.volumen(nivel, mudo); pintarPlay(); };
  play.addEventListener("click", () => {
    if (reproductor.reproduciendo) { reproductor.apagar(); play.classList.remove("esperando"); }
    else encender();
    pintarPlay();
  });
  freq.setAttribute("aria-label", "Cambiar de frecuencia (ahora 66.6" + letra + ")");
  freq.addEventListener("click", () => {
    k = (k + 1) % listas.length;
    [letra, temas] = listas[k];
    reproductor.cambiar(temas);
    pintarDial();
    freq.setAttribute("aria-label", "Cambiar de frecuencia (ahora 66.6" + letra + ": " + nombreFrecuencia(letra) + ")");
    tema = "";
    revisar();
    avisar("66.6" + letra);
  });
  const volumen = paso => {
    nivel = Math.max(0, Math.min(100, nivel + paso));
    mudo = false;
    reproductor.volumen(nivel, mudo);
    mute.setAttribute("aria-pressed", "false");
    avisar("VOL " + "▮".repeat(Math.round(nivel / 10)) + "▯".repeat(10 - Math.round(nivel / 10)));
  };
  $(".ipod-menos").addEventListener("click", () => volumen(-10));
  $(".ipod-mas").addEventListener("click", () => volumen(10));
  // En iPhone y iPad la página no puede cambiar el volumen: ahí VOL queda apagado (se usan los botones del teléfono)
  if (esIOS) $(".ipod-menos").disabled = $(".ipod-mas").disabled = true;
  mute.addEventListener("click", () => {
    mudo = !mudo;
    reproductor.volumen(nivel, mudo);
    mute.setAttribute("aria-pressed", String(mudo));
    mute.setAttribute("aria-label", mudo ? "Quitar el silencio" : "Silenciar");
    avisar(mudo ? "MUTE" : "VOL " + nivel);
  });

  const revisar = () => {
    const { i, segundo } = enElAire(temas, vivo.inicio);
    if (temas[i].titulo !== tema) { tema = temas[i].titulo; pintarCinta(); }
    const pct = Math.min(100, segundo / temas[i].segundos * 100);
    relleno.style.clipPath = "inset(0 " + (100 - pct).toFixed(2) + "% 0 0)";
    avance.setAttribute("aria-valuenow", String(Math.round(pct)));
    reproductor.revisar(i);
  };
  revisar();
  setInterval(revisar, 1000);
  alSonarOtro("envivo", () => { reproductor.apagar(); pintarPlay(); });  // sonó otra cosa en el sitio

  // Parte solo; mientras no suene, el botón late. Si a los 8 s sigue sin sonar (el navegador pide un toque primero),
  // se desarma para que no parta de sorpresa más tarde, y el botón sigue latiendo.
  play.classList.add("esperando");
  encender();
  setTimeout(() => { if (reproductor.encendido && !reproductor.reproduciendo) { reproductor.apagar(); pintarPlay(); } }, 8000);

  // 18.11: lo escuchado aquí también suma para OYENTE DE FONDO y las 66 horas. Esta ventana no carga los logros:
  // deja los minutos anotados (bm-senal-minutos, bm-senal-oyente30) y js/logros.js los suma en la página abierta.
  let segundos = 0;
  setInterval(() => {
    segundos = reproductor.reproduciendo ? segundos + 1 : 0;
    try {
      if (segundos && segundos % 60 === 0) localStorage.setItem("bm-senal-minutos", String((Number(localStorage.getItem("bm-senal-minutos")) || 0) + 1));
      if (segundos === 1800) localStorage.setItem("bm-senal-oyente30", "1");
    } catch {}
  }, 1000);
}).catch(() => { const c = document.querySelector(".ipod-cinta-texto"); if (c) c.textContent = "66.6 · NO SE PUDO CARGAR LA SEÑAL"; }));
