// Inicio (16.0: con su propia interfaz): cartelera en mazo, manifiesto en ventanas, tiras de contacto y colegas.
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

// 16.0: en computador y tablet la cartelera va arriba, bajo la barra negra y antes del menú y el banner; en
// celular vuelve al principio del contenido, después del banner, como antes.
const CELULAR = matchMedia("(max-width: 760px)");
let irAlInicio = () => {};
// 16.7: en el inicio, «Saltar al contenido» lleva a la cartelera (en computador queda antes del main)
document.querySelector(".saltar")?.setAttribute("href", "#cartelera");
(() => {
  const cartelera = document.getElementById("cartelera"), techo = document.querySelector(".techo-inicio");
  const principal = document.getElementById("principal");
  if (!cartelera || !techo || !principal) return;
  const ubicar = () => (CELULAR.matches ? (principal.querySelector("noscript") || principal.firstChild).after(cartelera) : techo.append(cartelera));
  ubicar();
  CELULAR.addEventListener("change", ubicar);
  // 16.9: la barra negra ya no se va: negra, roja y blanca quedan apiladas arriba, como barras de herramientas viejas
  const sistema = document.querySelector(".cabecera-identidad"), menu = document.querySelector(".franja-localidades");
  // 16.5: «Inicio» en el menú (./#inicio) lleva al banner con la barra roja encima; la cartelera queda arriba
  const portada = document.querySelector(".portada");
  irAlInicio = suave => {
    if (location.hash !== "#inicio" || !portada || !sistema || !menu) return;
    const encima = CELULAR.matches ? 12 : sistema.offsetHeight + menu.offsetHeight;
    scrollTo({ top: portada.getBoundingClientRect().top + scrollY - encima, behavior: suave && !movimientoReducido.matches ? "smooth" : "instant" });
  };
  document.querySelector('.localidades a[href="./#inicio"]')?.addEventListener("click", e => {
    if (location.hash !== "#inicio") history.replaceState(null, "", "#inicio");
    e.preventDefault();
    irAlInicio(true);
  });
  irAlInicio(false);
  // 16.1: tras 5 s mirando la cartelera aparece un difuminado abajo, para mostrar que la página sigue
  if (!("IntersectionObserver" in window)) return;
  let espera;
  const vigia = new IntersectionObserver(([e]) => {
    clearTimeout(espera);
    if (e.intersectionRatio >= .6) espera = setTimeout(() => { cartelera.classList.add("invita-bajar"); vigia.disconnect(); }, 5000);
  }, { threshold: [0, .6] });
  vigia.observe(cartelera);
})();

