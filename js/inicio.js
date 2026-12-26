// Cartelera de la portada: primero las próximas fechas, luego las más recientes en «Eventos pasados».
// Fecha escrita a mano a partir de AAAA-MM-DD.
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

// 13.8: cuenta regresiva en pantallita LCD para la próxima fecha (días entre hoy en Chile y la fecha)
function diasHasta(fecha, hoy) {
  const utc = f => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
  return Math.round((utc(fecha) - utc(hoy)) / 86400000);
}
function cuentaRegresiva(fecha, hoy) {
  const n = diasHasta(fecha, hoy);
  const [antes, numero, unidad] = n === 0 ? ["ES", "HOY", ""] : [n === 1 ? "FALTA" : "FALTAN", String(n).padStart(2, "0"), n === 1 ? "DÍA" : "DÍAS"];
  const lcd = nodo("p", "cuenta-lcd");
  const cifra = nodo("b", "cuenta-lcd-numero", numero);
  cifra.dataset.fantasma = "8".repeat(numero.length);  // los segmentos apagados de la pantallita (no se leen)
  lcd.append(nodo("span", "cuenta-lcd-titulo", antes + " "), cifra, nodo("span", "cuenta-lcd-unidad", " " + unidad));
  return lcd;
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

  // 12.3: la sección ya se llama «Próximos eventos», así que el subtítulo interno se fue
  const proximos = nodo("section", "eventos-proximos");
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
    // La miniatura es solo imagen (la fila entera es el enlace).
    const miniatura = nodo("div", "mini-cartelera");
    if (evento.afiche) {
      const img = imagen(evento.mini || evento.afiche, evento.alt || "");
      img.loading = "lazy";
      miniatura.append(img);
    } else {
      miniatura.append(aficheTipografico(evento));
    }
    const info = nodo("div", "ticket-info");
    // 14.2: las pasadas llevan a su ficha (toda la fila, como las próximas a sus entradas)
    const conFicha = !vigente && !evento.simulada;  // las simuladas (de prueba) no tienen ficha
    const tituloFila = nodo("h3");
    tituloFila.append(conFicha ? enlace(evento.titulo, fichaURL(evento.id)) : evento.titulo);
    info.append(nodo("div", "meta", [evento.sala, evento.ciudad].filter(Boolean).join(" / ")), tituloFila);
    if (conFicha) {
      fila.classList.add("ticket-clic");
      fila.addEventListener("click", e => { if (!e.target.closest("a, button")) tituloFila.querySelector("a").click(); });
    }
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
        // Venta en otra boletería sin enlace todavía (12.3): se dice dónde, en vez de «por anunciar»
        const espera = nodo("span", "boton rojo deshabilitado", evento.ventaEntradas ? "Entradas vía " + evento.ventaEntradas : "Entradas por anunciar");
        espera.setAttribute("aria-disabled", "true");
        acciones.append(espera);
      }
      if (fila.classList.contains("ticket-destacado")) acciones.prepend(cuentaRegresiva(evento.fecha, hoy));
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

window.datosListos.then(datos => {
  const pintar = () => {
    const proxima = mostrarCartelera(datos);
    const aviso = proxima ? ["Próxima: " + proxima.titulo + " / " + fechaBoleto(proxima.fecha, false) + " / " + proxima.ciudad] : [];
    iniciarMarquesina(datos.sitio, aviso);
  };
  pintar();
  alCambiarElDia(pintar);
});

