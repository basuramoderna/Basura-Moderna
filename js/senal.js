// 14.2: la ventana aparte de la señal (senal.html). Arma el mismo reproductor de la radio
// (reproductorEnVivo y perillaVolumen, en js/radio.js) con el tema que suena, Sintonizar y el volumen.
// js/comun.js no se carga aquí: estas dos son sus versiones mínimas.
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
  const cuerpo = document.querySelector(".senal-flotante-cuerpo");
  const temas = (vivo.temas || []).filter(t => t.id && t.segundos > 0 && !t.bloqueado);
  if (!temas.length || !Date.parse(vivo.inicio)) { cuerpo.append(nodo("p", "senal-tema", "Sin señal por ahora.")); return; }
  const reproductor = reproductorEnVivo(temas, vivo.inicio);
  const tema = nodo("p", "senal-tema");
  tema.setAttribute("aria-live", "polite");
  const boton = Object.assign(nodo("button", "en-vivo-sintonizar"), { type: "button" });
  const rotulo = nodo("span", "en-vivo-sintonizar-rotulo", "Sintonizar");
  boton.append(nodo("span", "en-vivo-sintonizar-luz"), nodo("span", "en-vivo-sintonizar-icono", "⏻"), rotulo);
  boton.querySelectorAll(".en-vivo-sintonizar-luz, .en-vivo-sintonizar-icono").forEach(e => e.setAttribute("aria-hidden", "true"));
  boton.setAttribute("aria-pressed", "false");
  const volumen = perillaVolumen("66.6 en vivo", (n, m) => reproductor.volumen(n, m));
  const mandos = nodo("div", "en-vivo-mandos");
  mandos.append(boton, volumen);
  cuerpo.append(reproductor.recorte, tema, mandos);
  // 19.3: le cuenta a la barra negra de las páginas abiertas (el botón 66.6, js/y2k.js) si está sonando y qué
  const estado = "BroadcastChannel" in window ? new BroadcastChannel("bm-senal") : null;
  const contar = () => estado?.postMessage({ sonando: reproductor.encendido, tema: tema.textContent });
  estado?.addEventListener("message", e => { if (e.data?.pregunta) contar(); });
  addEventListener("pagehide", () => estado?.postMessage({ sonando: false }));
  const pintar = () => { rotulo.textContent = reproductor.encendido ? "Apagar" : "Sintonizar"; boton.setAttribute("aria-pressed", String(reproductor.encendido)); contar(); };
  boton.addEventListener("click", () => {
    if (reproductor.encendido) reproductor.apagar();
    else { reproductor.encender(); volumen.aplicar(); }
    pintar();
  });
  alSonarOtro("envivo", () => { reproductor.apagar(); pintar(); });  // sonó otra cosa en el sitio
  const revisar = () => {
    const { i } = enElAire(temas, vivo.inicio);
    if (tema.textContent !== temas[i].titulo) { tema.textContent = temas[i].titulo; if (reproductor.encendido) contar(); }
    reproductor.revisar(i);
  };
  revisar();
  setInterval(revisar, 1000);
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
}).catch(() => document.querySelector(".senal-flotante-cuerpo")?.append(nodo("p", "senal-tema", "No se pudo cargar la señal."))));
