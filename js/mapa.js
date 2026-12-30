// Mapa del circuito (colectivo): los locales donde hubo tocatas, ciudad por ciudad.
// Leaflet (copia local en vendor/leaflet/) + mapa estándar de OpenStreetMap, pasado a gris tóner con CSS.
// Los mosaicos de OpenStreetMap son lo único que esta página pide a otro sitio. Los datos de cada local
// (sigla, coordenadas, descripción, fotos) están en data/salas.json.
// Cada local es un cuadrito con su sigla, unido a su ubicación exacta por una punta, como un globo de cómic.
// Al hacer clic, su ficha aparece en el panel de la derecha (debajo, en el celular).

// Orden y código de cada ciudad en el visor (TOCATAS_BM: M1…).
const ORDEN_ZONAS = ["Valparaíso", "Viña del Mar", "Quilpué", "Quillota", "La Calera", "Santiago", "Concepción"];
const codigoZona = zona => "M" + (ORDEN_ZONAS.indexOf(zona) + 1 || ORDEN_ZONAS.length + 1);
const fechaCorta = fecha => fechaCL(fecha, { day: "numeric", month: "short", year: "numeric" });

// Agrupa las tocatas por local. Las salas con el mismo «lugar» (Café y Teatro Journal) son un solo local.
function localesDelCircuito(tocatas, salas) {
  const locales = new Map();
  for (const sala of salas) {
    // En el panel las coordenadas son texto (admite decimales con punto o coma).
    const lat = Number(String(sala.lat ?? "").replace(",", ".")), lng = Number(String(sala.lng ?? "").replace(",", "."));
    if (sala.lat === "" || sala.lng === "" || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const clave = sala.lugar || sala.nombre + "|" + sala.ciudad;
    if (!locales.has(clave)) {
      locales.set(clave, { nombre: sala.lugar || sala.nombre, sigla: sala.sigla || sala.nombre.slice(0, 3).toUpperCase(),
        lat, lng, ciudad: sala.ciudad, zona: zonaDeCiudad(sala.ciudad), direccion: sala.direccion || "",
        globo: ["ne", "no", "se", "so"].includes(sala.globo) ? sala.globo : "",
        descripcion: "", fotos: [], salas: [], tocatas: [] });
    }
    const local = locales.get(clave);
    local.salas.push(sala.nombre);
    if (!local.descripcion && sala.descripcion) local.descripcion = sala.descripcion;
    if (!local.direccion && sala.direccion) local.direccion = sala.direccion;
    local.fotos.push(...(sala.fotos || []).filter(f => f && f.src));
    local.tocatas.push(...tocatas.filter(t => t.sala === sala.nombre && t.ciudad === sala.ciudad));
  }
  const lista = [...locales.values()].filter(l => l.tocatas.length);
  lista.forEach(l => l.tocatas.sort((a, b) => b.fecha.localeCompare(a.fecha)));
  return lista;
}

// Hacia dónde sale el globo: lejos del local más cercano de la misma ciudad, para que no se tapen.
function direccionDelGlobo(local, locales) {
  if (local.globo) return local.globo;  // elegido a mano en data/salas.json (campo «globo»)
  let cercano = null, mejor = Infinity;
  for (const otro of locales) {
    if (otro === local || otro.zona !== local.zona) continue;
    const d = (otro.lat - local.lat) ** 2 + (otro.lng - local.lng) ** 2;
    if (d < mejor) { mejor = d; cercano = otro; }
  }
  if (!cercano) return "ne";
  const norte = local.lat >= cercano.lat ? "n" : "s";
  const este = local.lng >= cercano.lng ? "e" : "o";
  return norte + este;
}

// 19.1: en la pantalla, cada globo busca un lado (y un largo de punta) donde no tape a otro ni a los puntos.
// Primero los locales con más tocatas, que se quedan con su lado preferido. Se rehace al acercar, alejar o mover.
const LADOS = ["ne", "no", "se", "so"];
function acomodarGlobos(mapa, marcas) {
  const tam = mapa.getSize(), borde = mapa.getBounds().pad(.25);
  const visibles = marcas.filter(m => borde.contains(m.marca.getLatLng()) && m.marca.getElement());
  const punto = m => mapa.latLngToContainerPoint(m.marca.getLatLng());
  const puntos = visibles.map(m => { const p = punto(m); return { x: p.x - 6, y: p.y - 6, w: 12, h: 12, k: 1 }; });  // los puntos exactos
  const solape = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const fuera = r => r.w * r.h - solape(r, { x: 0, y: 0, w: tam.x, h: tam.y });
  const orden = [...visibles].sort((a, b) => b.local.tocatas.length - a.local.tocatas.length);
  const lugar = new Map();  // marca → { r, punta, lado, lejos }
  const elegirLugar = m => {
    const b = m.marca.getElement().querySelector("b"), p = punto(m);
    const w = (b?.offsetWidth || 52) + 4, h = (b?.offsetHeight || 28) + 4;
    // los demás globos ya puestos (su punta negra también tapa, 19.2, pero pesa menos)
    const otros = [...puntos];
    for (const [o, l] of lugar) if (o !== m) otros.push({ ...l.r, k: 1 }, { ...l.punta, k: .15 });
    let mejor = null;
    busqueda: for (const lejos of [1, 2, 3]) for (const lado of [m.preferido, ...LADOS.filter(l => l !== m.preferido)]) {
      const d = 16 * lejos, P = 30 * lejos;
      const r = { x: lado.endsWith("e") ? p.x + d : p.x - d - w, y: lado.startsWith("n") ? p.y - d - h : p.y + d, w, h };
      const punta = { x: lado.endsWith("e") ? p.x : p.x - P, y: lado.startsWith("n") ? p.y - P : p.y, w: P, h: P };
      const choque = otros.reduce((s, q) => s + q.k * (solape(r, q) + .15 * solape(punta, q)), 0) + fuera(r) * .6 + (lejos - 1) * 40;
      if (!mejor || choque < mejor.choque) mejor = { lado, lejos, choque, r, punta };
      if (choque === 0) break busqueda;
    }
    lugar.set(m, mejor);
  };
  // 19.2: una pasada en orden (los locales con más tocatas eligen primero) y dos más en que cada globo se vuelve a
  // acomodar viendo a todos los demás: en Valparaíso, con los locales apiñados, así se enciman mucho menos
  for (let vuelta = 0; vuelta < 3; vuelta++) orden.forEach(elegirLugar);
  for (const [m, { lado, lejos }] of lugar) {
    const el = m.marca.getElement();
    LADOS.forEach(l => el.classList.toggle("globo-" + l, l === lado));
    el.style.setProperty("--lejos", lejos);
  }
}

function iconoDelLocal(local, direccion) {
  return L.divIcon({
    className: "pin-circuito globo-" + direccion,
    html: '<i class="punto-exacto"></i><b>' + local.sigla + "</b>",
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
}

// Leaflet se carga desde la copia del sitio; si todavía no está (la construcción automática la
// descarga), se pide a cdnjs.
function cargarLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  // 12.10: sin translate3d cada baldosa no es una capa aparte; con CPU lenta el scroll ya no se traba
  // al pasar por el mapa (a cambio, el zoom salta en vez de animarse).
  window.L_DISABLE_3D = true;
  const probar = src => new Promise((listo, falla) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => (window.L ? listo(window.L) : falla());
    script.onerror = falla;
    document.head.append(script);
  });
  return probar("vendor/leaflet/leaflet.js")
    .catch(() => probar("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"))
    .catch(() => null);
}

function pintarPanel(panel, local) {
  panel.classList.toggle("vacio", !local);
  if (!local) {
    panel.replaceChildren(nodo("p", "panel-vacio", matchMedia("(hover: none)").matches ? "Toca un local del mapa." : "Elige un local en el mapa."));
    return;
  }
  const cabeza = nodo("header", "panel-cabeza");
  cabeza.append(nodo("p", "panel-sigla", "BMV#" + local.sigla), nodo("h3", "", local.nombre));
  if (local.salas.length > 1) cabeza.append(nodo("p", "panel-salas", local.salas.join(" · ")));
  cabeza.append(nodo("p", "panel-direccion", [local.direccion, local.ciudad].filter(Boolean).join(", ")));
  // Carrusel que avanza solo y nunca se detiene: fotos propias del local o, si no hay,
  // los afiches de las tocatas que se hicieron ahí (si hay uno solo, se repite).
  const imagenes = local.fotos.length ? local.fotos.map(f => ({ src: f.src, alt: f.alt || "Foto de " + local.nombre }))
    : local.tocatas.filter(t => t.afiche).map(t => ({ src: t.mini || t.afiche, alt: "Afiche de " + t.titulo, href: fichaURL(t.id) }));
  const carrusel = nodo("div", "panel-carrusel");
  const pista = nodo("div", "panel-pista");
  const grupo = nodo("div", "panel-grupo");
  for (const img of imagenes) {
    const marco = img.href ? enlace("", img.href, "panel-afiche") : nodo("span", "panel-afiche");
    marco.append(imagen(img.src, img.alt));
    grupo.append(marco);
  }
  pista.append(grupo);
  carrusel.append(pista);
  const lista = nodo("ul", "panel-tocatas");
  for (const t of local.tocatas) {
    const item = nodo("li");
    item.append(nodo("time", "", fechaCorta(t.fecha)), " ", enlace(t.titulo, fichaURL(t.id)));
    lista.append(item);
  }
  const caja = nodo("div", "panel-lista");
  const n = local.tocatas.length;
  caja.append(nodo("h4", "", n + (n === 1 ? " tocata realizada:" : " tocatas realizadas:")), lista);
  const coordenadas = nodo("p", "panel-coordenadas", local.lat.toFixed(6) + ", " + local.lng.toFixed(6));
  panel.replaceChildren(cabeza, carrusel);
  if (local.descripcion) panel.append(parrafoConCorchetes(local.descripcion, "panel-descripcion"));
  panel.append(caja, coordenadas);
  if (imagenes.length) llenarCarrusel(carrusel);
  // El panel no se lee entero al cambiar: los lectores de pantalla solo anuncian el local elegido.
  const anuncio = document.getElementById("anuncio-local");
  if (anuncio) anuncio.textContent = local.nombre + ", " + n + (n === 1 ? " tocata realizada." : " tocatas realizadas.");
}

// Repite el grupo de afiches hasta cubrir el ancho y lo desplaza en loop, sin pausa.
function llenarCarrusel(carrusel) {
  const pista = carrusel.querySelector(".panel-pista");
  const original = pista.querySelector(".panel-grupo");
  pista.querySelectorAll(".copia").forEach(c => c.remove());
  carrusel.classList.remove("en-loop");
  if (movimientoReducido.matches) return;
  const ancho = original.getBoundingClientRect().width;
  if (!ancho) return;
  const copias = Math.ceil(carrusel.clientWidth / ancho) + 1;
  for (let i = 0; i < copias; i++) {
    const copia = original.cloneNode(true);
    copia.classList.add("copia");
    copia.setAttribute("aria-hidden", "true");
    copia.querySelectorAll("a").forEach(a => { a.tabIndex = -1; });
    pista.append(copia);
  }
  pista.style.setProperty("--desplazar", (-ancho) + "px");
  pista.style.setProperty("--duracion", Math.max(6, ancho / 35).toFixed(1) + "s");
  carrusel.classList.add("en-loop");
}

// El mapa del sitio: OpenStreetMap en gris tóner, con HUD de juego y el secreto NOCLIP. Lo usan el
// circuito (archivo) y la Ticketera. Leaflet ya tiene que estar cargado (cargarLeaflet).
function mapaToner(contenedor, rotulo, escala) {
  const mapa = L.map(contenedor, { scrollWheelZoom: false, zoomControl: true, attributionControl: true, zoomSnap: .5 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);
  // Textura de fotocopia sobre el mapa (no atrapa clics) y un HUD de juego alrededor.
  const toner = nodo("div", "capa-toner");
  toner.setAttribute("aria-hidden", "true");
  contenedor.append(toner);
  const hud = nodo("div", "hud-mapa");
  hud.setAttribute("aria-hidden", "true");
  const coordenadas = nodo("span", "hud-mapa-coord", "LAT --.---- LNG --.----");
  const zonaHud = nodo("span", "hud-mapa-escala", escala);
  hud.append(nodo("i", "esquina e1"), nodo("i", "esquina e2"), nodo("i", "esquina e3"), nodo("i", "esquina e4"),
    nodo("span", "hud-mapa-zona", rotulo), nodo("span", "hud-mapa-rec", "● REC  SEÑAL ▮▮▮▯"), coordenadas, zonaHud);
  contenedor.parentElement.append(hud);
  const mostrarCoordenadas = ll => { coordenadas.textContent = "LAT " + ll.lat.toFixed(4) + "  LNG " + ll.lng.toFixed(4); };
  mapa.on("mousemove", e => mostrarCoordenadas(e.latlng));
  // En pantallas táctiles no hay mouse: el HUD muestra el centro del mapa al moverlo y el punto que se toca.
  mapa.on("move", () => { if (!matchMedia("(hover: hover)").matches) mostrarCoordenadas(mapa.getCenter()); });
  mapa.on("click", e => mostrarCoordenadas(e.latlng));
  // NOCLIP (secreto): un clic en LAT 66 LNG 666, que da la vuelta al mundo y cae en Groenlandia.
  // Sin marcador ni nada. Vale en cualquier copia del mapa, con un margen de 12 px (24 px con el dedo).
  mapa.on("click", e => {
    const vuelta = ((e.latlng.lng + 180) % 360 + 360) % 360 - 180;
    const objetivo = L.latLng(66, e.latlng.lng + ((-54 - vuelta + 540) % 360 - 180));
    const margen = matchMedia("(hover: hover)").matches ? 12 : 24;
    if (mapa.latLngToContainerPoint(objetivo).distanceTo(e.containerPoint) <= margen) {
      document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id: "secreto8" } }));
    }
  });
  // 18.1: la ruedita del mouse nunca hace zoom (antes se prendía con un clic): solo los botones + y −
  return { mapa, zonaHud };
}

