#!/usr/bin/env python3
"""Cursores del sitio (9.2): pixel art de verdad, un pixel del dibujo = un pixel de la pantalla.

Dibuja los 8 cursores en los 4 juegos de mouse que elige el selector de tema (BM//OS):
  basura      · contorno negro, relleno hueso, puño rojo (el por defecto)
  cromo       · plata de PS2 con franjas, contorno negro
  acido       · relleno negro, contorno verde ácido, como un monitor de fósforo
  radiactivo  · relleno verde ácido, contorno negro, puño magenta
La flecha es una mano que apunta en diagonal; el puntero de los enlaces, la mano rockera.
También escribe css/componentes/cursores.css con los puntos calientes.

Uso:  python3 herramientas/cursores.py            → escribe assets/cursores/<juego>/<cursor>.png
      python3 herramientas/cursores.py --muestra  → además, una lámina ampliada para revisar

Letras de los dibujos:
  X contorno · w relleno sin bisel · o relleno (con bisel automático: luz arriba/izquierda, sombra abajo/derecha)
  r acento (puño, arena, aro de prohibido, mango) · g vidrio · . transparente
Las figuras redondas (prohibido, lupa, mira) se calculan y su contorno se agrega solo.
Los puntos calientes (dónde «hace clic» cada cursor) están en css/componentes/cursores.css.
"""
import math
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "assets" / "cursores"

# ---- Manos dibujadas con formas (9.2) ----
# La flecha es una mano que apunta en diagonal, como un guantelete de videojuego: se arma con
# cápsulas y cajas en coordenadas de la mano (u a la derecha, v hacia la muñeca), se gira y se
# pasa a pixeles. Así el dedo queda en diagonal limpia y el contorno sale solo.
def capsula(a, b, r):
    (ax, ay), (bx, by) = a, b
    def f(u, v):
        dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy
        t = 0 if L == 0 else max(0, min(1, ((u-ax)*dx+(v-ay)*dy)/L))
        return math.hypot(u-(ax+t*dx), v-(ay+t*dy)) <= r
    return f
def caja(u0, u1, v0, v1, rad=0):
    def f(u, v):
        if not (u0 <= u <= u1 and v0 <= v <= v1): return False
        cu = min(max(u, u0+rad), u1-rad); cv = min(max(v, v0+rad), v1-rad)
        return math.hypot(u-cu, v-cv) <= rad + 1e-9
    return f

