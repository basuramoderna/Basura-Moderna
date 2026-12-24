// Escritorio secreto de BM//OS (13.9). Se llega con doble clic en el reloj de la barra de sistema o
// escribiendo «escritorio» en el buscador; se baja recién entonces (cargarScript, js/comun.js).
// Es un escritorio de Windows 95 con íconos de la carpeta del colectivo. La papelera de reciclaje abre
// el archivo completo de tocatas como archivos borrados (cada uno lleva a su ficha), y no se puede vaciar.
// Las ventanas se arrastran por su barra; Esc cierra la de arriba y, sin ventanas, el escritorio.
(() => {
  const D = "assets/drive/", T = "assets/drive/terceros/";
  let pantalla = null;
  window.escritorio = async () => {
    if (pantalla) return;
    const { tocatas = [] } = await (window.datosListos || Promise.resolve({})).catch(() => ({}));
    const volverA = document.activeElement;
    pantalla = nodo("div", "escritorio");
    pantalla.setAttribute("role", "dialog");
    pantalla.setAttribute("aria-modal", "true");
    pantalla.setAttribute("aria-label", "Escritorio secreto de BM//OS");
    const iconos = nodo("ul", "escritorio-iconos");
    const ventanas = [];
    let arriba = 80;

    // Una ventana de Windows 95: barra azul con ✕, cuerpo gris; se arrastra (js/comun.js, arrastrable)
    function ventana(clave, titulo, icono, armar) {
      const ya = ventanas.find(v => v.dataset.clave === clave);
      if (ya) { ya.style.zIndex = ++arriba; ya.querySelector(".escritorio-ventana-barra").focus(); return ya; }
      const v = nodo("section", "escritorio-ventana");
      v.dataset.clave = clave;
      v.setAttribute("aria-label", titulo);
      const barra = nodo("div", "escritorio-ventana-barra");
      const cerrar = Object.assign(nodo("button", "escritorio-cerrar", "✕"), { type: "button" });
      cerrar.setAttribute("aria-label", "Cerrar «" + titulo + "»");
      const nombre = nodo("span", "");
      nombre.append(Object.assign(nodo("img"), { src: icono, alt: "", width: 16, height: 16 }), document.createTextNode(" " + titulo));
      barra.append(nombre, cerrar);
      const cuerpo = nodo("div", "escritorio-ventana-cuerpo");
      armar(cuerpo, v);
      v.append(barra, cuerpo);
      const n = ventanas.length;
      Object.assign(v.style, { left: Math.min(innerWidth - 340, 150 + n * 34) + "px", top: Math.min(innerHeight - 300, 60 + n * 30) + "px", zIndex: ++arriba });
      v.addEventListener("pointerdown", () => { v.style.zIndex = ++arriba; });
      cerrar.addEventListener("click", () => { v.remove(); ventanas.splice(ventanas.indexOf(v), 1); });
      pantalla.append(v);
      ventanas.push(v);
      arrastrable(v, barra);
      barra.focus();
      window.sonidoEfecto?.("blip", { volumen: .3 });
      return v;
    }
    const enlaceA = (texto, href, icono) => {
      const a = enlace("", href, "escritorio-archivo");
      a.append(Object.assign(nodo("img"), { src: icono, alt: "", width: 32, height: 32 }), nodo("span", "", texto));
      if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
      return a;
    };

    // Los programas del escritorio
    const PROGRAMAS = [
      ["mipc", "Mi PC", D + "win-computador.webp", c => {
        c.classList.add("escritorio-grilla");
        c.append(enlaceA("Disco local (C:) Inicio", "./", D + "win-cd.webp"), enlaceA("(D:) Tocatas", "tocatas/", D + "escritorio-disco.webp"),
          enlaceA("(E:) Artistas", "artistas/", D + "escritorio-pintura.webp"), enlaceA("(F:) Editorial Laucha", "editorial", D + "win-carpeta.webp"),
          enlaceA("(G:) Warén FM", "radio", T + "logo-itunes.webp"), enlaceA("Disquete (A:) Ticketera", "ticketera", D + "escritorio-dvd.webp"));
      }],
      ["papelera", "Papelera de reciclaje", D + "win-documentos.webp", c => {
        pedirLogro("secreto14");
        c.append(nodo("p", "escritorio-nota", tocatas.length + " elementos. " + texto("escritorio.papelera", "Todo lo que se bota vuelve: aquí está el archivo completo.")));
        const lista = nodo("ul", "escritorio-papelera");
        [...tocatas].sort((a, b) => b.fecha.localeCompare(a.fecha)).forEach(t => {
          const li = nodo("li");
          const codigo = codigoFicha("tocatas", t.id).replace("#", "") || "BMT";
          const archivo = codigo + "_" + (t.titulo || "tocata").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") + ".tocata";
          const a = enlaceA(archivo, fichaURL(t.id), D + "escritorio-disco.webp");
          a.append(nodo("small", "", fechaCL(t.fecha, { day: "2-digit", month: "2-digit", year: "numeric" }) + " · " + (t.sala || "")));
          li.append(a);
          lista.append(li);
        });
        const vaciar = Object.assign(nodo("button", "boton-sistema", "Vaciar papelera"), { type: "button" });
        const aviso = nodo("p", "escritorio-nota");
        aviso.setAttribute("role", "status");
        vaciar.addEventListener("click", () => {
          const r = vaciar.getBoundingClientRect();
          explotar(r.left + r.width / 2, r.top);
          aviso.textContent = texto("escritorio.vaciar", "No se puede vaciar: la basura es eterna.");
        });
        c.append(lista, vaciar, aviso);
      }],
      ["documentos", "Mis documentos", D + "win-carpeta.webp", c => {
        c.classList.add("escritorio-grilla");
        c.append(enlaceA("Publicaciones", "editorial#publicaciones", D + "inicio-documentos.webp"), enlaceA("Tipografías", "editorial#tipografias", D + "win-documentos.webp"),
          enlaceA("Haz tu fanzine", "editorial#haz-tu-fanzine", D + "escritorio-pintura.webp"), enlaceA("Privacidad.txt", "privacidad", D + "inicio-ayuda.webp"));
      }],
      ["internet", "Internet", D + "win-globo-red.webp", c => {
        c.classList.add("escritorio-grilla");
        c.append(enlaceA("Instagram", "https://www.instagram.com/basuramoderna.cl/", T + "logo-instagram.webp"), enlaceA("YouTube", "https://www.youtube.com/@basuramoderna", T + "logo-youtube.webp"),
          enlaceA("Laucha", "https://www.instagram.com/laucha.editorial/", T + "logo-instagram.webp"), enlaceA("Warén FM", "https://www.instagram.com/66.6warenfm/", T + "logo-instagram.webp"));
      }],
      ["messenger", "Messenger", T + "escritorio-msn.webp", c => {
        c.append(nodo("p", "escritorio-nota", texto("escritorio.contactos", "Contactos conectados (3):")));
        const lista = nodo("ul", "escritorio-contactos");
        for (const [nick, url] of [["basuramoderna.cl", "https://www.instagram.com/basuramoderna.cl/"], ["laucha.editorial", "https://www.instagram.com/laucha.editorial/"], ["66.6warenfm", "https://www.instagram.com/66.6warenfm/"]]) {
          const li = nodo("li");
          li.append(enlaceA(nick + " (disponible)", url, T + "escritorio-msn.webp"));
          lista.append(li);
        }
        c.append(lista);
      }],
      ["winamp", "Warén Amp", T + "logo-itunes.webp", c => {
        c.append(Object.assign(nodo("img", "escritorio-captura"), { src: T + "reproductor-metrix.webp", alt: "Una piel de reproductor verde lima con ecualizador y lista de temas.", width: 237, height: 300 }),
          enlace("Sintonizar 66.6 EN VIVO", "radio#en-vivo", "boton-sistema"));
      }],
      ["leeme", "leeme.txt", D + "inicio-documentos.webp", c => {
        c.classList.add("escritorio-bloc");
        const leeme = texto("escritorio.leeme", "Encontraste el escritorio.\nAquí guardamos lo que botamos: está todo en la papelera.\nAutogestión desde 2022. Región de Valparaíso. No al centralismo.\n— el colectivo");
        c.append(...leeme.split("\n").filter(Boolean).map(l => nodo("p", "", l)));
      }]
    ];
    PROGRAMAS.forEach(([clave, titulo, icono, armar]) => {
      const li = nodo("li");
      const b = Object.assign(nodo("button", "escritorio-icono"), { type: "button" });
      b.append(Object.assign(nodo("img"), { src: icono, alt: "", width: 40, height: 40 }), nodo("span", "", titulo));
      b.addEventListener("click", () => ventana(clave, titulo, icono, armar));
      li.append(b);
      iconos.append(li);
    });

    // Barra de tareas: Inicio (el menú de Windows 95) y la hora
    const tareas = nodo("div", "escritorio-tareas");
    const inicio = Object.assign(nodo("button", "escritorio-inicio"), { type: "button" });
    inicio.append(Object.assign(nodo("img"), { src: T + "logo-windows.webp", alt: "", width: 18, height: 18 }), nodo("span", "", "Inicio"));
    inicio.setAttribute("aria-expanded", "false");
    const menu = nodo("div", "escritorio-menu");
    menu.hidden = true;
    menu.append(nodo("span", "escritorio-menu-franja", "BM//OS 95"));
    const opciones = nodo("ul");
    const opcion = (texto, icono, hacer) => {
      const b = Object.assign(nodo("button"), { type: "button" });
      b.append(Object.assign(nodo("img"), { src: icono, alt: "", width: 24, height: 24 }), nodo("span", "", texto));
      b.addEventListener("click", () => { menu.hidden = true; inicio.setAttribute("aria-expanded", "false"); hacer(); });
      const li = nodo("li");
      li.append(b);
      opciones.append(li);
    };
    const abrir = clave => { const p = PROGRAMAS.find(x => x[0] === clave); ventana(...p); };
    opcion("Programas", D + "inicio-programas.webp", () => abrir("mipc"));
    opcion("Documentos", D + "inicio-documentos.webp", () => abrir("documentos"));
    opcion("Configuración", D + "inicio-configuracion.webp", () => { cerrarTodo(); document.querySelector(".barra-sistema-os")?.click(); });
    opcion("Buscar", D + "inicio-buscar.webp", () => { cerrarTodo(); document.querySelector(".buscador-campo")?.focus(); });
    opcion("Ayuda", D + "inicio-ayuda.webp", () => abrir("leeme"));
    opcion("Suspender", D + "inicio-suspender.webp", () => cerrarTodo());
    opcion("Apagar el sistema…", D + "inicio-apagar.webp", () => {
      pantalla.classList.add("apagando");
      pantalla.replaceChildren(nodo("p", "escritorio-apagado", texto("escritorio.apagar", "Ahora puede apagar el equipo con seguridad.")));
      setTimeout(cerrarTodo, 1800);
    });
    menu.append(opciones);
    inicio.addEventListener("click", () => { menu.hidden = !menu.hidden; inicio.setAttribute("aria-expanded", String(!menu.hidden)); });
    const hora = nodo("span", "escritorio-hora");
    const pintarHora = () => { hora.textContent = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit" }).format(new Date()); };
    pintarHora();
    const reloj = setInterval(pintarHora, 20000);
    tareas.append(inicio, hora);
    pantalla.append(iconos, menu, tareas);
    document.body.append(pantalla);
    document.documentElement.classList.add("con-escritorio");
    pedirLogro("secreto13");
    window.sonidoEfecto?.("conexion", { volumen: .3 });
    pantalla.querySelector(".escritorio-icono").focus();

    function cerrarTodo() {
      clearInterval(reloj);
      removeEventListener("keydown", tecla, true);
      pantalla?.remove();
      pantalla = null;
      document.documentElement.classList.remove("con-escritorio");
      volverA?.focus?.();
    }
    function tecla(e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (!menu.hidden) { menu.hidden = true; inicio.setAttribute("aria-expanded", "false"); return; }
      const ultima = ventanas.sort((a, b) => a.style.zIndex - b.style.zIndex).pop();
      if (ultima) ultima.remove(); else cerrarTodo();
    }
    addEventListener("keydown", tecla, true);
  };
})();
