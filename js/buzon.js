// Feedback y Registro (18.0): al mandar el formulario, la bandera del buzón sube y suena la tapa. El envío es el de
// siempre (js/feedback.js y js/registro.js).
(() => {
  const buzon = document.querySelector(".buzon");
  if (!buzon) return;
  document.addEventListener("submit", e => {
    if (!buzon.contains(e.target)) return;
    buzon.classList.add("enviando");
    window.sonidoEfecto?.("buzon", { volumen: .127 });  // 18.8: como el clic general
  }, true);
})();
