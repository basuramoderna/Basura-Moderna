// Cartelera de la portada: primero las próximas fechas, luego las más recientes en «Eventos pasados».
function agendaDe(tocatas) {
  return tocatas.filter(e => e.visibleCartelera !== false).flatMap(evento => [
    evento, ...(evento.otrasFechas || []).filter(p => p && p.fecha).map(parada => ({
      ...evento, hora: "", direccion: "", entrada: "", ...parada
    }))
  ]);
}

function mostrarCartelera(datos) {
  const lista = document.getElementById("lista-cartelera");
  if (!lista) return;
  const hoy = hoyEnChile();
  const limite = Math.min(5, Math.max(1, parseInt(datos.sitio.limiteCartelera, 10) || 5));
  const agenda = agendaDe(datos.tocatas);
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
    dia.setAttribute("aria-label", (vigente ? "Próxima tocata, " : "Tocata pasada, ") + fechaCL(evento.fecha));
    dia.append(nodo("span", "", fechaCL(evento.fecha, { month: "short" }).replace(".", "")),
      nodo("b", "", evento.fecha.slice(8)), nodo("span", "", evento.fecha.slice(0, 4)));
    const miniatura = enlace("", fichaURL(evento.id), "mini-cartelera");
    miniatura.setAttribute("aria-label", "Abrir afiche de " + evento.titulo);
    if (evento.afiche) {
      const img = imagen(evento.mini || evento.afiche, "");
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
    if (vigente && urlExterna(evento.entrada)) {
      const acciones = nodo("div", "ticket-acciones");
      acciones.append(externo("Ir a la ticketera", evento.entrada, "boton rojo"));
      fila.append(acciones);
    }
    (vigente ? proximos : pasados).append(fila);
  }
  if (!proximos.querySelector("article")) proximos.append(nodo("p", "ticket-vacio", "Próxima fecha por anunciar"));
  lista.append(proximos);
  if (anteriores.length) {
    pasados.append(enlace("Ver archivo de tocatas", "colectivo.html#archivo", "enlace-linea"));
    lista.append(pasados);
  }
  return futuras[0];
}

function iniciarCarruselDeInicio() {
  const galeria = document.querySelector(".galeria-inicio");
  if (!galeria) return;
  const pista = galeria.querySelector(".pista-fotos");
  const copia = pista.firstElementChild.cloneNode(true);
  copia.setAttribute("aria-hidden", "true");
  pista.append(copia);
  const control = galeria.querySelector(".control-carrusel");
  let enPausa = false;
  function actualizar() {
    control.hidden = movimientoReducido.matches;
    copia.hidden = movimientoReducido.matches;
    galeria.classList.toggle("en-movimiento", !movimientoReducido.matches);
    galeria.classList.toggle("en-pausa", enPausa);
    control.textContent = enPausa ? "Reanudar carrusel" : "Pausar carrusel";
  }
  control.addEventListener("click", () => { enPausa = !enPausa; actualizar(); });
  movimientoReducido.addEventListener("change", actualizar);
  actualizar();
}

iniciarCarruselDeInicio();
window.datosListos.then(datos => {
  const pintar = () => {
    const proxima = mostrarCartelera(datos);
    const aviso = proxima ? ["Próxima: " + proxima.titulo + " / " + fechaCL(proxima.fecha, { day: "numeric", month: "long" }) + " / " + proxima.ciudad] : [];
    iniciarMarquesina(datos.sitio, aviso);
  };
  pintar();
  alCambiarElDia(pintar);
});