async function iniciarMapaCircuito(tocatas) {
  const contenedor = document.getElementById("mapa-circuito");
  if (!contenedor) return;
  const respuesta = await fetch("data/salas.json");
  const salas = respuesta.ok ? (await respuesta.json()).salas || [] : [];
  const locales = localesDelCircuito(tocatas, salas);
  const cuenta = zona => locales.filter(l => l.zona === zona).reduce((n, l) => n + l.tocatas.length, 0);
  const zonas = [...new Set(locales.map(l => l.zona))].sort((a, b) => codigoZona(a).localeCompare(codigoZona(b), "es", { numeric: true }));
  const selector = document.getElementById("ciudades-circuito");
  const panel = document.getElementById("panel-local");
  const enCelular = matchMedia("(max-width: 760px)");
  pintarPanel(panel, null);
  let espera;
  addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => { const c = panel.querySelector(".panel-carrusel"); if (c) llenarCarrusel(c); }, 200);
  });
  movimientoReducido.addEventListener("change", () => { const c = panel.querySelector(".panel-carrusel"); if (c) llenarCarrusel(c); });

  let mapa = null;
  let zonaHud = null;
  const marcas = [];
  if (await cargarLeaflet()) {
    ({ mapa, zonaHud } = mapaToner(contenedor, "CIRCUITO.MAP", "TOCATAS_BM: M1"));

    for (const local of locales) {
      const marca = L.marker([local.lat, local.lng], {
        icon: iconoDelLocal(local, direccionDelGlobo(local, locales)),
        title: local.nombre, alt: local.nombre + ", " + local.tocatas.length + " tocatas", keyboard: true, riseOnHover: true
      });
      marca.on("click", () => {
        marcas.forEach(m => m.marca.getElement()?.classList.remove("elegido"));
        marca.getElement()?.classList.add("elegido");
        pintarPanel(panel, local);
        document.dispatchEvent(new CustomEvent("bm:local", { detail: { sigla: local.sigla || local.nombre, total: locales.length } }));
        if (enCelular.matches) panel.scrollIntoView({ behavior: movimientoReducido.matches ? "auto" : "smooth", block: "start" });
      });
      marca.on("keypress", e => { if (e.originalEvent.key === "Enter") marca.fire("click"); });
      marca.addTo(mapa);
      marcas.push({ local, marca, preferido: direccionDelGlobo(local, locales) });
    }
    mapa.on("zoomend moveend", () => acomodarGlobos(mapa, marcas));
  } else {
    contenedor.classList.add("sin-mapa");
    contenedor.textContent = "El mapa no pudo cargar. Recarga la página en un rato.";
  }

  const AJUSTE_ZOOM = { "Valparaíso": 1, "Santiago": -1 };
  function elegir(zona) {
    for (const boton of selector.querySelectorAll("button")) boton.setAttribute("aria-pressed", String(boton.dataset.zona === zona));
    pintarPanel(panel, null);
    if (!mapa) return;
    zonaHud.textContent = "TOCATAS_BM: " + codigoZona(zona);
    marcas.forEach(m => m.marca.getElement()?.classList.remove("elegido"));
    const propias = marcas.filter(m => m.local.zona === zona).map(m => m.marca);
    if (propias.length === 1) mapa.setView(propias[0].getLatLng(), 16);
    else {
      mapa.fitBounds(L.featureGroup(propias).getBounds(), { padding: enCelular.matches ? [30, 30] : [70, 70], maxZoom: 16 });
      // En el celular, medio paso más de zoom: las siglas se enciman menos (los bordes se ven arrastrando).
      // 19.2: Valparaíso, con los locales apiñados, un paso más cerca; Santiago, uno más lejos (pedido de Noctan).
      const ajuste = AJUSTE_ZOOM[zona] ?? (enCelular.matches ? .5 : 0);
      if (ajuste) mapa.setZoom(mapa.getZoom() + ajuste, { animate: false });
    }
  }
  for (const zona of zonas) {
    const boton = nodo("button", "boton-ciudad");
    boton.type = "button";
    boton.dataset.zona = zona;
    boton.append(nodo("span", "codigo-ciudad", codigoZona(zona) + " "), zona, nodo("small", "", " " + cuenta(zona)));
    boton.addEventListener("click", () => {
      elegir(zona);
      document.dispatchEvent(new CustomEvent("bm:zona", { detail: { zona, total: zonas.length } }));
    });
    selector.append(boton);
  }
  // Desde el buscador del sitio: colectivo.html?local=VGN#circuito abre ese local.
  const pedido = new URLSearchParams(location.search).get("local");
  const buscado = pedido && marcas.find(m => m.local.sigla === pedido.toUpperCase());
  if (buscado) {
    elegir(buscado.local.zona);
    buscado.marca.fire("click");
    if (mapa) mapa.setView(buscado.marca.getLatLng(), 16);
  } else if (zonas.length) elegir(zonas[0]);
}

window.datosListos.then(datos => iniciarMapaCircuito(datos.tocatas));
