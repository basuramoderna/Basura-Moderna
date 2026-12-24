// Sala de chat (13.9): el archivo de tocatas también se puede ver como la tabla «ChatRooms» del video meow mix.
// Columnas: la tocata, el lugar, el «ping» (días hasta la fecha, o desde que pasó) y el aforo, que es
// aproximado: el que diga la tocata («aforo» en data/tocatas.json) o, si no dice, unas 100 personas.
// «Conectar ▶▶▶» abre la sala de esa tocata: una ventanita de chat de solo lectura, armada con los datos de
// su ficha (quién organiza, dónde, el afiche, las bandas que entran a la sala). No hay mensajes
// inventados de nadie: las bandas solo «entran a la sala».
(() => {
  const AFORO = 100;  // aproximado, por defecto (decisión del colectivo, 24-12-2026)
  const caja = document.getElementById("sala-chat");
  const muro = document.getElementById("muro-archivo");
  if (!caja || !muro) return;
  let seleccion = [], vista = "afiches", total = 0;
  window.datosListos?.then(d => {
    total = (d.tocatas || []).length;
    if (!seleccion.length) seleccion = [...(d.tocatas || [])].sort((a, b) => b.fecha.localeCompare(a.fecha));  // por si el archivo pintó antes
  });
  document.addEventListener("bm:archivo", e => { seleccion = e.detail || []; if (vista === "chat") pintar(); });
  document.querySelectorAll(".vista-archivo button").forEach(b => b.addEventListener("click", () => {
    vista = b.dataset.vista;
    document.querySelectorAll(".vista-archivo button").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
    muro.hidden = vista === "chat";
    caja.hidden = vista !== "chat";
    if (vista === "chat") pintar();
  }));

  const dias = fecha => Math.round((Date.UTC(...fecha.split("-").map((n, i) => +n - (i === 1))) - Date.UTC(...hoyEnChile().split("-").map((n, i) => +n - (i === 1)))) / 86400000);
  function pintar() {
    const tabla = nodo("table", "chatrooms");
    tabla.createCaption().textContent = "ChatRooms · " + seleccion.length + (seleccion.length === 1 ? " sala" : " salas");
    const cabeza = tabla.createTHead().insertRow();
    for (const t of ["Sala", "Lugar", "Ping", "Aforo", ""]) cabeza.append(Object.assign(nodo("th", "", t), { scope: "col" }));
    const cuerpo = tabla.createTBody();
    for (const t of seleccion) {
      const fila = cuerpo.insertRow();
      const d = dias(t.fecha);
      const aforo = Number(t.aforo) || AFORO;
      const codigo = codigoFicha("tocatas", t.id);
      const nombre = fila.insertCell();
      nombre.append(enlace(t.titulo, fichaURL(t.id), "chatrooms-nombre"), nodo("small", "", (codigo ? codigo + " · " : "") + fechaCL(t.fecha, { day: "numeric", month: "short", year: "numeric" })));
      fila.insertCell().textContent = [t.sala, t.ciudad].filter(Boolean).join(" · ");
      const ping = fila.insertCell();
      ping.className = "chatrooms-ping " + (d >= 0 ? "viene" : "paso");
      ping.textContent = Math.abs(d) + " ms";
      ping.title = d > 0 ? "Faltan " + d + " días" : d === 0 ? "Es hoy" : "Pasó hace " + -d + " días";
      const celda = fila.insertCell();
      const barra = nodo("span", "chatrooms-aforo");
      barra.setAttribute("aria-hidden", "true");
      const llenos = Math.min(4, Math.max(1, Math.ceil(aforo / 75)));
      for (let i = 0; i < 4; i++) barra.append(nodo("i", i < llenos ? "lleno" : ""));
      celda.append(barra, nodo("span", "", (t.aforo ? "" : "aprox. ") + aforo + " personas"));
      const conectar = Object.assign(nodo("button", "boton-sistema chatrooms-conectar", "conectar ▶▶▶"), { type: "button" });
      conectar.setAttribute("aria-label", "Conectar a la sala de chat de " + t.titulo);
      conectar.addEventListener("click", () => abrirSala(t, aforo));
      fila.insertCell().append(conectar);
    }
    caja.replaceChildren(tabla);
  }

  // La sala de una tocata: ventanita oscura de chat, de solo lectura, que se arrastra (js/comun.js)
  function abrirSala(t, aforo) {
    document.querySelector(".sala")?.remove();
    contarHecho("chats", t.id, total);
    const sala = nodo("section", "sala");
    sala.setAttribute("role", "dialog");
    sala.setAttribute("aria-label", "Sala de chat de " + t.titulo);
    const barra = nodo("div", "sala-barra");
    const cerrar = Object.assign(nodo("button", "ventanita-cerrar", "✕"), { type: "button" });
    cerrar.setAttribute("aria-label", "Salir de la sala");
    const canal = "#" + normalizar(t.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    barra.append(nodo("span", "", canal + " · aforo " + (t.aforo ? "" : "aprox. ") + aforo), cerrar);
    const mensajes = nodo("ol", "sala-mensajes");
    const hora = t.hora || "20:00";
    const casa = (t.organiza || []).map(o => o?.nombre).filter(Boolean)[0] || "Basura Moderna";
    const linea = (quien, texto, clase = "") => {
      const li = nodo("li", "sala-linea " + clase);
      if (quien) li.append(nodo("b", "sala-nick", quien.toUpperCase()), nodo("time", "", hora));
      if (typeof texto === "string") li.append(nodo("p", "", texto)); else li.append(texto);
      mensajes.append(li);
    };
    linea("", "» conectando a 66.6." + (codigoFicha("tocatas", t.id).replace(/\D/g, "") || "0") + "… conectado.", "sala-sistema");
    linea(casa, t.titulo + ": " + fechaCL(t.fecha) + (t.hora ? ", " + t.hora + " h" : "") + (t.sala ? ", en " + t.sala : "") + (t.direccion ? " (" + t.direccion + (t.ciudad ? ", " + t.ciudad : "") + ")" : "") + ".");
    (t.bandas || []).forEach(b => linea("", "» " + b + " entró a la sala.", "sala-sistema"));
    if (t.afiche) {
      const fig = nodo("figure", "sala-afiche");
      fig.append(Object.assign(nodo("img"), { src: t.mini || t.afiche, alt: t.alt || "Afiche de " + t.titulo, loading: "lazy" }));
      if (t.afichista) fig.append(nodo("figcaption", "", "afiche: " + (Array.isArray(t.afichista) ? t.afichista.map(a => a?.nombre || a).join(", ") : t.afichista?.nombre || t.afichista)));
      linea(casa, fig);
    }
    if (t.descripcion) linea(casa, t.descripcion.replace(/\[\[|\]\]/g, ""));
    if (t.entrada && dias(t.fecha) >= 0) linea(casa, "Entradas: " + (/^https?:/.test(t.entrada) ? "en la ficha de la tocata" : t.entrada) + ".");
    linea("", dias(t.fecha) >= 0 ? "» la sala se llena el " + fechaCL(t.fecha, { day: "numeric", month: "long" }) + ". Nos vemos." : "» sala archivada · solo lectura", "sala-sistema");
    const pie = nodo("div", "sala-pie");
    pie.append(enlace("Ver la ficha ▶▶▶", fichaURL(t.id), "boton-sistema"));
    sala.append(barra, mensajes, pie);
    document.body.append(sala);
    arrastrable(sala, barra);
    const quitar = () => { sala.remove(); removeEventListener("keydown", tecla, true); };
    const tecla = e => { if (e.key === "Escape") { e.preventDefault(); quitar(); } };
    cerrar.addEventListener("click", quitar);
    addEventListener("keydown", tecla, true);
    barra.focus();
    window.sonidoEfecto?.("conexion", { volumen: .3, largo: .5 });
  }
})();
