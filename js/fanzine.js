// Haz tu fanzine: un cuadernillo de 8 caras en una sola hoja carta, con un corte al centro.
// Las imágenes nunca salen del computador: todo se arma en el navegador y se descarga como PDF.
//
// Imposición (hoja carta horizontal, 4 columnas × 2 filas):
//   fila de arriba, de cabeza:  pág. 4 | pág. 3 | pág. 2 | pág. 1
//   fila de abajo, al derecho:  pág. 5 | pág. 6 | contraportada | portada
// Se dobla por todas las líneas punteadas y se corta la línea continua del centro.

const CARAS = [
  { id: "portada", nombre: "Portada" },
  { id: "p1", nombre: "Página 1" }, { id: "p2", nombre: "Página 2" }, { id: "p3", nombre: "Página 3" },
  { id: "p4", nombre: "Página 4" }, { id: "p5", nombre: "Página 5" }, { id: "p6", nombre: "Página 6" },
  { id: "contraportada", nombre: "Contraportada" }
];
const PLIEGO = [
  ["p4", "p3", "p2", "p1"],              // de cabeza
  ["p5", "p6", "contraportada", "portada"] // al derecho
];
const HOJA = { ancho: 11, alto: 8.5, margen: .3, dpi: 200 };  // pulgadas

function cargarImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => resolver({ img, url, vista: miniatura(img) });
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

// 12.8: la vista previa usa una copia chica (400 px). Con la foto original del celular (4000 px y
// más) el navegador la volvía a escalar en cada repintado y la página se trababa al hacer scroll.
// El PDF sigue usando la original.
function miniatura(img, lado = 400) {
  const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(img.naturalWidth * escala));
  lienzo.height = Math.max(1, Math.round(img.naturalHeight * escala));
  lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL("image/jpeg", .85);
}

// Dibuja la imagen dentro de un rectángulo: «llenar» recorta lo que sobra, «encajar» deja bordes blancos.
function dibujarEn(ctx, img, x, y, ancho, alto, modo) {
  const escala = (modo === "encajar" ? Math.min : Math.max)(ancho / img.naturalWidth, alto / img.naturalHeight);
  const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, ancho, alto);
  ctx.clip();
  ctx.drawImage(img, x + (ancho - w) / 2, y + (alto - h) / 2, w, h);
  ctx.restore();
}

