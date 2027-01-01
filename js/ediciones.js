// ==========================================================================
// Ediciones de las tarjetas de artista (19.10), a la manera de las cartas de Balatro, con un shader propio.
// Cada tarjeta se pinta en un WebGL compartido (un solo contexto para toda la página) y se copia a su propio
// lienzo. Lo usan js/logros.js (tarjetaVisual) y debugeardo. Sin WebGL, queda el brillo de CSS de antes
// (css/componentes/tarjetas.css).
//
// Cómo se construye cada edición (mirando la grabación de Balatro, carta por carta):
//   BASE        el dibujo tal cual; solo el reflejo que sigue al mouse.
//   LAMINADA    el color se apaga y se corre a lavanda (el rojo pasa a magenta), con anillos finos
//               concéntricos que salen de arriba a la derecha y una franja de luz diagonal que cruza.
//   HOLOGRÁFICA un tinte rosado claro y una trama de triángulos y hexágonos; cada celda corre un poco el color
//               del dibujo y las líneas brillan en tornasol, que cambia con el ángulo (el mouse) y el tiempo.
//   POLICROMA   el tono de cada punto gira según dónde está (en diagonal) y con el tiempo: el dibujo se vuelve
//               arcoíris, más saturado; lo blanco queda casi blanco, con un dejo de color.
//   NEGATIVA    la luz se invierte pero el color se conserva corrido (rojo → dorado, azul → violeta): lo blanco
//               queda pizarra oscura, con un brillo tornasol que pasa.
// El vuelo (en logros.js y el CSS): se mece quieta, al pasar el mouse salta, crece y se inclina hacia el mouse.
// Con movimiento reducido no se anima: se pinta una vez y solo responde al mouse.
// ==========================================================================
(() => {
  const EDICION = { base: 0, laminada: 1, holografica: 2, policroma: 3, negativa: 4 };
  const quieto = () => typeof movimientoReducido !== "undefined" ? movimientoReducido.matches  // js/comun.js: el pie y el sistema
    : document.documentElement.classList.contains("quieto") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const VERTICE = "attribute vec2 p; varying vec2 v; void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }";
  const FRAGMENTO = `precision mediump float;
varying vec2 v;
uniform sampler2D uImg;
uniform float uT, uEd, uSobre;
uniform vec2 uRaton, uTam;
vec3 aHsv(vec3 c) { vec4 K = vec4(0., -1. / 3., 2. / 3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-10)), d / (q.x + 1e-10), q.x); }
vec3 aRgb(vec3 c) { vec3 p = abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.); return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 uv = v;
  vec4 tx = texture2D(uImg, uv);
  vec3 c = tx.rgb;
  float asp = uTam.x / uTam.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 m = uRaton;
  float t = uT;
  if (uEd > .5 && uEd < 1.5) {
    vec3 h = aHsv(c); h.x = fract(h.x - .06); h.y *= .55; c = aRgb(h);
    c = mix(c, c * vec3(.82, .8, 1.) + vec3(.14, .12, .24), .7);
    vec2 o = vec2((.8 + (m.x - .5) * .3) * asp, .14 + (m.y - .5) * .3), dv = p - o;
    float d = length(dv), r = fract(d * 9. - t * .25);
    float anillo = smoothstep(0., .05, r) * smoothstep(.16, .08, r);
    float rayo = pow(.5 + .5 * sin(atan(dv.y, dv.x) * 9. + t * .2), 6.);
    float f = fract((p.x * .7 + p.y) * 1.1 - t * .08 + m.x * .5);
    float franja = smoothstep(.36, .5, f) * smoothstep(.64, .5, f);
    c += vec3(.92, .94, 1.) * (anillo * .11 + rayo * .09 + franja * .22);
  } else if (uEd > 1.5 && uEd < 2.5) {
    vec2 q = p * 7.;
    vec3 k = vec3(q.y, dot(q, vec2(.866, .5)), dot(q, vec2(-.866, .5)));
    vec3 fr = fract(k), pi = floor(k), d = min(fr, 1. - fr);
    float linea = 1. - smoothstep(.01, .05, min(d.x, min(d.y, d.z)));
    float celda = azar(pi.xy + pi.z * 7.13);
    vec3 iris = aRgb(vec3(fract(celda * .4 + t * .04 + m.x * .4 + m.y * .2 + p.x * .2), .55, 1.));
    vec3 h = aHsv(c);
    h.x = fract(h.x + (celda - .5) * .3 * h.y);
    h.y *= .75;
    c = aRgb(h);
    c = mix(c, vec3(1., .9, .96), .3);
    c = mix(c, c * (iris * .5 + .62), .35 * h.y + .12);
    c = 1. - (1. - c) * (1. - iris * linea * .3);
  } else if (uEd > 2.5 && uEd < 3.5) {
    vec3 h = aHsv(c);
    h.x = fract(h.x + p.x * .3 + uv.y * .5 + t * .06 + m.x * .25);
    h.y = clamp(h.y * 1.35 + .1 * h.z, 0., 1.);
    c = aRgb(h);
  } else if (uEd > 3.5) {
    float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), l = (hi + lo) * .5;
    float sat = (hi - lo) / max(1e-4, 1. - abs(2. * l - 1.));
    float l2 = .13 + .8 * (1. - l), tono = fract(aHsv(c).x + .14);
    vec3 pr = clamp(abs(fract(tono + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.);
    c = l2 + sat * (pr - .5) * (1. - abs(2. * l2 - 1.));
    c += vec3(-.01, 0., .04) * (1. - sat);
    float b = sin(p.x * 3. + p.y * 2. - t * .6 + m.x * 2.) * .5 + .5;
    vec3 iris = aRgb(vec3(fract(p.x * .4 - p.y * .3 + t * .04), .5, 1.));
    c += iris * .16 * smoothstep(.55, 1., b);
  }
  c += pow(max(0., 1. - length((uv - m) * vec2(asp, 1.)) * 1.4), 3.) * .14 * uSobre;
  gl_FragColor = vec4(clamp(c, 0., 1.), tx.a);
}`;
  let gl = null, lienzoGl = null, prog = null, loc = {}, anda = null;
  const texturas = new Map(), activas = new Set(), visibles = new WeakSet();
  function iniciar() {
    if (anda !== null) return anda;
    try {
      lienzoGl = document.createElement("canvas");
      gl = lienzoGl.getContext("webgl", { premultipliedAlpha: false, alpha: true, antialias: false });
      if (!gl) return anda = false;
      const sombra = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      prog = gl.createProgram(); gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VERTICE)); gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FRAGMENTO)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const n of ["uImg", "uT", "uEd", "uSobre", "uRaton", "uTam"]) loc[n] = gl.getUniformLocation(prog, n);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      lienzoGl.addEventListener("webglcontextlost", e => { e.preventDefault(); anda = false; for (const c of activas) soltar(c); });
      return anda = true;
    } catch (e) { console.warn("Ediciones: sin WebGL, queda el brillo de CSS.", e); return anda = false; }
  }
  function textura(img) {
    const src = img.currentSrc || img.src;
    if (texturas.has(src)) return texturas.get(src);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    texturas.set(src, t);
    t.peso = img.naturalWidth * img.naturalHeight * 4;
    // tope de unos 64 MB de dibujos en la tarjeta de video: se sueltan los más viejos (si vuelven, se suben de nuevo)
    for (let total = [...texturas.values()].reduce((a, x) => a + x.peso, 0); total > 64e6 && texturas.size > 1;) {
      const [vieja, tv] = texturas.entries().next().value; total -= tv.peso; gl.deleteTexture(tv); texturas.delete(vieja);
    }
    return t;
  }
  function pintar(caja, t) {
    const e = caja._edicion, img = e.img;
    if (!img.complete || !img.naturalWidth) return;
    // el lienzo tiene la forma del dibujo y se acomoda en la caja igual que el <img> (object-fit), así que calza
    const r = img.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), nw = img.naturalWidth, nh = img.naturalHeight;
    const cabe = (getComputedStyle(img).objectFit === "cover" ? Math.max : Math.min)(r.width / nw, r.height / nh);
    const esc = Math.min(1, cabe * dpr), w = Math.max(1, Math.round(nw * esc)), h = Math.max(1, Math.round(nh * esc));
    if (e.lienzo.width !== w || e.lienzo.height !== h) { e.lienzo.width = w; e.lienzo.height = h; }
    if (lienzoGl.width < w || lienzoGl.height < h) { lienzoGl.width = Math.max(lienzoGl.width, w); lienzoGl.height = Math.max(lienzoGl.height, h); }
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, textura(img));
    gl.uniform1i(loc.uImg, 0); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uEd, EDICION[caja.dataset.rareza] || 0); gl.uniform1f(loc.uSobre, e.sobre);
    gl.uniform2f(loc.uRaton, e.x, e.y); gl.uniform2f(loc.uTam, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const x = e.lienzo.getContext("2d");
    x.clearRect(0, 0, w, h);
    x.drawImage(lienzoGl, 0, lienzoGl.height - h, w, h, 0, 0, w, h);
    if (!e.pintada) { e.pintada = true; caja.classList.add("edicion-lista"); }
  }
  function soltar(caja) { activas.delete(caja); caja.classList.remove("con-edicion", "edicion-lista"); caja._edicion?.lienzo.remove(); delete caja._edicion; }
  // El ritmo: la que tiene el mouse encima, a 60 cuadros; las demás que se ven, a 20; la BASE solo cuando cambia algo
  let cuadro = 0, andando = false;
  function bucle(ahora) {
    cuadro++;
    const t = ahora / 1000, calma = quieto();
    for (const caja of activas) {
      const e = caja._edicion;
      if (!caja.isConnected) { if (e.visto) soltar(caja); continue; }
      e.visto = true;
      if (!visibles.has(caja)) continue;
      const base = caja.dataset.rareza === "base";
      const toca = e.sucio || (!calma && !base && (e.sobre > 0 || cuadro % 3 === 0));
      if (toca || !e.pintada) { pintar(caja, calma ? 7 : t); e.sucio = false; }
    }
    if (activas.size) requestAnimationFrame(bucle); else andando = false;
  }
  const mirador = "IntersectionObserver" in window ? new IntersectionObserver(l => { for (const r of l) { if (r.isIntersecting) { visibles.add(r.target); if (r.target._edicion) r.target._edicion.sucio = true; } else visibles.delete(r.target); } }, { rootMargin: "80px" }) : null;
  // aplicar(caja): caja es un .tarjeta-bm con su <img> adentro. Devuelve false si no hay WebGL.
  function aplicar(caja) {
    if (caja._edicion || !iniciar()) return !!caja._edicion;
    const img = caja.querySelector("img"), lienzo = document.createElement("canvas");
    lienzo.className = "tarjeta-lienzo"; lienzo.setAttribute("aria-hidden", "true");
    caja.append(lienzo);
    caja._edicion = { img, lienzo, x: .5, y: .5, sobre: 0, sucio: true, pintada: false };
    caja.classList.add("con-edicion");
    const listo = () => { if (caja._edicion) caja._edicion.sucio = true; };
    img.addEventListener("load", listo);
    new MutationObserver(listo).observe(caja, { attributes: true, attributeFilter: ["data-rareza"] });
    activas.add(caja);
    if (mirador) mirador.observe(caja); else visibles.add(caja);
    if (!andando) { andando = true; requestAnimationFrame(bucle); }
    return true;
  }
  // mover(caja, x, y, sobre): dónde está el mouse (0 a 1) y si está encima
  function mover(caja, x, y, sobre) { const e = caja._edicion; if (!e) return; e.x = x; e.y = y; e.sobre = sobre ? 1 : 0; e.sucio = true; }
  // vuelo(caja, {zona, inclina}): como las cartas en la mano: se mece quieta; al pasar el mouse salta, crece y se
  // inclina hacia él, con la sombra corrida al otro lado (el CSS, en tarjetas.css). zona: dónde se sigue al mouse.
  function vuelo(caja, { zona = null, inclina = true } = {}) {
    const donde = zona || caja, MAX = 11;
    caja.classList.toggle("con-vuelo", inclina);
    caja.style.setProperty("--fase", (-Math.random() * 6).toFixed(2) + "s");
    caja.addEventListener("animationend", e => { if (e.animationName === "tarjeta-salta") caja.classList.remove("salta"); });
    donde.addEventListener("pointerenter", () => { if (inclina && !quieto()) caja.classList.add("sobre", "salta"); });
    donde.addEventListener("pointermove", e => {
      const r = caja.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      mover(caja, x, y, true);
      if (!inclina || quieto()) return;
      caja.classList.add("sobre");
      caja.style.setProperty("--rx", ((.5 - y) * MAX).toFixed(2) + "deg");
      caja.style.setProperty("--ry", ((x - .5) * MAX).toFixed(2) + "deg");
      caja.style.setProperty("--sx", ((.5 - x) * 14).toFixed(1) + "px");
    });
    donde.addEventListener("pointerleave", () => {
      mover(caja, .5, .5, false);
      caja.classList.remove("sobre", "salta");
      for (const v of ["--rx", "--ry", "--sx"]) caja.style.removeProperty(v);
    });
  }
  window.BM_EDICION = { aplicar, mover, vuelo };
})();
