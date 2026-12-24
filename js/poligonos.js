// Polígonos (13.7): objetos 3D de pocos polígonos que giran sin parar, como los menús de PlayStation y
// las animaciones de la web de los 2000, dibujados sin librerías en un lienzo chico que se agranda con
// píxeles gruesos. Cada uno tiene que ver con su sección (un CD en la radio en vivo, un casete en la FM,
// un VHS en el archivo, un fanzine en Publicaciones, una memory card en los logros, una entrada en la
// Ticketera, una bolsa de basura en la cartelera y en el 404).
// Cómo se dibuja: se giran los vértices, se proyectan con perspectiva y se «pegan» a la grilla de píxeles
// (el temblor de los polígonos de la PlayStation), se ordenan de atrás
// hacia adelante (sin descartar las de espaldas: con el orden basta, y algún cruce es parte del encanto
// de la consola) y cada cara se pinta con uno de 5 tonos según cuánta luz le llega. Gira a 12 cuadros por
// segundo (en «doses», como animación de consola) y solo mientras se ve; con «Movimiento: no», quieto.
(() => {
  // ---- Modelos ----
  const caja = (a, b, c, tono = 0) => {  // medio ancho, medio alto, medio fondo
    const v = [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]];
    const f = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]].map(q => ({ q, tono }));
    return { v, f };
  };
  const prisma = (lados, r, alto, tono = 0, cx = 0, cy = 0, cz = 0, eje = "z") => {  // cilindro de pocos lados
    const v = [], f = [];
    for (let k = 0; k < lados; k++) {
      const a = k / lados * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
      const p1 = eje === "z" ? [cx + x, cy + y, cz - alto] : [cx + x, cy - alto, cz + y];
      const p2 = eje === "z" ? [cx + x, cy + y, cz + alto] : [cx + x, cy + alto, cz + y];
      v.push(p1, p2);
    }
    for (let k = 0; k < lados; k++) {
      const a = k * 2, b = ((k + 1) % lados) * 2;
      f.push({ q: [a, b, b + 1, a + 1], tono });
    }
    f.push({ q: Array.from({ length: lados }, (_, k) => k * 2), tono }, { q: Array.from({ length: lados }, (_, k) => k * 2 + 1), tono });
    return { v, f };
  };
  const unir = (...partes) => {
    const v = [], f = [];
    for (const p of partes) {
      const base = v.length;
      v.push(...p.v);
      f.push(...p.f.map(({ q, tono }) => ({ q: q.map(i => i + base), tono })));
    }
    return { v, f };
  };
  const esfera = (r, tono = 0, aplastar = 1) => {  // icosaedro: 20 caras
    const t = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, t);
    const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
      .map(([x, y, z]) => [x / n * r, y / n * r * aplastar, z / n * r]);
    const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(q => ({ q: q.reverse(), tono }));
    return { v, f };
  };
  const MODELOS = {
    cd: () => unir(prisma(14, 1, .05, 4), prisma(6, .3, .07, 3)),
    casete: () => unir(caja(1, .62, .14, 0), prisma(6, .2, .17, 4, -.42, .05, 0), prisma(6, .2, .17, 4, .42, .05, 0), caja(.7, .18, .16, 2)),
    vhs: () => unir(caja(1, .56, .2, 4), caja(.62, .22, .22, 1)),
    fanzine: () => {
      const m = unir(caja(.62, .82, .03, 4), caja(.6, .8, .05, 3));
      m.v.slice(8).forEach(p => { p[2] -= Math.abs(p[0]) * .25; });  // la tapa se abre un poco
      return m;
    },
    memory: () => unir(caja(.6, .82, .16, 4), caja(.44, .3, .18, 1)),
    entrada: () => unir(caja(1, .45, .03, 1), caja(.22, .45, .04, 3)),
    bolsa: () => {
      const m = unir(esfera(.9, 4, .82), prisma(5, .14, .22, 4, 0, -.92, 0, "y"));
      m.v.forEach(p => { p[0] *= 1 + (Math.sin(p[1] * 5) * .06); });  // arrugas
      return m;
    }
  };

  // Tonos: los del estilo elegido (de oscuro a claro), así el objeto cambia con la paleta
  const raiz = document.documentElement;
  const tonosDe = () => ["--rojo-sombra", "--rojo-oscuro", "--rojo-medio", "--rojo", "--rojo-claro", "--rojo-luz"]
    .map(v => getComputedStyle(raiz).getPropertyValue(v).trim()).filter(Boolean);
  const NEGROS = ["#0b0b0b", "#1d1d1d", "#2f2f2f", "#444", "#5d5d5d", "#7b7b7b"];

  function montar(lienzo) {
    const modelo = MODELOS[lienzo.dataset.modelo]?.();
    if (!modelo) return;
    const L = 72;  // resolución propia; el CSS la agranda con píxeles gruesos
    lienzo.width = lienzo.height = L;
    const ctx = lienzo.getContext("2d");
    let angulo = Math.random() * 6, tonos = tonosDe();
    new MutationObserver(() => { tonos = tonosDe(); dibujar(); }).observe(raiz, { attributes: true, attributeFilter: ["data-paleta"] });
    const luz = [-.4, -.7, -.6], nl = Math.hypot(...luz);
    function dibujar() {
      const rapidez = Number(lienzo.dataset.rapidez || 1);
      angulo += .09 * rapidez;  // una vuelta cada ~6 s, lento como los íconos 3D de los 2000
      const cy = Math.cos(angulo), sy = Math.sin(angulo), cx = Math.cos(.42), sx = Math.sin(.42);
      const v = modelo.v.map(([x, y, z]) => {
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;  // giro en Y
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;  // inclinación fija en X
        return [x1, y2, z2];
      });
      const p = v.map(([x, y, z]) => { const e = 2.6 / (z + 4); return [Math.round(L / 2 + x * e * L * .34), Math.round(L / 2 + y * e * L * .34), z]; });
      const caras = [];
      for (const { q, tono } of modelo.f) {
        const [A, B, C] = q.map(i => v[i]);
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, n = Math.hypot(nx, ny, nz) || 1;
        const brillo = Math.abs(nx * luz[0] + ny * luz[1] + nz * luz[2]) / n / nl;  // sin importar hacia dónde mira la cara
        caras.push({ q, tono, brillo, z: q.reduce((s, i) => s + v[i][2], 0) / q.length });
      }
      caras.sort((a, b) => b.z - a.z);
      ctx.clearRect(0, 0, L, L);
      ctx.lineJoin = "round";
      for (const { q, tono, brillo } of caras) {
        const paleta = tono === 4 ? NEGROS : tonos.length ? tonos : NEGROS;
        const base = tono === 4 ? 1 : tono;
        const i = Math.max(0, Math.min(paleta.length - 1, base + Math.round(brillo * 2.2)));
        ctx.beginPath();
        q.forEach((k, j) => j ? ctx.lineTo(p[k][0], p[k][1]) : ctx.moveTo(p[k][0], p[k][1]));
        ctx.closePath();
        ctx.fillStyle = paleta[i];
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.55)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    dibujar();
    bucleVisible(lienzo, 12, dibujar);
  }
  // Dónde va cada uno: junto al título de su sección (si la sección existe en la página)
  const LUGARES = [["#en-vivo", "cd"], ["#reproductor", "casete"], ["#archivo", "vhs"], ["#publicaciones", "fanzine"],
    ["#logros", "memory"], ["#a-la-venta", "entrada"], ["#cartelera", "bolsa"], [".error-404", "bolsa"]];
  for (const [selector, modelo] of LUGARES) {
    const seccion = document.querySelector(selector);
    const titular = seccion?.querySelector(".titular") || (seccion?.classList.contains("error-404") ? seccion : null);
    if (!titular || titular.querySelector(".modelo-3d")) continue;
    const lienzo = nodo("canvas", "modelo-3d");
    lienzo.dataset.modelo = modelo;
    lienzo.setAttribute("aria-hidden", "true");
    titular.append(lienzo);
    montar(lienzo);
  }
})();
