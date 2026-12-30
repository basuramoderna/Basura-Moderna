// Cuadernillo de la ficha de tocata (18.1): un librito de papel ahuesado que se hojea, con la hoja que se da vuelta.
// Parte cerrado (la tapa sola) y se abre solo cuando llega a la vista; con el movimiento apagado parte abierto.
// Hojas, en orden: 1) el cartel, con los nombres grandes entre [[ ]] en los tonos del afiche (nunca blanco); 2) la
// descripción, y una o dos fotos si sobra lugar; después las notas de archivo y el registro fotográfico, en cuantas
// hojas hagan falta. Lo que la tocata no tiene, no tiene hoja. En pantallas angostas se ve una hoja a la vez.
// Las hojas se arman midiendo de verdad (montar, cuando el cuadernillo ya está en la página) y se rearman si cambia
// el ancho. Cada hoja es un solo nodo que se mueve entre los lados y la hoja que gira: sus botones siguen andando.
const PAPEL_CUADERNILLO = [239, 231, 211];  // el ahuesado de css/paginas/cuadernillo.css (--papel)

// Un tono del afiche que se lea grande sobre el papel: se oscurece hasta llegar a 3,4 : 1 de contraste.
function tonoSobrePapel(hexa, oscurecer = 0) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hexa || "");
  if (!m) return "#c4161c";
  let [r, g, b] = m.slice(1).map(h => parseInt(h, 16));
  const luz = (x, y, z) => [x, y, z].map(c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const papel = luz(...PAPEL_CUADERNILLO);
  const mezclar = k => [r, g, b] = [r, g, b].map(c => Math.round(c * k));
  if (oscurecer) mezclar(1 - oscurecer);
  for (let i = 0; i < 40 && (papel + .05) / (luz(r, g, b) + .05) < 3.4; i++) mezclar(.93);
  return "#" + [r, g, b].map(c => c.toString(16).padStart(2, "0")).join("");
}

