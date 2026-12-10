// Lee los archivos de la carpeta data/. Se editan desde el panel (Pages CMS) o a mano.
// Los navegadores no permiten leerlos abriendo index.html con doble clic:
// usa Live Server en VS Code o la versión publicada.
window.datosListos = (async () => {
  const archivos = ["tocatas", "afichistas", "radio", "editorial", "sitio"];
  const leidos = await Promise.all(archivos.map(async nombre => {
    const respuesta = await fetch("data/" + nombre + ".json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error("No se pudo leer data/" + nombre + ".json");
    return respuesta.json();
  }));
  const [tocatas, afichistas, radio, editorial, sitio] = leidos;
  const lista = (tocatas.tocatas || []).filter(t => t && t.titulo && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || ""));
  for (const t of lista) t.id = t.id || idDesde(t.fecha, t.titulo);
  return {
    // Las tocatas «simuladas» solo existen para probar la cartelera: no entran al archivo.
    tocatas: lista.filter(t => !t.simulada),
    cartelera: lista,
    afichistas: afichistas.afichistas || [],
    radio,
    editorial,
    sitio
  };
})();

function idDesde(fecha, titulo) {
  return fecha + "-" + titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

window.datosListos.catch(error => {
  console.error(error);
  const aviso = document.createElement("p");
  aviso.className = "aviso-datos";
  aviso.setAttribute("role", "alert");
  aviso.textContent = location.protocol === "file:"
    ? "Los datos no cargan al abrir el archivo con doble clic. En VS Code, abre index.html con Live Server."
    : "No se pudieron cargar los datos del sitio. Recarga la página en unos minutos.";
  document.addEventListener("DOMContentLoaded", () => document.querySelector("main")?.prepend(aviso));
  if (document.readyState !== "loading") document.querySelector("main")?.prepend(aviso);
});
