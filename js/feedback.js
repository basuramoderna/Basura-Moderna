// Feedback (12.6): formulario para reportar errores o mandar sugerencias.
// Si data/sitio.json trae «feedback» (la dirección del Worker de herramientas/worker-feedback/), se
// manda ahí y llega como correo con los pantallazos adjuntos. Si no, se abre el correo de la persona
// con el reporte escrito, para que adjunte ahí los pantallazos.

const MAX_FOTOS = 3;
const MAX_PESO = 5 * 1024 * 1024;
const DESTINO = "contacto@basuramoderna.cl";

function datosTecnicos() {
  let estilo = "basura";
  try { estilo = JSON.parse(localStorage.getItem("bm-tema") || "{}").paleta || estilo; } catch {}
  const desde = document.referrer && new URL(document.referrer).origin === location.origin ? new URL(document.referrer).pathname : "—";
  return `${navigator.userAgent} · pantalla ${innerWidth}×${innerHeight} · estilo ${estilo} · desde ${desde}`;
}

// Devuelve el texto del problema con los archivos, o "" si están bien.
function revisarFotos(archivos) {
  if (archivos.length > MAX_FOTOS) return "Máximo " + MAX_FOTOS + " pantallazos.";
  for (const a of archivos) {
    if (!a.type.startsWith("image/")) return a.name + " no es una imagen.";
    if (a.size > MAX_PESO) return a.name + " pesa más de 5 MB.";
  }
  return "";
}

window.datosListos.then(({ sitio }) => {
  const form = document.getElementById("form-feedback");
  const estado = document.getElementById("feedback-estado");
  const fotos = form.elements.pantallazos;
  const miniaturas = document.getElementById("feedback-miniaturas");
  const tecnico = datosTecnicos();
  document.getElementById("feedback-datos").textContent = tecnico;

  fotos.addEventListener("change", () => {
    const problema = revisarFotos([...fotos.files]);
    fotos.setCustomValidity(problema);
    miniaturas.replaceChildren(...[...fotos.files].map(a => {
      const li = nodo("li");
      const img = document.createElement("img");
      img.src = URL.createObjectURL(a);
      img.alt = "";
      li.append(img, nodo("span", "", a.name));
      return li;
    }));
    if (problema) fotos.reportValidity();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const datos = new FormData(form);
    if (datos.get("sitio_web")) { estado.textContent = "¡Llegó! Gracias."; return; }  // robot: se le dice que sí y no se manda nada
    if (form.elements.tecnico.checked) datos.set("tecnico", tecnico); else datos.delete("tecnico");
    const boton = form.querySelector("button[type=submit]");

    if (sitio?.feedback) {
      boton.disabled = true;
      estado.textContent = "Enviando…";
      try {
        const r = await fetch(sitio.feedback, { method: "POST", body: datos });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        miniaturas.replaceChildren();
        estado.textContent = "¡Llegó! Gracias por avisar.";
      } catch {
        estado.textContent = "No se pudo enviar. Prueba de nuevo o escríbenos a " + DESTINO + ".";
      } finally {
        boton.disabled = false;
      }
      return;
    }

    // Sin servidor todavía: el reporte se arma en el correo de la persona.
    const asunto = `[Feedback · ${datos.get("tipo")}] ${datos.get("titulo")}`;
    const cuerpo = [String(datos.get("descripcion")).slice(0, 1500), "", datos.get("tecnico") ? "Datos técnicos: " + datos.get("tecnico") : ""].join("\n");
    location.href = `mailto:${DESTINO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    estado.textContent = fotos.files.length ? "Se abrió tu correo con el reporte: adjunta ahí los pantallazos y envía." : "Se abrió tu correo con el reporte listo para enviar.";
  });
});
