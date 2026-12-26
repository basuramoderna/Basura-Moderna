// /el_profesional (15.4): una imagen y un audio en bucle. Da el logro THE INVENTOR OF COITAL RELATIONS.
(() => {
  const audio = document.querySelector("audio");
  const sonar = () => {
    try { if (localStorage.getItem("bm-sonido") === "no") return; } catch {}
    audio.play().catch(() => {});  // sin un toque antes, el navegador puede no dejar: suena al primer toque
  };
  sonar();
  document.querySelector(".profesional").addEventListener("click", sonar);
  addEventListener("keydown", sonar, { once: true });
  pedirLogro("profesional");
})();
