// Ventanitas (13.7): ventanas emergentes de escritorio de los 2000, con humor de la casa, como las del
// video «meow mix» (capa webcore; ver js/webcore.js). Tres usos:
//   1. De vez en cuando, al azar, aparece una (13.9: la primera a los 20–40 s, después cada 1–2 minutos,
//      a lo más 6 por página, y se turnan un chiste y un aviso útil). Nunca encima de algo que se pueda
//      tocar ni de texto: busca un hueco vacío de la página, y si no hay, espera a la próxima. Todas se
//      cierran (✕, su botón o Esc) y se arrastran por la barra, como en Poolsuite.
//   2. Algunos huevos de pascua (logros secretos y raros) abren además su propia ventanita.
//   3. Pantallas de puntaje como las de los juegos de ritmo, con números reales (window.pantallaPuntaje,
//      también la usan los juegos).
// Respetan el sonido apagado (sonidoEfecto ya lo hace) y, con «Movimiento: no», aparecen sin animación.
(() => {
  const capa = document.body;
  const azar = n => Math.floor(Math.random() * n);
  const abiertas = [];
  const D = "assets/drive/", T = "assets/drive/terceros/";

  // Un hueco donde no tape nada: se prueban posiciones al azar y en cada una se miran 20 puntos; los 20
  // tienen que caer en el fondo de la página (el cuerpo, una sección, el banner, las cintas de los títulos):
  // nunca sobre algo que se toque, un texto, una imagen o una ventana. Lo decorativo sin clics no cuenta.
  const LIBRE = "html, body, main, section, .seccion, .ancho, .titular, .cinta-titulo, .portada, .cab-seccion, .interior-cab, footer.pie";
  function libre(x, y, ancho, alto) {
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 3; b++) {
      const e = document.elementFromPoint(x + (ancho - 2) * a / 4 + 1, y + (alto - 2) * b / 3 + 1);
      if (!e || !e.matches(LIBRE)) return false;
    }
    return true;
  }
  function hueco(ancho, alto) {
    const arriba = 56, abajo = innerWidth < 761 ? 96 : 16;
    if (innerWidth < ancho + 16 || innerHeight < alto + arriba + abajo) return null;
    for (let intento = 0; intento < 50; intento++) {
      const x = 8 + Math.random() * (innerWidth - ancho - 16), y = arriba + Math.random() * (innerHeight - alto - arriba - abajo);
      if (libre(x, y, ancho, alto)) return { x: x + scrollX, y: y + scrollY };
    }
    return null;
  }

  // La ventanita: barra de título con ✕, un ícono, el texto y sus botones. «acciones» = [[texto, al hacer
  // clic (devuelve true para dejarla abierta)]]. Va en coordenadas de la página: si se hace scroll, se
  // queda sobre el hueco que encontró, sin pasar a tapar otra cosa.
  // «imagen» = [ruta, texto alternativo, ancho, alto]: con su tamaño escrito, el hueco se mide bien antes
  // de que la imagen cargue. Las imágenes vienen de la carpeta de recursos del colectivo (assets/drive).
  // Con «donde» va en ese lugar; si además «comprobar», solo si ahí no tapa nada.
  function ventanita({ titulo, texto, icono = "info", imagen = null, acciones = [["OK"]], sonido = "error", donde = null, comprobar = false, clase = "" }) {
    const caja = nodo("div", "ventanita " + clase);
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", titulo);
    const barra = nodo("div", "ventanita-barra");
    const cerrar = nodo("button", "ventanita-cerrar", "✕");
    cerrar.type = "button";
    cerrar.setAttribute("aria-label", "Cerrar «" + titulo + "»");
    barra.append(nodo("span", "", titulo), cerrar);
    const cuerpo = nodo("div", "ventanita-cuerpo");
    const ico = nodo("span", "ventanita-icono ventanita-icono-" + icono);
    ico.setAttribute("aria-hidden", "true");
    const dice = nodo("p", "ventanita-texto");
    dice.textContent = texto;
    const contenido = nodo("div", "ventanita-contenido");
    contenido.append(dice);
    const foto = document.createElement("img");
    foto.className = "ventanita-imagen";
    foto.decoding = "async";
    // Cambia (o pone) la imagen; las acciones también la usan
    const ponerImagen = ([ruta, alt, ancho, alto]) => Object.assign(foto, { src: ruta, alt, width: ancho, height: alto });
    // Con imagen, va a la izquierda en lugar del ícono: así la ventanita queda baja y encuentra hueco
    if (imagen) { ponerImagen(imagen); caja.classList.add("con-imagen"); }
    cuerpo.append(imagen ? foto : ico, contenido);
    const botones = nodo("div", "ventanita-botones");
    const quitar = () => { caja.remove(); abiertas.splice(abiertas.indexOf(caja), 1); contarHecho("cerradas"); };
    // Cada acción: [rótulo, al hacer clic, clase del botón (opcional)]
    acciones.forEach(([rotulo, alHacer, claseBoton = ""]) => {
      const b = nodo("button", "ventanita-boton " + claseBoton, rotulo);
      b.type = "button";
      b.addEventListener("click", () => { if (!(alHacer && alHacer({ caja, dice, botones, quitar, ponerImagen, b }))) quitar(); });
      botones.append(b);
    });
    cerrar.addEventListener("click", quitar);
    caja.append(barra, cuerpo, botones);
    caja.style.visibility = "hidden";
    capa.append(caja);
    const lugar = donde ? (comprobar && !libre(donde.x - scrollX, donde.y - scrollY, caja.offsetWidth, caja.offsetHeight) ? null : donde) : hueco(caja.offsetWidth, caja.offsetHeight);
    if (!lugar) { caja.remove(); return null; }
    Object.assign(caja.style, { left: lugar.x + "px", top: lugar.y + "px", visibility: "" });
    arrastrable(caja, barra, () => contarHecho("arrastres"));  // js/comun.js
    abiertas.push(caja);
    window.sonidoEfecto?.(sonido, { volumen: .3 });
    return caja;
  }
  // Esc cierra la última, salvo que haya otro diálogo abierto (ese se cierra primero)
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || !abiertas.length || document.querySelector("dialog[open]")) return;
    abiertas.pop().remove();
    contarHecho("cerradas");
  });

  // ---- 1. Las del azar ----
  // Chistes de la casa; algunas usan datos reales (la próxima tocata, un artista del archivo).
  const CHISTES = [
    () => ({ titulo: "Verificación", icono: "rata", texto: "Antes de seguir, confirma que no eres un ratón.", acciones: [["No soy un ratón", ({ dice, botones }) => { dice.textContent = "Verificando… Verificación fallida: sí eres un ratón. Pasa igual, estás en tu casa."; botones.replaceChildren(boton("Chillar de alegría")); return true; }]] }),
    () => ({ titulo: "oye", icono: "pregunta", texto: "no nada", acciones: [["ok"]] }),
    () => ({ titulo: "basura.exe", icono: "error", texto: "basura.exe dejó de funcionar. ¿Qué quieres hacer?", acciones: [["Esperar"], ["Esperar con más fuerza"]] }),
    () => ({ titulo: "Advertencia", icono: "alerta", texto: "¿Seguro que quieres seguir scrolleando?", acciones: [["Sí"], ["Sí, pero con culpa"]] }),
    () => ({ titulo: "Actualización disponible", icono: "info", sonido: "conexion", texto: "Basura Moderna 2.0 está lista para instalarse. (Es la misma basura.)", acciones: [["Ignorar"], ["Ignorar más tarde"]] }),
    () => ({ titulo: "Memory card", icono: "info", sonido: "blip", texto: "Tu memory card está casi llena de buenos recuerdos.", acciones: [["Liberar espacio", ({ dice }) => { dice.textContent = "No se puede. Son buenos recuerdos."; return true; }], ["OK"]] }),
    () => ({ titulo: "Alerta de centralismo", icono: "alerta", texto: "Esta página se hace en la V Región. Santiago no es Chile.", acciones: [["Entendido, compadre"]] }),
    () => ({ titulo: "Contador de visitas", icono: "info", sonido: "blip", texto: "¡Felicidades! Eres lx visitante número… no sabemos: este sitio no cuenta visitas.", acciones: [["Reclamar premio", ({ dice }) => { dice.textContent = "El premio es la autogestión."; return true; }]] }),
    () => ({ titulo: "Error 666", icono: "dientes", texto: "Demasiada buena onda detectada en este equipo.", acciones: [["Reintentar"], ["Bajar la onda"]] }),
    () => ({ titulo: "Complemento requerido", icono: "pregunta", sonido: "conexion", texto: "Para ver esta página necesitas el plugin Flash Basura 6.0.", acciones: [["Instalar", ({ dice }) => { dice.textContent = "Flash murió en 2020. Descanse en paz."; return true; }], ["Cancelar"]] }),
    () => ({ titulo: "Recordatorio", icono: "info", sonido: "blip", texto: "Toma agüita.", acciones: [["Ya tomé"], ["Voy"]] }),
    () => ({ titulo: "Ventana", icono: "info", texto: "Esta ventana no hace nada.", acciones: [["OK"], ["OK pero con mayúscula"]] }),
    () => ({ titulo: "Mensaje nuevo", icono: "correo", sonido: "blip", texto: "De: tu yo de 2007. «¿Sigues escuchando a esas bandas?»", acciones: [["Sí"], ["Más que nunca"]] }),
    () => ({ titulo: "Archivo encontrado", icono: "carpeta", texto: "tocata_perdida_2023.avi (0 KB)", acciones: [["Abrir", ({ dice }) => { dice.textContent = "Está vacío. Como la billetera después de la tocata."; return true; }], ["Dejarlo ahí"]] }),
    () => ({ titulo: "Cuestionario", icono: "pregunta", texto: "¿Hiciste la cama hoy?", acciones: [["No"], ["Tampoco"]] }),
    () => ({ titulo: "Antivirus", icono: "biopeligro", texto: "Se encontraron 3 amenazas: el centralismo, el fascismo y la entrada a $15.000.", acciones: [["Eliminar todo"]] }),
    // Con imágenes de la carpeta del colectivo
    () => ({ titulo: "WARNING", icono: "error", texto: "fissh", imagen: [D + "pez.webp", "Un pez verde azulado.", 180, 85],
      acciones: [["ok"], ["ok"], ["dont", ({ dice }) => { dice.textContent = "demasiado tarde. el pez ya está en tu computador."; pedirLogro("secreto16"); return true; }]] }),
    () => {
      // Cinco caritas al azar de las 13 del recorte; cualquiera es la correcta
      const caras = barajar([...Array(13).keys()]).slice(0, 5);
      return { titulo: "Elige un avatar", icono: "avatar", texto: "Haz clic en el avatar que te represente:",
        acciones: caras.map(n => ["Carita " + (n + 1), ({ dice, botones }) => {
          dice.textContent = "Elegiste la carita número " + (n + 1) + ". Te representa perfectamente.";
          pedirLogro("esteyo");
          botones.replaceChildren(boton("OK"));
          return true;
        }, "boton-avatar avatar-" + n]) };
    },
    () => ({ titulo: "Test de visión", icono: "pregunta", texto: "¿Cuántos dedos ves?", imagen: [D + "mano-2.webp", "Una mano con un dedo arriba y un 2 en la palma.", 87, 120],
      acciones: ["1", "2"].map(n => [n, ({ dice, botones, ponerImagen }) => {
        dice.textContent = "Correcto. Las dos respuestas son correctas.";
        ponerImagen([D + "mano-1.webp", "Una mano con un dedo arriba y un 1 en la palma.", 87, 120]);
        botones.replaceChildren(boton("Pasar a la siguiente pregunta"));
        return true;
      }]) }),
    () => ({ titulo: "hipnosis.exe", icono: "espiral", texto: "Mira fijo la carita. Vas a sentir unas ganas incontrolables de ir a la próxima tocata.", acciones: [["Despertar"], ["Seguir mirando"]] }),
    () => ({ titulo: "Messenger", icono: "msn", sonido: "conexion", texto: "Noctan_666 acaba de iniciar sesión.",
      acciones: [["Enviar zumbido", ({ caja, dice }) => {
        dice.textContent = "Zumbido enviado. Noctan_666 aparece como «ausente».";
        pedirLogro("secreto17");
        if (!movimientoReducido.matches) { caja.classList.remove("zumbido"); void caja.offsetWidth; caja.classList.add("zumbido"); }
        window.sonidoEfecto?.("tartamudeo", { volumen: .25, largo: .4 });
        return true;
      }], ["Cerrar"]] }),
    () => ({ titulo: "caritas.exe", icono: "sonrisa", texto: "Se escaparon las caritas del Messenger. Estamos trabajando para atraparlas.",
      imagen: [D + "caritas.webp", "Caritas amarillas flotando.", 100, 100], acciones: [["Ayudar"], ["Dejarlas libres"]] }),
    () => ({ titulo: "Pregunta", icono: "gato", texto: "¿Te aburriste de la página?",
      // La respuesta sale en otra ventanita, con su propio hueco: crecer aquí podría tapar algo
      acciones: [["Sí", () => { setTimeout(() => ventanita({ titulo: "Pregunta", icono: "gato", texto: "no digas eso", acciones: [["Perdón"]],
        imagen: [D + "gato-llorar.webp", "Un gatito a punto de llorar, con el texto «No digas eso, me vas a hacer llorar».", 160, 142] })); }], ["No"]] }),
    () => ({ titulo: "Fondo de escritorio", icono: "pregunta", texto: "¿Quieres usar esta imagen como fondo de escritorio?",
      imagen: [D + "gatos-espacio.webp", "Dos gatos abrazados flotando en el espacio.", 150, 137],
      acciones: [["Sí", ({ dice }) => { dice.textContent = "No podemos cambiar tu fondo. Pero imagínalo."; return true; }], ["Obvio"]] }),
    () => ({ titulo: "Señal desconocida", icono: "info", sonido: "conexion", texto: "Se recibió una transmisión desde el 66.6. Origen: desconocido.",
      imagen: [D + "cabeza-alien.webp", "Una cabeza verde de alien con una pantalla azul en la frente.", 70, 80],
      acciones: [["Sintonizar", () => { location.href = "radio#en-vivo"; }], ["Ignorar"]] }),
    // «neofetch» del colectivo: la ficha del sistema, con datos reales del archivo
    async () => {
      const { tocatas = [], artistas = [], sitio = {} } = await window.datosListos;
      const estilo = { aero: "Frutiger", mate: "Consola", w2k: "Ventanas", calico: "Calico", acido: "Reactor" }[document.documentElement.dataset.paleta] || "Noctan";
      return { titulo: "visitante@basuramoderna: ~", icono: "info", sonido: "blip", clase: "ventanita-terminal",
        texto: "$ neofetch\nOS: BasuraModerna " + (sitio.version || "") + "\nKernel: autogestión\nUptime: desde 2022\nTocatas: " + tocatas.length + "\nArtistas: " + artistas.length + "\nShell: punkbash\nTema: " + estilo + "\nMemoria: 66,6 % llena de ruido",
        acciones: [["exit"]] };
    },
    // 13.9: memes, personajes y ventanas viejas de la carpeta del colectivo (lo de terceros, en assets/drive/terceros)
    () => ({ titulo: "¡¡FELICIDADES!!", icono: "alerta", sonido: "conexion", texto: "Eres el visitante número 1.000.000. Haz clic para reclamar tu premio.",
      acciones: [["Reclamar premio", ({ b }) => { pedirLogro("secreto15"); const r = b.getBoundingClientRect(); explotar(r.left + r.width / 2, r.top); setTimeout(() => ventanita({ titulo: "Premio", icono: "sonrisa", texto: "problem?", acciones: [["Me la gané"]],
        imagen: [T + "trollface.webp", "La cara del troll, sonriendo.", 150, 122] })); }], ["No, gracias"]] }),
    () => ({ titulo: "plan.exe", icono: "sonrisa", texto: "Todo salió según lo planeado.", imagen: [T + "epic-face.webp", "La cara épica, mirando hacia arriba con la boca abierta.", 110, 110], acciones: [["ÉPICO"]] }),
    () => ({ titulo: "Error de cartucho", icono: "error", texto: "Este sitio no fue hecho para Sega Genesis.", imagen: [T + "tails.webp", "Tails, en blanco y negro sobre fondo rojo, apuntando con una pistola.", 140, 133],
      acciones: [["Soplar el cartucho", ({ dice }) => { dice.textContent = "Funcionó. Siempre funciona."; pedirLogro("secreto18"); return true; }], ["Apagar"]] }),
    () => ({ titulo: "Mensaje nuevo", icono: "correo", texto: "Te mandaron un meme.", imagen: [T + "meme-goofy.webp", "Un meme pixelado con texto borroso y una carita riéndose.", 150, 150], acciones: [["jaja"], ["no entendí"]] }),
    () => ({ titulo: "reactor.exe", icono: "alerta", texto: "Nivel de radiación: uwu.", imagen: [D + "cara-uwu.webp", "Una cara borrosa con ojos cerrados y boca de gato, sobre una explosión.", 140, 134], acciones: [["Evacuar"], [":3"]] }),
    () => ({ titulo: "Traductor", icono: "pregunta", texto: "No se pudo traducir esta página. Se muestra el original:", imagen: [D + "texto-chino.webp", "Letras chinas azules con brillo.", 120, 120], acciones: [["Entendido"]] }),
    () => ({ titulo: "PlantStudio", icono: "info", texto: "Tu planta lleva 36 días sin agua.", imagen: [D + "plantstudio.webp", "Ventana vieja de PlantStudio con una biblioteca de flores silvestres.", 180, 153],
      acciones: [["Regar", ({ dice }) => { dice.textContent = "Ya era tarde. Pero la intención cuenta."; return true; }], ["Dejarla"]] }),
    () => ({ titulo: "Windows Media Player", icono: "error", texto: "No se puede reproducir basura.wma: falta el códec de la bestia.", imagen: [T + "wmp.webp", "Ventana vieja de Windows Media Player, con la pantalla en negro.", 150, 159],
      acciones: [["Buscar en línea", () => { location.href = "radio#en-vivo"; }], ["Cerrar"]] }),
    () => ({ titulo: "Reproductor", icono: "info", texto: "Se instaló un reproductor nuevo. Nadie sabe para qué son los botones.", imagen: [D + "reproductor-blob.webp", "Una piel de reproductor verde con forma de mancha.", 170, 132], acciones: [["Yo tampoco"]] }),
    () => ({ titulo: "Saving (55%)", icono: "documentos", texto: "Guardando tu memory card… 55%", clase: "ventanita-progreso",
      acciones: [["Cancel", ({ dice }) => { dice.textContent = "No se puede cancelar. Sigue en 55%. Para siempre."; return true; }]] }),
    () => ({ titulo: "SYSTEM ERROR", icono: "alerta", texto: "ERROR_NOT_ENOUGH_BASURA. Agrega más basura e intenta otra vez.", acciones: [["OK"]] }),
    () => ({ titulo: "iTunes", icono: "itunes", sonido: "blip", texto: "iTunes quiere sincronizar tu biblioteca con Warén FM.",
      acciones: [["Sincronizar", ({ dice }) => { dice.textContent = "Sincronizado: 0 canciones compradas, 666 escuchadas a lo pirata."; return true; }], ["No"]] }),
    // 14.2: las que saben que son una ventanita (al final de la lista: la planilla las conoce por su puesto)
    () => ({ titulo: "Ventana emergente", icono: "alerta", texto: "Aparecí justo cuando ibas a leer algo, ¿cierto? Es mi talento.", acciones: [["Es un don"]] }),
    () => ({ titulo: "Estadística", icono: "info", sonido: "blip", texto: "El 87 % de la gente cierra esta ventana sin leerla. Tú la estás leyendo. Te queremos.", acciones: [["Ahora la cierro"]] }),
    () => ({ titulo: "Diagnóstico", icono: "info", sonido: "blip", texto: "Llevas " + Math.max(1, Math.round(performance.now() / 60000)) + " minuto(s) en esta página. Es lo que dura un disco entero de grindcore.", acciones: [["Uno más"]] }),
    () => ({ titulo: "Spoiler", icono: "pregunta", texto: "Esta ventana se va a cerrar cuando aprietes el botón. Perdón por el spoiler.", acciones: [["Lo sabía"]] }),
    () => ({ titulo: "Página web", icono: "sonrisa", sonido: "blip", texto: "Hola, soy la página. Gracias por pasar. A veces me siento sola entre tantas pestañas.", acciones: [["Abrazo"], ["Yo también"]] })
  ];
  // Avisos útiles (13.9), que se turnan con los chistes: lo que se puede hacer en el sitio, con enlaces reales
  const UTILES = [
    async () => {
      const { cartelera = [] } = await window.datosListos;
      const hoy = hoyEnChile();
      const proxima = cartelera.filter(t => t.fecha >= hoy && !t.simulada).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
      if (!proxima) return null;
      return { titulo: "Recordatorio", icono: "info", sonido: "blip", texto: "¿Seguro que no vas a ir a «" + proxima.titulo + "», el " + fechaCL(proxima.fecha, { day: "numeric", month: "long" }) + "?",
        acciones: [["Ver la tocata", () => { location.href = fichaURL(proxima.id); }], ["Lo pienso"]] };
    },
    async () => {
      const { artistas = [] } = await window.datosListos;
      const id = sacarDelMazo("ventanita-artista", artistas.map(a => a.id), "");
      const artista = artistas.find(a => a.id === id);
      if (!artista) return null;
      return { titulo: "Sugerencia", icono: "info", sonido: "blip", texto: "¿Ya conoces a " + artista.nombre + "? Está en el archivo.", acciones: [["Ver su ficha", () => { location.href = fichaArtistaURL(artista.id); }], ["Después"]] };
    },
    () => ({ titulo: "Consejo", icono: "buscar", sonido: "blip", texto: "El buscador de arriba encuentra bandas, tocatas, locales y códigos como BMT069.",
      acciones: [["Probar", () => { document.querySelector(".buscador-campo")?.focus(); }], ["OK"]] }),
    () => ({ titulo: "Consejo", icono: "configuracion", sonido: "blip", texto: "Con BM//OS, arriba a la izquierda, cambias los colores y el mouse del sitio.",
      acciones: [["Abrir BM//OS", () => { document.querySelector(".barra-sistema-os")?.click(); }], ["OK"]] }),
    () => ({ titulo: "Consejo", icono: "ayuda", sonido: "blip", texto: "Estas ventanas se mueven arrastrando la barra y se cierran con Esc.", acciones: [["Gracias"]] }),
    () => movimientoReducido.quieto ? null : ({ titulo: "Accesibilidad", icono: "ayuda", sonido: "blip", texto: "Si las animaciones te marean, apaga «Movimiento» en el banner o aquí mismo.",
      acciones: [["Apagar movimiento", () => { movimientoReducido.poner(true); }], ["Así está bien"]] }),
    () => window.BM_LOGROS && ({ titulo: "Memory card", icono: "documentos", sonido: "blip",
      texto: "Llevas " + window.BM_LOGROS.hechos() + " de " + window.BM_LOGROS.total + " logros. Viven solo en este navegador: guárdalos en un .sav desde la memory card.", acciones: [["OK"]] }),
    () => ({ titulo: "Radio", icono: "itunes", sonido: "conexion", texto: "Warén FM está al aire todo el día en el 66.6, sonando igual para todxs.",
      acciones: [["Sintonizar", () => { location.href = "radio#en-vivo"; }], ["Después"]] }),
    () => ({ titulo: "Haz tu fanzine", icono: "pintura", sonido: "blip", texto: "Arma un fanzine de 8 caras en una hoja, en el navegador, sin subir nada.",
      acciones: [["Hacer uno", () => { location.href = "editorial#haz-tu-fanzine"; }], ["Después"]] }),
    () => ({ titulo: "Registro", icono: "cd", sonido: "blip", texto: "¿Tienes fotos de una tocata? Mándalas y quedan en el archivo con tu crédito.",
      acciones: [["Mandar fotos", () => { location.href = "registro"; }], ["Después"]] }),
    () => ({ titulo: "Instagram", icono: "instagram", sonido: "blip", texto: "Las fechas nuevas salen primero en el Instagram del colectivo.",
      acciones: [["Abrir Instagram", () => { open("https://www.instagram.com/basuramoderna.cl/", "_blank", "noopener"); }], ["Después"]] }),
    () => ({ titulo: "YouTube", icono: "youtube", sonido: "blip", texto: "Los videos de las tocatas están en el canal de YouTube.",
      acciones: [["Abrir YouTube", () => { open("https://www.youtube.com/@basuramoderna", "_blank", "noopener"); }], ["Después"]] }),
    () => ({ titulo: "Artistas", icono: "msn", sonido: "blip", texto: "Todxs lxs artistas del archivo tienen su ficha en la página de Artistas.",
      acciones: [["Ver artistas", () => { location.href = "artistas/"; }], ["Después"]] })
  ];
  function boton(rotulo) {
    const b = nodo("button", "ventanita-boton", rotulo);
    b.type = "button";
    b.addEventListener("click", () => { const c = b.closest(".ventanita"); c.remove(); abiertas.splice(abiertas.indexOf(c), 1); contarHecho("cerradas"); });
    return b;
  }
  let mostradas = 0, ultimoScroll = 0;
  addEventListener("scroll", () => { ultimoScroll = performance.now(); }, { passive: true });
  async function alAzar() {
    if (mostradas >= 6) return;
    if (document.hidden || abiertas.length || document.querySelector("dialog[open], .visor-imagen, .nieve-zapping")) return programar(30000);
    if (performance.now() - ultimoScroll < 1500) return programar(4000);  // mientras se mueve la página, no: el hueco cambia
    if (document.activeElement?.matches("input, textarea, select")) return programar(20000);  // ni mientras alguien escribe
    const [lista, clave] = mostradas % 2 ? [UTILES, "ventanitas-utiles"] : [CHISTES, "ventanitas"];
    const id = sacarDelMazo(clave, lista.map((_, i) => String(i)), "");
    const datos = await lista[Number(id)]();
    // 14.1: título, texto y botones editables desde la planilla (pestaña «Textos», claves «chiste.N» y «util.N»).
    // shortcut: la clave es el puesto en la lista; si se reordena la lista, hay que reordenar la planilla.
    if (datos) {
      const k = (lista === UTILES ? "util." : "chiste.") + id;
      datos.titulo = texto(k + ".titulo", datos.titulo);
      datos.texto = texto(k + ".texto", datos.texto);
      datos.acciones = datos.acciones.map(([r, ...resto], i) => [texto(k + ".boton" + (i + 1), r), ...resto]);
    }
    // Los útiles: hacerle caso (su primer botón con acción) es CONSEJO DE ABUELA
    if (datos && lista === UTILES) datos.acciones = datos.acciones.map(([r, f, c]) => [r, f && ((...a) => { pedirLogro("util"); return f(...a); }), c]);
    if (datos && ventanita(datos)) { mostradas++; contarHecho(clave === "ventanitas" ? "chistes" : "utiles", id, lista.length); }
    else if (!datos && lista === UTILES) contarHecho("utiles", id, lista.length);  // un útil que no aplica (sin próxima tocata, movimiento ya apagado) cuenta como leído
    programar(60000 + Math.random() * 60000);
  }
  function programar(ms) { setTimeout(alAzar, ms); }
  programar(20000 + Math.random() * 20000);

  // ---- 1b. Reacciones (14.2): ventanitas que contestan a lo que hace la persona, como si la página la
  // estuviera mirando (no mira nada: todo pasa en este navegador y no se guarda). Cada una sale a lo más una
  // vez por página, con 25 s o más entre una y otra y 4 como máximo; nunca mientras se escribe, se juega o hay
  // otra ventana abierta, y nunca encima de algo que se pueda tocar (sin hueco, no sale). No dan logros.
  // Título, texto y botones se pueden cambiar en la planilla (claves «reaccion.<nombre>.titulo/texto/botonN»).
  const recorte = t => (t.length > 34 ? t.slice(0, 33) + "…" : t);
  const REACCIONES = {
    clics: () => ({ titulo: "Sensor de clics", icono: "rata", texto: "Clic, clic, clic, clic. El mouse tiene sentimientos, ¿sabías?", acciones: [["Perdón, mouse"]] }),
    nada: () => ({ titulo: "Aviso", icono: "pregunta", texto: "Hiciste clic cinco veces donde no hay nada. Lo revisamos: no hay nada.", acciones: [["Seguir buscando"], ["Confiar"]] }),
    seleccion: t => ({ titulo: "Portapapeles", icono: "documentos", sonido: "blip", texto: "Estás seleccionando «" + recorte(t) + "». ¿Nos vas a citar? Pon la fuente.", acciones: [["Lo prometo"]] }),
    mareo: () => ({ titulo: "Mareo", icono: "espiral", texto: "Llevas un rato subiendo y bajando. ¿Buscas algo o solo te gusta el viaje?", acciones: [["El viaje"], ["Busco algo"]] }),
    salida: () => ({ titulo: "¿Te vas?", icono: "gato", texto: "Vimos el mouse irse para arriba. Las ratas no se despiden: solo desaparecen.", acciones: [["Me quedo"], ["Igual me voy"]] }),
    vuelta: minutos => ({ titulo: "De vuelta", icono: "info", sonido: "blip", texto: "Te fuiste " + minutos + " minuto(s). ¿Había algo más importante que esta página? (No existe.)", acciones: [["Nada es más importante"]] }),
    tamano: () => ({ titulo: "Ventana", icono: "configuracion", texto: "Cambiaste el tamaño de la ventana. Todo se reacomodó. Con cariño, eso sí.", acciones: [["Gracias"]] }),
    duda: rotulo => ({ titulo: "Indecisión detectada", icono: "pregunta", texto: "Llevas rato encima de «" + recorte(rotulo) + "». Si lo aprietas no pasa nada malo. Casi nunca.", acciones: [["Me decido"]] }),
    derecho: () => ({ titulo: "Clic derecho", icono: "buscar", texto: "¿Vas a inspeccionar el código? Pasa nomás: aquí todo está a la vista (casi todo).", acciones: [["Seguir mirando"]] }),
    teclas: () => ({ titulo: "Teclado", icono: "alerta", texto: "Estás tecleando a la nada. La nada no responde. Lo intentamos.", acciones: [["Seguir tecleando"], ["Parar"]] }),
    quieto: () => ({ titulo: "¿Sigues ahí?", icono: "dientes", texto: "Hace rato que no te mueves. La página te está mirando.", acciones: [["Sigo aquí"]] }),
    imagen: () => ({ titulo: "Arrastre", icono: "carpeta", texto: "¿Te llevas la imagen? Llévatela, pero di de dónde la sacaste.", acciones: [["Lo diré"]] }),
    final: () => ({ titulo: "Fin", icono: "info", sonido: "blip", texto: "Llegaste al final de la página. Más abajo no hay nada. Bueno, el pie.",
      acciones: [["Volver a subir", () => scrollTo({ top: 0, behavior: movimientoReducido.matches ? "auto" : "smooth" })], ["Quedarme aquí"]] }),
    captura: () => ({ titulo: "Captura de pantalla", icono: "sonrisa", sonido: "blip", texto: "¿Captura de pantalla? Ojalá hayas salido bonitx.", acciones: [["Salí bonitx"]] })
  };
  const yaReacciono = new Set();
  let ultimaReaccion = -Infinity;
  function reaccionar(nombre, ...datos) {
    if (yaReacciono.has(nombre) || yaReacciono.size >= 4 || performance.now() - ultimaReaccion < 25000) return;
    if (document.hidden || abiertas.length || document.documentElement.classList.contains("jugando") || document.querySelector("dialog[open], .visor-imagen,  .nieve-zapping, .tragamonedas, .puntaje")) return;
    if (document.activeElement?.matches("input, textarea, select")) return;
    const v = REACCIONES[nombre](...datos), k = "reaccion." + nombre;
    v.titulo = texto(k + ".titulo", v.titulo);
    v.texto = texto(k + ".texto", v.texto, { dato: typeof datos[0] === "string" ? recorte(datos[0]) : datos[0] });  // en la planilla, {dato}
    v.acciones = v.acciones.map(([r, ...resto], i) => [texto(k + ".boton" + (i + 1), r), ...resto]);
    if (!ventanita(v)) return;
    yaReacciono.add(nombre);
    ultimaReaccion = performance.now();
  }
  // cuenta cuántas veces pasó algo en los últimos «ms» milisegundos
  const racha = ms => { const veces = []; return () => { const t = performance.now(); veces.push(t); while (t - veces[0] > ms) veces.shift(); return veces.length; }; };
  const clics = racha(2500), clicsNada = racha(4000), giros = racha(4000), teclas = racha(4000);
  addEventListener("pointerdown", e => {
    if (clics() >= 10) reaccionar("clics");
    if (e.target.matches?.(LIBRE) && clicsNada() >= 5) reaccionar("nada");
  }, { passive: true });
  let haciaAbajo = null, antesY = scrollY, hastaElFinal = false;
  addEventListener("scroll", () => {
    const abajo = scrollY > antesY;
    if (haciaAbajo !== null && abajo !== haciaAbajo && giros() >= 8) reaccionar("mareo");
    haciaAbajo = abajo; antesY = scrollY;
    if (!hastaElFinal && innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && scrollY > innerHeight * 3) { hastaElFinal = true; setTimeout(() => reaccionar("final"), 1200); }
  }, { passive: true });
  let esperaSeleccion = 0;
  document.addEventListener("selectionchange", () => {
    clearTimeout(esperaSeleccion);
    esperaSeleccion = setTimeout(() => {
      const t = String(getSelection() || "").trim().replace(/\s+/g, " ");
      if (t.length >= 25 && !document.activeElement?.matches("input, textarea")) reaccionar("seleccion", t);
    }, 1500);
  });
  const conMouse = matchMedia("(pointer: fine)");
  document.addEventListener("pointerout", e => { if (conMouse.matches && !e.relatedTarget && e.clientY <= 0) reaccionar("salida"); });
  let escondida = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { escondida = Date.now(); return; }
    const minutos = Math.round((Date.now() - escondida) / 60000);
    if (escondida && minutos >= 1) setTimeout(() => reaccionar("vuelta", minutos), 1500);
  });
  let anchoAntes = innerWidth, esperaTamano = 0;
  addEventListener("resize", () => {
    clearTimeout(esperaTamano);
    esperaTamano = setTimeout(() => { if (conMouse.matches && Math.abs(innerWidth - anchoAntes) > 120) reaccionar("tamano"); anchoAntes = innerWidth; }, 900);
  });
  let esperaDuda = 0;
  document.addEventListener("pointerover", e => {
    const b = e.target.closest?.("a, button");
    clearTimeout(esperaDuda);
    if (!b || !conMouse.matches) return;
    const rotulo = (b.getAttribute("aria-label") || b.textContent || "").trim();
    if (rotulo) esperaDuda = setTimeout(() => { if (b.matches(":hover")) reaccionar("duda", rotulo); }, 5000);
  });
  document.addEventListener("pointerdown", () => clearTimeout(esperaDuda), { passive: true });
  document.addEventListener("contextmenu", e => { if (!e.target.closest("input, textarea")) setTimeout(() => reaccionar("derecho"), 800); });
  addEventListener("keydown", e => {
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (/^(PrintScreen)$/.test(e.key) || (e.metaKey && e.shiftKey && /^Digit[345]$/.test(e.code))) return setTimeout(() => reaccionar("captura"), 1200);
    if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && teclas() >= 12) reaccionar("teclas");
  });
  addEventListener("keyup", e => { if (e.key === "PrintScreen") setTimeout(() => reaccionar("captura"), 1200); });
  document.addEventListener("dragstart", e => { if (e.target.matches?.("img")) setTimeout(() => reaccionar("imagen"), 600); });
  let ultimoMovimiento = performance.now();
  for (const tipo of ["pointermove", "keydown", "scroll", "touchstart"]) addEventListener(tipo, () => { ultimoMovimiento = performance.now(); }, { passive: true });
  setInterval(() => { if (!document.hidden && performance.now() - ultimoMovimiento > 90000) reaccionar("quieto"); }, 5000);

  // 13.9: la primera vez que alguien entra, un aviso al lado de BM//OS para que sepa que ahí cambia el estilo.
  // Se guarda en este navegador que ya lo vio (bm-aviso-estilos, ver /privacidad), para no repetirlo.
  function avisoEstilos(intentos = 0) {
    try { if (localStorage.getItem("bm-aviso-estilos")) return; } catch { return; }
    const os = document.querySelector(".barra-sistema-os");
    if (!os || intentos > 5) return;
    const r = os.getBoundingClientRect();
    const datos = { titulo: "BM//OS", icono: "configuracion", sonido: "blip", clase: "ventanita-aviso-os", texto: "↖ Presiona BM//OS para cambiar el estilo y el mouse del sitio.",
      acciones: [["Abrir", () => { os.click(); }], ["Ahora no"]] };
    const mandos = document.querySelector(".controles-banner")?.getBoundingClientRect();  // al lado, sin taparlos
    const x = Math.max(8, r.left, mandos ? mandos.right + 12 : 0);
    const listo = !document.hidden && !abiertas.length && ventanita({ ...datos, donde: { x: x + scrollX, y: r.bottom + 10 + scrollY }, comprobar: true });
    if (!listo) return setTimeout(() => avisoEstilos(intentos + 1), 6000);
    try { localStorage.setItem("bm-aviso-estilos", "1"); } catch {}
  }
  setTimeout(avisoEstilos, 4000);

  // ---- 2. Huevos de pascua con ventanita propia ----
  const HUEVOS = {
    konami: { titulo: "trucos.ini", icono: "info", sonido: "conexion", texto: "Código aceptado. Vidas infinitas activadas. (No hacen nada, pero es lindo saberlo.)", acciones: [["Usar con responsabilidad"]] },
    diablo: { titulo: "Advertencia", icono: "alerta", texto: "Esa estrella giraba al revés por algo. Ya es tarde.", acciones: [["Asumir las consecuencias"]] },
    recarga: { titulo: "Navegador", icono: "error", texto: "La página se recargó 4 veces. No va a cambiar. Te lo juro.", acciones: [["Recargar igual"], ["Aceptar la realidad"]] },
    copion: { titulo: "Portapapeles", icono: "info", sonido: "blip", texto: "Copiaste un texto. Puedes llevártelo: aquí todo es copyleft de corazón.", acciones: [["Gracias"]] },
    bestia: { titulo: "666.exe", icono: "error", texto: "Invocaste a la bestia. La bestia escucha Warén FM.", acciones: [["Sintonizar con la bestia", () => { location.href = "radio#en-vivo"; }], ["Cerrar el portal"]] },
    error: { titulo: "Página no encontrada", icono: "error", texto: "Error 404: aquí no hay nada. Como en la cuenta del colectivo.", acciones: [["Volver"], ["Quedarme en la nada"]] },
    impaciente: { titulo: "BM//OS", icono: "alerta", texto: "Te saltaste la pantalla de arranque. La memoria RAM se siente ignorada.", acciones: [["Pedir disculpas"]] },
    bipolaridad: { titulo: "Ratón", icono: "rata", texto: "El ratón pide que dejes de cambiarlo de color. Está mareado.", acciones: [["Uno más"], ["Ya, ya"]] },
    logro: { titulo: "Logro", icono: "info", sonido: "blip", texto: "Ganaste un logro por hacer clic en un logro. Esto es arte contemporáneo.", acciones: [["Exponerlo"]] },
    obediencia: { titulo: "Instrucción", icono: "pregunta", texto: "Hiciste clic porque te dijeron. Ahora haz clic aquí.", acciones: [["Clic"], ["No (rebelde)"]] },
    marisenal: { titulo: "Reloj", icono: "info", sonido: "blip", texto: "Volviste justo a tiempo. El tiempo es un círculo plano.", acciones: [["Asentir"]] }
  };
  // ---- 3. Pantallas de puntaje con números reales ----
  const PUNTAJES = {
    zapping: () => ({ titulo: "ZAPPING", filas: [["Canales", 5], ["Tocatas vistas", 5]], rango: "A", frase: "¡GREAT!" }),
    plagas: () => ({ titulo: "CONTROL DE PLAGAS", filas: [["Ratitas aplastadas", 16], ["Errores", 0]], rango: "S", frase: "¡PERFECT!" }),
    tas: () => ({ titulo: "SPEEDRUN", filas: [["Páginas", 4], ["Tiempo (segundos)", 5]], rango: "S", frase: "¡TAS!" }),
    fanzine: () => ({ titulo: "IMPRENTA", filas: [["Fanzines impresos", 1], ["Fotocopias pagadas", 0]], rango: "A", frase: "¡HAZLO TÚ MISMX!" }),
    gira: () => ({ titulo: "GIRA COMPLETA", filas: [["Mapas recorridos", 7]], rango: "S", frase: "¡PERFECT!" }),
    platino: () => ({ titulo: "MEMORY CARD", filas: [["Logros", "TODOS"]], rango: "S", frase: "¡PLATINO!" })
  };
  // «+100»: cada logro suelta un número que sube y se apaga donde estaba el puntero, como en los juegos
  let px = innerWidth / 2, py = innerHeight / 2;
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; }, { passive: true });
  function masCien() {
    if (movimientoReducido.matches) return;
    const n = nodo("span", "mas-cien", "+100");
    n.setAttribute("aria-hidden", "true");
    n.style.left = Math.min(innerWidth - 80, px) + "px";
    n.style.top = Math.max(60, py - 20) + "px";
    capa.append(n);
    setTimeout(() => n.remove(), 900);
  }
  // 666: la bestia llega con una cascada de alertas (de a una cada 120 ms, como un virus de los 2000)
  // (en un hueco donde quepa toda la cascada; si no hay, cada una busca el suyo)
  function cascada() {
    const textos = ["Se detectó una bestia en este equipo.", "La bestia escucha Warén FM.", "La bestia quiere una entrada.", "La bestia no paga entrada.", "La bestia se va a quedar."];
    const base = hueco(300 + 4 * 36, 140 + 4 * 30);
    textos.forEach((texto, i) => setTimeout(() => ventanita({ titulo: "¡ALERTA! " + (i + 1) + "/" + textos.length, icono: "alerta", texto, clase: "ventanita-huevo", acciones: [["Cerrar"]], sonido: "error",
      donde: base && { x: base.x + i * 36, y: base.y + i * 30 } }), i * 120));
  }
  // Un huevo sin hueco libre espera: reintenta cada 2 s, hasta 5 veces
  function huevo(datos, intentos = 5) {
    if (!ventanita({ ...datos, clase: "ventanita-huevo" }) && intentos > 1) setTimeout(() => huevo(datos, intentos - 1), 2000);
  }
  document.addEventListener("bm:desbloqueado", ({ detail: { id } }) => {
    masCien();
    if (id === "bestia") return cascada();
    if (PUNTAJES[id]) setTimeout(() => pantallaPuntaje(PUNTAJES[id]()), 900);
    else if (HUEVOS[id]) setTimeout(() => huevo(HUEVOS[id]), 1200);
  });

  // Pantalla de puntaje como las de los juegos de ritmo: título, filas que cuentan hacia arriba, la frase
  // que golpea («¡PERFECT!») y el rango en su sello. Se va sola a los 6 s, o con un clic o cualquier tecla.
  function pantallaPuntaje({ titulo, filas = [], rango = "A", frase = "¡GREAT!" }) {
    document.querySelector(".puntaje")?.remove();
    const caja = nodo("div", "puntaje");
    caja.setAttribute("role", "status");
    const tabla = nodo("dl", "puntaje-filas");
    filas.forEach(([etiqueta, valor], i) => {
      const dd = nodo("dd", "", typeof valor === "number" && !movimientoReducido.matches ? "0" : String(valor));
      tabla.append(nodo("dt", "", etiqueta), dd);
      if (typeof valor === "number" && !movimientoReducido.matches) {
        const inicio = performance.now() + i * 250;
        const contar = t => { const k = Math.min(1, Math.max(0, (t - inicio) / 600)); dd.textContent = String(Math.round(valor * k)); if (k < 1) requestAnimationFrame(contar); };
        requestAnimationFrame(contar);
      }
    });
    caja.append(nodo("p", "puntaje-titulo", "RESULTADO · " + titulo), tabla, nodo("p", "puntaje-frase", frase), nodo("p", "puntaje-rango", rango), nodo("p", "puntaje-seguir", "Presiona cualquier tecla para continuar"));
    capa.append(caja);
    window.sonidoEfecto?.("conexion", { largo: .35, volumen: .3 });
    setTimeout(() => window.sonidoEfecto?.("blip", { volumen: .35, velocidad: 1.5 }), 700);
    const irse = () => { caja.remove(); removeEventListener("keydown", irse); };
    caja.addEventListener("click", irse);
    addEventListener("keydown", irse, { once: true });
    setTimeout(irse, 6000);
  }
  window.ventanita = ventanita;
  window.pantallaPuntaje = pantallaPuntaje;
})();