// 16.0: la cartelera es un mazo. Adelante, la tocata en grande; detrás asoman las otras cuatro, cada una teñida
// de un color. Las flechas (o un clic en una carta de atrás) pasan la siguiente adelante. Siempre 5: las próximas
// primero y, si faltan, las más recientes ya hechas, en blanco y negro y con el timbre «SE HIZO».
// En celular es una lista, como antes. FOMO sale al ver una pasada.
const ASOMA = 58;  // px que asoma cada carta de atrás (también en css/paginas/inicio.css)
function mostrarCartelera(datos) {
  const lista = document.getElementById("lista-cartelera");
  if (!lista) return;
  const hoy = hoyEnChile();
  const limite = Math.min(5, Math.max(1, parseInt(datos.sitio.limiteCartelera, 10) || 5));
  const agenda = agendaDe(datos.cartelera || datos.tocatas);
  // 18.11: las fechas con venta de entradas van antes que las de entrada liberada; dentro de cada grupo, por fecha.
  const conVenta = e => !e.entradaLiberada && !!(e.entrada || e.tramos?.length);
  const futuras = agenda.filter(e => e.fecha >= hoy).sort((a, b) => (conVenta(b) - conVenta(a)) || a.fecha.localeCompare(b.fecha));
  const anteriores = agenda.filter(e => e.fecha < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const eventos = [...futuras, ...anteriores].slice(0, limite);
  lista.replaceChildren();
  if (!eventos.length) { lista.append(nodo("p", "ticket-vacio", "Próxima fecha por anunciar")); return; }

  // 17.0: el número de cada tocata en el archivo y el día de la semana, datos reales.
  // 18.3: el número es el de su código BMT (estable), igual que en su ficha, el muro y la cartelera de celular
  const numero = new Map(Object.entries(window.datosCodigos?.tocatas || {}).map(([id, c]) => [id, c.numero]));
  const DIAS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
  const diaSemana = f => DIAS[new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10))).getUTCDay()];
  let primera = true, pasadas = 0;
  const cartas = eventos.map(evento => {
    const vigente = evento.fecha >= hoy;
    const fila = nodo("article", "ticket ticket-destacado" + (vigente ? "" : " pasada"));
    // 16.7: cada tocata pasada tiene su tono fijo del color del estilo, de más claro a más oscuro
    if (!vigente) {
      fila.style.setProperty("--tono", pasadas);
      if (pasadas++ >= 2) fila.classList.add("tono-oscuro");  // desde el tercer tono, letra blanca
    }
    if (vigente && primera) {
      fila.classList.add("ticket-proxima");
      const sello = imagen("assets/decoracion/proxima.gif", "", "sello-proxima");
      sello.setAttribute("aria-hidden", "true");
      fila.append(sello);
      primera = false;
    }
    if (!vigente) fila.append(Object.assign(nodo("span", "timbre-se-hizo", "SE HIZO"), { ariaHidden: "true" }));
    const dia = nodo("time", "fecha-boleto");
    dia.dateTime = evento.fecha;
    dia.setAttribute("aria-label", (vigente ? "Próxima tocata, " : "Tocata pasada, ") + fechaBoleto(evento.fecha));
    dia.append(nodo("span", "fecha-dia-semana", diaSemana(evento.fecha)), nodo("span", "", MESES[Number(evento.fecha.slice(5, 7)) - 1].slice(0, 3)),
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
    const meta = nodo("div", "meta");
    if (numero.has(evento.id)) meta.append(nodo("span", "ticket-numero", "Nº " + String(numero.get(evento.id)).padStart(3, "0")));
    meta.append(nodo("span", "", [evento.sala, evento.ciudad].filter(Boolean).join(" / ")));
    info.append(meta, tituloFila);
    if (conFicha) {
      fila.classList.add("ticket-clic");
      fila.addEventListener("click", e => { if (!e.target.closest("a, button")) tituloFila.querySelector("a").click(); });
    }
    // 17.0: el cartel en fichas (las seis primeras y «+N») y abajo los datos del boleto con su rótulo
    if (evento.bandas?.length) {
      const cartel = nodo("ul", "ticket-bandas");
      cartel.setAttribute("aria-label", "Cartel");
      const vistas = evento.bandas.length > 7 ? evento.bandas.slice(0, 6) : evento.bandas;
      cartel.append(...vistas.map(b => nodo("li", "", b)));
      if (vistas.length < evento.bandas.length) {
        const mas = nodo("li", "ticket-bandas-mas", "+" + (evento.bandas.length - vistas.length));
        mas.title = evento.bandas.slice(6).join(" · ");
        mas.setAttribute("aria-label", "y " + (evento.bandas.length - vistas.length) + " más: " + mas.title);
        cartel.append(mas);
      }
      info.append(cartel);
    }
    const tramo = vigente && evento.tramos?.find(t => !t.agotado);
    const campos = [["Hora", evento.hora && evento.hora + " h"], ["Lugar", evento.direccion],
      ["Organiza", (evento.organiza || []).map(o => o.nombre).join(", ")],
      [tramo && tramo.nombre, tramo && "$" + tramo.precio.toLocaleString("es-CL")]].filter(c => c[0] && c[1]);
    if (campos.length) {
      const datosBoleto = nodo("dl", "ticket-datos" + (tramo ? " con-valor" : ""));
      for (const [rotulo, valor] of campos) {
        const par = nodo("div");
        par.append(nodo("dt", "", rotulo), nodo("dd", "", valor));
        datosBoleto.append(par);
      }
      info.append(datosBoleto);
    }
    fila.append(dia, miniatura, info);
    // Cada próxima fecha lleva su botón de entradas (16.7: solo el botón lleva a la venta, no la fila).
    // Sin enlace todavía: el botón queda gris y deshabilitado, como en Windows.
    if (vigente) {
      const acciones = nodo("div", "ticket-acciones");
      // 18.3: con entrada liberada no hay nada que comprar: el botón lo dice y no lleva a ninguna parte
      if (evento.entradaLiberada) acciones.append(nodo("span", "sello-liberada", "Entrada liberada"));  // 18.13: sello, no botón (no se aprieta)
      else if (urlExterna(evento.entrada)) {
        const boton = externo("Entradas", evento.entrada, "boton rojo enlace-ticket");
        boton.setAttribute("aria-label", "Entradas para " + evento.titulo + " (se abre en otra pestaña)");
        acciones.append(boton);
      } else {
        // Venta en otra boletería sin enlace todavía (12.3): se dice dónde, en vez de «por anunciar»
        const espera = nodo("span", "boton rojo deshabilitado", evento.ventaEntradas ? "Entradas vía " + evento.ventaEntradas : "Entradas por anunciar");
        espera.setAttribute("aria-disabled", "true");
        acciones.append(espera);
      }
      if (fila.classList.contains("ticket-proxima")) acciones.prepend(cuentaRegresiva(evento.fecha, hoy));
      // 16.7: el calendario es un detalle chico; el lector oye el nombre completo
      const calendario = botonCalendario(evento, "boton-calendario calendario-mini");
      calendario.textContent = "+ calendario";
      calendario.setAttribute("aria-label", "Agregar " + evento.titulo + " al calendario");
      acciones.append(calendario);
      fila.append(acciones);
    }
    return fila;
  });

  const mazo = nodo("div", "mazo-cartelera");
  mazo.style.setProperty("--cartas", cartas.length);
  const pila = nodo("div", "mazo-cartas");
  pila.append(...cartas);
  const estado = nodo("p", "solo-lector");
  estado.setAttribute("role", "status");
  let actual = 0;
  const ordenar = anunciar => {
    const enMazo = !CELULAR.matches;
    cartas.forEach((carta, i) => {
      const pos = (i - actual + cartas.length) % cartas.length;
      carta.dataset.pos = pos;
      carta.inert = enMazo && pos > 0;
    });
    if (!anunciar) return;
    if (enMazo && cartas[actual].classList.contains("pasada")) pedirLogro("fomo");  // FOMO: la persona pasó a una ya hecha
    estado.textContent = "Tocata " + (actual + 1) + " de " + cartas.length + ": " + eventos[actual].titulo;
  };
  // 16.5: la carta que cruza de adelante hacia atrás (o al revés) sube, pasa por encima de todas y baja a su lugar
  const VUELTA = 650;
  const barajar = (carta, desde, hasta) => {
    if (CELULAR.matches || movimientoReducido.matches || !carta.animate) return;
    carta.style.transition = "none";  // si no, la transición de css le gana a la animación
    const alto = -Math.min(carta.offsetHeight * .45, 220);
    carta.animate([
      { transform: `translateY(${desde}px)`, zIndex: 6 },
      { transform: `translateY(${alto}px) rotate(-2.5deg)`, zIndex: 6, offset: .45 },
      { transform: `translateY(${alto}px) rotate(-2.5deg)`, zIndex: hasta ? 0 : 6, offset: .5 },
      { transform: `translateY(${hasta}px)`, zIndex: hasta ? 0 : 6 }
    ], { duration: VUELTA, easing: "ease-in-out" }).finished.then(() => { carta.style.transition = ""; }, () => {});
  };
  const pasar = paso => {
    const antes = actual, n = cartas.length;
    actual = (actual + paso + n) % n;
    if (paso > 0) barajar(cartas[antes], 0, (antes - actual + n) % n * ASOMA);
    else barajar(cartas[actual], (actual - antes + n) % n * ASOMA, 0);
    ordenar(true);
    window.sonidoEfecto?.("blip", { volumen: .114, velocidad: paso < 0 ? .9 : 1.2 });  // 18.8: como el clic general
  };
  mazo.append(pila);
  if (cartas.length > 1) {
    const flechas = nodo("div", "mazo-flechas");
    for (const [paso, signo, rotulo] of [[-1, "▲", "Ver la tocata anterior"], [1, "▼", "Ver la tocata siguiente"]]) {
      const b = Object.assign(nodo("button", "mazo-flecha"), { type: "button" });
      b.append(Object.assign(nodo("span", "", signo), { ariaHidden: "true" }));
      b.setAttribute("aria-label", rotulo);
      b.dataset.sonidoPropio = "";
      // 18.11: con teclado (detail 0), el foco pasa a la tocata nueva para no tener que volver con Shift+Tab
      b.addEventListener("click", e => { pasar(paso); if (e.detail === 0) cartas[actual].querySelector("a[href], button")?.focus({ preventScroll: true }); });
      flechas.append(b);
    }
    mazo.append(flechas);
    // Las cartas de atrás no reciben clics (inert): el clic cae en la pila y se ve qué franja se tocó
    pila.addEventListener("click", e => {
      if (CELULAR.matches || e.target !== pila) return;
      const abajo = cartas[actual].getBoundingClientRect().bottom;
      const pos = Math.ceil((e.clientY - abajo) / ASOMA);
      if (pos >= 1 && pos < cartas.length) pasar(pos);
    });
  }
  mazo.append(estado);
  lista.append(mazo);
  ordenar(false);
  CELULAR.addEventListener("change", () => ordenar(false));
  // En celular (lista), FOMO sale cuando una tocata pasada entra en pantalla
  if ("IntersectionObserver" in window) {
    const vigia = new IntersectionObserver(entradas => {
      if (CELULAR.matches && scrollY > 0 && entradas.some(e => e.isIntersecting)) { pedirLogro("fomo"); vigia.disconnect(); }
    }, { threshold: 1 });
    cartas.filter(c => c.classList.contains("pasada")).forEach(c => vigia.observe(c));
  }
  // La marquesina sigue anunciando la que viene primero en el calendario.
  return futuras.reduce((a, b) => (b.fecha < a.fecha ? b : a), futuras[0]);
}

