// Cartelera de la portada: primero las próximas fechas, luego las más recientes en «Eventos pasados».
// Fecha escrita a mano a partir de AAAA-MM-DD, para que también funcione con fechas
// imposibles como la de la tocata simulada (31 de febrero).
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fechaBoleto(fecha, conAnio = true) {
  const [anio, mes, dia] = fecha.split("-");
  return Number(dia) + " de " + MESES[Number(mes) - 1] + (conAnio ? " de " + anio : "");
}

function agendaDe(tocatas) {
  return tocatas.filter(e => e.visibleCartelera !== false).flatMap(evento => [
    evento, ...(evento.otrasFechas || []).filter(p => p && p.fecha && p.visibleCartelera !== false).map(parada => ({
      ...evento, hora: "", direccion: "", entrada: "", ...parada
    }))
  ]);
}

function mostrarCartelera(datos) {
  const lista = document.getElementById("lista-cartelera");
  if (!lista) return;
  const hoy = hoyEnChile();
  const limite = Math.min(5, Math.max(1, parseInt(datos.sitio.limiteCartelera, 10) || 5));
  const agenda = agendaDe(datos.cartelera || datos.tocatas);
  const futuras = agenda.filter(e => e.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const anteriores = agenda.filter(e => e.fecha < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const eventos = [...futuras, ...anteriores].slice(0, limite);
  const abierto = !!lista.querySelector("details[open]");
  lista.replaceChildren();

  const proximos = nodo("section", "eventos-proximos");
  const tituloProximos = nodo("h3", "corte-cartelera");
  const estrella = nodo("span", "estrella");
  estrella.setAttribute("aria-hidden", "true");
  tituloProximos.append(estrella, "Próximos eventos");
  proximos.append(tituloProximos);
  const pasados = nodo("details", "eventos-pasados");
  pasados.open = abierto;
  pasados.append(nodo("summary", "corte-cartelera", "Eventos pasados"));

  let primera = true;
  for (const evento of eventos) {
    const vigente = evento.fecha >= hoy;
    const fila = nodo("article", vigente ? "ticket" : "ticket pasada");
    if (vigente && primera) {
      fila.classList.add("ticket-destacado");
      const sello = imagen("assets/decoracion/proxima.gif", "", "sello-proxima");
      sello.setAttribute("aria-hidden", "true");
      fila.append(sello);
      primera = false;
    }
    const dia = nodo("time", "fecha-boleto");
    dia.dateTime = evento.fecha;
    dia.setAttribute("aria-label", (vigente ? "Próxima tocata, " : "Tocata pasada, ") + fechaBoleto(evento.fecha));
    dia.append(nodo("span", "", MESES[Number(evento.fecha.slice(5, 7)) - 1].slice(0, 3)),
      nodo("b", "", evento.fecha.slice(8)), nodo("span", "", evento.fecha.slice(0, 4)));
    // La cartelera no lleva al archivo: la miniatura es solo imagen.
    const miniatura = nodo("div", "mini-cartelera");
    if (evento.afiche) {
      const img = imagen(evento.mini || evento.afiche, evento.alt || "");
      img.loading = "lazy";
      miniatura.append(img);
    } else {
      miniatura.append(aficheTipografico(evento));
    }
    const info = nodo("div", "ticket-info");
    info.append(nodo("div", "meta", [evento.sala, evento.ciudad].filter(Boolean).join(" / ")), nodo("h3", "", evento.titulo));
    if (evento.bandas?.length) info.append(nodo("p", "", evento.bandas.join(" · ")));
    info.append(nodo("p", "subdato", [evento.hora && evento.hora + " h", evento.direccion].filter(Boolean).join(" · ")));
    fila.append(dia, miniatura, info);
    // Cada próxima fecha lleva su botón de entradas, y toda la fila funciona como ese enlace.
    // Sin enlace todavía: el botón queda gris y deshabilitado, como en Windows.
    if (vigente) {
      const acciones = nodo("div", "ticket-acciones");
      if (urlExterna(evento.entrada)) {
        const boton = externo("Entradas", evento.entrada, "boton rojo enlace-ticket");
        boton.setAttribute("aria-label", "Entradas para " + evento.titulo + " (se abre en otra pestaña)");
        acciones.append(boton);
        fila.classList.add("ticket-clic");
        fila.addEventListener("click", e => { if (!e.target.closest("a, button")) boton.click(); });
      } else {
        const espera = nodo("span", "boton rojo deshabilitado", "Entradas por anunciar");
        espera.setAttribute("aria-disabled", "true");
        acciones.append(espera);
      }
      acciones.append(botonCalendario(evento, "accion-peq boton-calendario"));
      fila.append(acciones);
    }
    (vigente ? proximos : pasados).append(fila);
  }
  if (!proximos.querySelector("article")) proximos.append(nodo("p", "ticket-vacio", "Próxima fecha por anunciar"));
  lista.append(proximos);
  if (anteriores.length) {
    lista.append(pasados);
  }
  return futuras[0];
}

document.querySelectorAll(".galeria-inicio .carrusel-fotos").forEach(iniciarCarrusel);
window.datosListos.then(datos => {
  const pintar = () => {
    const proxima = mostrarCartelera(datos);
    const aviso = proxima ? ["Próxima: " + proxima.titulo + " / " + fechaBoleto(proxima.fecha, false) + " / " + proxima.ciudad] : [];
    iniciarMarquesina(datos.sitio, aviso);
  };
  pintar();
  alCambiarElDia(pintar);
});