function cuadernilloTocata(evento, buscarArtista) {
  const quieto = () => movimientoReducido.matches;
  const raiz = nodo("section", "cuadernillo");
  raiz.setAttribute("aria-label", "Cuadernillo de " + evento.titulo);
  const libro = nodo("div", "cuadernillo-libro");
  const izq = nodo("div", "cuadernillo-lado lado-izq");
  const der = nodo("div", "cuadernillo-lado lado-der");
  const boton = (clase, rotulo, texto = "") => {
    const b = nodo("button", clase, texto);
    b.type = "button";
    b.setAttribute("aria-label", rotulo);
    b.dataset.sonidoPropio = "";  // 18.8: ya suena la hoja; antes sonaban dos (la hoja y el clic general)
    return b;
  };
  // 19.1: los bordes de las hojas se pueden tocar para pasar de hoja, pero no se marcan (antes, esquinas dobladas);
  // con el teclado se usan las flechas de abajo
  const esquinaAtras = boton("cuadernillo-esquina esquina-atras", "Página anterior");
  const esquinaAdelante = boton("cuadernillo-esquina esquina-adelante", "Página siguiente");
  for (const b of [esquinaAtras, esquinaAdelante]) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
  libro.append(izq, der, esquinaAtras, esquinaAdelante);
  const mandos = nodo("div", "cuadernillo-mandos");
  const atras = boton("cuadernillo-paso", "Página anterior", "◄");
  const adelante = boton("cuadernillo-paso", "Página siguiente", "►");
  const folio = nodo("p", "cuadernillo-folio");
  folio.setAttribute("aria-live", "polite");
  const contador = nodo("p", "cuadernillo-contador");  // 19.1: 0/X en la portada, X/X en la contraportada
  contador.setAttribute("aria-hidden", "true");
  const centro = nodo("div", "cuadernillo-centro");
  centro.append(folio, contador);
  mandos.append(atras, centro, adelante);
  const impresion = nodo("div", "cuadernillo-impresion");  // al imprimir salen todas las hojas, una tras otra
  raiz.append(libro, mandos, impresion);

  const tonos = (window.datosTonos || {})[evento.afiche] || {};
  const colores = [tonoSobrePapel(tonos.acento), tonoSobrePapel(tonos.otro || "#2d9be6"), tonoSobrePapel(tonos.acento, .28), tonoSobrePapel(tonos.otro || "#2d9be6", .28)];
  const notas = notasDeArchivo(evento.nota);
  const fotos = (evento.fotos || []).filter(f => f && f.src);
  const codigo = codigoFicha("tocatas", evento.id);

  let hojas = [];       // la tapa es la 0
  let doble = true;     // dos hojas a la vista (pliego) o una
  let pos = 0;          // doble: -1 = cerrado, k = pliego k (hojas 2k+1 y 2k+2); simple: índice de hoja
  let girando = false, armadoPara = "", abrioSolo = false;

  // ---- las hojas ----
  const nuevaHoja = (clase, rotulo) => {
    const hoja = nodo("div", "hoja " + clase);
    const cuerpo = nodo("div", "hoja-cuerpo");
    if (rotulo) cuerpo.append(nodo("p", "hoja-rotulo", rotulo));
    hoja.append(cuerpo);
    hoja.cuerpo = cuerpo;
    return hoja;
  };
  const desborda = hoja => hoja.cuerpo.scrollHeight > hoja.cuerpo.clientHeight + 1;
  const marcoFoto = (foto, n) => {
    const figura = nodo("figure", "foto-hoja");
    const pie = foto.autor ? "Fotografía por " + foto.autor : "Fotografía del archivo";
    figura.append(visorDeImagen(foto.src, foto.alt || "", "Ampliar fotografía " + n, pie, foto.mini), nodo("figcaption", "", "FOTO " + String(n).padStart(2, "0") + (foto.autor ? " · " + foto.autor : "")));
    return figura;
  };
  const parrafoNota = (autor, palabras, corta) => {
    const p = parrafoConCorchetes(palabras.join(" ") + (corta ? " →" : ""), "nota-voz");
    if (autor) p.prepend(nodo("strong", "autor-nota", autor + ": "));
    return p;
  };

  function tapa() {
    const hoja = nuevaHoja("tapa");
    const titulo = nodo("p", "tapa-titulo", evento.titulo);
    hoja.cuerpo.append(nodo("p", "tapa-serie", "Archivo Basura Moderna · cuadernillo"), nodo("p", "tapa-codigo", codigo || "BM"), titulo);
    if (evento.mini || evento.afiche) {
      const afiche = imagen(evento.mini || evento.afiche, "");
      afiche.className = "tapa-afiche";
      hoja.cuerpo.append(afiche);
    }
    hoja.cuerpo.append(nodo("p", "tapa-fecha", [evento.fecha.split("-").reverse().join("·"), evento.ciudad].filter(Boolean).join(" — ")), nodo("span", "tapa-abrir", "Hojear ➜"));
    recortar(titulo);
    return hoja;
  }
  // Los nombres del cartel llenan la hoja: se busca el tamaño de letra más grande con el que caben a lo ancho y a lo alto.
  function cartel(taller) {
    const bandas = evento.bandas || [];
    const hoja = nuevaHoja("hoja-cartel", "En el cartel · " + bandas.length);
    const lista = nodo("ul", "cartel-grande");
    bandas.forEach((banda, i) => {
      const li = nodo("li");
      li.style.setProperty("--tono", colores[i % colores.length]);
      const ficha = buscarArtista(banda);
      li.append("[[", ficha ? enlace(banda, fichaArtistaURL(ficha.id)) : banda, "]]");
      lista.append(li);
    });
    hoja.cuerpo.append(lista);
    taller.append(hoja);
    let bajo = 12, alto = 150;
    for (let i = 0; i < 14; i++) {
      const t = (bajo + alto) / 2;
      lista.style.fontSize = t + "px";
      if (!desborda(hoja) && lista.scrollWidth <= lista.clientWidth + 1) bajo = t; else alto = t;
    }
    lista.style.fontSize = Math.floor(bajo) + "px";
    hoja.remove();
    return hoja;
  }
  function descripcion(taller, fotosLibres) {
    const hoja = nuevaHoja("hoja-desc desc-evento", "Descripción");
    hoja.cuerpo.append(parrafoConCorchetes(evento.descripcion, "descripcion-tocata"));
    const paradas = (evento.otrasFechas || []).filter(p => p && p.fecha);
    if (paradas.length) {
      const gira = nodo("ul", "fechas-gira");
      for (const parada of [evento, ...paradas]) {
        const li = nodo("li");
        li.innerHTML = iconoCromo("boleto");
        li.append(nodo("span", "", [fechaCL(parada.fecha), parada.sala, parada.ciudad].filter(Boolean).join(" · ")));
        gira.append(li);
      }
      hoja.cuerpo.append(nodo("p", "hoja-rotulo", "Fechas de la gira"), gira);
    }
    taller.append(hoja);
    let usadas = 0;
    while (usadas < 2 && usadas < fotosLibres.length) {  // una o dos fotos, si caben
      const marco = marcoFoto(fotosLibres[usadas], usadas + 1);
      hoja.cuerpo.append(marco);
      if (desborda(hoja)) { marco.remove(); break; }
      usadas++;
    }
    hoja.remove();
    return [hoja, usadas];
  }
  // Notas: una voz por párrafo; la que no cabe se corta donde llega y sigue en la hoja siguiente.
  function hojasDeNotas(taller) {
    const salida = [];
    let hoja = null;
    const abrir = () => { hoja = nuevaHoja("hoja-notas", salida.length ? "Notas de archivo (sigue)" : "Notas de archivo"); taller.append(hoja); };
    const cerrar = () => { hoja.remove(); salida.push(hoja); hoja = null; };
    abrir();
    for (const nota of notas) {
      let palabras = nota.texto.split(/\s+/).filter(Boolean), autor = nota.autor;
      while (palabras.length) {
        const p = parrafoNota(autor, palabras, false);
        hoja.cuerpo.append(p);
        if (!desborda(hoja)) break;
        // ¿cuántas palabras caben aquí?
        let bajo = 0, alto = palabras.length - 1;
        while (bajo < alto) {
          const k = Math.ceil((bajo + alto) / 2);
          p.replaceWith(parrafoNota(autor, palabras.slice(0, k), true));
          const actual = hoja.cuerpo.lastChild;
          if (desborda(hoja)) alto = k - 1; else bajo = k;
          actual.replaceWith(p);
        }
        p.remove();
        const vacia = hoja.cuerpo.childElementCount <= 1;
        const k = bajo || (vacia ? 1 : 0);
        if (k) { hoja.cuerpo.append(parrafoNota(autor, palabras.slice(0, k), true)); palabras = palabras.slice(k); autor = ""; }
        cerrar();
        abrir();
      }
    }
    if (hoja.cuerpo.childElementCount > 1) cerrar(); else hoja.remove();
    return salida;
  }
  function hojasDeFotos(taller, desde) {
    const salida = [];
    let hoja = null;
    const abrir = () => { hoja = nuevaHoja("hoja-fotos", salida.length ? "Registro fotográfico (sigue)" : "Registro fotográfico · " + fotos.length + (fotos.length === 1 ? " foto" : " fotos")); taller.append(hoja); };
    for (let i = desde; i < fotos.length; i++) {
      if (!hoja) abrir();
      const marco = marcoFoto(fotos[i], i + 1);
      hoja.cuerpo.append(marco);
      if (desborda(hoja) && hoja.cuerpo.childElementCount > 2) {
        marco.remove();
        hoja.remove(); salida.push(hoja);
        abrir();
        hoja.cuerpo.append(marco);
      }
    }
    if (hoja) { hoja.remove(); salida.push(hoja); }
    return salida;
  }
  // 19.1: se puede seguir hasta cerrar el cuadernillo por detrás
  function contraportada() {
    const hoja = nuevaHoja("tapa contraportada");
    hoja.cuerpo.append(nodo("p", "tapa-serie", "Archivo Basura Moderna"), nodo("p", "tapa-codigo", codigo || "BM"), nodo("p", "contra-sitio", "basuramoderna.cl · autogestión desde 2022"));
    return hoja;
  }
  function colofon() {
    const hoja = nuevaHoja("hoja-colofon");
    hoja.cuerpo.append(nodo("p", "colofon-fin", "FIN"), nodo("p", "colofon-texto", "Cuadernillo del archivo de tocatas de Basura Moderna. Autogestión desde 2022, V Región."), nodo("p", "colofon-codigo", codigo || "BM"));
    return hoja;
  }

  // ---- armar (o rearmar) según el ancho ----
  function armar() {
    if (girando) { setTimeout(armar, 200); return; }  // a medio giro, la hoja que gira es de la paginación de antes
    const ancho = raiz.clientWidth;
    if (!ancho) return;
    const dobleAhora = ancho >= 640;
    const hojaAncho = Math.floor(dobleAhora ? Math.min(ancho, 900) / 2 : Math.min(ancho, 440));
    const clave = dobleAhora + ":" + hojaAncho;
    if (clave === armadoPara) return;
    const habia = hojas.length, antes = doble ? Math.max(0, 2 * pos + 1) : pos;  // la hoja que se estaba leyendo
    armadoPara = clave;
    doble = dobleAhora;
    raiz.classList.toggle("doble", doble);
    raiz.style.setProperty("--hoja-ancho", hojaAncho + "px");
    raiz.style.setProperty("--hoja-alto", Math.round(hojaAncho * 1.36) + "px");
    const taller = nodo("div", "cuadernillo-taller");
    taller.setAttribute("aria-hidden", "true");
    raiz.append(taller);
    const [hojaDesc, usadas] = descripcion(taller, fotos);
    hojas = [tapa(), cartel(taller), hojaDesc, ...hojasDeNotas(taller), ...hojasDeFotos(taller, usadas)];
    if (doble && (hojas.length - 1) % 2) hojas.push(colofon());
    hojas.slice(1).forEach((hoja, i) => hoja.append(nodo("span", "hoja-numero", "— " + (i + 1) + " —")));
    hojas.push(contraportada());
    taller.remove();
    if (!habia) pos = quieto() ? (doble ? 0 : 1) : (doble ? -1 : 0);
    else pos = doble ? (antes < 1 ? -1 : Math.floor((Math.min(antes, hojas.length - 1) - 1) / 2)) : Math.min(antes, hojas.length - 1);
    mostrar();
  }

  const ultimo = () => (doble ? Math.ceil((hojas.length - 1) / 2) - 1 : hojas.length - 1);  // la contraportada
  const primero = () => (doble ? -1 : 0);  // la portada
  const estado = k => (k === primero() ? "cerrado" : k === ultimo() ? "contra" : "abierto");
  function mostrar() {
    izq.replaceChildren();
    der.replaceChildren();
    if (doble && pos >= 0) {
      if (hojas[2 * pos + 1]) izq.append(hojas[2 * pos + 1]);
      if (hojas[2 * pos + 2]) der.append(hojas[2 * pos + 2]);
    } else der.append(hojas[doble ? 0 : pos]);
    const cerrado = pos === primero(), contra = pos === ultimo();
    libro.dataset.estado = estado(pos);
    folio.textContent = cerrado ? "Portada" : contra ? "Contraportada"
      : doble ? "Páginas " + (2 * pos + 1) + (hojas[2 * pos + 2] ? "–" + (2 * pos + 2) : "") : "Página " + pos;
    contador.textContent = (pos - primero()) + "/" + (ultimo() - primero());
    for (const b of [atras, esquinaAtras]) b.disabled = pos <= primero();
    for (const b of [adelante, esquinaAdelante]) b.disabled = pos >= ultimo();
  }

  // ---- dar vuelta la hoja ----
  function voltear(paso) {
    const destino = pos + paso;
    if (girando || destino < primero() || destino > ultimo()) return;
    // 18.11: abrir o cerrar la tapa suena a estuche de CD; dar vuelta una hoja adentro, a hoja
    if ([pos, destino].some(k => k === primero() || k === ultimo())) window.sonidoEfecto?.("estuche", { volumen: .21 });
    else window.sonidoEfecto?.("hoja", { volumen: .1, largo: .3 });  // 18.8: más bajo y corto, como el clic general (-35 LUFS): cansaba al hojear
    if (quieto()) { pos = destino; mostrar(); return; }
    girando = true;
    const volteo = nodo("div", "cuadernillo-volteo");
    const frente = nodo("div", "cara cara-frente"), dorso = nodo("div", "cara cara-dorso");
    volteo.append(frente, dorso);
    let giro;
    if (doble && paso > 0) {
      // la hoja derecha se levanta; atrás trae la izquierda del pliego que viene
      frente.append(pos < 0 ? hojas[0] : hojas[2 * pos + 2]);
      if (hojas[2 * destino + 1]) dorso.append(hojas[2 * destino + 1]);
      der.replaceChildren(...(hojas[2 * destino + 2] ? [hojas[2 * destino + 2]] : []));
      volteo.classList.add("sobre-der");
      giro = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }];
    } else if (doble) {
      frente.append(hojas[2 * pos + 1]);
      dorso.append(destino < 0 ? hojas[0] : hojas[2 * destino + 2]);
      izq.replaceChildren(...(destino >= 0 && hojas[2 * destino + 1] ? [hojas[2 * destino + 1]] : []));
      volteo.classList.add("sobre-izq");
      giro = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }];
    } else if (paso > 0) {
      // una hoja a la vez: la de arriba se levanta hacia la izquierda y deja ver la siguiente
      frente.append(hojas[pos]);
      der.replaceChildren(hojas[destino]);
      volteo.classList.add("sobre-der");
      giro = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }];
    } else {
      frente.append(hojas[destino]);
      volteo.classList.add("sobre-der");
      giro = [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }];
    }
    libro.append(volteo);
    // al abrir o cerrar del todo, el libro se corre para quedar centrado (css: data-estado)
    if (doble) libro.dataset.estado = estado(destino);
    const animacion = volteo.animate(giro, { duration: 640, easing: "cubic-bezier(.45,.05,.25,1)" });
    animacion.onfinish = animacion.oncancel = () => { volteo.remove(); pos = destino; mostrar(); girando = false; };
  }
  for (const [b, paso] of [[atras, -1], [esquinaAtras, -1], [adelante, 1], [esquinaAdelante, 1]]) b.addEventListener("click", () => voltear(paso));
  raiz.addEventListener("keydown", e => {
    if (e.target.closest("input, textarea, select")) return;
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (paso && e.target.closest(".cuadernillo-mandos, .cuadernillo-esquina")) { e.preventDefault(); voltear(paso); }
  });
  // con el dedo: deslizar hacia el lado da vuelta la hoja
  let toque = null;
  libro.addEventListener("pointerdown", e => { if (e.pointerType === "touch") toque = { x: e.clientX, y: e.clientY }; });
  libro.addEventListener("pointerup", e => {
    if (!toque || e.pointerType !== "touch") return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) voltear(dx < 0 ? 1 : -1);
  });
  libro.addEventListener("pointercancel", () => { toque = null; });

  // al imprimir salen todas las hojas (el oyente es uno para todos, al final: un cuadernillo que ya no está no queda en la memoria)
  raiz.alImprimir = antes => { if (!hojas.length) return; if (antes) impresion.replaceChildren(...hojas.slice(1)); else { impresion.replaceChildren(); mostrar(); } };

  function montar() {
    const fuentes = document.fonts ? Promise.race([Promise.all(["900 40px Roboto", "400 16px 'BM Maquina'", "400 16px 'BM Plumon'"].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
    fuentes.catch(() => {}).then(() => {
      armar();
      if ("ResizeObserver" in window) {
        let espera = 0;
        new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(armar, 150); }).observe(raiz);
      }
      // se abre solo la primera vez que se ve entero (casi)
      if ("IntersectionObserver" in window) {
        const vigia = new IntersectionObserver(entradas => {
          if (!entradas.some(e => e.isIntersecting) || abrioSolo) return;
          abrioSolo = true;
          vigia.disconnect();
          if (pos === primero() && !quieto()) setTimeout(() => { if (pos === primero()) voltear(1); }, 350);
        }, { threshold: .55 });
        vigia.observe(libro);
      }
    });
  }
  return { elemento: raiz, montar };
}

// Al imprimir, cada cuadernillo que está en la página saca todas sus hojas, y al terminar las vuelve a su lugar
addEventListener("beforeprint", () => document.querySelectorAll(".cuadernillo").forEach(c => c.alImprimir?.(true)));
addEventListener("afterprint", () => document.querySelectorAll(".cuadernillo").forEach(c => c.alImprimir?.(false)));
