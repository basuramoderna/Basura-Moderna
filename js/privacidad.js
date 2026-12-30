// Privacidad (12.2): el botón borra todo lo que el sitio guardó en este navegador. Pide un segundo clic
// porque también borra los logros.
const botonBorrar = document.getElementById("borrar-datos");
const estadoBorrar = document.getElementById("borrar-estado");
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
