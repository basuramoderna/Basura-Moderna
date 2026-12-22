// Manda tu registro (12.8): formulario para mandar fotos de una tocata del archivo.
// La tocata viene elegida desde la ficha (registro?tocata=<id>) y se ve su afiche.
// Si data/sitio.json trae «registro» (la dirección del Worker de herramientas/worker-feedback/), el
// .zip sube ahí y nos llega un aviso por correo. Si no, se abre el correo de la persona con todo
// escrito y se le pide un enlace (Drive, WeTransfer…), porque un .zip no cabe en un correo.

const MAX_ZIP = 100 * 1024 * 1024;  // lo más que acepta un Worker de Cloudflare en el plan gratis
const DESTINO_REGISTRO = "contacto@basuramoderna.cl";

window.datosListos.then(({ tocatas, sitio }) => {
  const form = document.getElementById("form-registro");
  const selector = document.getElementById("registro-tocata");
  const afiche = document.getElementById("registro-afiche");
  const estado = document.getElementById("registro-estado");
  const zip = form.elements.fotos;
  const lista = [...(tocatas || [])].filter(t => t.fecha <= hoyEnChile()).sort((a, b) => b.fecha.localeCompare(a.fecha));
  for (const t of lista) {
    const codigo = codigoFicha("tocatas", t.id);
    selector.add(new Option((codigo ? codigo + " · " : "") + t.titulo + " · " + fechaCL(t.fecha), t.id));
  }
  const pedida = new URLSearchParams(location.search).get("tocata");
  if (lista.some(t => t.id === pedida)) selector.value = pedida;

  const mostrarAfiche = () => {
    const t = lista.find(x => x.id === selector.value);
    afiche.replaceChildren();
    if (!t) return;
    if (t.afiche) afiche.append(imagen(t.mini || t.afiche, t.alt || "Afiche de " + t.titulo));
    else afiche.append(aficheTipografico(t));
  };
  selector.addEventListener("change", mostrarAfiche);
  mostrarAfiche();

  zip.addEventListener("change", () => {
    const archivo = zip.files[0];
    let problema = "";
    if (archivo && !/\.zip$/i.test(archivo.name)) problema = "Tiene que ser un archivo .zip.";
    else if (archivo && archivo.size > MAX_ZIP) problema = "Pesa más de 100 MB: súbelo a Drive o WeTransfer y pega el enlace.";
    zip.setCustomValidity(problema);
    if (problema) zip.reportValidity();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const datos = new FormData(form);
    if (datos.get("sitio_web")) { estado.textContent = "¡Llegó! Gracias."; return; }  // robot
    const tieneZip = zip.files.length > 0;
    const enlace = String(datos.get("enlace") || "").trim();
    if (!tieneZip && !enlace) { estado.textContent = "Falta el .zip o un enlace a las fotos."; return; }
    const t = lista.find(x => x.id === datos.get("tocata"));
    const boton = form.querySelector("button[type=submit]");

    if (sitio?.registro) {
      boton.disabled = true;
      estado.textContent = tieneZip ? "Subiendo… (con un .zip grande puede tardar)" : "Enviando…";
      try {
        const r = await fetch(sitio.registro, { method: "POST", body: datos });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        selector.value = t?.id || selector.value;
        mostrarAfiche();
        estado.textContent = "¡Llegó! Gracias por el registro.";
      } catch {
        estado.textContent = "No se pudo enviar. Prueba de nuevo, o súbelo a Drive o WeTransfer y pega el enlace.";
      } finally {
        boton.disabled = false;
      }
      return;
    }

    // Sin servidor todavía: un correo con todo escrito; las fotos van como enlace.
    if (!enlace) {
      estado.textContent = "Por ahora no podemos recibir el .zip directo: súbelo a Drive o WeTransfer y pega el enlace.";
      form.elements.enlace.focus();
      return;
    }
    const asunto = `[Registro] ${codigoFicha("tocatas", t?.id) || ""} ${t?.titulo || ""}`.replace(/\s+/g, " ").trim();
    const cuerpo = [`Tocata: ${t?.titulo || ""} (${t?.fecha || ""})`, `Nombre: ${datos.get("nombre")}`,
      `Alias: ${datos.get("alias") || "—"}`, `Fotos: ${enlace}`, "", "Acepto las condiciones de la página de registro."].join("\n");
    location.href = `mailto:${DESTINO_REGISTRO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    estado.textContent = "Se abrió tu correo con todo escrito: solo falta enviarlo.";
  });
});
