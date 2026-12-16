#!/usr/bin/env python3
"""Cursores del sitio (9.2): pixel art de verdad, un pixel del dibujo = un pixel de la pantalla.

Dibuja los 8 cursores en los 3 juegos de mouse que elige el selector de tema (BM//OS):
  basura  · contorno negro, relleno hueso, bisel rojo (el por defecto)
  cromo   · plata de PS2 con franjas, contorno negro
  acido   · relleno negro, contorno verde ácido, como un monitor de fósforo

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

FLECHA = """
X...........
XX..........
XoX.........
XooX........
XoooX.......
XooooX......
XoooooX.....
XooooooX....
XoooooooX...
XooooooooX..
XoooooooooX.
XooooooXXXXX
XoooXooX....
XooXXooX....
XoX..XooX...
XX...XooX...
X.....XooX..
......XooX..
.......XX...
"""

# La mano rockera: índice y meñique arriba, el pulgar sujeta los otros dos.
MANO = """
...XXX.............
..XoooX............
..XoooX............
..XoooX.......XX...
..XoooX......XooX..
..XoooX......XooX..
..XoooX......XooX..
..XoooX.XXX..XooX..
..XoooXXoooX.XooX..
..XoooXoooXXXXooX..
..XoooXoooXooXooX..
.XXoooXoooXooXooX..
XoooooooooooXoooX..
XoooooooooooXooooX.
XoXXXXXXXXXXoooooX.
XooooooooooooooooX.
XooooooooooooooooX.
XooooooooooooooooX.
.XooooooooooooooX..
..XrrrrrrrrrrrrX...
..XrrrrrrrrrrrrX...
...XXXXXXXXXXXX....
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
.wwXww.
wXXwXXw
www.www
"""

ESPERA = """
XXXXXXXXXXX
XrrrrrrrrrX
XXXXXXXXXXX
.XoooooooX.
.XorrrrroX.
..XorrroX..
...XoroX...
....XoX....
....XoX....
...XoooX...
..XoorooX..
.XoorrrooX.
.XorrrrroX.
XXXXXXXXXXX
XrrrrrrrrrX
XXXXXXXXXXX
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
    n, c = 17, 8
    m = lienzo(n, n)
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            d = math.hypot(x - c, y - c)
            if 4.4 <= d <= 6.6 or (d < 4.6 and abs((x - c) + (y - c)) <= 1):
                m[y][x] = "r"
    return contornear(m)


def lupa(signo):
    n, c = 17, 6
    m = lienzo(n, n)
    for y in range(n):
        for x in range(n):
            d = math.hypot(x - c, y - c)
            if 3.6 <= d <= 5.4:
                m[y][x] = "o"
            elif d < 3.6:
                m[y][x] = "g"
    for i in range(10, 15):  # mango en diagonal, dos pixeles de grueso
        for dx in (0, 1):
            if i + dx < n - 1:
                m[i][i + dx] = "r"
    m = contornear(m)
    for i in range(c - 2, c + 3):
        m[c][i] = "X"
        if signo == "+":
            m[i][c] = "X"
    return m


def mira():
    n, c = 17, 8
    m = lienzo(n, n)
    for i in range(1, n - 1):
        if abs(i - c) >= 3:
            m[c][i] = "o"
            m[i][c] = "o"
    m[c][c] = "r"
    return contornear(m)


def leer(texto):
    filas = [f for f in texto.strip("\n").split("\n")]
    ancho = max(len(f) for f in filas)
    return [list(f.ljust(ancho, ".")) for f in filas]


DIBUJOS = {
    "flecha": leer(FLECHA),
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
}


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
    print(f"cursores: {len(JUEGOS)} juegos × {len(DIBUJOS)} cursores en assets/cursores/")
    if "--muestra" in sys.argv:
        escala, celda = 8, 24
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