window.datosListos.then(datos => {
  const pintar = () => {
    const proxima = mostrarCartelera(datos);
    const aviso = proxima ? ["Próxima: " + proxima.titulo + " / " + fechaBoleto(proxima.fecha, false) + " / " + proxima.ciudad] : [];
    iniciarMarquesina(datos.sitio, aviso);
  };
  pintar();
  irAlInicio(false);  // la cartelera recién armada cambió el alto de lo que hay sobre el banner
  alCambiarElDia(pintar);
});

// 16.0: «¿Qué es?»: el botón va abriendo el manifiesto en ventanas, una cada 1,3 s, con las fotos entremedio
// (data/inicio.json, pestaña «Inicio» de la planilla). Se mueven, se minimizan y se cierran; al terminar, el
// botón reinicia. Sin movimiento, o en pantallas angostas, salen igual de a una, pero en fila y sin taparse.
// Cada ventana trae su nombre de archivo y su ícono de la planilla (16.1).
// Dónde sale cada ventana: [% del ancho del escritorio, px desde arriba]; los textos como en el boceto, y las
// fotos en los huecos, sin tapar el botón.
// 16.2: más juntas y encimadas, como un escritorio lleno
const LUGARES_TEXTOS = [[5, 23], [12, 140], [36, 0], [21, 229], [60, 10], [73, 134], [48, 247]];
const LUGARES_FOTOS = [[26, 12], [84, 27], [3, 216], [64, 225]];
// 16.9: las ventanas salen a intervalos al azar (0,65–2,15 s) y la barra de carga va a tirones por su cuenta:
// se queda pegada, salta, se atasca en 97 % y recién llega a 100 % con la última ventana. Es un decorado.
const ARCHIVOS_FALSOS = ["manifiesto.dll", "collage32.ocx", "ruido.sys", "rata.drv", "autogestion.inf", "tocatas.cab", "basura.bin", "v_region.dat", "fotocopia.vxd", "punk.ini"];
async function montarManifiesto() {
  const escritorio = document.getElementById("escritorio-manifiesto");
  if (!escritorio) return;
  const boton = escritorio.querySelector(".boton-descubrir");
  const aviso = document.getElementById("estado-manifiesto");
  const datos = await fetch("data/inicio.json").then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const papeles = datos.manifiesto || [];
  const fotos = datos.fotos || [];
  // foto k va después del papel floor((k + 1) · papeles / fotos): repartidas parejo
  const despues = new Map(fotos.map((f, k) => [Math.max(1, Math.floor((k + 1) * papeles.length / fotos.length)), f]));
  const piezas = [];
  papeles.forEach((papel, i) => {
    piezas.push({ papel, i });
    const foto = despues.get(i + 1);
    if (foto) piezas.push({ foto, k: fotos.indexOf(foto) });
  });
  if (!piezas.length) { escritorio.hidden = true; return; }

  const abrirPieza = (pieza, enFila) => {
    let titulo, contenido;
    if (pieza.foto) {
      const { foto } = pieza;
      titulo = (foto.src.split("/").pop() || "foto").replace(/^\d+-/, "").replace(/\.\w+$/, ".jpg");
      const pie = nodo("span");
      const [antes, donde] = String(foto.pie || "").split(/, en |, /);
      pie.append(antes || "", donde ? ", en " : "", donde && foto.enlace ? enlace(donde, foto.enlace, "") : donde || "");
      contenido = [visorDeImagen(foto.src, foto.alt || "", "Ampliar foto", pie, foto.mini)];
    } else {
      titulo = pieza.papel.ventana || "manifiesto_" + (pieza.i + 1) + ".txt";
      const cuerpo = nodo("div", "ventanita-cuerpo");
      const ico = nodo("span", "ventanita-icono ventanita-icono-" + (pieza.papel.icono || "info"));
      ico.setAttribute("aria-hidden", "true");
      const p = nodo("p", "ventanita-texto");
      // **así** queda subrayado en rojo
      String(pieza.papel.texto || "").split(/\*\*(.+?)\*\*/).forEach((trozo, j) => p.append(j % 2 ? nodo("strong", "", trozo) : trozo));
      cuerpo.append(ico, p);
      contenido = [cuerpo];
    }
    const ancho = escritorio.clientWidth;
    const [px, py] = pieza.foto ? LUGARES_FOTOS[pieza.k % LUGARES_FOTOS.length] : LUGARES_TEXTOS[pieza.i % LUGARES_TEXTOS.length];
    const ventana = ventanaMovil({ titulo, clase: pieza.foto ? "ventana-manifiesto ventana-foto" : "ventana-manifiesto", contenido, padre: escritorio,
      x: Math.round(Math.min(px / 100 * ancho, ancho - (pieza.foto ? 230 : 345))), y: py, arrastrar: !enFila });
    if (enFila) ventana.style.removeProperty("z-index");
    window.sonidoEfecto?.("error", { volumen: .25 });
  };

  // 16.1: el botón es un instalador: barra de título, el texto y una barra de carga que se llena con cada ventana
  const texto = boton.querySelector(".boton-descubrir-texto") || boton;
  let corriendo = false;
  const poner = (contenido, estado, progreso) => {
    texto.replaceChildren(...[].concat(contenido));
    boton.dataset.estado = estado;
    boton.style.setProperty("--progreso", progreso);
  };
  boton.addEventListener("click", () => {
    if (corriendo) return;
    escritorio.querySelectorAll(".ventana-manifiesto").forEach(v => v.remove());
    const enFila = escritorio.clientWidth < 1100 || movimientoReducido.matches;  // angosto (tablet, celular) o sin movimiento
    escritorio.classList.toggle("en-fila", enFila);
    corriendo = true;
    boton.setAttribute("aria-disabled", "true");
    aviso.textContent = "Abriendo el manifiesto en " + piezas.length + " ventanas.";
    let falso = 0, listo = false;
    const tiron = () => {
      if (listo) return;
      const r = Math.random();
      falso = Math.min(.97, falso + (r < .25 ? 0 : r < .85 ? Math.random() * .05 : .08 + Math.random() * .12));
      poner([nodo("span", "boton-descubrir-archivo", "Copiando " + ARCHIVOS_FALSOS[Math.floor(Math.random() * ARCHIVOS_FALSOS.length)]), Math.floor(falso * 100) + " %"], "cargando", falso);
      setTimeout(tiron, 120 + Math.random() * 520);
    };
    tiron();
    let t = 0;
    piezas.forEach((pieza, n) => setTimeout(() => {
      abrirPieza(pieza, enFila);
      if (n < piezas.length - 1) return;
      listo = true;
      corriendo = false;
      boton.removeAttribute("aria-disabled");
      poner(nodo("span", "boton-descubrir-accion", "Reiniciar"), "listo", 1);  // 17.0: solo «Reiniciar»; 18.5: con forma de botón
      aviso.textContent = "Carga completa.";
    }, t += 650 + Math.random() * 1500));
  });
}
montarManifiesto();