def dibujar(partes, angulo, punta, sin_linea=(), lineas=()):
    """partes: [(nombre, letra, forma)] en orden de prioridad. angulo en grados (positivo = gira a la izquierda).
    punta: punto local (u,v) que será el punto caliente."""
    a = math.radians(angulo); c, s = math.cos(a), math.sin(a)
    # local→pantalla: x = u*c + v*s ; y = -u*s + v*c   (girar a la izquierda)
    def a_pantalla(u, v): return (u*c + v*s, -u*s + v*c)
    def a_local(x, y): return (x*c - y*s, x*s + y*c)
    def nombre_en(x, y):
        u, v = a_local(x, y)
        for nombre, letra, forma in partes:
            if forma(u, v): return nombre, letra
        return None, "."
    # recorrer una ventana amplia y recortar
    W = 60; off = 30
    grid = [[nombre_en(x - off + .5 - 0, y - off + .5) for x in range(W)] for y in range(W)]
    filas = [y for y in range(W) if any(g[0] for g in grid[y])]
    cols = [x for x in range(W) if any(grid[y][x][0] for y in range(W))]
    y0, y1, x0, x1 = min(filas)-1, max(filas)+1, min(cols)-1, max(cols)+1
    g = [row[x0:x1+1] for row in grid[y0:y1+1]]
    H, Wd = len(g), len(g[0])
    m = [[g[y][x][1] for x in range(Wd)] for y in range(H)]
    # líneas entre partes
    for y in range(H):
        for x in range(Wd):
            n = g[y][x][0]
            if not n: continue
            for dx, dy in ((1,0),(0,1)):
                if x+dx < Wd and y+dy < H:
                    n2 = g[y+dy][x+dx][0]
                    if n2 and n2 != n and frozenset((n, n2)) not in sin_linea:
                        # la línea va en la parte de menor prioridad
                        orden = [p[0] for p in partes]
                        if orden.index(n) > orden.index(n2): m[y][x] = "X"
                        else: m[y+dy][x+dx] = "X"
    for (nombre, forma) in lineas:  # pliegues dibujados dentro de una parte
        for y in range(H):
            for x in range(Wd):
                if g[y][x][0] == nombre:
                    u, v = a_local(x + x0 - off + .5, y + y0 - off + .5)
                    if forma(u, v): m[y][x] = "X"
    # contorno exterior
    nuevo = [r[:] for r in m]
    for y in range(H):
        for x in range(Wd):
            if m[y][x] == ".":
                if any(0 <= x+dx < Wd and 0 <= y+dy < H and m[y+dy][x+dx] not in ".X" for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                    nuevo[y][x] = "X"
    # quitar filas/columnas vacías del borde
    while all(c == "." for c in nuevo[0]): nuevo.pop(0); y0 += 1
    while all(c == "." for c in nuevo[-1]): nuevo.pop()
    while all(r[0] == "." for r in nuevo): [r.pop(0) for r in nuevo]; x0 += 1
    while all(r[-1] == "." for r in nuevo): [r.pop() for r in nuevo]
    px, py = a_pantalla(*punta)
    caliente = (max(0, int(math.floor(px + off - x0))), max(0, int(math.floor(py + off - y0))))
    return nuevo, caliente

def flecha():
    partes = [
        ("pulgar", "o", capsula((-3.4, 18.5), (-3.0, 11.5), 2.1)),
        ("indice", "o", capsula((0, 2.4), (0, 13), 2.4)),
        ("medio", "o", caja(2.4, 5.1, 9.6, 17, 1.4)),
        ("anular", "o", caja(5.1, 7.8, 10.4, 17, 1.4)),
        ("menique", "o", caja(7.8, 10.2, 11.4, 17, 1.3)),
        ("mano", "o", caja(-5.0, 10.2, 14, 23, 3)),
        ("puno", "r", caja(-4.4, 9.6, 23, 27.5, 0)),
    ]
    sin = {frozenset(("indice", "mano")), frozenset(("pulgar","mano"))}
    return dibujar(partes, 40, (0, 0.3), sin, [("puno", lambda u, v: 24.9 <= v <= 25.7)])


# La mano rockera, a mano y derecha: índice y meñique arriba, el pulgar sobre el medio y el anular.
MANO = """
....XXXX.............
...XooooX............
...XooooX.......XXX..
...XooooX......XoooX.
...XooooX......XoooX.
...XooooX......XoooX.
...XooooX......XoooX.
...XooooX......XoooX.
...XooooXXXX...XoooX.
...XooooXoooXXXXoooX.
...XooooXoooXooXoooX.
...XooooXoooXooXoooX.
...XooooXXXXXXXXoooX.
..XooooooooooooXoooX.
.XoooooooooooooXoooX.
.XooooXXXXXXXXXXoooX.
.XoooooooooooooooooX.
.XoooooooooooooooooX.
.XoooooooooooooooooX.
.XoooooooooooooooooX.
.XoooooooooooooooooX.
..XoooooooooooooooX..
...XoooooooooooooX...
...XXXXXXXXXXXXXXX...
...XrrrrrrrrrrrrrX...
...XrrrrrrrrrrrrrX...
...XXXXXXXXXXXXXXX...
"""

TEXTO = """
www.www
wXXwXXw
.wwXww.
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
..wXw..
.wwXww.
wXXwXXw
www.www
"""

ESPERA = """
XXXXXXXXXXXXXXX
XrrrrrrrrrrrrrX
XXXXXXXXXXXXXXX
.XoooooooooooX.
.XoooooooooooX.
.XorrrrrrrrroX.
..XorrrrrrroX..
...XorrrrroX...
....XorrroX....
.....XoroX.....
......XoX......
......XoX......
.....XoooX.....
....XooroooX...
...XoooroooX...
..XoooorroooX..
.XooorrrrrrooX.
.XorrrrrrrrroX.
XXXXXXXXXXXXXXX
XrrrrrrrrrrrrrX
XXXXXXXXXXXXXXX
"""


def lienzo(ancho, alto):
    return [["."] * ancho for _ in range(alto)]


def contornear(m):
    """Agrega contorno X a todo lo transparente que toca un relleno o acento."""
    alto, ancho = len(m), len(m[0])
    nuevo = [fila[:] for fila in m]
    for y in range(alto):
        for x in range(ancho):
            if m[y][x] != ".":
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                vx, vy = x + dx, y + dy
                if 0 <= vx < ancho and 0 <= vy < alto and m[vy][vx] in "or":
                    nuevo[y][x] = "X"
                    break
    return nuevo


def prohibido():
    n, c = 21, 10
    m = lienzo(n, n)
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            d = math.hypot(x - c, y - c)
            if 6.0 <= d <= 8.8 or (d < 6.2 and abs((x - c) + (y - c)) <= 1):
                m[y][x] = "r"
    return contornear(m)


def lupa(signo):
    n, c = 22, 8
    m = lienzo(n, n)
    for y in range(n):
        for x in range(n):
            d = math.hypot(x - c, y - c)
            if 5.0 <= d <= 7.4:
                m[y][x] = "o"
            elif d < 5.0:
                m[y][x] = "g"
    for i in range(14, 20):  # mango en diagonal, dos pixeles de grueso
        for dx in (0, 1):
            if i + dx < n - 1:
                m[i][i + dx] = "r"
    m = contornear(m)
    for i in range(c - 3, c + 4):
        m[c][i] = "X"
        if signo == "+":
            m[i][c] = "X"
    return m


def mira():
    n, c = 23, 11
    m = lienzo(n, n)
    for i in range(1, n - 1):
        if abs(i - c) >= 4:
            m[c][i] = "o"
            m[i][c] = "o"
    m[c][c] = "r"
    return contornear(m)


def leer(texto):
    filas = [f for f in texto.strip("\n").split("\n")]
    ancho = max(len(f) for f in filas)
    return [list(f.ljust(ancho, ".")) for f in filas]


FLECHA, _ = flecha()

DIBUJOS = {
    "flecha": FLECHA,
    "mano": leer(MANO),
    "texto": leer(TEXTO),
    "espera": leer(ESPERA),
    "prohibido": prohibido(),
    "lupa-mas": lupa("+"),
    "lupa-menos": lupa("-"),
    "mira": mira(),
}


def hexa(c, a=255):
    c = c.lstrip("#")
    return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)


