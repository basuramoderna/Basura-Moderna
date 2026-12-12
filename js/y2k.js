// ==========================================================================
// CAPA Y2K — versión 7.1
// Lo dosmilero de verdad, no como guiño: barra de sistema arriba, pantalla de
// arranque «Basura OS» la primera vez y ventanas con sus botoncitos de título.
// Nada sale del navegador: lo único que se guarda (localStorage) es que ya
// viste el arranque. Las ventanas no se arrastran ni se minimizan (decisión 7.1).
// ==========================================================================
(() => {
  const crear = (etiqueta, clase, texto) => {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  };
  const raiz = document.documentElement;

  // ------------------------------------------------------------------
  // Barra de sistema: junta la franja «Colectivo artístico Basura Moderna»
  // con el «EN VIVO / reloj» que antes estaba dentro del banner.
  // ------------------------------------------------------------------
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function horaChile() {
    const ahora = new Date();
    const hora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ahora);
    const dia = new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", weekday: "short" }).format(ahora);
    const indice = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(dia);
    return (DIAS[indice] || "") + " " + hora;
  }
  function montarBarraSistema() {
    const franja = document.querySelector(".cabecera-identidad");
    if (!franja) return;
    franja.classList.add("barra-sistema");
    const interior = crear("div", "ancho barra-sistema-interior");
    const izquierda = crear("div", "barra-sistema-marca");
    const icono = crear("img", "barra-sistema-icono");
    icono.src = "assets/marcas/icono.png"; icono.alt = ""; icono.width = 18; icono.height = 18;
    const nombre = crear("span", "barra-sistema-nombre");
    nombre.append(crear("span", "barra-sistema-colectivo", "Colectivo artístico "), crear("strong", "", "Basura Moderna"));
    izquierda.append(icono, crear("span", "barra-sistema-os", "Basura OS"), nombre);
    const derecha = crear("div", "barra-sistema-estado");
    derecha.setAttribute("aria-hidden", "true");
    const reloj = crear("span", "barra-sistema-reloj", horaChile());
    derecha.append(crear("span", "barra-sistema-envivo", "● EN VIVO"), crear("span", "barra-sistema-canal", "CH 66.6"),
      Object.assign(crear("span", "barra-sistema-senal"), { innerHTML: "<i></i><i></i><i></i><i></i>" }),
      Object.assign(crear("span", "barra-sistema-bateria"), { innerHTML: "<i></i>" }), reloj);
    setInterval(() => { if (!document.hidden) reloj.textContent = horaChile(); }, 15000);
    interior.append(izquierda, derecha);
    franja.replaceChildren(interior);
  }
  montarBarraSistema();

  // ------------------------------------------------------------------
  // Ventanas: botoncitos de título (_ □ ×) dibujados, solo de adorno.
  // ------------------------------------------------------------------
  document.querySelectorAll(".ventana-barra").forEach(barra => {
    if (barra.querySelector("i")) return;
    const botones = crear("i");
    botones.setAttribute("aria-hidden", "true");
    botones.append(crear("b", "", "_"), crear("b", "", "□"), crear("b", "", "×"));
    barra.append(botones);
  });

  // ------------------------------------------------------------------
  // Pantalla de arranque «Basura OS»: solo la primera vez en este navegador,
  // nunca con «reducir movimiento» ni con el movimiento del sitio apagado.
  // Se salta con un clic, un toque o cualquier tecla. El HTML marca la clase
  // «arrancando» antes de pintar la página para que no se vea un parpadeo.
  // ------------------------------------------------------------------
  function arrancar() {
    if (!raiz.classList.contains("arrancando")) return;
    try { localStorage.setItem("bm-arranque", "visto"); } catch {}
    const capa = crear("div", "arranque");
    capa.setAttribute("aria-hidden", "true");
    const ventana = crear("div", "arranque-ventana");
    const titulo = crear("div", "arranque-titulo");
    titulo.append(crear("span", "", "Basura OS"));
    const cuerpo = crear("div", "arranque-cuerpo");
    const rata = crear("img", "arranque-rata");
    rata.src = "assets/marcas/bm-inicial.webp"; rata.alt = "";
    const textos = crear("div", "arranque-textos");
    const estado = crear("p", "arranque-estado", "Iniciando…");
    const barra = crear("div", "arranque-barra");
    const relleno = crear("i");
    barra.append(relleno);
    textos.append(crear("p", "arranque-nombre", "Basura OS"), crear("p", "arranque-version", "Versión 7.1 · Región de Valparaíso"), estado, barra);
    cuerpo.append(rata, textos);
    ventana.append(titulo, cuerpo);
    // Extensiones que van apareciendo abajo, como en los arranques de antes
    const extensiones = crear("div", "arranque-extensiones");
    ["assets/marcas/icono.png", "assets/decoracion/sticker-rata-roja.webp", "assets/decoracion/sticker-laucha.webp",
      "assets/decoracion/sticker-rata-waren.webp", "assets/decoracion/estrella-cromo.png", "assets/decoracion/imperdible.webp",
      "assets/decoracion/estrella-cromo-anillo.png", "assets/decoracion/boton-diy.png"].forEach(src => {
      const img = crear("img"); img.src = src; img.alt = "";
      extensiones.append(img);
    });
    capa.append(ventana, extensiones, crear("p", "arranque-saltar", "Clic o cualquier tecla para saltar"));
    document.body.append(capa);
    raiz.classList.remove("arrancando");

    let hechos = 0;
    try { hechos = Object.keys(JSON.parse(localStorage.getItem("bm-logros") || "{}").logros || {}).length; } catch {}
    const pasos = [
      [0, "Iniciando…", 6],
      [450, "Comprobando MEMORY CARD (BM1)…", 28],
      [950, () => "Cargando logros: " + String(hechos).padStart(2, "0") + " / " + (window.BM_LOGROS?.total || 48), 52],
      [1450, "Sintonizando 66.6 FM…", 76],
      [1950, "Listo.", 100]
    ];
    const esperas = [];
    pasos.forEach(([ms, texto, avance]) => esperas.push(setTimeout(() => { estado.textContent = typeof texto === "function" ? texto() : texto; relleno.style.width = avance + "%"; }, ms)));
    [...extensiones.children].forEach((img, i) => esperas.push(setTimeout(() => img.classList.add("lista"), 250 + i * 230)));
    let cerrado = false;
    const cerrar = () => {
      if (cerrado) return;
      cerrado = true;
      esperas.forEach(clearTimeout);
      removeEventListener("keydown", cerrar);
      capa.classList.add("saliendo");
      setTimeout(() => capa.remove(), 320);
    };
    esperas.push(setTimeout(cerrar, 2600));
    capa.addEventListener("pointerdown", cerrar);
    addEventListener("keydown", cerrar);
  }
  arrancar();
})();