// 16.0: Contacto: al tocar una tira se arranca y se cae (se abre la red en otra pestaña, o se copia el correo:
// js/comun.js) y al rato vuelve a crecer otra en su lugar. Sin movimiento, solo se abre.
document.querySelectorAll(".tiras-contacto .tira").forEach(tira => tira.addEventListener("click", () => {
  const li = tira.parentElement;
  if (movimientoReducido.matches || li.classList.contains("arrancada")) return;
  const r = tira.getBoundingClientRect();
  const pedazo = tira.cloneNode(true);
  pedazo.className += " tira-cayendo";
  pedazo.removeAttribute("href");
  pedazo.setAttribute("aria-hidden", "true");
  Object.assign(pedazo.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  document.body.append(pedazo);
  li.classList.add("arrancada");
  setTimeout(() => pedazo.remove(), 1300);
  setTimeout(() => li.classList.replace("arrancada", "creciendo"), 2200);  // 16.9: el hueco se alcanza a ver
  setTimeout(() => li.classList.remove("creciendo"), 3300);  // 18.3: crece en 1,1 s (css/paginas/inicio.css)
}));

// 15.3: Colegas: sellos, colectivos y productoras amigas (16.9: una fila que corre como video) (data/colegas.json, pestaña
// «Colegas» de la planilla). Al tocar uno se abre su mini-ficha, del tamaño de una sala de chat: el logo en
// grande, el nombre, la región y sus redes.
async function montarColegas() {
  const caja = document.getElementById("carrusel-colegas");
  if (!caja) return;
  const { colegas = [] } = await fetch("data/colegas.json").then(r => (r.ok ? r.json() : {})).catch(() => ({}));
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
  // 16.9: la fila corre sola como un video, en loop: al llegar al final se rebobina y parte de nuevo.
  // Abajo, controles de reproductor del ancho de la fila: play/pausa, la barra (arrastrarla pausa y deja
  // navegar libre) y un contador. Con el mouse encima espera; sin movimiento parte en pausa.
  const fila = nodo("div", "fila-colegas");
  fila.append(...botones);
  fila.addEventListener("click", e => { const b = e.target.closest(".colega"); if (b) abrirColega(colegas[b.dataset.colega], colegas.length); });
  fila.dataset.sonidoPropio = "";  // 18.8: suena la ventana de la ficha; antes sonaban dos
  const deslizador = Object.assign(nodo("input", "deslizador-colegas"), { type: "range", min: 0, max: 1000, value: 0 });
  deslizador.setAttribute("aria-label", "Mover la fila de colegas");
  const play = Object.assign(nodo("button", "colegas-play"), { type: "button" });
  // 17.0: una pantallita LCD con el contador y el nombre del colega que va pasando
  const contador = nodo("span", "colegas-tiempo"), pista = nodo("span"), sonando = nodo("span", "colegas-sonando");
  contador.append(pista, sonando);
  contador.setAttribute("aria-hidden", "true");
  const controles = nodo("div", "colegas-controles");
  controles.append(play, deslizador, contador);
  // 17.3: lo que sobra de la fila se mide cuando cambia el tamaño, no en cada cuadro (medir obliga a recalcular el diseño)
  let medida = 0;
  const sobra = () => medida;
  const llenar = () => deslizador.style.setProperty("--lleno", deslizador.value / 10 + "%");  // el riel se pinta hasta la perilla
  let andando = !movimientoReducido.matches, encima = false, visible = false, fase = "avanza", espera = 0, pos = 0, antes = 0, pedido = 0;
  let rebobinado = 0, desde = 0;  // 18.3: el rebobinado va con su curva (ver cuadro)
  const pintarPlay = () => {
    if (!andando) fila.parentElement?.classList.remove("rebobinando");
    play.textContent = andando ? "❚❚" : "▶";
    play.setAttribute("aria-label", andando ? "Pausar la fila de colegas" : "Reproducir la fila de colegas");
  };
  const pintarContador = () => {
    const donde = andando && !encima ? pos : fila.scrollLeft;  // 18.3: sin volver a medir la fila en cada cuadro
    const n = colegas.length, i = sobra() > 0 ? Math.min(n, Math.max(1, Math.round(donde / sobra() * (n - 1)) + 1)) : 1;
    const texto = fase === "rebobina" && andando ? "◄◄ REBOBINANDO" : `${andando ? "▶" : "❚❚"} ${String(i).padStart(2, "0")}/${String(n).padStart(2, "0")}`;
    if (texto === contador.dataset.t) return;  // 17.0: la pantallita solo se reescribe cuando cambia
    contador.dataset.t = texto;
    pista.textContent = texto;
    sonando.textContent = "♪ " + colegas[i - 1].nombre;
  };
  const cuadro = t => {
    pedido = 0;
    const dt = Math.min(64, t - (antes || t)) / 1000;
    antes = t;
    if (andando && !encima && sobra() > 1) {
      if (espera > 0) espera -= dt;
      else if (fase === "avanza" && (pos += 42 * dt) >= sobra()) { pos = desde = sobra(); fase = "rebobina"; espera = 1.2; rebobinado = 0; }
      else if (fase === "rebobina") {
        // 18.3: como una casetera: arranca lento, toma vuelo y frena justo al llegar al principio
        rebobinado += dt;
        const k = Math.min(1, rebobinado / Math.min(2.6, Math.max(1.4, desde / 1400)));
        pos = desde * (1 - (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
        if (k >= 1) { pos = 0; fase = "avanza"; espera = .8; }
      }
      fila.scrollLeft = pos;
    }
    fila.parentElement?.classList.toggle("rebobinando", andando && !encima && fase === "rebobina" && espera <= 0);
    pintarContador();
    if (visible && andando) pedido = requestAnimationFrame(cuadro);
  };
  const seguir = () => { if (!pedido && visible && andando) { antes = 0; pedido = requestAnimationFrame(cuadro); } };
  const pausar = () => { andando = false; pintarPlay(); pintarContador(); };
  play.addEventListener("click", () => { andando = !andando; pos = fila.scrollLeft; fase = "avanza"; espera = 0; pintarPlay(); pintarContador(); seguir(); });
  deslizador.addEventListener("input", () => { pausar(); fila.scrollLeft = deslizador.value / 1000 * sobra(); llenar(); });
  for (const ev of ["wheel", "pointerdown", "touchstart", "keydown", "focusin"]) fila.addEventListener(ev, pausar, { passive: true });
  fila.addEventListener("mouseenter", () => { encima = true; });
  fila.addEventListener("mouseleave", () => { encima = false; pos = fila.scrollLeft; });
  fila.addEventListener("scroll", () => { deslizador.value = sobra() > 0 ? Math.round(fila.scrollLeft / sobra() * 1000) : 0; llenar(); if (!andando) pintarContador(); }, { passive: true });
  new IntersectionObserver(([e]) => { visible = seVe(e); seguir(); }, SE_VE).observe(fila);
  const medir = () => { medida = fila.scrollWidth - fila.clientWidth; controles.hidden = medida <= 1; };
  const tamano = new ResizeObserver(medir);
  tamano.observe(fila);
  if (fila.lastElementChild) tamano.observe(fila.lastElementChild);
  const contenedor = nodo("div", "colegas-fila");
  contenedor.append(fila, controles);
  caja.replaceWith(contenedor);
  medir();
  pintarPlay();
  pintarContador();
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
  window.sonidoEfecto?.("blip", { volumen: .114 });
}
montarColegas();
