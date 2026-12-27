// Lee los archivos de la carpeta data/. Se editan desde el panel (Pages CMS) o a mano,
// salvo data/espejo.json, que escribe la construcción automática (herramientas/construir.py).
// Los navegadores no permiten leerlos abriendo index.html con doble clic:
// usa «python3 herramientas/servidor.py» (sirve las direcciones sin «.html», como GitHub Pages) o la versión publicada.
window.datosListos = (async () => {
  const archivos = ["tocatas", "artistas", "radio", "editorial", "sitio", "espejo", "codigos"];
  // Si un archivo secundario falla, el sitio sigue funcionando con lo demás; solo las tocatas son imprescindibles.
  const leidos = await Promise.all(archivos.map(async nombre => {
    try {
      // 17.3: la cabeza de la página ya los pidió (window.bmDatos, herramientas/plantillas/cabeza.html) mientras se
      // bajaban el CSS y los scripts; si no alcanzó (o falló), se piden aquí. Caché normal del navegador: GitHub Pages
      // guarda 10 minutos, igual que las páginas, así que datos y HTML quedan siempre de la misma vuelta.
      const respuesta = await (window.bmDatos?.[nombre] || fetch("data/" + nombre + ".json")) || await fetch("data/" + nombre + ".json");
      if (!respuesta.ok) throw new Error("No se pudo leer data/" + nombre + ".json");
      return await respuesta.json();
    } catch (error) {
      if (nombre === "tocatas") throw error;
      console.warn(error);
      return {};
    }
  }));
  const [tocatas, artistasJson, radio, editorial, sitio, espejo, codigos] = leidos;
  // Códigos BMT#/BMA# y dirección propia de cada ficha (10.3, herramientas/codigos.py)
  // data/codigos.json viene compacto: {"tocatas": {"<id>": [numero, "ruta"]}, "artistas": {...}}
  const expandir = (lista, letras) => Object.fromEntries(Object.entries(lista || {}).map(([id, [numero, ruta]]) =>
    [id, { numero, ruta, codigo: letras + String(numero).padStart(3, "0") }]));
  window.datosCodigos = { tocatas: expandir(codigos.tocatas, "BMT"), artistas: expandir(codigos.artistas, "BMA") };
  window.datosEspejo = espejo.imagenes || {};  // copias locales de imágenes externas (ver copiaLocal en js/comun.js)
  window.datosColores = espejo.colores || {};  // color complementario de cada portada de disco (9.1)
  window.datosTonos = espejo.afiches || {};  // los dos tonos de cada afiche, para su ficha (11.2)
  const lista = (tocatas.tocatas || []).filter(t => t && t.titulo && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || ""));
  for (const t of lista) t.id = t.id || idDesde(t.fecha, t.titulo);
  const archivo = lista.filter(t => !t.simulada);
  const artistas = indiceDeArtistas(archivo, artistasJson.artistas || []);
  return {
    // Las tocatas «simuladas» solo existen para probar la cartelera: no entran al archivo.
    tocatas: archivo,
    cartelera: lista,
    artistas: artistas.lista,
    artistaPorNombre: artistas.buscar,
    radio,
    editorial,
    sitio
  };
})();

// Artistas: cada nombre que aparece en un cartel (mismas reglas en herramientas/artistas.py), como afichista o como fotógrafx tiene ficha.
// data/artistas.json agrega lo que no sale del archivo: ciudad, redes, discografía, descripción.
const NO_SON_ARTISTAS = ["artistaslocales"];
function claveArtista(nombre) {
  return String(nombre).trim().replace(/\s*\(dj set\)\s*$/i, "").normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "").replace(/&/g, " y ").replace(/[^a-z0-9]/g, "");
}
function slugArtista(nombre) {
  return String(nombre).trim().replace(/\s*\(dj set\)\s*$/i, "").normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "").replace(/&/g, "y").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
// Nota de archivo (12.9): varias separadas con «;», cada una «Nombre: texto» o sin firma.
function notasDeArchivo(texto) {
  return String(texto || "").split(";").map(n => n.trim()).filter(Boolean).map(n => {
    const m = n.match(/^([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{1,14}):\s*(.+)$/s);
    return m ? { autor: m[1], texto: m[2] } : { autor: "", texto: n };
  });
}
function nombresDeAfichistas(texto) {
  return String(texto || "").split(/\s*,\s*|\s+y\s+/).map(n => n.trim()).filter(Boolean);
}
function indiceDeArtistas(tocatas, fichas) {
  const porClave = new Map();
  const lista = [];
  const alta = (base, tipo) => {
    const artista = { alias: [], ciudad: "", region: "", descripcion: "", generos: [], redes: [], discografia: [], ...base,
      tipo: base.tipo || tipo, tocatas: [], afiches: [], fotos: [] };
    artista.id = artista.id || slugArtista(artista.nombre);
    for (const n of [artista.nombre, ...artista.alias]) porClave.set(claveArtista(n), artista);
    lista.push(artista);
    return artista;
  };
  for (const ficha of fichas) if (ficha && ficha.nombre) alta(ficha, "musical");
  const asegurar = (nombre, tipo) => porClave.get(claveArtista(nombre))
    || alta({ nombre: String(nombre).replace(/\s*\(DJ set\)\s*$/i, "").trim(), automatico: true }, tipo);
  const sumar = (lista, tocata) => { if (!lista.includes(tocata)) lista.push(tocata); };
  for (const tocata of tocatas) {
    for (const banda of tocata.bandas || []) {
      if (!NO_SON_ARTISTAS.includes(claveArtista(banda))) sumar(asegurar(banda, "musical").tocatas, tocata);
    }
    for (const nombre of nombresDeAfichistas(tocata.afichista)) sumar(asegurar(nombre, "visual").afiches, tocata);
    for (const foto of tocata.fotos || []) if (foto && foto.autor) sumar(asegurar(foto.autor, "visual").fotos, tocata);
  }
  const reciente = (a, b) => b.fecha.localeCompare(a.fecha);
  for (const a of lista) [a.tocatas, a.afiches, a.fotos].forEach(l => l.sort(reciente));
  return { lista, buscar: nombre => porClave.get(claveArtista(nombre)) };
}

function idDesde(fecha, titulo) {
  return fecha + "-" + titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

window.datosListos.catch(error => {
  console.error(error);
  const aviso = document.createElement("p");
  aviso.className = "aviso-datos";
  aviso.setAttribute("role", "alert");
  aviso.textContent = location.protocol === "file:"
    ? "Los datos no cargan al abrir el archivo con doble clic. En una terminal, en la carpeta del sitio: python3 herramientas/servidor.py"
    : "No se pudieron cargar los datos del sitio. Recarga la página en unos minutos.";
  document.addEventListener("DOMContentLoaded", () => document.querySelector("main")?.prepend(aviso));
  if (document.readyState !== "loading") document.querySelector("main")?.prepend(aviso);
});