# Cada juego: contorno, relleno (por fila, para el cromo), luz, sombra, acento, vidrio y sombra proyectada.
JUEGOS = {
    "basura": {
        "X": "#0b0b0b", "o": lambda t: "#f1f0e9", "luz": "#ffffff", "sombra": "#aaa69c",
        "r": "#ff372f", "g": ("#2ff3ff", 70), "proyectada": 110,
    },
    "cromo": {
        "X": "#0b0b0b",
        # Franjas de cromo: blanco arriba, una banda oscura al medio y reflejo abajo
        "o": lambda t: "#ffffff" if t < .22 else "#c9d3e6" if t < .45 else "#6f7c99" if t < .58 else "#aab6cf" if t < .8 else "#e6ecf7",
        "luz": "#ffffff", "sombra": "#3f4860",
        "r": "#8f9bb5", "g": ("#d9e6ff", 90), "proyectada": 110,
    },
    "acido": {
        "X": "#c6ff1a", "o": lambda t: "#0b0b0b", "luz": "#3d5200", "sombra": "#000000",
        "r": "#c6ff1a", "g": ("#c6ff1a", 45), "proyectada": 0,
    },
    "radiactivo": {
        "X": "#0b0b0b", "o": lambda t: "#c6ff1a", "luz": "#f4ffc2", "sombra": "#6f9400",
        "r": "#ff2fd0", "g": ("#c6ff1a", 70), "proyectada": 110,
    },
}

# Respaldo de cada cursor si el navegador no carga la imagen
RESPALDO = {"flecha": "default", "mano": "pointer", "texto": "text", "espera": "wait", "prohibido": "not-allowed",
            "lupa-mas": "zoom-in", "lupa-menos": "zoom-out", "mira": "crosshair"}


