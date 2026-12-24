// Ventanitas (13.7): ventanas emergentes de escritorio de los 2000, con humor de la casa, como las del
// video «meow mix» (capa webcore; ver js/webcore.js). Tres usos:
//   1. De vez en cuando, al azar, aparece una (la primera después de 1–2,5 minutos, después cada 2–5,
//      a lo más 3 por página). Nunca encima de algo que se pueda tocar ni de texto: busca un hueco vacío
//      de la página, y si no hay, espera a la próxima. Todas se cierran (✕, su botón o Esc).
//   2. Algunos huevos de pascua (logros secretos y raros) abren además su propia ventanita.
//   3. Pantallas de puntaje como las de los juegos de ritmo, con números reales (window.pantallaPuntaje,
//      también la usan los nanojuegos).
// Respetan el sonido apagado (sonidoEfecto ya lo hace) y, con «Movimiento: no», aparecen sin animación.
(() => {
  const capa = document.body;
  const azar = n => Math.floor(Math.random() * n);
  const abiertas = [];
  const D = "assets/drive/";

  // Un hueco donde no tape nada: se prueban posiciones al azar y en cada una se miran 20 puntos; los 20
  // tienen que caer en el fondo de la página (el cuerpo, una sección, el banner, las cintas de los títulos):
  // nunca sobre algo que se toque, un texto, una imagen o una ventana. Lo decorativo sin clics no cuenta.
  const LIBRE = "html, body, main, section, .seccion, .ancho, .titular, .cinta-titulo, .portada, .cab-seccion, .interior-cab, footer.pie";
  function hueco(ancho, alto) {
    const arriba = 56, abajo = innerWidth < 761 ? 96 : 16;
    if (innerWidth < ancho + 16 || innerHeight < alto + arriba + abajo) return null;
    for (let intento = 0; intento < 50; intento++) {
      const x = 8 + Math.random() * (innerWidth - ancho - 16), y = arriba + Math.random() * (innerHeight - alto - arriba - abajo);
      let libre = true;
      for (let a = 0; a <= 4 && libre; a++) for (let b = 0; b <= 3 && libre; b++) {
        const e = document.elementFromPoint(x + (ancho - 2) * a / 4 + 1, y + (alto - 2) * b / 3 + 1);
        if (!e || !e.matches(LIBRE)) libre = false;
      }
      if (libre) return { x: x + scrollX, y: y + scrollY };
    }
    return null;
  }

  // La ventanita: barra de título con ✕, un ícono, el texto y sus botones. «acciones» = [[texto, al hacer
  // clic (devuelve true para dejarla abierta)]]. Va en coordenadas de la página: si se hace scroll, se
  // queda sobre el hueco que encontró, sin pasar a tapar otra cosa.
  // «imagen» = [ruta, texto alternativo, ancho, alto]: con su tamaño escrito, el hueco se mide bien antes
  // de que la imagen cargue. Las imágenes vienen de la carpeta de recursos del colectivo (assets/drive).
  function ventanita({ titulo, texto, icono = "info", imagen = null, acciones = [["OK"]], sonido = "error", donde = null, clase = "" }) {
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
    const ponerImagen = ([ruta, alt, ancho, alto]) => {
      Object.assign(foto, { src: ruta, alt, width: ancho, height: alto });
      if (!foto.isConnected) contenido.append(foto);
    };
    if (imagen) ponerImagen(imagen);
    cuerpo.append(ico, contenido);
    const botones = nodo("div", "ventanita-botones");
    const quitar = () => { caja.remove(); abiertas.splice(abiertas.indexOf(caja), 1); };
    // Cada acción: [rótulo, al hacer clic, clase del botón (opcional)]
    acciones.forEach(([rotulo, alHacer, claseBoton = ""]) => {
      const b = nodo("button", "ventanita-boton " + claseBoton, rotulo);
      b.type = "button";
      b.addEventListener("click", () => { if (!(alHacer && alHacer({ caja, dice, botones, quitar, ponerImagen }))) quitar(); });
      botones.append(b);
    });
    cerrar.addEventListener("click", quitar);
    caja.append(barra, cuerpo, botones);
    caja.style.visibility = "hidden";
    capa.append(caja);
    const lugar = donde || hueco(caja.offsetWidth, caja.offsetHeight);
    if (!lugar) { caja.remove(); return null; }
    Object.assign(caja.style, { left: lugar.x + "px", top: lugar.y + "px", visibility: "" });
    abiertas.push(caja);
    window.sonidoEfecto?.(sonido, { volumen: .3 });
    return caja;
  }
  // Esc cierra la última, salvo que haya otro diálogo abierto (ese se cierra primero)
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || !abiertas.length || document.querySelector("dialog[open], .nanojuegos")) return;
    abiertas.pop().remove();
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
    () => ({ titulo: "Antivirus", icono: "alerta", texto: "Se encontraron 3 amenazas: el centralismo, el fascismo y la entrada a $15.000.", acciones: [["Eliminar todo"]] }),
    // Con imágenes de la carpeta del colectivo
    () => ({ titulo: "WARNING", icono: "error", texto: "fissh", imagen: [D + "pez.webp", "Un pez verde azulado.", 180, 85],
      acciones: [["ok"], ["ok"], ["dont", ({ dice }) => { dice.textContent = "demasiado tarde. el pez ya está en tu computador."; return true; }]] }),
    () => {
      // Cinco caritas al azar de las 13 del recorte; cualquiera es la correcta
      const caras = barajar([...Array(13).keys()]).slice(0, 5);
      return { titulo: "Elige un avatar", icono: "avatar", texto: "Haz clic en el avatar que te represente:",
        acciones: caras.map(n => ["Carita " + (n + 1), ({ dice, botones }) => {
          dice.textContent = "Elegiste la carita número " + (n + 1) + ". Te representa perfectamente.";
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
    () => ({ titulo: "Messenger", icono: "avatar", sonido: "conexion", texto: "Noctan_666 acaba de iniciar sesión.",
      acciones: [["Enviar zumbido", ({ caja, dice }) => {
        dice.textContent = "Zumbido enviado. Noctan_666 aparece como «ausente».";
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
    }
  ];
  function boton(rotulo) {
    const b = nodo("button", "ventanita-boton", rotulo);
    b.type = "button";
    b.addEventListener("click", () => { const c = b.closest(".ventanita"); c.remove(); abiertas.splice(abiertas.indexOf(c), 1); });
    return b;
  }
  let mostradas = 0, ultimoScroll = 0;
  addEventListener("scroll", () => { ultimoScroll = performance.now(); }, { passive: true });
  async function alAzar() {
    if (mostradas >= 3) return;
    if (document.hidden || abiertas.length || document.querySelector("dialog[open], .visor-imagen, .nieve-zapping")) return programar(30000);
    if (performance.now() - ultimoScroll < 1500) return programar(4000);  // mientras se mueve la página, no: el hueco cambia
    if (document.activeElement?.matches("input, textarea, select")) return programar(20000);  // ni mientras alguien escribe
    const id = sacarDelMazo("ventanitas", CHISTES.map((_, i) => String(i)), "");
    const datos = await CHISTES[Number(id)]();
    if (datos && ventanita(datos)) mostradas++;
    programar(120000 + Math.random() * 180000);
  }
  function programar(ms) { setTimeout(alAzar, ms); }
  programar(60000 + Math.random() * 90000);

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