function dibujarPliego(imagenes, modo) {
  const px = v => Math.round(v * HOJA.dpi);
  const lienzo = document.createElement("canvas");
  lienzo.width = px(HOJA.ancho);
  lienzo.height = px(HOJA.alto);
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  const m = px(HOJA.margen);
  const anchoCara = (lienzo.width - 2 * m) / 4;
  const altoCara = (lienzo.height - 2 * m) / 2;
  PLIEGO.forEach((fila, f) => fila.forEach((id, c) => {
    const x = m + c * anchoCara, y = m + f * altoCara;
    const deCabeza = f === 0;
    ctx.save();
    if (deCabeza) {
      ctx.translate(x + anchoCara / 2, y + altoCara / 2);
      ctx.rotate(Math.PI);
      ctx.translate(-(x + anchoCara / 2), -(y + altoCara / 2));
    }
    if (imagenes[id]) {
      dibujarEn(ctx, imagenes[id].img, x, y, anchoCara, altoCara, modo);
    } else {
      ctx.fillStyle = "#c9c9c9";
      ctx.font = `600 ${px(.16)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(CARAS.find(cara => cara.id === id).nombre, x + anchoCara / 2, y + altoCara / 2);
    }
    ctx.restore();
  }));
  // Dobleces (punteado) y corte (continuo, solo en el centro).
  ctx.strokeStyle = "#555";
  ctx.lineWidth = Math.max(1, px(.008));
  ctx.setLineDash([px(.06), px(.05)]);
  const linea = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  for (let c = 1; c < 4; c++) linea(m + c * anchoCara, m, m + c * anchoCara, lienzo.height - m);
  linea(m, m + altoCara, m + anchoCara, m + altoCara);
  linea(m + 3 * anchoCara, m + altoCara, lienzo.width - m, m + altoCara);
  ctx.setLineDash([]);
  ctx.strokeStyle = "#e0241b";
  ctx.lineWidth = Math.max(2, px(.014));
  linea(m + anchoCara, m + altoCara, m + 3 * anchoCara, m + altoCara);
  // Rótulos en el margen, para quien imprime.
  ctx.fillStyle = "#777";
  ctx.font = `${px(.1)}px sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("- - -  doblar      ——  cortar      Imprime en carta horizontal, a tamaño real (100 %).", m, m - px(.1));
  ctx.textAlign = "right";
  ctx.fillText("Editorial Laucha · Haz tu fanzine", lienzo.width - m, lienzo.height - px(.1));
  return lienzo;
}

// PDF mínimo hecho a mano: una página carta horizontal con el pliego como imagen JPEG.
function pdfDesdeLienzo(lienzo) {
  const base64 = lienzo.toDataURL("image/jpeg", .92).split(",")[1];
  const jpeg = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const anchoPt = HOJA.ancho * 72, altoPt = HOJA.alto * 72;
  const codificar = texto => new TextEncoder().encode(texto);
  const partes = [];
  const desplazamientos = [];
  let largo = 0;
  const sumar = bytes => { partes.push(bytes); largo += bytes.length; };
  const objeto = (numero, cuerpo, flujo) => {
    desplazamientos[numero] = largo;
    sumar(codificar(numero + " 0 obj\n" + cuerpo + (flujo ? "\nstream\n" : "\nendobj\n")));
    if (flujo) { sumar(flujo); sumar(codificar("\nendstream\nendobj\n")); }
  };
  sumar(codificar("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
  objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objeto(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objeto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${anchoPt} ${altoPt}] /Resources << /XObject << /Pliego 4 0 R >> >> /Contents 5 0 R >>`);
  objeto(4, `<< /Type /XObject /Subtype /Image /Width ${lienzo.width} /Height ${lienzo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  const contenido = codificar(`q ${anchoPt} 0 0 ${altoPt} 0 0 cm /Pliego Do Q`);
  objeto(5, `<< /Length ${contenido.length} >>`, contenido);
  const inicioXref = largo;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) xref += String(desplazamientos[i]).padStart(10, "0") + " 00000 n \n";
  sumar(codificar(xref + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`));
  return new Blob(partes, { type: "application/pdf" });
}

function iniciarTallerFanzine() {
  const taller = document.getElementById("taller-fanzine");
  if (!taller) return;
  const imagenes = {};
  const intro = nodo("div", "taller-intro");
  intro.append(
    nodo("p", "", "Arma un fanzine de ocho caras con una sola hoja carta. Pon una imagen en cada página, aprieta «Generar PDF» y te descarga la hoja lista para imprimir, con las líneas de doblez y el corte marcados."),
    nodo("p", "taller-privado", "Tus imágenes no se suben a ningún lado: todo pasa en tu navegador."));
  const pasos = nodo("ol", "taller-pasos");
  ["Imprime el PDF en hoja carta, horizontal, a una cara y a tamaño real.",
    "Dobla por todas las líneas punteadas, hacia un lado y hacia el otro.",
    "Dobla la hoja a lo ancho y corta solo la línea roja del centro.",
    "Ábrela, dóblala a lo largo, empuja los extremos hacia el centro y cierra el cuadernillo."].forEach(t => pasos.append(nodo("li", "", t)));
  intro.append(pasos);

  const rejilla = nodo("div", "taller-caras");
  for (const cara of CARAS) {
    const ranura = nodo("label", "ranura-cara");
    ranura.dataset.cara = cara.id;
    const vista = nodo("span", "vista-cara");
    vista.append(nodo("span", "nombre-cara", cara.nombre), nodo("span", "pista-cara", "Elegir imagen"));
    const entrada = nodo("input");
    entrada.type = "file";
    entrada.accept = "image/*";
    entrada.className = "solo-lector";
    entrada.setAttribute("aria-label", "Imagen para " + cara.nombre);
    const quitar = nodo("button", "quitar-cara", "Quitar");
    quitar.type = "button";
    quitar.hidden = true;
    const poner = async archivo => {
      if (!archivo || !archivo.type.startsWith("image/")) return;
      try {
        const cargada = await cargarImagen(archivo);
        if (imagenes[cara.id]) URL.revokeObjectURL(imagenes[cara.id].url);
        imagenes[cara.id] = cargada;
        vista.style.backgroundImage = `url("${cargada.vista}")`;
        ranura.classList.add("con-imagen");
        quitar.hidden = false;
      } catch (error) {
        aviso.textContent = "No pudimos leer esa imagen. Prueba con un JPG o PNG.";
      }
    };
    entrada.addEventListener("change", () => poner(entrada.files[0]));
    ranura.addEventListener("dragover", e => { e.preventDefault(); ranura.classList.add("arrastrando"); });
    ranura.addEventListener("dragleave", () => ranura.classList.remove("arrastrando"));
    ranura.addEventListener("drop", e => { e.preventDefault(); ranura.classList.remove("arrastrando"); poner(e.dataTransfer.files[0]); });
    quitar.addEventListener("click", e => {
      e.preventDefault();
      URL.revokeObjectURL(imagenes[cara.id].url);
      delete imagenes[cara.id];
      vista.style.backgroundImage = "";
      ranura.classList.remove("con-imagen");
      quitar.hidden = true;
      entrada.value = "";
    });
    ranura.append(entrada, vista, quitar);
    rejilla.append(ranura);
  }

  const mandos = nodo("div", "taller-mandos");
  const modo = nodo("label", "taller-modo", "Ajuste de las imágenes ");
  const selector = nodo("select");
  selector.append(new Option("Llenar la página (recorta lo que sobra)", "llenar"), new Option("Encajar entera (deja bordes blancos)", "encajar"));
  modo.append(selector);
  const generar = nodo("button", "boton rojo", "Generar PDF");
  generar.type = "button";
  const aviso = nodo("p", "taller-aviso");
  aviso.setAttribute("role", "status");
  // Barra de progreso en bloques, como la del arranque de BM//OS
  const progreso = nodo("div", "barra-bloques taller-progreso");
  progreso.setAttribute("aria-hidden", "true");
  const BLOQUES = 18;
  for (let i = 0; i < BLOQUES; i++) progreso.append(nodo("i"));
  progreso.hidden = true;
  const llenar = cuantos => [...progreso.children].forEach((b, i) => b.classList.toggle("lleno", i < cuantos));
  const esperar = ms => new Promise(listo => setTimeout(listo, movimientoReducido.matches ? 0 : ms));
  generar.addEventListener("click", async () => {
    if (!Object.keys(imagenes).length) { aviso.textContent = "Pon al menos una imagen antes de generar el PDF."; return; }
    generar.disabled = true;
    progreso.hidden = false;
    llenar(0);
    try {
      aviso.textContent = "Leyendo imágenes…";
      for (let i = 1; i <= 6; i++) { llenar(i); await esperar(70); }
      aviso.textContent = "Armando el pliego…";
      await esperar(120);
      const lienzo = dibujarPliego(imagenes, selector.value);
      for (let i = 7; i <= 13; i++) { llenar(i); await esperar(60); }
      aviso.textContent = "Fotocopiando…";
      await esperar(120);
      const pdf = pdfDesdeLienzo(lienzo);
      for (let i = 14; i <= BLOQUES; i++) { llenar(i); await esperar(50); }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(pdf);
      a.download = "mi-fanzine-laucha.pdf";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      aviso.textContent = "Listo: revisa tus descargas. Imprímelo a tamaño real.";
      document.dispatchEvent(new CustomEvent("bm:fanzine"));
    } catch (error) {
      console.error(error);
      aviso.textContent = "No se pudo armar el PDF. Prueba con imágenes más livianas.";
      progreso.hidden = true;
    }
    generar.disabled = false;
  });
  mandos.append(modo, generar);
  taller.append(intro, rejilla, mandos, progreso, aviso);
}

iniciarTallerFanzine();
