// Privacidad (20.1): la política se abre en una ventanita en cualquier página, como las otras (se arrastra por la
// barra, se pliega con ▁, se agranda con ▢, se cierra con ✕ o Esc). El texto está en data/privacidad.html. Todo
// enlace a /privacidad abre la ventanita; /privacidad sola (de un correo o de afuera) lleva al inicio con
// «#privacidad» y la ventanita se abre al cargar. «#privacidad/fotos» abre la ventanita en esa parte.
// (12.2) El botón borra todo lo que el sitio guardó en este navegador; pide un segundo toque porque borra los logros.
(() => {
  let v = null, pidiendo = null;
  const esPrivacidad = a => {
    let url;
    try { url = new URL(a.href, document.baseURI); } catch { return null; }
    if (url.origin !== location.origin || !/\/privacidad(\.html)?$/.test(url.pathname)) return null;
    return url.hash.slice(1);
  };
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.target === "_blank") return;
    const parte = esPrivacidad(a);
    if (parte === null) return;
    e.preventDefault();
    abrir(parte, a);
  });

  const texto = () => pidiendo ||= fetch(new URL("data/privacidad.html", document.baseURI)).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  });

  function crear() {
    const caja = nodo("div", "ventanita ventanita-ficha ventanita-privacidad");
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Privacidad");
    caja.tabIndex = -1;
    const barra = nodo("div", "ventanita-barra");
    const botones = nodo("span", "ventanita-ficha-botones");
    const boton = (clase, txt, etiqueta) => { const b = nodo("button", clase, txt); b.type = "button"; b.setAttribute("aria-label", etiqueta); return b; };
    const minimizar = boton("ventanita-minimizar", "▁", "Minimizar «Privacidad»");
    const maximizar = boton("ventanita-maximizar", "▢", "Pantalla completa");
    const cerrarB = boton("ventanita-cerrar", "✕", "Cerrar «Privacidad»");
    botones.append(minimizar, maximizar, cerrarB);
    barra.append(nodo("span", "ventanita-ficha-nombre", "Panel de control › Privacidad"), botones);
    const cuerpo = nodo("div", "ventanita-ficha-cuerpo panel-control");
    const panel = nodo("div", "panel-ventana");
    cuerpo.append(panel);
    caja.append(barra, cuerpo);
    minimizar.setAttribute("aria-expanded", "true");
    minimizar.addEventListener("click", () => {
      const si = !caja.classList.contains("minimizada");
      if (si && caja.classList.contains("pantalla-completa")) maximizar.click();
      caja.classList.toggle("minimizada", si);
      cuerpo.hidden = si;
      minimizar.textContent = si ? "▣" : "▁";
      minimizar.setAttribute("aria-expanded", String(!si));
      minimizar.setAttribute("aria-label", (si ? "Restaurar" : "Minimizar") + " «Privacidad»");
    });
    maximizar.addEventListener("click", () => {
      const si = caja.classList.toggle("pantalla-completa");
      maximizar.textContent = si ? "❐" : "▢";
      maximizar.setAttribute("aria-pressed", String(si));
    });
    cerrarB.addEventListener("click", cerrar);
    barra.addEventListener("dblclick", e => { if (!e.target.closest("button")) maximizar.click(); });
    caja.addEventListener("keydown", e => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.stopPropagation();
      cerrar();
    });
    // los enlaces del costado van a su parte dentro de la ventanita, sin cambiar la dirección
    cuerpo.addEventListener("click", e => {
      const a = e.target.closest("a[href^='#']");
      if (!a) return;
      e.preventDefault();
      cuerpo.querySelector(a.getAttribute("href"))?.scrollIntoView({ block: "start" });
    });
    arrastrable(caja, barra, () => contarHecho("arrastres"));  // js/comun.js
    return { caja, cuerpo, panel, desde: null };
  }

  function cerrar() {
    if (!v) return;
    v.caja.remove();
    contarHecho("cerradas");  // logros NO GRACIAS y ADBLOCKER, como las otras ventanitas
    if (location.hash.startsWith("#privacidad")) history.replaceState(history.state, "", location.pathname + location.search);
    if (v.desde?.isConnected) v.desde.focus({ preventScroll: true });
    v = null;
  }

  function abrir(parte = "", desde = null) {
    if (v) {
      if (v.caja.classList.contains("minimizada")) v.caja.querySelector(".ventanita-minimizar").click();
      ir(parte);
      v.caja.focus({ preventScroll: true });
      return;
    }
    v = crear();
    v.desde = desde;
    v.panel.append(nodo("p", "panel-cargando", "Abriendo privacidad_y_uso_de_datos.txt…"));
    document.body.append(v.caja);
    const techo = Math.max(56, document.querySelector(".franja-localidades")?.getBoundingClientRect().bottom || 0) + 8;
    // bajo el menú rojo si cabe; en el inicio el menú va más abajo, y ahí la ventana no baja de la pantalla
    const y = Math.max(56, Math.min(techo, innerHeight - v.caja.offsetHeight - 8));
    Object.assign(v.caja.style, { left: Math.max(8, (innerWidth - v.caja.offsetWidth) / 2) + "px", top: y + "px", zIndex: "900" });
    v.caja.focus({ preventScroll: true });
    window.sonidoEfecto?.("blip", { volumen: .12 });
    const esta = v;
    texto().then(html => {
      if (esta !== v) return;
      v.panel.innerHTML = html;  // el texto es del sitio (data/privacidad.html), no de quien visita
      armarBorrar(v.panel);
      ir(parte);
      document.dispatchEvent(new CustomEvent("bm:privacidad", { detail: { raiz: v.cuerpo } }));  // CLASES DE ÉTICA y su huevo (js/logros.js)
    }).catch(() => {
      pidiendo = null;
      v.panel.replaceChildren(nodo("p", "panel-cargando", "No se pudo abrir la política. Revisa tu conexión y vuelve a intentarlo."));
    });
  }
  const ir = parte => { if (parte && v) v.cuerpo.querySelector("#" + CSS.escape(parte))?.scrollIntoView({ block: "start" }); };

  function armarBorrar(raiz) {
    const botonBorrar = raiz.querySelector("#borrar-datos"), estadoBorrar = raiz.querySelector("#borrar-estado");
    let confirmando = false;
    botonBorrar?.addEventListener("click", () => {
      if (!confirmando) {
        confirmando = true;
        botonBorrar.textContent = "¿Seguro? Toca otra vez para borrar";
        return;
      }
      for (const almacen of [localStorage, sessionStorage]) {
        try { Object.keys(almacen).filter(k => k.startsWith("bm-")).forEach(k => almacen.removeItem(k)); } catch {}
      }
      // 17.3: también las copias de archivos del guardián de caché (sw.js), y el guardián mismo
      navigator.serviceWorker?.controller?.postMessage("borrar");
      navigator.serviceWorker?.getRegistrations().then(lista => lista.forEach(r => r.unregister())).catch(() => {});
      try { caches.keys().then(nombres => nombres.filter(n => n.startsWith("bm-")).forEach(n => caches.delete(n))); } catch {}
      botonBorrar.disabled = true;
      botonBorrar.textContent = "Listo: no queda nada guardado";
      estadoBorrar.textContent = "Se borró todo. Al recargar, el sitio parte de cero.";
      window.sonidoEfecto?.("ding", { volumen: .133 });  // 18.11: el «listo» del panel de control
    });
  }

  // #privacidad o #privacidad/fotos en la dirección: se abre al cargar (así llega /privacidad desde afuera)
  const desdeDireccion = () => { const m = location.hash.match(/^#privacidad(?:\/([\w-]+))?$/); if (m) abrir(m[1] || ""); };
  addEventListener("hashchange", desdeDireccion);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", desdeDireccion); else desdeDireccion();
  window.bmAbrirPrivacidad = abrir;
})();
