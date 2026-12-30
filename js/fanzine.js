// Haz tu fanzine: un cuadernillo de 8 caras en una sola hoja carta, con un corte al centro.
// Las imágenes nunca salen del computador: todo se arma en el navegador y se descarga como PDF.
//
// Imposición (hoja carta horizontal, 4 columnas × 2 filas):
//   fila de arriba, de cabeza:  pág. 4 | pág. 3 | pág. 2 | pág. 1
//   fila de abajo, al derecho:  pág. 5 | pág. 6 | contraportada | portada
// Se dobla por todas las líneas punteadas y se corta la línea continua del centro.

const CARAS = [
  { id: "portada", nombre: "Portada", corto: "Tapa" },
  { id: "p1", nombre: "Página 1", corto: "P1" }, { id: "p2", nombre: "Página 2", corto: "P2" }, { id: "p3", nombre: "Página 3", corto: "P3" },
  { id: "p4", nombre: "Página 4", corto: "P4" }, { id: "p5", nombre: "Página 5", corto: "P5" }, { id: "p6", nombre: "Página 6", corto: "P6" },
  { id: "contraportada", nombre: "Contraportada", corto: "Contra" }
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
    img.onload = () => resolver({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

// 12.8: la vista previa usa una copia chica, ya recortada a la forma de la cara y con el tratamiento.
// Con la foto original del celular (4000 px y más) el navegador la volvía a escalar en cada repintado
// y la página se trababa al hacer scroll. El PDF sigue usando la original.
const vistaPrevia = (img, modo, tipo) => caraTratada(img, 260, 395, modo, tipo).toDataURL("image/jpeg", .85);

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

// Tratamientos (13.7), como en un mosheador de fotos: se aplican a la vista previa y al PDF, a la
// resolución de cada cara (así una foto de 4000 px no traba el navegador).
const TRATAMIENTOS = [["original", "Original"], ["bn", "Fotocopia en blanco y negro"], ["acida", "Fotocopia ácida (4 tintas)"],
  ["quemado", "Quemada"], ["mosh", "Mosheada (macrobloques)"], ["chorreo", "Chorreada (pixel sorting)"], ["poligonos", "Polígonos (low-poly)"]];
const TINTAS = [[0, 230, 255], [255, 43, 214], [255, 230, 0], [255, 255, 255]];  // como el filtro «fotocopia» del sitio
function tratar(lienzo, tipo) {
  if (!tipo || tipo === "original") return lienzo;
  const w = lienzo.width, h = lienzo.height, ctx = lienzo.getContext("2d");
  const datos = ctx.getImageData(0, 0, w, h), d = datos.data;
  const luz = i => d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  if (tipo === "bn") {  // tóner: contraste fuerte, umbral con grano, nunca negro ni blanco puros
    for (let i = 0; i < d.length; i += 4) {
      const l = (luz(i) - 128) * 1.6 + 128 + (Math.random() - .5) * 60;
      d[i] = d[i + 1] = d[i + 2] = l > 128 ? 242 : 22;
    }
  } else if (tipo === "acida") {
    for (let i = 0; i < d.length; i += 4) {
      const t = TINTAS[Math.min(3, Math.floor(luz(i) / 64))];
      d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2];
    }
  } else if (tipo === "quemado") {  // blancos reventados y el rojo y el azul corridos
    const corro = Math.max(2, Math.round(w / 90)), copia = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, izq = (y * w + Math.max(0, x - corro)) * 4, der = (y * w + Math.min(w - 1, x + corro)) * 4;
      d[i] = copia[izq] * 1.6 + 30; d[i + 1] = copia[i + 1] * 1.6 + 30; d[i + 2] = copia[der + 2] * 1.6 + 40;
    }
  } else if (tipo === "mosh") {  // bloques que se corren y filas que se arrastran, como un video mal comprimido
    ctx.putImageData(datos, 0, 0);
    const b = Math.max(8, Math.round(w / 24));
    for (let k = 0; k < 40; k++) {
      const x = Math.floor(Math.random() * w / b) * b, y = Math.floor(Math.random() * h / b) * b;
      ctx.drawImage(lienzo, x, y, b * (1 + Math.floor(Math.random() * 3)), b, x + (Math.random() - .5) * b * 4, y + (Math.random() - .3) * b * 2, b * (1 + Math.floor(Math.random() * 3)), b);
    }
    for (let k = 0; k < 3; k++) {
      const y = Math.floor(Math.random() * h), alto = 2 + Math.floor(Math.random() * 4);
      for (let r = 1; r < 8; r++) ctx.drawImage(lienzo, 0, y, w, alto, 0, y + r * alto, w, alto);
    }
    return lienzo;
  } else if (tipo === "poligonos") {  // grilla de triángulos, cada uno del color del centro de su celda
    ctx.putImageData(datos, 0, 0);
    const lado = Math.max(10, Math.round(w / 14)), sacar = (x, y) => { const i = (Math.min(h - 1, Math.round(y)) * w + Math.min(w - 1, Math.round(x))) * 4; return `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; };
    const temblor = () => (Math.random() - .5) * lado * .5;
    const pts = [];
    for (let y = 0; y <= h + lado; y += lado) { const fila = []; for (let x = 0; x <= w + lado; x += lado) fila.push([x + (x && x < w ? temblor() : 0), y + (y && y < h ? temblor() : 0)]); pts.push(fila); }
    for (let f = 0; f < pts.length - 1; f++) for (let k = 0; k < pts[f].length - 1; k++) {
      const a = pts[f][k], b = pts[f][k + 1], c = pts[f + 1][k], e = pts[f + 1][k + 1];
      for (const tri of [[a, b, c], [b, e, c]]) {
        ctx.fillStyle = sacar((tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3);
        ctx.beginPath(); ctx.moveTo(...tri[0]); ctx.lineTo(...tri[1]); ctx.lineTo(...tri[2]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
      }
    }
    return lienzo;
  } else if (tipo === "chorreo") {  // en cada columna, los tramos claros se ordenan por brillo hacia abajo
    for (let x = 0; x < w; x++) {
      let y = 0;
      while (y < h) {
        while (y < h && luz((y * w + x) * 4) < 90) y++;
        const desde = y;
        while (y < h && luz((y * w + x) * 4) >= 90) y++;
        if (y - desde < 3) continue;
        const tramo = [];
        for (let k = desde; k < y; k++) { const i = (k * w + x) * 4; tramo.push([luz(i), d[i], d[i + 1], d[i + 2]]); }
        tramo.sort((a, b) => b[0] - a[0]);
        tramo.forEach((p, k) => { const i = ((desde + k) * w + x) * 4; d[i] = p[1]; d[i + 1] = p[2]; d[i + 2] = p[3]; });
      }
    }
  }
  ctx.putImageData(datos, 0, 0);
  return lienzo;
}
// Una cara lista: la imagen recortada (o encajada) a su tamaño y con su tratamiento
function caraTratada(img, ancho, alto, modo, tipo) {
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(ancho); lienzo.height = Math.round(alto);
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  dibujarEn(ctx, img, 0, 0, lienzo.width, lienzo.height, modo);
  return tratar(lienzo, tipo);
}

function dibujarPliego(imagenes, modo, tipo) {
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
      ctx.drawImage(caraTratada(imagenes[id].img, anchoCara, altoCara, modo, tipo), x, y, anchoCara, altoCara);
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

  // 13.7: las caras se ven sobre la hoja tal como se imprimen (la fila de arriba de cabeza), con los
  // dobleces y el corte marcados, sobre una mesa de corte. El orden para el teclado sigue siendo el de lectura.
  const mesa = nodo("div", "mesa-corte");
  const hoja = nodo("div", "hoja-pliego");
  const luz = nodo("span", "luz-escaner");
  luz.setAttribute("aria-hidden", "true");
  const rejilla = nodo("div", "taller-caras");
  const vistas = {};
  const ponedores = {};  // 18.0: el dibujo del Paint de Laucha llega aquí (botón «Al fanzine» de capas.exe)
  const refrescar = id => {
    if (!imagenes[id]) return;
    const url = `url("${vistaPrevia(imagenes[id].img, selector.value, tratamiento.value)}")`;
    vistas[id].style.backgroundImage = url;
    vistas[id].style.setProperty("--imagen-cara", url);  // las de cabeza la dibujan girada
  };
  for (const cara of CARAS) {
    const ranura = nodo("label", "ranura-cara");
    ranura.dataset.cara = cara.id;
    const vista = nodo("span", "vista-cara");
    vistas[cara.id] = vista;
    if (PLIEGO[0].includes(cara.id)) ranura.classList.add("de-cabeza");
    const nombre = nodo("span", "nombre-cara");
    nombre.append(nodo("span", "nombre-largo", cara.nombre), nodo("span", "nombre-corto", cara.corto));  // la corta, en el celular
    nombre.lastChild.setAttribute("aria-hidden", "true");
    vista.append(nombre, nodo("span", "pista-cara", "Elegir imagen"));
    const entrada = nodo("input");
    entrada.type = "file";
    entrada.accept = "image/*";
    entrada.className = "solo-lector";
    entrada.setAttribute("aria-label", "Imagen para " + cara.nombre);
    const quitar = nodo("button", "quitar-cara", "✕");
    quitar.type = "button";
    quitar.setAttribute("aria-label", "Quitar la imagen de " + cara.nombre);
    quitar.hidden = true;
    const poner = async archivo => {
      if (!archivo || !archivo.type.startsWith("image/")) return;
      try {
        const cargada = await cargarImagen(archivo);
        if (imagenes[cara.id]) URL.revokeObjectURL(imagenes[cara.id].url);
        imagenes[cara.id] = cargada;
        refrescar(cara.id);
        ranura.classList.add("con-imagen");
        quitar.hidden = false;
      } catch (error) {
        aviso.textContent = "No pudimos leer esa imagen. Prueba con un JPG o PNG.";
      }
    };
    ponedores[cara.id] = poner;
    entrada.addEventListener("change", () => poner(entrada.files[0]));
    ranura.addEventListener("dragover", e => { e.preventDefault(); ranura.classList.add("arrastrando"); });
    ranura.addEventListener("dragleave", () => ranura.classList.remove("arrastrando"));
    ranura.addEventListener("drop", e => { e.preventDefault(); ranura.classList.remove("arrastrando"); poner(e.dataTransfer.files[0]); });
    quitar.addEventListener("click", e => {
      e.preventDefault();
      URL.revokeObjectURL(imagenes[cara.id].url);
      delete imagenes[cara.id];
      vista.style.backgroundImage = "";
      vista.style.removeProperty("--imagen-cara");
      ranura.classList.remove("con-imagen");
      quitar.hidden = true;
      entrada.value = "";
    });
    ranura.append(entrada, vista, quitar);
    rejilla.append(ranura);
  }

  document.addEventListener("bm:al-fanzine", e => {
    const libre = CARAS.find(c => !imagenes[c.id]);
    if (!libre) { aviso.textContent = "Las ocho páginas ya tienen imagen: quita una (✕) y vuelve a mandar tu dibujo."; return; }
    ponedores[libre.id](e.detail);
    aviso.textContent = "Tu dibujo quedó en «" + libre.nombre + "». Puedes cambiarlo o quitarlo como cualquier imagen.";
  });
  hoja.append(rejilla, luz);
  mesa.append(hoja);
  const mandos = nodo("div", "taller-mandos");
  const modo = nodo("label", "taller-modo", "Ajuste de las imágenes ");
  const selector = nodo("select");
  selector.append(new Option("Llenar la página (recorta)", "llenar"), new Option("Encajar (con bordes blancos)", "encajar"));
  modo.append(selector);
  const trato = nodo("label", "taller-modo", "Tratamiento ");
  const tratamiento = nodo("select");
  TRATAMIENTOS.forEach(([valor, nombre]) => tratamiento.append(new Option(nombre, valor)));
  trato.append(tratamiento);
  [selector, tratamiento].forEach(s => s.addEventListener("change", () => CARAS.forEach(c => refrescar(c.id))));
  tratamiento.addEventListener("change", () => contarHecho("tratamientos", tratamiento.value, TRATAMIENTOS.length));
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
    if (!movimientoReducido.matches) { hoja.classList.remove("escaneando"); void hoja.offsetWidth; hoja.classList.add("escaneando"); }
    llenar(0);
    try {
      aviso.textContent = "Leyendo imágenes…";
      for (let i = 1; i <= 6; i++) { llenar(i); await esperar(70); }
      aviso.textContent = "Armando el pliego…";
      await esperar(120);
      const lienzo = dibujarPliego(imagenes, selector.value, tratamiento.value);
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
      window.sonidoEfecto?.("ding", { volumen: .133 });  // 18.11: el fanzine salió de la fotocopiadora
      document.dispatchEvent(new CustomEvent("bm:fanzine"));
    } catch (error) {
      console.error(error);
      aviso.textContent = "No se pudo armar el PDF. Prueba con imágenes más livianas.";
      progreso.hidden = true;
    }
    generar.disabled = false;
  });
  mandos.append(trato, modo, generar);
  taller.append(intro, mesa, mandos, progreso, aviso);
}

iniciarTallerFanzine();