def caliente(nombre, m):
    """Punto donde «hace clic» cada cursor: la punta del dedo en las manos, el centro en los demás."""
    if nombre in ("flecha", "mano"):
        return min(((x, y) for y, fila in enumerate(m) for x, c in enumerate(fila) if c != "."), key=lambda p: (p[0] + p[1]) if nombre == "flecha" else (p[1], p[0]))
    if nombre.startswith("lupa"):
        return (8, 8)
    return (len(m[0]) // 2, len(m) // 2)


def escribir_css():
    """css/componentes/cursores.css se genera aquí, con los puntos calientes calculados."""
    def bloque(juego):
        return "\n".join(f'    --cursor-{n}: url("/assets/cursores/{juego}/{n}.png") {caliente(n, m)[0]} {caliente(n, m)[1]}, {RESPALDO[n]};'
                         for n, m in DIBUJOS.items())
    otros = "\n".join(f'  :root[data-cursor="{j}"] {{\n{bloque(j)}\n  }}' for j in JUEGOS if j != "basura")
    css = f"""/* ==========================================================================
   Cursores (9.2, guante en 9.3): pixel art 1:1. ESTE ARCHIVO LO ESCRIBE herramientas/cursores.py:
   no lo editen a mano (cambien el dibujo allá y vuelvan a correrlo).
   Juegos: {", ".join(JUEGOS)} (se eligen en el selector de tema, clic en BM//OS).
   Cada regla del sitio usa var(--cursor-…) en vez de pointer, text, wait, etc.
   Las rutas parten de la raíz del dominio porque una variable con url() se
   resuelve donde se usa, no donde se define.
   ========================================================================== */
@layer sitio {{
  :root {{
{bloque("basura")}
  }}
{otros}
  @media (pointer: fine) {{
    html {{
      cursor: var(--cursor-flecha);
    }}
    a,
    button,
    summary,
    select,
    label,
    [role="button"] {{
      cursor: var(--cursor-mano);
    }}
    input:is([type="search"], [type="text"], :not([type])),
    textarea,
    [contenteditable] {{
      cursor: var(--cursor-texto);
    }}
    :disabled {{
      cursor: var(--cursor-prohibido);
    }}
  }}
}}
"""
    (RAIZ / "css" / "componentes" / "cursores.css").write_text(css)


def pintar(m, juego):
    alto, ancho = len(m), len(m[0])
    img = Image.new("RGBA", (ancho + 1, alto + 1), (0, 0, 0, 0))
    px = img.load()
    # Sombra proyectada de 1 pixel abajo a la derecha
    if juego["proyectada"]:
        for y in range(alto):
            for x in range(ancho):
                if m[y][x] != ".":
                    px[x + 1, y + 1] = (0, 0, 0, juego["proyectada"])
    for y in range(alto):
        for x in range(ancho):
            letra = m[y][x]
            if letra == ".":
                continue
            if letra == "X":
                color = hexa(juego["X"])
            elif letra == "r":
                color = hexa(juego["r"])
            elif letra == "g":
                color = hexa(*juego["g"])
            elif letra == "w":
                color = hexa(juego["o"](.1))
            else:
                vecino = lambda dx, dy: m[y + dy][x + dx] if 0 <= x + dx < ancho and 0 <= y + dy < alto else "."
                if vecino(1, 0) == "X" or vecino(0, 1) == "X":
                    color = hexa(juego["sombra"])
                elif vecino(-1, 0) == "X" or vecino(0, -1) == "X":
                    color = hexa(juego["luz"])
                else:
                    color = hexa(juego["o"](y / max(1, alto - 1)))
            px[x, y] = color
    return img


def main():
    for nombre_juego, juego in JUEGOS.items():
        carpeta = DESTINO / nombre_juego
        carpeta.mkdir(parents=True, exist_ok=True)
        for nombre, dibujo in DIBUJOS.items():
            pintar(dibujo, juego).save(carpeta / f"{nombre}.png", optimize=True)
    escribir_css()
    print(f"cursores: {len(JUEGOS)} juegos × {len(DIBUJOS)} cursores en assets/cursores/ y css/componentes/cursores.css")
    if "--muestra" in sys.argv:
        escala, celda = 6, 34
        lamina = Image.new("RGBA", (celda * escala * len(DIBUJOS), celda * escala * len(JUEGOS) * 2), (0, 0, 0, 255))
        for j, (nombre_juego, juego) in enumerate(JUEGOS.items()):
            for fondo, color in enumerate(((128, 128, 128, 255), (242, 240, 233, 255))):
                fila = j * 2 + fondo
                for i, dibujo in enumerate(DIBUJOS.values()):
                    img = pintar(dibujo, juego)
                    caja = Image.new("RGBA", (celda, celda), color if fondo else (16, 16, 16, 255))
                    caja.alpha_composite(img, (2, 2))
                    lamina.paste(caja.resize((celda * escala, celda * escala), Image.NEAREST), (i * celda * escala, fila * celda * escala))
        salida = Path(sys.argv[sys.argv.index("--muestra") + 1]) if len(sys.argv) > sys.argv.index("--muestra") + 1 else RAIZ / "muestra-cursores.png"
        lamina.save(salida)
        print("lámina:", salida)


if __name__ == "__main__":
    main()
