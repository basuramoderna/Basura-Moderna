// Mapa del circuito (colectivo.html): las salas donde hubo tocatas, ciudad por ciudad.
// Usa Leaflet con el mapa estándar de OpenStreetMap, oscurecido con CSS. Las coordenadas están en data/salas.json.
// Si el mapa no carga (sin internet, bloqueado), queda la lista de salas que va debajo.

const ZONAS = { "La Florida": "Santiago", "Quinta Normal": "Santiago", "San Miguel": "Santiago" };
const zonaDe = ciudad => ZONAS[ciudad] || ciudad;
const fechaCorta = fecha => fechaCL(fecha, { day: "numeric", month: "short", year: "numeric" });

function puntosDelCircuito(tocatas, salas) {
  const porSala = new Map();
  for (const tocata of tocatas) {
    const sala = salas.find(s => s.nombre === tocata.sala && s.ciudad === tocata.ciudad);
    if (!sala || typeof sala.lat !== "number" || typeof sala.lng !== "number") continue;
    if (!porSala.has(sala)) porSala.set(sala, []);
    porSala.get(sala).push(tocata);
  }
  // Salas que comparten dirección (las del Journal) van en un solo punto.
  const puntos = new Map();
  for (const [sala, lista] of porSala) {
    const clave = sala.lat.toFixed(5) + "," + sala.lng.toFixed(5);
    if (!puntos.has(clave)) puntos.set(clave, { lat: sala.lat, lng: sala.lng, zona: zonaDe(sala.ciudad), salas: [] });
    lista.sort((a, b) => b.fecha.localeCompare(a.fecha));
    puntos.get(clave).salas.push({ ...sala, tocatas: lista });
  }
  return [...puntos.values()];
}

function contenidoDelPunto(punto) {
  const caja = nodo("div", "globo-circuito");
  for (const sala of punto.salas) {
    caja.append(nodo("h3", "barra-globo", sala.nombre));
    if (sala.direccion) caja.append(nodo("p", "direccion-sala", [sala.direccion, sala.ciudad].join(", ")));
    const lista = nodo("ul");
    for (const t of sala.tocatas) {
      const item = nodo("li");
      item.append(nodo("time", "", fechaCorta(t.fecha)), " ", enlace(t.titulo, fichaURL(t.id)));
      lista.append(item);
    }
    caja.append(lista);
  }
  return caja;
}

function listaDelCircuito(puntos, zona) {
  const lista = nodo("ul", "lista-circuito");
  for (const punto of puntos.filter(p => p.zona === zona)) {
    for (const sala of punto.salas) {
      const item = nodo("li");
      item.append(nodo("strong", "", sala.nombre + " · " + sala.tocatas.length + (sala.tocatas.length === 1 ? " tocata" : " tocatas")));
      item.append(nodo("span", "", sala.tocatas.map(t => fechaCorta(t.fecha) + " " + t.titulo).join(" / ")));
      lista.append(item);
    }
  }
  return lista;
}

async function iniciarMapaCircuito(tocatas) {
  const contenedor = document.getElementById("mapa-circuito");
  if (!contenedor) return;
  const respuesta = await fetch("data/salas.json", { cache: "no-cache" });
  const salas = respuesta.ok ? (await respuesta.json()).salas || [] : [];
  const puntos = puntosDelCircuito(tocatas, salas);
  const cuenta = zona => puntos.filter(p => p.zona === zona).reduce((n, p) => n + p.salas.reduce((m, s) => m + s.tocatas.length, 0), 0);
  const zonas = [...new Set(puntos.map(p => p.zona))].sort((a, b) => cuenta(b) - cuenta(a));
  const selector = document.getElementById("ciudades-circuito");
  const respaldo = document.getElementById("lista-circuito");

  let mapa = null;
  const capas = [];
  if (window.L) {
    mapa = L.map(contenedor, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
    // Mapa estándar de OpenStreetMap (no pide clave). El tono oscuro se lo da el CSS (.mapa-circuito .leaflet-tile-pane).
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);
    // Textura de fotocopia sobre todo el mapa (no atrapa clics) y un HUD de juego alrededor.
    const toner = nodo("div", "capa-toner");
    toner.setAttribute("aria-hidden", "true");
    contenedor.append(toner);
    const marco = contenedor.parentElement;
    const hud = nodo("div", "hud-mapa");
    hud.setAttribute("aria-hidden", "true");
    const zonaHud = nodo("span", "hud-mapa-zona", "CIRCUITO.MAP");
    const coordenadas = nodo("span", "hud-mapa-coord", "LAT --.---- LNG --.----");
    hud.append(nodo("i", "esquina e1"), nodo("i", "esquina e2"), nodo("i", "esquina e3"), nodo("i", "esquina e4"),
      zonaHud, nodo("span", "hud-mapa-rec", "● REC  SEÑAL ▮▮▮▯"), coordenadas, nodo("span", "hud-mapa-escala", "ESC 1:FOTOCOPIA"));
    marco.append(hud);
    mapa.on("mousemove", e => { coordenadas.textContent = "LAT " + e.latlng.lat.toFixed(4) + "  LNG " + e.latlng.lng.toFixed(4); });
    contenedor.hudZona = zonaHud;
    mapa.on("click", () => mapa.scrollWheelZoom.enable());
    contenedor.addEventListener("mouseleave", () => mapa.scrollWheelZoom.disable());
    for (const punto of puntos) {
      const total = punto.salas.reduce((n, s) => n + s.tocatas.length, 0);
      const icono = L.divIcon({ className: "pin-circuito", html: "<b>" + total + "</b>", iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -18] });
      const nombre = punto.salas.map(s => s.nombre).join(" / ");
      const marca = L.marker([punto.lat, punto.lng], { icon: icono, title: nombre, alt: nombre + ": " + total + " tocatas", keyboard: true })
        .bindPopup(() => contenidoDelPunto(punto), { maxWidth: 300, className: "popup-circuito" });
      marca.on("mouseover", () => marca.openPopup());
      marca.addTo(mapa);
      capas.push({ punto, marca });
    }
  } else {
    contenedor.classList.add("sin-mapa");
    contenedor.textContent = "El mapa no pudo cargar. Abajo está la lista de salas.";
  }

  function elegir(zona) {
    for (const boton of selector.querySelectorAll("button")) boton.setAttribute("aria-pressed", String(boton.dataset.zona === zona));
    respaldo.replaceChildren(listaDelCircuito(puntos, zona));
    if (!mapa) return;
    if (contenedor.hudZona) contenedor.hudZona.textContent = "CIRCUITO.MAP // ZONA: " + zona.toUpperCase();
    mapa.closePopup();
    const marcas = capas.filter(c => c.punto.zona === zona).map(c => c.marca);
    if (marcas.length === 1) mapa.setView(marcas[0].getLatLng(), 16);
    else mapa.fitBounds(L.featureGroup(marcas).getBounds(), { padding: [48, 48], maxZoom: 16 });
  }
  for (const zona of zonas) {
    const boton = nodo("button", "boton-ciudad", zona);
    boton.type = "button";
    boton.dataset.zona = zona;
    boton.append(nodo("small", "", " " + cuenta(zona)));
    boton.addEventListener("click", () => elegir(zona));
    selector.append(boton);
  }
  if (zonas.length) elegir(zonas[0]);
}

window.datosListos.then(datos => iniciarMapaCircuito(datos.tocatas));
