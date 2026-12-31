// ==========================================================================
// CAPA Y2K — versión 8.1
// Lo dosmilero de verdad, no como guiño: barra de sistema arriba, buscador del
// sitio, barra de anclas, ventanas con su botón de minimizar y pantalla de arranque «BM//OS».
// Nada sale del navegador. Las ventanas no se arrastran (decisión 7.1).
//
// Índice
//   1. Barra de sistema
//   2. Buscador del sitio (con alias regionales y frecuencias impresas)
//   3. Barra de anclas
//   4. Ventanas
//   5. Pantalla de arranque
// ==========================================================================
(() => {
  const raiz = document.documentElement;
  const tactil = matchMedia("(hover: none)").matches;
  const CELULAR = "(max-width: 760px)", TABLET = "(max-width: 1000px)";

  // ------------------------------------------------------------------
  // 1. Barra de sistema: a la izquierda BM//OS y «Colectivo artístico Basura Moderna»; al centro el buscador; a la
  // derecha (19.3) sonido y movimiento (js/comun.js los deja en la franja y aquí se pasan), la radio y la campanita.
  // Antes a la derecha iban EN VIVO, CH 66.6, señal, batería y la hora: eran de adorno.
  // ------------------------------------------------------------------
  let barraSistema = null;
  // La radio: abre la 66.6 en su ventana aparte (senal.html), la que sigue sonando al cambiar de página. Se prende
  // mientras esa ventana suena (avisa por el canal «bm-senal», js/senal.js).
  function botonRadio() {
    const boton = nodo("button", "barra-sistema-radio");
    boton.type = "button";
    boton.append(Object.assign(nodo("span", "barra-sistema-radio-luz"), { ariaHidden: "true" }), nodo("span", "barra-sistema-radio-rotulo", "66.6"));
    const pintar = (sonando, tema) => {
      boton.classList.toggle("sonando", sonando);
      boton.setAttribute("aria-label", sonando ? "66.6 en vivo: sonando" + (tema ? " «" + tema + "»" : "") + ". Abrir su ventana" : "Abrir la 66.6 en vivo en una ventana aparte (sigue sonando al cambiar de página)");
      boton.title = sonando && tema ? "Suena: " + tema : "66.6 en vivo";
    };
    pintar(false);
    boton.addEventListener("click", () => {
      open("senal.html", "senal666", "popup,width=450,height=710");  // 19.5: el iPod (js/senal.js)
      document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id: "magia" } }));  // como el ⧉ de la radio
    });
    if ("BroadcastChannel" in window) {
      const canal = new BroadcastChannel("bm-senal");
      canal.addEventListener("message", e => { if (e.data && "sonando" in e.data) pintar(!!e.data.sonando, e.data.tema); });
      canal.postMessage({ pregunta: true });  // si la ventana ya estaba abierta, contesta cómo está
    }
    return boton;
  }
  // La campanita: un desplegable con la próxima tocata y los últimos logros, para no ocupar la barra.
  const SVG_CAMPANA = '<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M7 1h2v1h2v1h1v5h1v2h1v2H2v-2h1V8h1V3h1V2h2zM6 13h4v1H9v1H7v-1H6z"/></svg>';
  function campanita() {
    const caja = nodo("div", "barra-sistema-avisos");
    const boton = nodo("button", "barra-sistema-campana");
    boton.type = "button";
    boton.innerHTML = SVG_CAMPANA;
    boton.setAttribute("aria-label", "Avisos: la próxima tocata y tus últimos logros");
    boton.setAttribute("aria-expanded", "false");
    const panel = nodo("div", "barra-sistema-desplegable");
    panel.id = "barra-sistema-desplegable";
    panel.hidden = true;
    boton.setAttribute("aria-controls", panel.id);
    const seccion = (titulo, ...hijos) => { const s = nodo("section", "desplegable-seccion"); s.append(nodo("h2", "desplegable-titulo", titulo), ...hijos); return s; };
    async function llenar() {
      const datos = window.datosListos ? await window.datosListos.catch(() => null) : null;
      const hoy = hoyEnChile();
      const proxima = (datos?.cartelera || datos?.tocatas || []).filter(t => t.fecha >= hoy && !t.simulada).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
      let tocata;
      if (proxima) {
        // 19.4: más llamativa: su afiche, la fecha en sticker rojo, el título grande y cuántos días faltan en LCD
        tocata = enlace("", fichaURL(proxima.id), "desplegable-tocata");
        const dias = Math.round((new Date(proxima.fecha + "T12:00") - new Date(hoy + "T12:00")) / 864e5);
        const datosTocata = nodo("span", "desplegable-datos");
        datosTocata.append(nodo("b", "desplegable-fecha", fechaCL(proxima.fecha, { weekday: "short", day: "numeric", month: "short" })), nodo("strong", "", proxima.titulo),
          nodo("small", "", [proxima.sala, proxima.ciudad].filter(Boolean).join(" · ")), nodo("span", "desplegable-faltan", dias <= 0 ? "¡ES HOY!" : dias === 1 ? "FALTA 1 DÍA" : "FALTAN " + dias + " DÍAS"));
        const mini = proxima.mini || proxima.afiche;
        if (mini) tocata.append(Object.assign(imagen(mini, "", "desplegable-afiche"), { width: 72, height: 90 }));
        tocata.append(datosTocata);
        tocata.addEventListener("click", e => { if (window.bmAbrirFicha) { e.preventDefault(); cerrar(); window.bmAbrirFicha("tocata", proxima.id); } });
      } else tocata = nodo("p", "desplegable-vacio", "Próxima fecha por anunciar.");
      const recientes = window.BM_LOGROS?.recientes?.(4) || [];
      const lista = nodo("ul", "desplegable-logros");
      // 19.4: cada logro en el color de su dificultad (verde, azul, rojo, platino y morado los secretos)
      recientes.forEach(l => { const li = nodo("li", "nivel-" + l.nivel); li.append(nodo("b", "", l.nombre), nodo("small", "", l.fecha.split("-").reverse().join("/"))); lista.append(li); });
      if (!recientes.length) lista.append(nodo("li", "desplegable-vacio", "Todavía ninguno."));
      panel.replaceChildren(seccion("Próxima tocata", tocata), seccion("Últimos logros", lista, enlace("Ver tu memory card", "./#logros", "desplegable-mas")));
    }
    const fuera = e => { if (!caja.contains(e.target)) cerrar(); };
    const tecla = e => { if (e.key === "Escape") { cerrar(); boton.focus(); } };
    function cerrar() {
      panel.hidden = true;
      boton.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    }
    boton.addEventListener("click", async () => {
      if (!panel.hidden) return cerrar();
      await llenar();
      panel.hidden = false;
      boton.setAttribute("aria-expanded", "true");
      document.addEventListener("pointerdown", fuera);
      document.addEventListener("keydown", tecla);
    });
    caja.append(boton, panel);
    return caja;
  }
  function montarBarraSistema() {
    const franja = document.querySelector(".cabecera-identidad");
    if (!franja) return;
    barraSistema = franja;
    franja.classList.add("barra-sistema");
    // 18.8: es una región con nombre, para que el lector de pantalla la encuentre (antes quedaba fuera de toda región)
    franja.setAttribute("role", "region");
    franja.setAttribute("aria-label", "Barra del sistema");
    const controles = franja.querySelector(".controles-banner");  // sonido y movimiento (js/comun.js)
    const interior = nodo("div", "ancho barra-sistema-interior");
    const izquierda = nodo("div", "barra-sistema-marca");
    const nombre = nodo("a", "barra-sistema-nombre");
    nombre.href = "./";  // 12.10: vuelve al inicio
    nombre.append(nodo("span", "barra-sistema-colectivo", "Colectivo artístico "), nodo("strong", "", "Basura Moderna"));
    // 19.7: con la versión del sitio al lado (data-version del <html>, la escribe la construcción)
    const os = nodo("button", "barra-sistema-os", ("BM//OS " + (raiz.dataset.version || "")).trim());
    os.type = "button";
    os.setAttribute("aria-haspopup", "dialog");
    os.title = "Propiedades de pantalla";
    os.addEventListener("click", () => abrirTemas());
    izquierda.append(os, nombre);  // 19.3: sin el ratoncito de 18 px
    const derecha = nodo("div", "barra-sistema-estado");
    if (controles) derecha.append(controles);
    derecha.append(botonRadio(), campanita());
    interior.append(izquierda, derecha);
    franja.replaceChildren(interior);
    // En celular la barra se pega arriba: la barra de anclas necesita saber su alto.
    new ResizeObserver(() => raiz.style.setProperty("--alto-barra-sistema", franja.offsetHeight + "px")).observe(franja);
  }

  // Propiedades de pantalla (9.2): clic en «BM//OS» → elegir el mouse y la paleta de la interfaz.
  // Se aplica al tiro y se guarda solo en este navegador (localStorage «bm-tema»); la cabeza de
  // cada página lo vuelve a poner antes de pintar. «Restablecer» vuelve al rojo y al mouse de la casa.
  // Seis juegos de mouse (herramientas/cursores.py) y seis estilos (css/componentes/temas.css).
  const CURSORES = [
    ["basura", "Rolinga", "Ya llegó la vieja"],
    ["fosforo", "Computín", "%appdata%"],
    ["plata", "Polnareff", "Carruaje plateado"],
    ["plaga", "Plaga", "La rata es un cursor"],
    ["tinta", "Amador", "A buen entendedor, pocas palabras"],
    ["rosita", "Rosita", "Todo va a estar bien"],
    // 14.1: uno por cada estilo nuevo y tres temáticos
    ["bling", "Bling", "Pura joya"],
    ["neon", "Neón", "Outrun"],
    ["marea", "Marea", "Glu glu"],
    ["kraft", "Kraft", "Frágil, este lado arriba"],
    ["xerox", "Xerox", "Copia de la copia"],
    ["jugador", "Jugador 1", "Insert coin"],
    ["cachureo", "Cachureo", "Lo que otros botan"],
    ["estuche", "Estuche", "Sácale punta"]
  ];
  // Estilos (11.1): cada uno cambia el color y la forma de las ventanas. Noctan (el de la casa) es el de
  // «Experiencia» pasado a rojo; Calico reemplaza a Experiencia.
  const PALETAS = [
    ["basura", "Noctan", "a no pueo?"],
    ["aero", "Frutiger", "El futuro que nunca fue"],
    ["mate", "Consola", "Se ve mejor después de borrar system32"],
    ["w2k", "Ventanas", "De tiempos mejores"],
    ["calico", "Calico", "Para gatos y hadas por igual"],
    ["acido", "Reactor", "Hermanito que me diste ando fluorescente"],
    // 14.1: los colores que faltaban
    ["oro", "Blin-blin", "Todo lo que brilla es basura"],
    ["sinte", "Ola Sinte", "1986 nunca terminó"],
    ["abisal", "Abisal", "Donde no llega la luz"],
    ["carton", "Cartón", "Hecho a mano con lo que había"],
    ["fotocopia", "Fotocopia", "Sacada en la librería de la esquina"]
  ];
  // 14.1: nombres y frases editables desde la planilla (pestaña «Textos»: estilo.X.nombre, mouse.X.frase…)
  for (const [lista, grupo] of [[PALETAS, "estilo"], [CURSORES, "mouse"]]) for (const fila of lista) {
    fila[1] = texto(grupo + "." + fila[0] + ".nombre", fila[1]);
    fila[2] = texto(grupo + "." + fila[0] + ".frase", fila[2]);
  }
  function leerTema() {
    let tema;
    try { tema = { paleta: "basura", cursor: "basura", ...JSON.parse(localStorage.getItem("bm-tema") || "{}") }; } catch { tema = { paleta: "basura", cursor: "basura" }; }
    // Lo que se guardó antes de la 11.1: «Experiencia» ahora es Noctan y «Horario de oficina» ya no existe
    if (tema.paleta === "xp") tema.paleta = "basura";
    if (tema.cursor === "oficina") tema.cursor = "basura";
    return tema;
  }
  function aplicarTema(tema) {
    for (const clave of ["paleta", "cursor"]) {
      if (tema[clave] && tema[clave] !== "basura") raiz.setAttribute("data-" + clave, tema[clave]);
      else raiz.removeAttribute("data-" + clave);
    }
    try {
      if (tema.paleta === "basura" && tema.cursor === "basura") localStorage.removeItem("bm-tema");
      else localStorage.setItem("bm-tema", JSON.stringify({ paleta: tema.paleta, cursor: tema.cursor }));
    } catch {}
    if (dialogoTema) precargarCursores();
  }
  // 12.7: los mouses del juego elegido se piden de antemano. Si no, al pasar por algo que cambia el
  // mouse (como las opciones de esta ventana) el navegador muestra el suyo mientras baja la imagen.
  function precargarCursores() {
    const juego = raiz.getAttribute("data-cursor") || "basura";
    const v = raiz.dataset.version || "";
    for (const n of ["flecha", "mano", "texto", "espera", "prohibido", "mira", "mapa", "arrastrar", "lupa-mas", "lupa-menos"]) {
      new Image().src = `/assets/cursores/${juego}/${n}.png?v=${v}`;
    }
  }
  let dialogoTema = null, moverTema = null;
  // 13.9: rehecha como las «Propiedades de pantalla» de Windows 98: pestañas «Apariencia» y «Mouse», un
  // monitor que muestra el estilo (su barra de ventana y su mascota, de la carpeta del colectivo), una lista
  // como las de antes y, en «Mouse», los diez punteros del esquema con su nombre, como en Windows.
  // Se aplica al tiro; «Cancelar» vuelve a lo que había al abrir.
  const PUNTEROS = [["flecha", "Selección normal"], ["mano", "Selección de vínculo"], ["texto", "Selección de texto"], ["espera", "Ocupado"],
    ["prohibido", "No disponible"], ["lupa-mas", "Acercar"], ["lupa-menos", "Alejar"], ["mira", "Selección de precisión"], ["mapa", "Mover el mapa"], ["arrastrar", "Arrastrar"]];
  let temaAlAbrir = null;
  // 19.3: el buscador la abre en una pestaña ({ pestana: "mouse" }) o con un estilo o mouse ya elegido ({ clave, valor })
  function abrirTemas(pedido) {
    precargarCursores();
    if (!dialogoTema) {
      dialogoTema = nodo("dialog", "ventana dialogo-tema");
      dialogoTema.setAttribute("aria-labelledby", "tema-titulo");
      const barra = nodo("div", "ventana-barra");
      const titulo = nodo("span", "", "propiedades_de_pantalla.exe");
      titulo.id = "tema-titulo";
      titulo.setAttribute("aria-label", "Propiedades de pantalla");
      const cerrar = Object.assign(nodo("button", "tema-cerrar", "✕"), { type: "button" });
      cerrar.setAttribute("aria-label", "Cerrar");
      cerrar.addEventListener("click", () => dialogoTema.close());
      barra.append(titulo, cerrar);
      const cuerpo = nodo("form", "ventana-cuerpo");
      cuerpo.method = "dialog";
      // Monitor: la barra de ventana del estilo y su mascota; en «Mouse», el puntero grande
      const monitor = nodo("div", "tema-monitor");
      monitor.setAttribute("aria-hidden", "true");
      const pantalla = nodo("div", "tema-pantalla");
      const mini = nodo("div", "tema-mini");
      const muestra = nodo("span", "tema-muestra");
      muestra.append(nodo("i"));
      mini.append(muestra, nodo("span", "tema-mini-cuerpo", "basura.exe"));
      const punteroGrande = nodo("img", "tema-puntero-grande");
      punteroGrande.alt = "";
      pantalla.append(nodo("span", "tema-mascota"), mini, punteroGrande);
      monitor.append(pantalla, nodo("span", "tema-monitor-marca", "BM//OS"));
      const lista = (clave, rotulo, opciones) => {
        const campo = nodo("fieldset", "tema-lista tema-" + clave);
        const filas = nodo("div", "tema-filas");  // 18.5: la caja blanca de la lista (la de mouse tiene barra)
        campo.append(nodo("legend", "", rotulo), filas);
        for (const [valor, nombre] of opciones) {
          const fila = nodo("label", "tema-fila");
          const radio = Object.assign(nodo("input"), { type: "radio", name: clave, value: valor });
          radio.addEventListener("change", () => {
            const tema = leerTema(); tema[clave] = valor; aplicarTema(tema); pintar();
            if (valor !== "basura") pedirLogro(clave === "paleta" ? "estilo" : "mouse");
          });
          fila.append(radio, nodo("span", "", nombre));
          filas.append(fila);
        }
        return campo;
      };
      const detalle = nodo("p", "tema-detalle"), detalleMouse = nodo("p", "tema-detalle");
      // 18.5: abajo de «Apariencia», una ventanita de muestra con las mismas clases que las del sitio: el estilo
      // elegido la viste igual que a las de verdad
      const muestraVentanas = nodo("div", "tema-ventanas");
      muestraVentanas.setAttribute("aria-hidden", "true");
      muestraVentanas.innerHTML = '<div class="ventanita tema-ventanita"><div class="ventanita-barra"><span>aviso.exe</span><span class="ventanita-cerrar">✕</span></div>' +
        '<div class="ventanita-cuerpo"><span class="ventanita-icono ventanita-icono-info"></span><div class="ventanita-contenido"><p class="ventanita-texto">Así se ven las ventanas con este estilo.</p></div></div>' +
        '<div class="ventanita-botones"><span class="ventanita-boton">OK</span></div></div>';
      const punteros = nodo("ul", "tema-punteros");
      for (const [n, rol] of PUNTEROS) {
        const li = nodo("li");
        const img = nodo("img");
        img.alt = "";
        img.dataset.n = n;
        li.append(nodo("span", "", rol), img);
        punteros.append(li);
      }
      const paneles = {
        apariencia: [lista("paleta", "Estilo:", PALETAS), detalle, muestraVentanas],
        mouse: [lista("cursor", "Esquema:", CURSORES), detalleMouse, punteros]
      };
      const pestanas = nodo("div", "tema-pestanas");
      pestanas.setAttribute("role", "tablist");
      const cajas = {};
      for (const [id, rotulo] of [["apariencia", "Apariencia"], ["mouse", "Mouse"]]) {
        const b = Object.assign(nodo("button", "tema-pestana tema-pestana-" + id, rotulo), { type: "button", id: "tema-pestana-" + id });
        b.setAttribute("role", "tab");
        b.setAttribute("aria-controls", "tema-panel-" + id);
        b.addEventListener("click", () => elegir(id));
        pestanas.append(b);
        cajas[id] = nodo("div", "tema-panel");
        Object.assign(cajas[id], { id: "tema-panel-" + id });
        cajas[id].setAttribute("role", "tabpanel");
        cajas[id].setAttribute("aria-labelledby", b.id);
        cajas[id].append(...paneles[id]);
      }
      let pestana = "apariencia";
      function elegir(id) {
        pestana = id;
        for (const b of pestanas.children) b.setAttribute("aria-selected", String(b.id === "tema-pestana-" + id));
        for (const [k, caja] of Object.entries(cajas)) caja.hidden = k !== id;
        pantalla.classList.toggle("viendo-mouse", id === "mouse");
        pintar();
      }
      const acciones = nodo("div", "tema-acciones");
      const restablecer = Object.assign(nodo("button", "boton-sistema", "Restablecer"), { type: "button" });
      restablecer.addEventListener("click", () => { aplicarTema({ paleta: "basura", cursor: "basura" }); marcar(); pintar(); });
      const cancelar = Object.assign(nodo("button", "boton-sistema", "Cancelar"), { type: "button" });
      cancelar.addEventListener("click", () => { aplicarTema(temaAlAbrir); dialogoTema.close(); });
      const aceptar = Object.assign(nodo("button", "boton-sistema", "Aceptar"), { type: "submit" });
      acciones.append(restablecer, cancelar, aceptar);
      cuerpo.append(pestanas, monitor, cajas.apariencia, cajas.mouse, acciones);
      dialogoTema.append(barra, cuerpo);
      // 17.0: es una ventana más (no modal): se arrastra desde la barra y se cierra con Esc
      dialogoTema.addEventListener("keydown", e => { if (e.key === "Escape") { aplicarTema(temaAlAbrir); dialogoTema.close(); } });
      document.body.append(dialogoTema);
      moverTema = arrastrable(dialogoTema, barra);
      // Lo que cambia con la elección: el monitor, la descripción y los diez punteros
      const pintar = () => {
        const tema = leerTema();
        pantalla.dataset.p = muestra.dataset.p = tema.paleta;
        detalle.textContent = "«" + (PALETAS.find(([v]) => v === tema.paleta) || PALETAS[0])[2] + "»";
        detalleMouse.textContent = "«" + (CURSORES.find(([v]) => v === tema.cursor) || CURSORES[0])[2] + "»";  // 18.5: la frase de cada mouse
        if (pestana !== "mouse") return;  // los punteros se piden recién al abrir «Mouse»
        punteroGrande.src = `assets/cursores/${tema.cursor}/flecha.png`;
        punteros.querySelectorAll("img").forEach(img => { img.src = `assets/cursores/${tema.cursor}/${img.dataset.n}.png`; });
      };
      elegir("apariencia");
    }
    function marcar() {
      const tema = leerTema();
      for (const clave of ["paleta", "cursor"]) {
        const radio = dialogoTema.querySelector(`input[name="${clave}"][value="${tema[clave]}"]`);
        if (radio) radio.checked = true;
      }
    }
    temaAlAbrir = leerTema();
    marcar();
    if (!dialogoTema.open) {
      dialogoTema.show();  // 17.0: fija en pantalla y no modal: abrirla no mueve la página
      moverTema((innerWidth - dialogoTema.offsetWidth) / 2, Math.min(170, innerHeight - dialogoTema.offsetHeight - 8));
    }
    if (pedido?.pestana) dialogoTema.querySelector("#tema-pestana-" + pedido.pestana)?.click();
    if (pedido?.valor) dialogoTema.querySelector(`input[name="${pedido.clave}"][value="${pedido.valor}"]`)?.click();  // se aplica como al tocarlo
  }
  montarBarraSistema();

  // ------------------------------------------------------------------
  // 2. Buscador del sitio: propone resultados por sección mientras se escribe
  // («“flores” en Archivo de tocatas»). Busca en los datos que ya están en el
  // navegador: no consulta ningún servicio.
  // ------------------------------------------------------------------
  const SUBTITULOS = [
    ["Cartelera", "Inicio", "./#cartelera"],
    ["Qué es Basura Moderna", "Inicio", "./#que-es-bm"],
    ["Contáctanos", "Inicio", "./#contacto-titulo"],
    ["Perfil basura", "Inicio", "./#logros"],
    ["Mapa del circuito", "Tocatas", "tocatas/#circuito"],
    ["Archivo de tocatas", "Tocatas", "tocatas/#archivo"],
    ["Artistas", "Artistas", "artistas/"],
    ["Editorial Laucha", "Editorial", "editorial"],
    ["Publicaciones", "Editorial", "editorial#publicaciones"],
    ["Haz tu fanzine", "Editorial", "editorial#haz-tu-fanzine"],
    ["Tipografías", "Editorial", "editorial#tipografias"],
    ["Warén FM", "Radio", "radio"],
    ["66.6 En vivo", "Radio", "radio#en-vivo"],
    ["Frecuencia modulada", "Radio", "radio#reproductor"],
    ["Warén XM", "Radio", "radio#waren-xm"],
    ["Rotación semanal", "Radio", "radio#rotacion"],
    ["Videoteca", "Radio", "radio#videoteca-seccion"],
    ["La cabina", "Radio", "radio#codec"],
    ["Ticketera", "Ticketera", "ticketera"],
    ["Comprar entradas", "Ticketera", "ticketera#a-la-venta"],
    ["Privacidad y uso de datos", "Sitio", "privacidad"]
  ];
  // Cómo se dice en la calle → cómo está escrito en el sitio (o la parte del sitio).
  const ALIAS = [
    [/\bvalpo\b/, "valparaiso"], [/\bvina\b/, "vina del mar"], [/^calera$/, "la calera"],
    [/^(laucha|lucha|editorial)$/, "editorial laucha"], [/^(waren|radio|fm|66\.?6)$/, "waren fm"],
    [/^(xm|tele)$/, "waren xm"], [/^(logros?|memory ?card|medallas)$/, "perfil basura"], [/^(stgo|santiasco)$/, "santiago"],
    [/^(dj|toloza|dj toloza)$/, "la cabina"]
  ];
  const plano = t => normalizar(t).replace(/^["“«]+|["”»]+$/g, "");
  const conAlias = q => ALIAS.reduce((texto, [patron, valor]) => texto.replace(patron, valor), q);
  let indice = null;
  async function cargarIndice() {
    if (indice) return indice;
    const datos = window.datosListos ? await window.datosListos.catch(() => null) : null;
    let salas = [], editorial = {};
    try { salas = (await (await fetch("data/salas.json")).json()).salas || []; } catch {}
    try { editorial = await (await fetch("data/editorial.json")).json(); } catch {}  // 19.3: publicaciones y tipografías
    indice = { datos: datos || {}, salas, editorial };
    return indice;
  }
  // 18.11: cada atajo con su ícono de escritorio (los del Drive que no se usaban: documentos, programas, red, iTunes, WMP…)
  const ICONOS_SECCION = { "Archivo de tocatas": "disco", "Artistas": "pintura", "Mapa del circuito": "globo", "Rotación semanal": "disco", "Videoteca": "disco", "Habla Basura": "chat",
    "Publicaciones": "documentos", "Tipografías": "documentos", "Haz tu fanzine": "programas", "Editorial Laucha": "programas", "66.6 En vivo": "nota", "Frecuencia modulada": "red",
    "Warén XM": "wmp", "La cabina": "suspender", "Perfil basura": "encendido", "Privacidad y uso de datos": "windows" };
  // 19.3: lo que el buscador abre ahí mismo (ventanas y juegos): palabras con que se encuentra, título, detalle y qué hace
  const ABRE = [
    [["propiedades de pantalla", "pantalla", "apariencia", "estilo", "estilos", "bm//os", "bmos", "colores", "temas"], "Propiedades de pantalla", "BM//OS › Apariencia", () => abrirTemas({ pestana: "apariencia" })],
    [["mouse", "cursor", "cursores", "puntero", "raton"], "Propiedades de pantalla", "BM//OS › Mouse", () => abrirTemas({ pestana: "mouse" })],
    [["66.6 en vivo", "radio en vivo", "en vivo", "senal", "reproductor", "ventana de la radio"], "66.6 en vivo", "Abrir en una ventana aparte", () => document.querySelector(".barra-sistema-radio")?.click()],
    [["random", "tragamonedas", "al azar", "pagina al azar"], "RANDOM", "Tirar la palanca de la tragamonedas", () => document.querySelector(".boton-azar")?.click()],
    [["basuraware", "microjuegos", "nanojuego"], "BASURAWARE", "Jugar en una ventana aparte", () => abrirJuego("basuraware")],
    [["noisaac", "noisac", "the bolsing of noisac"], "NOISAAC", "Jugar en una ventana aparte", () => document.dispatchEvent(new CustomEvent("bm:noisac"))],
    [["sin senal", "dinosaurio", "juego sin internet"], "sin_señal.exe", "Jugar", () => document.dispatchEvent(new CustomEvent("bm:sin-senal"))]
  ];
  // Las fichas se abren en su ventanita donde la página las tiene (Tocatas, Messenger…); si no, se va a la ficha
  const enVentana = (tipo, id) => window.bmAbrirFicha ? () => window.bmAbrirFicha(tipo, id) : undefined;
  function resultados(texto) {
    const original = plano(texto);
    if (original.length < 2 || !indice) return [];
    const q = conAlias(original);
    const coincide = valores => { const t = normalizar(valores.join(" ")); return t.includes(q) || t.includes(original); };
    const dicho = texto.trim().replace(/^["“«]+|["”»]+$/g, "");
    const lista = [];
    const { datos, salas } = indice;
    // Códigos del archivo (10.3): «BMT#001», «bmt1», «BMA 12» van directo a la ficha
    const codigo = /^bm\W?([ta])\W*0*(\d{1,4})$/i.exec(dicho);
    if (codigo) {
      const tipo = codigo[1].toLowerCase() === "t" ? "tocatas" : "artistas", numero = +codigo[2];
      const [id] = Object.entries(window.datosCodigos?.[tipo] || {}).find(([, c]) => c.numero === numero && c.ruta) || [];
      const ficha = id && (tipo === "tocatas" ? (datos.tocatas || []).find(t => t.id === id) : (datos.artistas || []).find(a => a.id === id));
      if (ficha) lista.push({ nombre: codigoFicha(tipo, id) + " · " + (ficha.titulo || ficha.nombre), seccion: tipo === "tocatas" ? "Archivo de tocatas" : "Artistas", ruta: tipo === "tocatas" ? "Tocatas › Archivo › Ficha" : "Tocatas › Artistas › Ficha", href: tipo === "tocatas" ? fichaURL(id) : fichaArtistaURL(id) });
    }
    const largo = q.length >= 3;  // con dos letras saldría media lista
    if (largo) ABRE.filter(([palabras]) => palabras.some(w => w.startsWith(q) || w.startsWith(original) || q.startsWith(w)))
      .forEach(([, titulo, detalle, accion]) => lista.push({ titulo, detalle, accion }));
    if (largo) for (const [clave, opciones, rotulo] of [["paleta", PALETAS, "Estilo"], ["cursor", CURSORES, "Mouse"]])
      opciones.filter(([, nombre]) => normalizar(nombre).includes(q)).slice(0, 2).forEach(([valor, nombre]) =>
        lista.push({ nombre: rotulo + " «" + nombre + "»", seccion: "Propiedades de pantalla", ruta: "BM//OS › " + (clave === "paleta" ? "Apariencia" : "Mouse"), href: "#", accion: () => abrirTemas({ clave, valor }) }));
    const tocatas = (datos.tocatas || []).filter(t => coincide([t.titulo, t.sala, t.ciudad, ...(t.bandas || [])]));
    // 19.3: si son pocas, cada una con su ficha (en su ventanita donde se puede); si son más, todas en el archivo
    if (tocatas.length && tocatas.length <= 3) tocatas.forEach(t =>
      lista.push({ nombre: t.titulo, seccion: "Archivo de tocatas", ruta: "Tocatas › " + fechaCL(t.fecha) + (t.ciudad ? " · " + t.ciudad : ""), href: fichaURL(t.id), accion: enVentana("tocatas", t.id) }));
    const hoy = hoyEnChile();
    (datos.cartelera || []).filter(t => t.fecha >= hoy && !t.simulada && !t.entradaLiberada && (t.entrada || t.tramos?.length) && coincide([t.titulo, ...(t.bandas || [])])).slice(0, 2)
      .forEach(t => lista.push({ nombre: "Entradas para " + t.titulo, seccion: "Ticketera", ruta: "Ticketera › " + fechaCL(t.fecha), href: "entradas/" + t.id + ".html" }));
    if (tocatas.length > 3) lista.push({ que: dicho, seccion: "Archivo de tocatas", ruta: "Tocatas › Archivo · " + plural(tocatas.length, "tocata", "tocatas"), href: "tocatas/?q=" + encodeURIComponent(dicho) + "#archivo" });
    const artistas = (datos.artistas || []).filter(a => (a.tocatas.length || a.afiches.length || a.fotos.length) && coincide([a.nombre, ...(a.alias || [])]));
    const exacto = artistas.find(a => normalizar(a.nombre) === original) || (artistas.length === 1 ? artistas[0] : null);
    if (exacto) lista.push({ nombre: exacto.nombre, seccion: "Artistas", ruta: "Tocatas › Artistas › Ficha", href: fichaArtistaURL(exacto.id), accion: enVentana("artistas", exacto.id) });
    // 19.3: los discos de cada artista (su discografía), a su ficha
    if (largo) (datos.artistas || []).filter(a => a.tocatas.length || a.afiches.length || a.fotos.length)
      .flatMap(a => (a.discografia || []).filter(d => d?.titulo && normalizar(d.titulo).includes(q)).map(d => [a, d])).slice(0, 3)
      .forEach(([a, d]) => lista.push({ nombre: d.titulo + " de " + a.nombre, seccion: "Artistas", ruta: "Ficha › Discografía" + (d.anio ? " · " + d.anio : ""), href: fichaArtistaURL(a.id), accion: enVentana("artistas", a.id) }));
    if (artistas.length > 1) lista.push({ que: dicho, seccion: "Artistas", ruta: "Artistas · " + plural(artistas.length, "artista", "artistas"), href: "artistas/?artista=" + encodeURIComponent(dicho) });
    const vistos = new Set();
    salas.filter(s => s.sigla && coincide([s.nombre, s.lugar, s.ciudad, s.sigla])).forEach(s => {
      const nombre = s.lugar || s.nombre;
      if (vistos.has(nombre) || vistos.size >= 3) return;
      vistos.add(nombre);
      lista.push({ nombre, seccion: "Mapa del circuito", ruta: "Tocatas › Mapa · " + s.ciudad, href: "tocatas/?local=" + encodeURIComponent(s.sigla) + "#circuito" });
    });
    const radio = datos.radio || {};
    // Rotación semanal (9.8): se busca en los discos de la semana al aire y las anteriores, no en las que vienen
    const semanas = (radio.semanas || []).filter(s => s.semana <= semanaAlAire(radio, (radio.semanas || []).length || 1));
    const rotacion = semanas.flatMap(s => s.discos || []).filter(r => coincide([r.tema, r.banda]));
    if (rotacion.length) lista.push(rotacion.length === 1
      ? { nombre: rotacion[0].tema + " de " + rotacion[0].banda, seccion: "Rotación semanal", ruta: "Radio › Rotación semanal", href: "radio#rotacion" }
      : { que: dicho, seccion: "Rotación semanal", ruta: "Radio › Rotación semanal", href: "radio#rotacion" });
    if ((radio.videos || []).some(v => coincide([v.titulo, v.credito]))) lista.push({ que: dicho, seccion: "Videoteca", ruta: "Radio › Videoteca", href: "radio#videoteca-seccion" });
    // 19.3: publicaciones y tipografías de Laucha, y los logros por su nombre (los secretos, solo si ya los tienes)
    const { editorial = {} } = indice;
    if (largo) (editorial.ejemplos || []).filter(e => e.titulo && normalizar(e.titulo).includes(q)).slice(0, 2)
      .forEach(e => lista.push({ nombre: e.titulo, seccion: "Publicaciones", ruta: "Editorial › Publicaciones", href: "editorial#publicaciones" }));
    if (largo) (editorial.tipografias || []).filter(t => t.nombre && normalizar(t.nombre).includes(q)).slice(0, 2)
      .forEach(t => lista.push({ nombre: t.nombre, seccion: "Tipografías", ruta: "Editorial › Tipografías", href: "editorial#tipografias" }));
    if (largo) (window.BM_LOGROS?.publicos?.() || []).filter(l => l.nombre && normalizar(l.nombre).includes(q)).slice(0, 2)
      .forEach(l => lista.push({ nombre: "Logro «" + l.nombre + "»", seccion: "Perfil basura", ruta: "Memory card · " + (l.hecho ? "conseguido" : "por conseguir"), href: "./#logros" }));
    SUBTITULOS.filter(([titulo]) => { const t = normalizar(titulo); return t.includes(q) || t.includes(original); })
      .forEach(([titulo, pagina, href]) => lista.push({ ir: true, seccion: titulo, ruta: pagina, href }));
    // Resultados especiales de los logros (js/logros.js) que se pueden elegir: van primero.
    const especiales = (window.BM_LOGROS?.buscador?.(texto) || []).filter(e => e.accion);
    const vistosR = new Set();  // BASURAWARE y NOISAAC también salen de js/logros.js: una vez
    return [...especiales, ...lista].filter(o => { const k = [o.titulo, o.nombre, o.que, o.seccion].join("|"); return !vistosR.has(k) && vistosR.add(k); }).slice(0, 10);
  }

  // Frecuencias impresas: códigos «BM#…» que solo existen en papel. Si el código es real,
  // la transmisión secreta se abre en la cabina de Warén FM (js/radio.js).
  async function sintonizarFrecuencia(texto) {
    const transmision = await abrirFrecuencia(texto).catch(() => null);
    if (!transmision) return false;
    document.dispatchEvent(new CustomEvent("bm:anotar", { detail: { lista: "frecuencias", valor: transmision.id } }));
    try { sessionStorage.setItem("bm-transmision", JSON.stringify(transmision)); } catch {}
    if (paginaActual() === "radio") document.dispatchEvent(new CustomEvent("bm:transmision"));
    else location.href = "radio#codec";
    return true;
  }

  let reubicarBuscador = () => {};
  function montarBuscador() {
    const cabecera = document.querySelector(".franja-localidades");
    const menu = cabecera?.querySelector(".localidades");
    if (!menu) return;
    const formulario = nodo("form", "buscador-sitio");
    formulario.setAttribute("role", "search");
    formulario.setAttribute("aria-label", "Buscar en el sitio");
    const etiqueta = nodo("label", "solo-lector", "Buscar en el sitio");
    etiqueta.htmlFor = "buscador-sitio-campo";
    const campo = nodo("input", "buscador-campo");
    Object.assign(campo, { type: "search", id: "buscador-sitio-campo", placeholder: "Buscar banda, tocata, local…", autocomplete: "off", spellcheck: false });
    campo.setAttribute("role", "combobox");
    campo.setAttribute("aria-autocomplete", "list");
    campo.setAttribute("aria-expanded", "false");
    campo.setAttribute("aria-controls", "buscador-sitio-lista");
    const lupa = nodo("span", "buscador-lupa");
    lupa.setAttribute("aria-hidden", "true");
    const lista = nodo("ul", "buscador-lista");
    lista.id = "buscador-sitio-lista";
    lista.setAttribute("role", "listbox");
    lista.setAttribute("aria-label", "Resultados");
    lista.hidden = true;
    formulario.append(etiqueta, lupa, campo, lista);
    const interior = nodo("div", "ancho franja-interior");
    menu.replaceWith(interior);
    interior.append(menu);
    cabecera.classList.add("con-buscador");

    // 11.4: el buscador vive en la barra de sistema (negra), al centro; en tablet, en una fila propia
    // de esa barra. Cuando el banner sale de la pantalla baja a la sub-barra, a la derecha de las
    // partes de la página (ver montarAnclas). En celular sigue en la barra de sistema, tras la lupa.
    const tablet = matchMedia(TABLET), celular = matchMedia(CELULAR);
    let botonLupa = null;
    if (barraSistema) {
      botonLupa = nodo("button", "barra-sistema-lupa");
      botonLupa.type = "button";
      botonLupa.setAttribute("aria-label", "Buscar en el sitio");
      botonLupa.setAttribute("aria-controls", "buscador-sitio-campo");
      botonLupa.append(Object.assign(nodo("span", "buscador-lupa"), { ariaHidden: "true" }));
      barraSistema.querySelector(".barra-sistema-estado")?.append(botonLupa);
      botonLupa.addEventListener("click", () => {
        const abrir = formulario.hidden;
        formulario.hidden = !abrir;
        botonLupa.setAttribute("aria-expanded", String(abrir));
        if (abrir) campo.focus();
      });
    }
    let esperando = false;
    const ubicar = () => {
      // Mientras se escribe no se mueve (perdería el foco): se mueve un rato después de salir del campo,
      // para no cortar el clic en un resultado.
      if (document.activeElement === campo) {
        if (!esperando) {
          esperando = true;
          campo.addEventListener("blur", () => setTimeout(() => { esperando = false; ubicar(); }, 250), { once: true });
        }
        return;
      }
      const subbarra = !celular.matches && document.querySelector(".barra-anclas.visible .barra-anclas-interior");
      const filaSistema = barraSistema?.querySelector(".barra-sistema-interior");
      if (subbarra) { if (formulario.parentNode !== subbarra) subbarra.append(formulario); }
      else if (!barraSistema) { if (formulario.parentNode !== interior) interior.prepend(formulario); }
      else if (tablet.matches) { if (formulario.parentNode !== barraSistema) barraSistema.append(formulario); }
      else if (formulario.parentNode !== filaSistema) filaSistema.insertBefore(formulario, filaSistema.querySelector(".barra-sistema-estado"));
      const plegado = celular.matches && !campo.value;
      formulario.hidden = plegado;
      botonLupa?.setAttribute("aria-expanded", String(!plegado));
    };
    reubicarBuscador = ubicar;
    ubicar();
    tablet.addEventListener("change", ubicar);
    celular.addEventListener("change", ubicar);

    let opciones = [], activa = -1;
    const pintar = () => {
      lista.replaceChildren();
      opciones = resultados(campo.value);
      activa = -1;
      campo.removeAttribute("aria-activedescendant");
      if (!campo.value.trim() || plano(campo.value).length < 2) { cerrar(); return; }
      const avisos = (window.BM_LOGROS?.buscador?.(campo.value) || []).filter(e => !e.accion);
      avisos.forEach(e => {
        const item = nodo("li", "buscador-vacio");
        item.setAttribute("role", "presentation");
        item.append(nodo("strong", "", e.titulo));
        lista.append(item);
      });
      if (/^bm#/i.test(campo.value.trim())) {
        const codigo = nodo("li", "buscador-vacio");
        codigo.setAttribute("role", "presentation");
        codigo.append(nodo("strong", "", "Frecuencia impresa. "), "Aprieta Enter para sintonizarla.");
        lista.append(codigo);
      } else if (!opciones.length && !avisos.length) {
        const vacio = nodo("li", "buscador-vacio");
        vacio.setAttribute("role", "presentation");
        vacio.append(nodo("strong", "", "Sin señal. "), "Prueba con una banda, una tocata, un disco, un estilo o un logro.");
        lista.append(vacio);
      }
      opciones.forEach((o, i) => {
        const item = nodo("li", "buscador-opcion");
        item.id = "buscador-opcion-" + i;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");
        const a = enlace("", o.href || "#");
        a.tabIndex = -1;
        // 13.8: ícono de escritorio según qué es (recursos del colectivo, assets/drive)
        const icono = o.accion && !o.nombre ? "sonrisa" : ICONOS_SECCION[o.seccion] || (o.ir ? "ejecutar" : "carpeta");
        a.append(Object.assign(nodo("span", "buscador-icono buscador-icono-" + icono), { ariaHidden: "true" }));
        if (o.accion) a.addEventListener("click", e => { e.preventDefault(); o.accion(); campo.value = ""; cerrar(); });
        if (o.accion && !o.nombre) a.append(nodo("span", "buscador-que", o.titulo), nodo("small", "buscador-pagina", o.detalle || ""));
        else if (o.ir) a.append(nodo("span", "buscador-que", "Ir a "), nodo("strong", "buscador-seccion", o.seccion));
        else if (o.nombre) a.append(nodo("span", "buscador-que", o.nombre), " en ", nodo("strong", "buscador-seccion", o.seccion));
        else a.append(nodo("span", "buscador-que", "“" + o.que + "”"), " en ", nodo("strong", "buscador-seccion", o.seccion));
        if (o.nombre || !o.accion) a.append(nodo("small", "buscador-pagina", o.ruta));
        item.append(a);
        item.addEventListener("pointerdown", e => e.preventDefault());  // que el campo no pierda el foco antes del clic
        lista.append(item);
      });
      lista.hidden = false;
      campo.setAttribute("aria-expanded", "true");
    };
    const marcar = i => {
      const items = [...lista.querySelectorAll(".buscador-opcion")];
      if (!items.length) return;
      activa = (i + items.length) % items.length;
      items.forEach((it, n) => it.setAttribute("aria-selected", String(n === activa)));
      campo.setAttribute("aria-activedescendant", items[activa].id);
      items[activa].scrollIntoView({ block: "nearest" });
    };
    function cerrar() { lista.hidden = true; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); }
    campo.addEventListener("focus", () => { cargarIndice().then(() => { if (campo.value) pintar(); }); });
    campo.addEventListener("input", () => { cargarIndice().then(pintar); });
    campo.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { e.preventDefault(); if (lista.hidden) pintar(); marcar(activa + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); marcar(activa - 1); }
      else if (e.key === "Escape" && !lista.hidden) { e.preventDefault(); cerrar(); }
    });
    campo.addEventListener("blur", () => setTimeout(cerrar, 120));
    // Enter: con una opción marcada va a esa; si hay un solo resultado, va directo a él;
    // si hay varios, va al primero. Un código «BM#…» se sintoniza.
    formulario.addEventListener("submit", async e => {
      e.preventDefault();
      if (/^bm#/i.test(campo.value.trim())) {
        if (!(await sintonizarFrecuencia(campo.value))) {
          lista.replaceChildren(Object.assign(nodo("li", "buscador-vacio"), { role: "presentation" }));
          lista.firstChild.append(Object.assign(nodo("span", "buscador-icono-vacio"), { ariaHidden: "true" }), nodo("strong", "", "Estática. "), "Esa frecuencia no transmite nada.");
          lista.hidden = false;
        }
        return;
      }
      await cargarIndice();
      opciones = resultados(campo.value);
      const elegida = opciones[activa >= 0 ? activa : 0];
      if (elegida?.accion) { elegida.accion(); campo.value = ""; cerrar(); }
      else if (elegida) location.href = elegida.href;
    });
  }
  montarBuscador();

  // ------------------------------------------------------------------
  // 3. Barra de anclas (7.4): cuando el banner sale de la pantalla aparece una barra
  // con un botón por cada subtítulo de la página. Marca la parte que se está viendo.
  // En celular usa nombres cortos y queda bajo la barra de sistema.
  // 11.4: en computador y tablet la sub-barra lleva además el buscador, a la derecha. Las páginas sin
  // banner (fichas, 404) la muestran cuando sale la barra de sistema, aunque sea solo con el buscador.
  // ------------------------------------------------------------------
  const CORTOS = {
    "QUÉ $%&! ES BASURA MODERNA": "QUÉ ES", "NUESTROS COLEGAS": "COLEGAS", "CONTÁCTANOS": "CONTACTO", "PERFIL BASURA": "PERFIL", "MAPA DEL CIRCUITO": "MAPA",
    "ARCHIVO DE TOCATAS": "ARCHIVO", "PUBLICACIONES": "PUBLICADO", "HABLA BASURA": "HABLA", "TIPOGRAFÍAS": "TIPOS",
    "HAZ TU FANZINE": "FANZINE", "66.6 EN VIVO": "EN VIVO", "FRECUENCIA MODULADA": "FM", "LA CABINA": "CABINA", "ROTACIÓN SEMANAL": "ROTACIÓN", "VIDEOTECA": "VIDEOS"
  };
  function montarAnclas() {
    const cabecera = document.querySelector(".franja-localidades.con-buscador");
    const banner = document.querySelector(".portada, .cab-seccion");
    const vigia = banner || barraSistema;
    if (!cabecera || !vigia || !("IntersectionObserver" in window)) return;
    const destinos = [...document.querySelectorAll("main .seccion .caja-titulo")].map(h2 => {
      const seccion = h2.closest(".seccion");
      if (!seccion || seccion.hidden) return null;
      const id = seccion.id || h2.id;
      if (!id) return null;
      const nombre = (h2.dataset.ancla || h2.querySelector(".solo-lector")?.textContent || h2.textContent).trim();  // 16.0: data-ancla, si el título es largo
      return { id, nombre, seccion };
    }).filter(Boolean);
    const conAnclas = destinos.length >= 2;
    const barra = nodo("nav", "barra-anclas");
    barra.setAttribute("aria-label", conAnclas ? "Partes de esta página" : "Buscar");
    barra.classList.toggle("sin-anclas", !conAnclas);
    const interior = nodo("div", "ancho barra-anclas-interior");
    const lista = nodo("div", "barra-anclas-botones");
    const enlaces = destinos.map(d => {
      const a = enlace("", "#" + d.id);
      const corto = CORTOS[d.nombre.toUpperCase()] || d.nombre;
      // 10.1: el nombre corto ya no va con aria-hidden. Cada nombre se esconde con display: none donde no
      // corresponde, así el lector oye el que se ve (antes, en celular, el enlace se quedaba sin nombre).
      a.append(nodo("span", "ancla-larga", d.nombre), nodo("span", "ancla-corta", corto));
      lista.append(a);
      return a;
    });
    if (conAnclas) interior.append(nodo("span", "barra-anclas-rotulo", "Ir a:"), lista);
    barra.append(interior);
    cabecera.append(barra);
    barra.inert = true;
    // En celular el menú vive abajo: la barra se monta bajo la barra de sistema, en el body.
    // 16.0: en el inicio, en computador y tablet va fija bajo el banner (.lugar-anclas) y se pega bajo la
    // barra roja al bajar; el buscador pasa a ella cuando la barra negra sale de la pantalla.
    const celular = matchMedia(CELULAR);
    const lugar = document.querySelector(".lugar-anclas");
    const ubicar = () => {
      const fija = !!lugar && !celular.matches;
      barra.classList.toggle("fija", fija);
      if (fija) barra.inert = false;
      if (celular.matches) document.body.append(barra); else if (lugar) lugar.after(barra); else cabecera.append(barra);
    };
    ubicar();
    celular.addEventListener("change", ubicar);
    new ResizeObserver(() => raiz.style.setProperty("--alto-menu", cabecera.offsetHeight + "px")).observe(cabecera);
    // Con banner, la sub-barra sale cuando el banner pasa bajo la barra roja ya pegada arriba
    new IntersectionObserver(([e]) => {
      const mostrar = !e.isIntersecting && !raiz.matches(".en-paint, .en-programa");  // 17.1: la Editorial-Paint no scrollea
      cabecera.classList.toggle("con-anclas", mostrar);
      barra.classList.toggle("visible", mostrar);
      raiz.classList.toggle("anclas-visibles", mostrar && conAnclas);
      barra.inert = !mostrar && !barra.classList.contains("fija");
      reubicarBuscador();
    }, { rootMargin: banner && !lugar ? "-52px 0px 0px 0px" : "-1px 0px 0px 0px" }).observe(lugar && barraSistema && !celular.matches ? barraSistema : vigia);
    if (!conAnclas) return;
    const visibles = new Map();
    const observador = new IntersectionObserver(entradas => {
      entradas.forEach(e => visibles.set(e.target, e.isIntersecting));
      const actual = destinos.find(d => visibles.get(d.seccion));
      enlaces.forEach((a, i) => {
        const es = actual && destinos[i] === actual;
        const antes = a.classList.contains("aqui");
        a.classList.toggle("aqui", !!es);
        if (es) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
        // En celular, el botón de la sección actual se asoma si la fila no cabe entera (10.1)
        if (es && !antes && celular.matches && lista.scrollWidth > lista.clientWidth) {
          lista.scrollTo({ left: a.offsetLeft - (lista.clientWidth - a.offsetWidth) / 2, behavior: movimientoReducido.matches ? "auto" : "smooth" });
        }
      });
    }, { rootMargin: "-140px 0px -55% 0px" });
    destinos.forEach(d => observador.observe(d.seccion));

    // 10.1, celular: si los botones no caben, el borde derecho se desvanece para mostrar que la fila se
    // desliza; y la barra se esconde al bajar y vuelve al subir, para dejar más pantalla al contenido.
    const medirFila = () => {
      const desborda = lista.scrollWidth > lista.clientWidth + 2;
      lista.classList.toggle("desborda", desborda);
      lista.classList.toggle("al-final", !desborda || lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 2);
    };
    lista.addEventListener("scroll", medirFila, { passive: true });
    addEventListener("resize", medirFila);
    celular.addEventListener("change", medirFila);
    document.fonts?.ready.then(medirFila);
    medirFila();
    let ultimaY = scrollY, pendiente = false;
    addEventListener("scroll", () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        const y = scrollY, delta = y - ultimaY;
        if (Math.abs(delta) < 8) return;
        ultimaY = y;
        barra.classList.toggle("escondida", celular.matches && delta > 0 && y > 200);
      });
    }, { passive: true });
    barra.addEventListener("focusin", () => barra.classList.remove("escondida"));
  }
  montarAnclas();

  // ------------------------------------------------------------------
  // 4. Ventanas (7.3): solo el botón de minimizar, porque es lo único que hacen.
  // Minimizada, la ventana queda en su barra de título; el mismo botón la restaura.
  // El nombre que oye el lector es el de la sección, sin guiones bajos ni extensión.
  // ------------------------------------------------------------------
  const nombreLegible = archivo => archivo.replace(/\.[A-Z0-9]{2,4}$/i, "").replace(/[_-]+/g, " ").toLowerCase().replace(/^./, c => c.toUpperCase());
  let numeroVentana = 0;
  document.querySelectorAll(".ventana").forEach(ventana => {
    const barra = ventana.querySelector(":scope > .ventana-barra");
    const cuerpo = ventana.querySelector(":scope > .ventana-cuerpo");
    if (!barra || !cuerpo || barra.querySelector(".ventana-minimizar") || ventana.classList.contains("ventana-fija")) return;  // 13.7: las fijas no se minimizan
    barra.querySelectorAll("i").forEach(i => i.remove());
    cuerpo.id = cuerpo.id || "ventana-cuerpo-" + (++numeroVentana);
    const nombre = "ventana " + nombreLegible(barra.textContent.trim());
    const boton = nodo("button", "ventana-minimizar");
    boton.type = "button";
    boton.setAttribute("aria-controls", cuerpo.id);
    const poner = minimizada => {
      ventana.classList.toggle("minimizada", minimizada);
      cuerpo.hidden = minimizada;
      boton.setAttribute("aria-expanded", String(!minimizada));
      boton.setAttribute("aria-label", (minimizada ? "Restaurar " : "Minimizar ") + nombre);
      boton.title = minimizada ? "Restaurar" : "Minimizar";
    };
    boton.addEventListener("click", () => poner(!ventana.classList.contains("minimizada")));
    poner(false);
    barra.append(boton);
  });

  // ------------------------------------------------------------------
  // 5. Pantalla de arranque «BM//OS»: cada vez que se recarga la página o se entra
  // al sitio desde fuera (no al pasar de una página a otra del sitio), y nunca con
  // el movimiento apagado. Se salta con un clic, un toque o cualquier tecla.
  // El HTML marca la clase «arrancando» antes de pintar para que no haya parpadeo.
  // ------------------------------------------------------------------
  function arrancar() {
    if (!raiz.classList.contains("arrancando")) return;
    const capa = nodo("div", "arranque");
    capa.setAttribute("aria-hidden", "true");
    const ventana = nodo("div", "arranque-ventana");
    const titulo = nodo("div", "arranque-titulo");
    titulo.append(nodo("span", "", "BM//OS"));
    const cuerpo = nodo("div", "arranque-cuerpo");
    const rata = nodo("img", "arranque-rata");
    Object.assign(rata, { src: "assets/marcas/bm-inicial-chica.webp", alt: "", width: 96, height: 96 });
    const textos = nodo("div", "arranque-textos");
    const estado = nodo("p", "arranque-estado", "Iniciando…");
    // Barra de progreso en bloques, como en los sistemas de los 90
    const barra = nodo("div", "arranque-barra");
    const BLOQUES = 22;
    for (let i = 0; i < BLOQUES; i++) barra.append(nodo("i"));
    const version = raiz.dataset.version || "";
    textos.append(nodo("p", "arranque-nombre", "Basura Moderna"), nodo("p", "arranque-version", "BM//OS versión " + version + " · Región de Valparaíso"), estado, barra);
    cuerpo.append(rata, textos);
    ventana.append(titulo, cuerpo);
    capa.append(ventana, nodo("p", "arranque-saltar", tactil ? "Toca para saltar" : "Clic o cualquier tecla para saltar"));
    document.body.append(capa);
    raiz.classList.remove("arrancando");

    const pasos = [
      [0, "Iniciando…"],
      [450, "Comprobando MEMORY CARD (BM1)…"],
      [950, () => "Cargando logros: " + String(window.BM_LOGROS?.hechos() ?? 0).padStart(2, "0") + " / " + (window.BM_LOGROS?.total || 60)],
      [1450, "Sintonizando 66.6 FM…"],
      [1950, "Listo."]
    ];
    const esperas = pasos.map(([ms, texto]) => setTimeout(() => { estado.textContent = typeof texto === "function" ? texto() : texto; }, ms));
    // Los bloques se encienden de a uno, a saltos, con alguna pausa como si el disco pensara
    let t = 60;
    [...barra.children].forEach((bloque, i) => {
      t += 70 + (i === 5 || i === 13 ? 260 : 0) + (i % 4 === 0 ? 40 : 0);
      esperas.push(setTimeout(() => bloque.classList.add("lleno"), t));
    });
    let cerrado = false;
    const cerrar = e => {
      if (cerrado) return;
      cerrado = true;
      // IMPACIENTE: la persona se saltó la pantalla (clic, toque o tecla), no esperó a que terminara.
      if (e) setTimeout(() => document.dispatchEvent(new CustomEvent("bm:logro", { detail: { id: "impaciente" } })), 300);
      esperas.forEach(clearTimeout);
      removeEventListener("keydown", cerrar);
      capa.remove();  // corte seco, sin fundido
    };
    esperas.push(setTimeout(cerrar, Math.max(2500, t + 350)));
    capa.addEventListener("pointerdown", cerrar);
    addEventListener("keydown", cerrar);
  }
  arrancar();
})();