// Manifiesto (12.5): los papeles y las fotos salen de data/inicio.json (pestaña «Inicio» de la planilla).
// Las fotos van chicas entre los papeles; el crédito aparece solo al ampliarlas.
async function montarManifiesto() {
  const collage = document.getElementById("collage-manifiesto");
  if (!collage) return;
  const datos = await fetch("data/inicio.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const papeles = datos.manifiesto || [];
  const fotos = datos.fotos || [];
  // foto k va después del papel floor((k + 1) · papeles / fotos): repartidas parejo
  const despues = new Map(fotos.map((f, k) => [Math.max(1, Math.floor((k + 1) * papeles.length / fotos.length)), f]));
  papeles.forEach((papel, i) => {
    // 12.7: cada papel es una celda de la grilla, en orden de lectura; las fotos van prendidas a la
    // esquina de un papel en vez de cortar la fila.
    const hoja = nodo("div", "papel papel-" + (papel.papel || "hueso"));
    const p = nodo("p");
    // **así** queda subrayado en rojo
    String(papel.texto || "").split(/\*\*(.+?)\*\*/).forEach((trozo, j) => p.append(j % 2 ? nodo("mark", "", trozo) : trozo));
    hoja.append(p);
    collage.append(hoja);
    const foto = despues.get(i + 1);
    if (!foto) return;
    hoja.classList.add("con-foto");
    const pie = nodo("span");
    const [antes, donde] = String(foto.pie || "").split(/, en |, /);
    pie.append(antes || "", donde ? ", en " : "", donde && foto.enlace ? enlace(donde, foto.enlace, "") : donde || "");
    const marco = nodo("figure", "collage-foto");
    marco.append(visorDeImagen(foto.src, foto.alt || "", "Ampliar foto", pie, foto.mini));
    hoja.append(marco);
  });
}
montarManifiesto();


// 15.3: Colegas: sellos, colectivos y productoras amigas en un carrusel infinito (data/colegas.json, pestaña
// «Colegas» de la planilla). Al tocar uno se abre su mini-ficha, del tamaño de una sala de chat: el logo en
// grande, el nombre, la región y sus redes.
async function montarColegas() {
  const caja = document.getElementById("carrusel-colegas");
  if (!caja) return;
  const { colegas = [] } = await fetch("data/colegas.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  if (!colegas.length) { caja.closest("section").hidden = true; return; }
  const botones = colegas.map((c, i) => {
    const b = Object.assign(nodo("button", "colega"), { type: "button" });
    b.dataset.colega = i;
    b.setAttribute("aria-label", c.nombre + ", " + c.region + ". Ver su ficha");
    const logo = imagen(c.logo, "");
    Object.assign(logo, { width: 160, height: 160, loading: "lazy" });
    b.append(logo);
    return b;
  });
  const carrusel = carruselInfinito(botones, "carrusel-colegas");
  // las copias del carrusel no traen los oyentes: se escucha en el carrusel entero
  carrusel.addEventListener("click", e => { const b = e.target.closest(".colega"); if (b) abrirColega(colegas[b.dataset.colega], colegas.length); });
  caja.replaceWith(carrusel);
}
function abrirColega(c, total) {
  const cuerpo = nodo("div", "ficha-colega");
  const logo = imagen(c.logo, "Logo de " + c.nombre, "ficha-colega-logo");
  Object.assign(logo, { width: 480, height: 480 });
  const redes = nodo("ul", "ficha-colega-redes");
  for (const r of c.redes || []) {
    const [tipo, nombre] = tipoDeRed(r.nombre, r.url);
    const a = enlace("", r.url, "ficha-colega-red");
    Object.assign(a, { target: "_blank", rel: "noopener noreferrer", innerHTML: iconoRed(tipo) });
    a.append(nodo("span", "", r.nombre || nombre));
    a.setAttribute("aria-label", (r.nombre || nombre) + " de " + c.nombre + " (se abre en otra pestaña)");
    const li = nodo("li");
    li.append(a);
    redes.append(li);
  }
  cuerpo.append(logo, nodo("h3", "ficha-colega-nombre", c.nombre), nodo("p", "ficha-colega-region", c.region), redes);
  contarHecho("colegas", c.nombre, total);  // RELACIONES LABORALES (15.4)
  ventanaFlotante("Ficha de " + c.nombre, c.nombre.toLowerCase().replace(/\s+/g, "_") + ".exe", cuerpo);
  window.sonidoEfecto?.("blip", { volumen: .3 });
}
montarColegas();
