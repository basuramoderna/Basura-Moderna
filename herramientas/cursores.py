#!/usr/bin/env python3
"""Cursores del sitio: pixel art de verdad, un pixel del dibujo = un pixel de la pantalla.

Catorce juegos de mouse, cada uno con su propia idea (no son el mismo dibujo pintado de otro color).
Todos tienen los 8 cursores: normal, enlace, texto, espera, prohibido, lupa +, lupa − y mira.

  basura   Rolinga             guante que apunta con nudillos suaves, mano rockera en los enlaces
  fosforo  Computín            monitor de fósforo verde: flecha de alambre, corchetes de selección, giro
  plata    Polnareff           cromo de PS2: flecha facetada, CD en los enlaces, destello de cuatro puntas de espera
  plaga    Plaga               la rata: flecha con cola, su cara en los enlaces, queso de espera
  tinta    Amador              flash de tatuaje: daga, corazón, calavera, aguja (antes «Tinta y aguja»)
  rosita   Rosita              vaporwave floral (11.1): flecha rosa pálido a celeste, un sol de atardecer
                               rayado en los enlaces, una flor de espera (reemplaza a «Horario de oficina»)
  bling    Bling               joyería (14.2): flecha tallada con pedrería, anillo con brillante, medallón
  neon     Neón                synthwave (14.2): flecha de tubo de neón hueco, palmera, casete
  marea    Marea               fondo marino (14.2): un pez que apunta, ancla, medusa
  kraft    Kraft               cartón (14.2): flecha corrugada con cinta de embalaje, tijeras, rollo de cinta
  xerox    Xerox               fotocopia (14.2): flecha en trama de puntos, clip, hoja impresa, marca de registro
  jugador, cachureo, estuche   (14.1) consola retro, cachureo de la calle y estuche de dibujo

Todos siguen la línea de los cursores de Windows 2000: pixel art sin suavizar, contorno oscuro de
1 pixel, flecha de unos 25 a 29 pixeles de alto y el resto de 20 a 28 (revisado en la 11.1).

Uso:  python3 herramientas/cursores.py            → assets/cursores/<juego>/<cursor>.png
                                                    y css/componentes/cursores.css (puntos calientes)
      python3 herramientas/cursores.py --muestra ruta.png   → además, una lámina ampliada para revisar

Los dibujos son matrices de letras. «X» es el contorno, «.» lo transparente y «o» el relleno
principal, que recibe un bisel automático (luz arriba a la izquierda, sombra abajo a la derecha).
Cada juego dice de qué color es cada letra. Las formas redondas o giradas se calculan.
"""
import math
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
# Tamaño de los cursores (9.6): las formas se dibujan más grandes, pero cada pixel sigue siendo un pixel.
ESCALA = 1.15  # más que esto, algunos cursores pasarían de 32 px y Chrome los esconde cerca de su barra
DESTINO = RAIZ / "assets" / "cursores"
CURSORES = ["flecha", "mano", "texto", "espera", "prohibido", "lupa-mas", "lupa-menos", "mira", "mapa", "arrastrar"]
VERSION = __import__("json").loads((RAIZ / "data" / "sitio.json").read_text(encoding="utf-8")).get("version", "1")
RESPALDO = {"flecha": "default", "mano": "pointer", "texto": "text", "espera": "wait", "prohibido": "not-allowed",
            "lupa-mas": "zoom-in", "lupa-menos": "zoom-out", "mira": "crosshair", "mapa": "grab", "arrastrar": "grabbing"}


# ======================================================================
# Herramientas de dibujo
# ======================================================================
def leer(texto):
    filas = texto.strip("\n").split("\n")
    ancho = max(len(f) for f in filas)
    return [list(f.ljust(ancho, ".")) for f in filas]


def lienzo(ancho, alto):
    return [["."] * ancho for _ in range(alto)]


def recortar(m):
    """Quita filas y columnas vacías del borde."""
    m = [f[:] for f in m]
    while m and all(c == "." for c in m[0]):
        m.pop(0)
    while m and all(c == "." for c in m[-1]):
        m.pop()
    while all(f[0] == "." for f in m):
        for f in m:
            f.pop(0)
    while all(f[-1] == "." for f in m):
        for f in m:
            f.pop()
    return m


def contornear(m, letra="X"):
    """Pone «letra» en todo lo transparente que toca algo pintado."""
    alto, ancho = len(m), len(m[0])
    m = [["."] * (ancho + 2)] + [["."] + f + ["."] for f in m] + [["."] * (ancho + 2)]
    nuevo = [f[:] for f in m]
    for y in range(alto + 2):
        for x in range(ancho + 2):
            if m[y][x] != ".":
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                vx, vy = x + dx, y + dy
                if 0 <= vx < ancho + 2 and 0 <= vy < alto + 2 and m[vy][vx] not in (".", letra):
                    nuevo[y][x] = letra
                    break
    return recortar(nuevo)


def agrandar(m):
    """Agranda un dibujo hecho a mano sin engordar sus pixeles: el relleno crece ESCALA veces, las
    líneas de adentro siguen siendo de 1 pixel y el contorno de afuera se vuelve a trazar."""
    alto, ancho = len(m), len(m[0])
    def afuera(x, y):
        return not (0 <= x < ancho and 0 <= y < alto) or m[y][x] == "."
    borde = {(x, y) for y in range(alto) for x in range(ancho)
             if m[y][x] == "X" and any(afuera(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    nuevo_ancho, nuevo_alto = round(ancho * ESCALA), round(alto * ESCALA)
    fuente = lambda i, total, viejo: min(viejo - 1, int((i + .5) * viejo / total))
    nuevo = lienzo(nuevo_ancho, nuevo_alto)
    for y in range(nuevo_alto):
        sy = fuente(y, nuevo_alto, alto)
        for x in range(nuevo_ancho):
            sx = fuente(x, nuevo_ancho, ancho)
            letra = m[sy][sx]
            if letra == "." or (sx, sy) in borde:
                continue
            if letra == "X":
                # una línea de adentro: solo la primera fila o columna de su bloque, para que siga fina
                primera_x = x == 0 or fuente(x - 1, nuevo_ancho, ancho) != sx
                primera_y = y == 0 or fuente(y - 1, nuevo_alto, alto) != sy
                vecinos_x = 0 < sx < ancho - 1 and m[sy][sx - 1] == "X" and m[sy][sx + 1] == "X"
                vecinos_y = 0 < sy < alto - 1 and m[sy - 1][sx] == "X" and m[sy + 1][sx] == "X"
                if not ((vecinos_x and primera_y) or (vecinos_y and primera_x) or (primera_x and primera_y)):
                    # relleno que había alrededor de la línea
                    letra = next((m[sy + dy][sx + dx] for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1))
                                  if 0 <= sx + dx < ancho and 0 <= sy + dy < alto and m[sy + dy][sx + dx] not in ".X"), "X")
            nuevo[y][x] = letra
    return contornear(nuevo)


def halo(m, letra="W"):
    """Segundo contorno por fuera, para que se vea sobre fondo negro y sobre fondo claro."""
    return contornear(m, letra)


def mascara(ancho, alto, dentro, letra="o"):
    """Pinta cada pixel cuyo centro cumple dentro(x, y) (que puede devolver la letra a usar).
    Las medidas van en el tamaño de diseño; el lienzo sale ESCALA veces más grande."""
    ancho, alto = math.ceil(ancho * ESCALA), math.ceil(alto * ESCALA)
    m = lienzo(ancho, alto)
    for y in range(alto):
        for x in range(ancho):
            r = dentro((x + .5) / ESCALA, (y + .5) / ESCALA)
            if r:
                m[y][x] = r if isinstance(r, str) else letra
    return m


def poligono(puntos):
    def dentro(x, y):
        hay = False
        for (x1, y1), (x2, y2) in zip(puntos, puntos[1:] + puntos[:1]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                hay = not hay
        return hay
    return dentro


def capsula(a, b, r):
    (ax, ay), (bx, by) = a, b
    def f(u, v):
        dx, dy = bx - ax, by - ay
        largo = dx * dx + dy * dy
        t = 0 if largo == 0 else max(0, min(1, ((u - ax) * dx + (v - ay) * dy) / largo))
        return math.hypot(u - (ax + t * dx), v - (ay + t * dy)) <= r
    return f


def caja(u0, u1, v0, v1, radio=0):
    def f(u, v):
        if not (u0 <= u <= u1 and v0 <= v <= v1):
            return False
        cu, cv = min(max(u, u0 + radio), u1 - radio), min(max(v, v0 + radio), v1 - radio)
        return math.hypot(u - cu, v - cv) <= radio + 1e-9
    return f


def circulo(cx, cy, r):
    return lambda u, v: math.hypot(u - cx, v - cy) <= r


def armar(partes, angulo=0, sin_linea=(), pliegues=()):
    """Arma una figura con partes [(nombre, letra, forma(u, v))], de la de más adelante a la de más atrás.
    Entre partes distintas dibuja una línea de contorno (salvo los pares de sin_linea); los pliegues son
    líneas extra [(parte, forma)] dentro de una parte. Gira la figura «angulo» grados a la izquierda."""
    a = math.radians(angulo)
    c, s = math.cos(a), math.sin(a)
    a_local = lambda x, y: ((x * c - y * s) / ESCALA, (x * s + y * c) / ESCALA)
    def parte_en(x, y):
        u, v = a_local(x, y)
        for nombre, letra, forma in partes:
            if forma(u, v):
                return nombre, letra
        return None, "."
    n, off = 90, 45
    g = [[parte_en(x - off + .5, y - off + .5) for x in range(n)] for y in range(n)]
    m = [[letra for _, letra in fila] for fila in g]
    orden = [p[0] for p in partes]
    for y in range(n):
        for x in range(n):
            nombre = g[y][x][0]
            if not nombre:
                continue
            for dx, dy in ((1, 0), (0, 1)):
                if x + dx < n and y + dy < n:
                    otro = g[y + dy][x + dx][0]
                    if otro and otro != nombre and frozenset((nombre, otro)) not in sin_linea:
                        if orden.index(nombre) > orden.index(otro):
                            m[y][x] = "X"
                        else:
                            m[y + dy][x + dx] = "X"
            for parte, forma in pliegues:
                if nombre == parte and forma(*a_local(x - off + .5, y - off + .5)):
                    m[y][x] = "X"
    return contornear(recortar(m))


# ======================================================================
# Piezas comunes (cada juego las colorea a su modo)
# ======================================================================
FLECHA_PUNTOS = [(0, 0), (0, 21), (5, 16.5), (9, 24.5), (12.2, 23), (8.4, 15.2), (15, 15.2)]


def flecha_base(letra="o"):
    return contornear(mascara(16, 25, poligono(FLECHA_PUNTOS), letra))


def ibeam(alto=22):
    filas = ["www.www", "wXXwXXw", ".wwXww."] + ["..wXw.."] * (alto - 6) + [".wwXww.", "wXXwXXw", "www.www"]
    return [list(f) for f in filas]


def reloj_arena():
    return leer("""
XXXXXXXXXXXXXXX
XrrrrrrrrrrrrrX
XXXXXXXXXXXXXXX
.XgggggggggggX.
.XgsssssssssgX.
..XgsssssssgX..
...XgsssssgX...
....XgsssgX....
.....XgsgX.....
......XgX......
......XgX......
.....XgggX.....
....XgggsgX....
...XggggsggX...
..XgggggsgggX..
.XggggssssssgX.
.XgsssssssssgX.
XXXXXXXXXXXXXXX
XrrrrrrrrrrrrrX
XXXXXXXXXXXXXXX
""")


def prohibido(aro="r", fondo=None):
    n, c = 21, 10.5
    def d(x, y):
        r = math.hypot(x - c, y - c)
        if 6.2 <= r <= 9.0 or (r < 6.4 and abs((x - c) - (y - c)) <= 1.2):
            return aro
        if fondo and r < 6.2:
            return fondo
        return None
    return contornear(mascara(n, n, d))


def lupa(signo, aro="o", vidrio="g", mango="r"):
    n, c = 22, 8.5
    def d(x, y):
        r = math.hypot(x - c, y - c)
        if 5.2 <= r <= 7.6:
            return aro
        if r < 5.2:
            return vidrio
        if capsula((13.6, 13.6), (19.5, 19.5), 1.6)(x, y):
            return mango
        return None
    m = contornear(mascara(n, n, d))
    # 13.9: el centro sale del vidrio ya dibujado (antes se calculaba y quedaba 1 px corrido abajo a la derecha)
    filas = [y for y, f in enumerate(m) if vidrio in f]
    columnas = [x for f in m for x, letra in enumerate(f) if letra == vidrio]
    cy, cx = (min(filas) + max(filas)) // 2, (min(columnas) + max(columnas)) // 2
    for i in range(-4, 5):
        m[cy][cx + i] = "X"
        if signo == "+":
            m[cy + i][cx] = "X"
    return m


def mira(linea="r", centro="r", hueco=5):
    n, c = 27, 13
    m = lienzo(n, n)
    for i in range(1, n - 1):
        if abs(i - c) >= hueco:
            m[c][i] = linea
            m[i][c] = linea
    m[c][c] = centro
    return contornear(m)


def alfiler(cabeza="o", centro="g"):
    """Para el mapa (9.6): un alfiler de ubicación; hace clic con la punta."""
    def d(x, y):
        if math.hypot(x - 7.5, y - 7.5) <= 2.4:
            return centro
        if math.hypot(x - 7.5, y - 7.5) <= 6.6 or poligono([(1.6, 9.6), (13.4, 9.6), (7.5, 20.5)])(x, y):
            return cabeza
        return None
    return contornear(mascara(15, 21, d))


def cruz_mover(letra="o"):
    """Para arrastrar el mapa (9.6): cuatro flechas que salen del centro."""
    c = 10
    puntos = [(c - 1.6, c - 1.6), (c - 1.6, 4), (c - 4.2, 4), (c, -.2), (c + 4.2, 4), (c + 1.6, 4), (c + 1.6, c - 1.6),
              (16, c - 1.6), (16, c - 4.2), (20.2, c), (16, c + 4.2), (16, c + 1.6), (c + 1.6, c + 1.6),
              (c + 1.6, 16), (c + 4.2, 16), (c, 20.2), (c - 4.2, 16), (c - 1.6, 16), (c - 1.6, c + 1.6),
              (4, c + 1.6), (4, c + 4.2), (-.2, c), (4, c - 4.2), (4, c - 1.6)]
    return contornear(mascara(21, 21, poligono(puntos), letra))


# ======================================================================
# 1. Rolinga (por defecto; antes «Mano de obra»)
# ======================================================================
def guante():
    """Mano que apunta en diagonal, vista por el dorso como el cursor de un videojuego: el índice estirado,
    el puño liso con tres nudillos suaves y dos pliegues grises apenas marcados. Abajo, la manga roja."""
    partes = [
        ("indice", "o", capsula((0, 2.3), (0, 12), 2.4)),
        ("valle1", "k", capsula((5.25, 12.9), (5.25, 14.2), .55)),
        ("valle2", "k", capsula((8.0, 13.3), (8.0, 14.6), .55)),
        ("nudillo1", "o", circulo(3.8, 11.9, 2.1)),
        ("nudillo2", "o", circulo(6.7, 12.1, 2.1)),
        ("nudillo3", "o", circulo(9.2, 12.7, 2.0)),
        ("puno", "o", caja(-2.6, 10.8, 11.6, 21.6, 3.6)),
        ("manga", "r", caja(-2.8, 11.2, 21.6, 26, 0.6)),
    ]
    mano = ["indice", "valle1", "valle2", "nudillo1", "nudillo2", "nudillo3", "puno"]
    sin = {frozenset((a, b)) for a in mano for b in mano if a != b}  # sin líneas por dentro: solo el contorno
    return armar(partes, 35, sin)


MANO_ROCK = leer("""
....XXXXX...............
...XoooooX..............
...XoooooX.........XXX..
...XoooooX........XoooX.
...XoooooX........XoooX.
...XoooooX........XoooX.
...XoooooX........XoooX.
...XoooooX........XoooX.
...XoooooX........XoooX.
...XoooooXXXXX....XoooX.
...XoooooXooooX...XoooX.
...XoooooXooooXXXXXoooX.
...XoooooXooooXoooXoooX.
...XoooooXooooXoooXoooX.
...XoooooXooooXoooXoooX.
...XoooooXXXXXXXXXXoooX.
..XoooooooooooooooXoooX.
.XooooooooooooooooXoooX.
.XooooooooooooooooXoooX.
.XooooXXXXXXXXXXXXooooX.
.XooooooooooooooooooooX.
.XooooooooooooooooooooX.
.XooooooooooooooooooooX.
.XooooooooooooooooooooX.
..XooooooooooooooooooX..
...XooooooooooooooooX...
...XXXXXXXXXXXXXXXXXX...
...XrrrrrrrrrrrrrrrrX...
...XrrrrrrrrrrrrrrrrX...
...XXXXXXXXXXXXXXXXXX...
""")


# ======================================================================
# 2. Computín (antes «Fósforo»): monitor verde, todo de alambre
# ======================================================================
def alambre(m):
    """Deja solo el borde de una figura (en «a») y el interior oscuro translúcido («n»), con halo negro."""
    alto, ancho = len(m), len(m[0])
    nuevo = lienzo(ancho, alto)
    for y in range(alto):
        for x in range(ancho):
            if m[y][x] == ".":
                continue
            borde = any(not (0 <= x + dx < ancho and 0 <= y + dy < alto) or m[y + dy][x + dx] == "."
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            nuevo[y][x] = "a" if borde else "n"
    return contornear(nuevo)


def fosforo_flecha():
    m = alambre(mascara(16, 25, poligono(FLECHA_PUNTOS)))
    for y in range(7, 13):  # el cursor de texto que parpadea, adentro de la flecha
        m[y][4] = "a"
    return m


def corchetes(n=21, brazo=7, centro=True):
    m = lienzo(n, n)
    for i in range(brazo):
        for g in (0, 1):
            for x, y in ((i, g), (g, i), (n - 1 - i, g), (n - 1 - g, i), (i, n - 1 - g), (g, n - 1 - i),
                         (n - 1 - i, n - 1 - g), (n - 1 - g, n - 1 - i)):
                m[y][x] = "a"
    if centro:
        c = n // 2
        for dx in (0, 1):
            for dy in (0, 1):
                m[c - 1 + dy][c - 1 + dx] = "a"
    return contornear(m)


def bloque_texto():
    return contornear([["a"] * 7 for _ in range(18)])


def giro():
    """Ocho rayitas en círculo, de la más brillante a la más apagada: el «cargando» de una terminal."""
    n, c = 21, 10.5
    def d(x, y):
        r = math.hypot(x - c, y - c)
        if not 4.2 <= r <= 9.2:
            return None
        ang = (math.degrees(math.atan2(y - c, x - c)) + 360 + 22.5) % 360
        sector, dentro = divmod(ang, 45)
        if not 9 <= dentro <= 36:
            return None
        return "abcdeeee"[int(sector)]
    return contornear(mascara(n, n, d))


def caja_tachada():
    n = 19
    m = lienzo(n, n)
    for i in range(n):
        for g in (0, 1):
            m[g][i] = m[n - 1 - g][i] = m[i][g] = m[i][n - 1 - g] = "a"
    for i in range(3, n - 3):
        m[i][i] = m[i][n - 1 - i] = "a"
    return contornear(m)


def lupa_alambre(signo):
    """Corchetes de selección con un + o un − adentro."""
    n = 21
    m = lienzo(n, n)
    for i in range(6):
        for g in (0, 1):
            for x, y in ((i, g), (g, i), (n - 1 - i, g), (n - 1 - g, i), (i, n - 1 - g), (g, n - 1 - i),
                         (n - 1 - i, n - 1 - g), (n - 1 - g, n - 1 - i)):
                m[y][x] = "a"
    c = n // 2
    for i in range(c - 4, c + 5):
        m[c][i] = "a"
        if signo == "+":
            m[i][c] = "a"
    return contornear(m)


# ======================================================================
# 3. Polnareff (antes Plata quemada): cromo de PS2
# ======================================================================
def plata_flecha():
    """Flecha de cromo partida en dos caras: clara a un lado del eje, oscura al otro."""
    ex, ey = 10.5, 19.5
    dentro = poligono(FLECHA_PUNTOS)
    return contornear(mascara(16, 25, lambda x, y: ("o" if x * ey - y * ex < 0 else "d") if dentro(x, y) else None))


def destello(radio=10.5, n=23):
    """Estrella de cromo de cuatro puntas, como las que flotan en los márgenes del sitio."""
    c = n / 2
    def d(x, y):
        u, v = abs(x - c), abs(y - c)
        if u ** (2 / 3) + v ** (2 / 3) > radio ** (2 / 3):
            return None
        r = math.hypot(u, v)
        return "w" if r < 1.8 else "o" if (x - c) * (y - c) <= 0 or r < 3 else "d"
    return contornear(mascara(n, n, d))


def disco():
    """Un CD con su brillo tornasol y el hoyo al medio."""
    n, c = 23, 11.5
    def d(x, y):
        r = math.hypot(x - c, y - c)
        if r > 10.4 or r < 1.8:
            return None
        if r < 3.6:
            return "t"
        ang = (math.degrees(math.atan2(y - c, x - c)) + 360) % 360
        if abs(ang - 225) < 12 and r > 4.5:
            return "w"
        return "efgh"[int(ang // 30) % 4]
    m = contornear(mascara(n, n, d))
    for y in range(len(m)):  # contorno también alrededor del hoyo
        for x in range(len(m[0])):
            if m[y][x] == "t" and any(m[y + dy][x + dx] == "." for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                m[y][x] = "X"
    return m


# ======================================================================
# 4. Plaga: la rata
# ======================================================================
def plaga_flecha():
    """Flecha de pelaje gris con una cola rosada larga que sale de la base y ondea."""
    base = mascara(32, 36, poligono(FLECHA_PUNTOS))
    alto, ancho = len(base), len(base[0])
    for i in range(400):
        t = i / 399
        x = (10.5 + 11 * t) * ESCALA
        y = (22.8 + 1.7 * math.sin(t * 10) * min(1, t * 3)) * ESCALA
        if 0 <= int(x) < ancho and 0 <= int(y) < alto and base[int(y)][int(x)] == ".":
            base[int(y)][int(x)] = "p"
    return contornear(recortar(base))


def cara_rata():
    """La cara de la rata de frente: orejas redondas rosadas por dentro, hocico en punta y nariz."""
    partes = [
        ("ojo1", "X", circulo(-2.6, 1.6, 1.15)), ("ojo2", "X", circulo(2.6, 1.6, 1.15)),
        ("nariz", "q", circulo(0, 9.2, 1.3)),
        ("int1", "p", circulo(-6, -3.4, 1.9)), ("int2", "p", circulo(6, -3.4, 1.9)),
        ("oreja1", "o", circulo(-6, -3.4, 3.4)), ("oreja2", "o", circulo(6, -3.4, 3.4)),
        ("cabeza", "o", lambda u, v: (u / 6.2) ** 2 + ((v - 1.5) / 5.6) ** 2 <= 1 or poligono([(-4.6, 4), (4.6, 4), (0, 10.4)])(u, v)),
    ]
    sin = {frozenset(p) for p in [("int1", "oreja1"), ("int2", "oreja2"), ("ojo1", "cabeza"), ("ojo2", "cabeza"), ("nariz", "cabeza")]}
    return armar(partes, 0, sin)


def queso():
    """Un trozo de queso con hoyos, de lado."""
    puntos = [(0, 9), (19, 2), (19, 15), (0, 15)]
    hoyos = [(5, 12, 1.6), (11, 9.5, 1.9), (15.5, 12.5, 1.4), (8.5, 14.2, 1.0)]
    def d(x, y):
        if not poligono(puntos)(x, y):
            return None
        if any(math.hypot(x - hx, y - hy) <= hr for hx, hy, hr in hoyos):
            return "z"
        return "v" if y < 2 + 7 * (19 - x) / 19 + 1.4 else "y"
    return contornear(mascara(20, 16, d))


# ======================================================================
# 5. Tinta y aguja: flash de tatuaje tradicional
# ======================================================================
def daga():
    """La daga del flash de tatuaje, apuntando en diagonal: hoja de hueso, guarda y pomo rojos."""
    hoja = poligono([(0, -0.5), (2.4, 4), (2.4, 13.2), (-2.4, 13.2), (-2.4, 4)])
    partes = [
        ("filo", "c", lambda u, v: -0.7 < u < 0.3 and 3 < v < 13),
        ("hoja", "b", hoja),
        ("guarda", "h", caja(-5.2, 5.2, 13.2, 15.4, 1)),
        ("mango", "k", caja(-1.5, 1.5, 15.4, 21.5, 0)),
        ("pomo", "h", circulo(0, 23, 2.1)),
    ]
    return halo(armar(partes, 45, {frozenset(("hoja", "filo"))}, [("mango", lambda u, v: abs((v - 15.4) % 2.2 - 1.1) < .35)]))


def corazon():
    n = 21
    def d(x, y):
        u, v = (x - 10.5) / 9.2, -(y - 9.0) / 9.2
        if (u * u + v * v - .55) ** 3 - u * u * v ** 3 > 0:
            return None
        return "i" if math.hypot(x - 6.2, y - 6.2) < 2.0 else "h"
    return halo(contornear(mascara(n, n, d)))


CALAVERA = leer("""
.....XXXXXXX.....
...XXbbbbbbbXX...
..XbbbbbbbbbbbX..
.XbbbbbbbbbbbbbX.
.XbbbbbbbbbbbbbX.
XbbbbbbbbbbbbbbbX
XbbXXXXbbbXXXXbbX
XbXXXXXXbXXXXXXbX
XbXXXrXXbXXXrXXbX
XbbXXXXbbbXXXXbbX
.XbbbbbbXbbbbbbX.
..XbbbbXXXbbbbX..
...XbbbbbbbbbX...
...XbXbXbXbXbX...
...XbXbXbXbXbX...
....XXXXXXXXX....
""")


def aguja():
    filas = ["W.W.W", "XWXWX", ".WXW."] + [".WXW."] * 14 + [".WrW.", "WrrrW", ".WrW.", "..W.."]
    return [list(f) for f in filas]


# ======================================================================
# 6. Rosita (11.1): vaporwave floral, rosa pálido y celeste
# ======================================================================
def flor():
    """Cinco pétalos rosados con una línea entre cada uno y el centro celeste."""
    c = 10.5
    partes = [("centro", "b", circulo(c, c, 2.9))]
    for i in range(5):
        a = math.radians(-90 + i * 72)
        partes.append((f"petalo{i}", "p", circulo(c + 5.4 * math.cos(a), c + 5.4 * math.sin(a), 4.1)))
    return armar([(n, l, (lambda f: (lambda u, v: f(u + c, v + c)))(f)) for n, l, f in partes])


def sol_rayado():
    """Sol de atardecer vaporwave: rosa arriba, celeste abajo, cortado por franjas que se ensanchan."""
    c, r = 10.5, 9.6
    franjas = [(11.4, 12.2), (13.6, 14.8), (16.0, 17.6), (18.4, 20.4)]
    def d(x, y):
        if math.hypot(x - c, y - c) > r or any(a <= y < b for a, b in franjas):
            return None
        return "p" if y < 7 else "l" if y < 11.4 else "b"
    return contornear(mascara(21, 21, d))


def rosita_flecha():
    """La flecha clásica, con el relleno en degradé de atardecer (lo pinta relleno_por_fila)."""
    return flecha_base()


def hexa(c):
    if isinstance(c, tuple):
        if len(c) == 4:
            return c
        base, a = c
        return hexa(base)[:3] + (a,)
    c = c.lstrip("#")
    return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255)


# ======================================================================
# 7. Juegos de la 14.1: uno por cada estilo nuevo (Blin-blin, Ola Sinte, Abisal, Cartón y Fotocopia)
#    y tres temáticos (juego retro, cachureo y estuche de dibujo)
# ======================================================================
def lapiz():
    """Lápiz de palo amarillo apuntando en diagonal: mina, madera, cuerpo, virola y goma."""
    partes = [
        ("mina", "k", poligono([(0, -0.5), (1.4, 3.2), (-1.4, 3.2)])),
        ("madera", "m", poligono([(0, -0.5), (3, 7), (-3, 7)])),
        ("cuerpo", "y", caja(-3, 3, 7, 19.5)),
        ("virola", "s", caja(-3.2, 3.2, 19.5, 22)),
        ("goma", "p", caja(-3, 3, 22, 25.5, 1.4)),
    ]
    return armar(partes, 45, pliegues=[("cuerpo", lambda u, v: abs(u) < .35)])


def spray():
    """Lata de spray con su boquilla y una nube de puntos."""
    puntos = [(-6.5, -10), (-8.5, -7.5), (-5, -12.5), (-9, -11), (-7, -13.8)]
    partes = [(f"punto{i}", "p", circulo(x, y, .9)) for i, (x, y) in enumerate(puntos)] + [
        ("boquilla", "k", caja(-1.2, 1.2, -10, -7.5)),
        ("tapa", "p", caja(-3.4, 3.4, -7.5, -4.2, 1.2)),
        ("etiqueta", "y", caja(-4.2, 4.2, -1, 4)),
        ("cuerpo", "s", caja(-4.2, 4.2, -4.2, 10, 1.2)),
    ]
    return armar(partes, 0)


def goma():
    """Goma de borrar de dos colores, ladeada."""
    return armar([("azul", "b", caja(-7, -0.5, -3.2, 3.2, .8)), ("blanca", "o", caja(-0.5, 7, -3.2, 3.2, .8))], 25)


def mando():
    """Control de consola: cruceta a la izquierda y dos botones a la derecha."""
    partes = [
        ("cruz1", "X", caja(-7, -3, -.6, .6)), ("cruz2", "X", caja(-5.6, -4.4, -2, 2)),
        ("b1", "r", circulo(4.2, -.9, 1.15)), ("b2", "r", circulo(6.6, .9, 1.15)),
        ("cuerpo", "o", lambda u, v: capsula((-6, 0), (6, 0), 4.4)(u, v) or capsula((-6.5, 1), (-8, 5.5), 2.6)(u, v) or capsula((6.5, 1), (8, 5.5), 2.6)(u, v)),
    ]
    return armar(partes, 0, {frozenset(("cruz1", "cruz2"))})


def cartucho():
    """Cartucho de consola, con su etiqueta y las ranuras de abajo."""
    partes = [
        ("etiqueta", "l", caja(-5, 5, -4.5, 3.5, .5)),
        ("ranuras", "d", lambda u, v: -5.5 < u < 5.5 and 6.5 < v < 8.5 and abs(u % 2 - 1) < .45),
        ("cuerpo", "o", lambda u, v: caja(-7, 7, -8, 9, 1)(u, v) and not (u > 4.5 and v < -5.5)),
    ]
    return armar(partes, 0)


def bolsa():
    """Bolsa de basura negra amarrada arriba, con un brillo."""
    partes = [
        ("brillo", "h", lambda u, v: ((u + 3.2) / 1.3) ** 2 + ((v - 1) / 3.6) ** 2 <= 1),
        ("nudo", "b", poligono([(-1.6, -4.6), (1.6, -4.6), (3.8, -9), (0, -7.2), (-3.8, -9)])),
        ("cuerpo", "b", lambda u, v: (u / 7.6) ** 2 + ((v - 2.2) / 7.2) ** 2 <= 1),
    ]
    return armar(partes, 0, {frozenset(("nudo", "cuerpo"))})


def lata():
    """Lata aplastada con su franja de color."""
    partes = [
        ("boca", "k", lambda u, v: (u / 3.6) ** 2 + ((v + 7.3) / 1) ** 2 <= 1),
        ("tapa", "w", lambda u, v: (u / 5) ** 2 + ((v + 7.3) / 1.7) ** 2 <= 1),
        ("franja", "r", lambda u, v: -5 <= u <= 5 and -2 + u * .25 <= v <= 2.5 + u * .25),
        ("cuerpo", "s", lambda u, v: -5 <= u <= 5 and -7.3 <= v <= 8 - abs(u) * .2),
    ]
    return armar(partes, -12)


# 14.2: los juegos de la 14.1 que eran otro dibujo pintado de otro color tienen ahora sus propias formas
def bling_flecha():
    """Flecha de joyería: tres caras talladas (clara, dorada y oscura) y pedrería en el eje."""
    dentro = poligono(FLECHA_PUNTOS)
    piedras = [(2.2, 6.5), (3.4, 10.5), (4.7, 14.2)]
    def d(x, y):
        if not dentro(x, y):
            return None
        if any(math.hypot(x - px, y - py) <= .95 for px, py in piedras):
            return "e"
        ang = math.degrees(math.atan2(y, x + 1e-9))
        return "d" if ang < 58 else "o" if ang < 75 else "w"
    return contornear(mascara(16, 25, d))


def anillo():
    """Anillo de oro con un brillante tallado encima."""
    partes = [
        ("brillo", "e", poligono([(0, -11), (3.6, -7.8), (0, -4.4), (-3.6, -7.8)])),
        ("engaste", "d", caja(-2.6, 2.6, -5, -3.2)),
        ("aro", "o", lambda u, v: 4.4 <= math.hypot(u, v + 2 - 5) <= 7.4),
    ]
    return armar(partes, 0, pliegues=[("brillo", lambda u, v: abs(u) < .3 or abs(v + 7.8) < .3)])


def medallon():
    """Medallón de oro con una estrella grabada y su argolla."""
    partes = [
        ("estrella", "e", lambda u, v: abs(u) ** (2 / 3) + abs(v - 2) ** (2 / 3) <= 4.6 ** (2 / 3)),
        ("disco", "o", circulo(0, 2, 8.6)),
        ("argolla", "d", lambda u, v: 1.2 <= math.hypot(u, v + 8.4) <= 2.7),
    ]
    return armar(partes, 0)


def neon_flecha():
    """Tubo de neón con forma de flecha: borde de color, alma blanca y el centro vacío."""
    dentro, lados = poligono(FLECHA_PUNTOS), list(zip(FLECHA_PUNTOS, FLECHA_PUNTOS[1:] + FLECHA_PUNTOS[:1]))
    def al_borde(x, y):
        def tramo(x1, y1, x2, y2):
            dx, dy = x2 - x1, y2 - y1
            t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
            return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
        return min(tramo(*a, *b) for a, b in lados)
    def d(x, y):
        if not dentro(x, y):
            return None
        r = al_borde(x, y)
        return "p" if r < 1.3 else "w" if r < 2.5 else None
    return contornear(mascara(16, 25, d))


def palmera():
    """Palmera de atardecer: tronco curvo y cinco hojas que caen."""
    copa = (2, -6.5)
    hojas = [(-7.5, -3.2), (-5.8, -10.2), (1.6, -12.2), (8.4, -9.6), (9.4, -3.4)]
    nombres = [f"hoja{i}" for i in range(len(hojas))]
    partes = [(n, "p", capsula(copa, h, 1.6)) for n, h in zip(nombres, hojas)] + [
        ("coco", "l", circulo(1, -4.6, 1.4)),
        ("tronco", "b", lambda u, v: -6.5 <= v <= 9 and abs(u - 2 * ((9 - v) / 15.5) ** 2) <= 1.2 + (v + 6.5) * .035),
    ]
    return armar(partes, 0, {frozenset((a, b)) for a in nombres for b in nombres})


def casete():
    """Casete: dos carretes con su cinta, la ventana, la etiqueta y la base."""
    partes = [
        ("carrete1", "w", lambda u, v: 1 <= math.hypot(u + 4.2, v + .6) <= 2.3),
        ("carrete2", "w", lambda u, v: 1 <= math.hypot(u - 4.2, v + .6) <= 2.3),
        ("ventana", "d", caja(-7.4, 7.4, -3.4, 2.2, .6)),
        ("etiqueta", "b", caja(-9.2, 9.2, -6.6, -4)),
        ("base", "l", poligono([(-6.2, 7.6), (6.2, 7.6), (4.6, 4.6), (-4.6, 4.6)])),
        ("cuerpo", "p", caja(-10.6, 10.6, -7.6, 7.6, 1)),
    ]
    return armar(partes, 0)


def pez_flecha():
    """Pez que nada hacia arriba a la izquierda: la punta de la cabeza hace de flecha."""
    cuerpo = lambda u, v: (u / 4.4) ** 2 + (v / 10.5) ** 2 <= 1 or poligono([(0, -13), (2.8, -8), (-2.8, -8)])(u, v)
    partes = [
        ("ojo", "X", circulo(-1.3, -7.2, .8)),
        ("aleta", "d", poligono([(0, 7), (6, 15), (0, 12), (-6, 15)])),
        ("panza", "w", lambda u, v: u > 1 and cuerpo(u, v)),
        ("cuerpo", "o", cuerpo),
    ]
    return armar(partes, 45, {frozenset(("panza", "cuerpo"))}, pliegues=[("cuerpo", lambda u, v: abs(v + 4.6) < .35 and abs(u) < 3.8)])


def ancla():
    """Ancla: argolla, cepo, caña y los brazos con sus uñas."""
    piezas = {
        "argolla": lambda u, v: 1.1 <= math.hypot(u, v + 9.8) <= 2.6,
        "cepo": caja(-5.8, 5.8, -6.8, -5.1),
        "cana": caja(-1.15, 1.15, -7.4, 9),
        "brazos": lambda u, v: 6.3 <= math.hypot(u, v - 1.2) <= 8.2 and v > 3.4,
        "unas": lambda u, v: poligono([(-10, 2.6), (-5.6, 5.2), (-8.8, 8)])(u, v) or poligono([(10, 2.6), (5.6, 5.2), (8.8, 8)])(u, v),
    }
    return armar([(n, "o", f) for n, f in piezas.items()], 0, {frozenset((a, b)) for a in piezas for b in piezas})


def medusa():
    """Medusa: campana con puntos que brillan y tentáculos ondulados."""
    tentaculos = lambda u, v: 1 <= v <= 11.5 and any(abs(u - (x0 + math.sin(v * .9 + x0) * 1.2)) <= .6 for x0 in (-5, -2.4, .2, 2.8, 5.4))
    partes = [
        ("puntos", "w", lambda u, v: any(math.hypot(u - px, v - py) <= .85 for px, py in ((-3.6, -3), (0, -6), (3.6, -3.4), (-1, -1.6), (2.2, -.8)))),
        ("campana", "o", lambda u, v: v <= 1 and (u / 8.2) ** 2 + ((v - 1) / 9.2) ** 2 <= 1),
        ("tentaculos", "d", tentaculos),
    ]
    return armar(partes, 0, {frozenset(("puntos", "campana"))})


def kraft_flecha():
    """Flecha cortada de una caja: cartón corrugado a rayas y una cinta de embalaje cruzada."""
    dentro = poligono(FLECHA_PUNTOS)
    def d(x, y):
        if not dentro(x, y):
            return None
        if 9.5 <= y + x * .45 <= 13:
            return "t"
        return "k" if int(x * ESCALA) % 3 == 0 else "o"
    return contornear(mascara(16, 25, d))


def tijeras():
    """Tijeras abiertas: dos hojas de acero cruzadas y los mangos de colores."""
    partes = [
        ("eje", "k", circulo(0, 0, 1.1)),
        ("hoja1", "s", poligono([(-1.6, 1.2), (1.2, -1.2), (-6.6, -11.5), (-8.2, -10.4)])),
        ("hoja2", "s", poligono([(1.6, 1.2), (-1.2, -1.2), (6.6, -11.5), (8.2, -10.4)])),
        ("mango1", "r", lambda u, v: 1.5 <= math.hypot(u - 4.6, v - 7) <= 3.4),
        ("mango2", "r", lambda u, v: 1.5 <= math.hypot(u + 4.6, v - 7) <= 3.4),
        ("brazo1", "r", capsula((.6, 1), (3.2, 4.6), 1.05)),
        ("brazo2", "r", capsula((-.6, 1), (-3.2, 4.6), 1.05)),
    ]
    return armar(partes, 0, {frozenset(("mango1", "brazo1")), frozenset(("mango2", "brazo2"))})


def cinta_rollo():
    """Rollo de cinta de embalaje con la punta suelta colgando."""
    partes = [
        ("carton", "o", lambda u, v: 3.2 <= math.hypot(u, v) <= 4.6),
        ("cinta", "y", lambda u, v: 4.6 < math.hypot(u, v) <= 9.2 or (7.4 <= u <= 9.2 and 0 <= v <= 12.5)),
    ]
    return armar(partes, 0)


def xerox_flecha():
    """Flecha fotocopiada: trama de puntos y una copia corrida en gris detrás, como cuando la hoja se mueve."""
    chica = [(x * .9, y * .9) for x, y in FLECHA_PUNTOS]  # con la copia corrida y el halo no pasa de 32 px
    dentro = poligono(chica)
    corrida = poligono([(x + 1.8, y + 1.2) for x, y in chica])
    def d(x, y):
        if dentro(x, y):
            return "k" if (round(x * ESCALA) % 3 == 1 and round(y * ESCALA) % 3 == 1) else "o"
        return "c" if corrida(x, y) else None
    return contornear(mascara(17, 23.5, d))


def clip():
    """Clip de oficina: el alambre doblado en dos vueltas."""
    estadio = lambda cx, cy, r, h: (lambda u, v: abs(math.hypot(u - cx, max(abs(v - cy) - h, 0)) - r) <= .75)
    afuera, adentro = estadio(0, 0, 4.2, 6.6), estadio(.4, -1.8, 2.4, 5.2)
    def d(u, v):
        return (afuera(u, v) and not (u < 0 and 1.5 < v < 9)) or (adentro(u, v) and not (u > 0 and v > 1.5))
    return armar([("alambre", "o", d)], 30)


def hoja_impresa():
    """Hoja recién salida de la fotocopiadora, con su texto y la esquina doblada."""
    partes = [
        ("esquina", "c", poligono([(3, -10), (7.6, -5.4), (3, -5.4)])),
        ("texto", "k", lambda u, v: -5.2 <= u <= 4.6 and any(abs(v - y0) <= .45 for y0 in (-2.8, -.2, 2.4, 5)) and not (v > 4 and u > 1)),
        ("titulo", "k", caja(-5.2, 0.6, -7, -5.6)),
        ("hoja", "o", lambda u, v: caja(-7.6, 7.6, -10, 10)(u, v) and u - v <= 13),
    ]
    return armar(partes, 0, {frozenset(("texto", "hoja")), frozenset(("titulo", "hoja"))})


def registro():
    """Marca de registro de imprenta: círculo, cruz que lo atraviesa y el centro lleno."""
    n, c = 23, 11.5
    def d(x, y):
        r = math.hypot(x - c, y - c)
        if r <= 2.2 or 5.3 <= r <= 6.5 or ((abs(x - c) <= .55 or abs(y - c) <= .55) and r <= 10.6):
            return "o"
        return None
    return contornear(mascara(n, n, d))


def pixel_flecha():
    """La flecha de los juegos de antes, sin agrandar: pixeles gordos y borde negro."""
    return contornear(mascara(13, 20, poligono([(0, 0), (0, 17), (4, 13.5), (7, 19.5), (9.5, 18.5), (6.6, 12.5), (12, 12.5)])))


JUEGOS = {
    "basura": {
        "nombre": "Rolinga",
        "dibujos": {"flecha": guante(), "mano": MANO_ROCK, "texto": ibeam(), "espera": agrandar(reloj_arena()),
                    "prohibido": prohibido(), "lupa-mas": lupa("+"), "lupa-menos": lupa("-"), "mira": mira(),
                    "mapa": alfiler("r", "o"), "arrastrar": cruz_mover()},
        "colores": {"X": "#0b0b0b", "o": "#f1f0e9", "r": "#ff372f", "w": "#f1f0e9", "s": "#ff372f", "k": "#bdb9ae",
                    "g": ("#2ff3ff", 70)},
        "luz": "#ffffff", "sombra": "#aaa69c", "proyectada": 110,
    },
    "fosforo": {
        "nombre": "Computín",
        "dibujos": {"flecha": fosforo_flecha(), "mano": corchetes(), "texto": bloque_texto(), "espera": giro(),
                    "prohibido": caja_tachada(), "lupa-mas": lupa_alambre("+"), "lupa-menos": lupa_alambre("-"),
                    "mira": mira("a", "a", 3), "mapa": alambre(mascara(15, 21, lambda x, y: math.hypot(x - 7.5, y - 7.5) <= 6.6 or poligono([(1.6, 9.6), (13.4, 9.6), (7.5, 20.5)])(x, y))),
                    "arrastrar": alambre(cruz_mover())},
        "colores": {"X": "#000000", "a": "#c6ff1a", "n": ("#000000", 150), "b": "#a6d816", "c": "#7fa812",
                    "d": "#5a780d", "e": "#3d5209"},
        "proyectada": 0,
    },
    "plata": {
        "nombre": "Polnareff",
        "dibujos": {"flecha": plata_flecha(), "mano": disco(), "texto": ibeam(), "espera": destello(),  # 12.8: intercambiados
                    "prohibido": prohibido("o"), "lupa-mas": lupa("+", "o", "g", "d"), "lupa-menos": lupa("-", "o", "g", "d"),
                    "mira": mira("o", "w", 4), "mapa": alfiler("o", "w"), "arrastrar": cruz_mover()},
        "colores": {"X": "#0b0b0b", "o": "#d7deec", "d": "#6f7c99", "w": "#ffffff", "e": "#ffd6f5", "f": "#cfeeff",
                    "g": ("#d9e6ff", 110), "h": "#fff1c2", "t": ("#ffffff", 60)},
        "luz": "#ffffff", "sombra": "#4a5470", "proyectada": 110,
        "relleno_por_fila": lambda t: "#ffffff" if t < .2 else "#d7deec" if t < .46 else "#8d98b3" if t < .58 else "#c3cce0",
    },
    "plaga": {
        "nombre": "Plaga",
        "dibujos": {"flecha": plaga_flecha(), "mano": cara_rata(), "texto": ibeam(), "espera": queso(),
                    "prohibido": prohibido("p"), "lupa-mas": lupa("+", "o", "g", "p"), "lupa-menos": lupa("-", "o", "g", "p"),
                    "mira": mira("p", "o"), "mapa": alfiler("p", "q"), "arrastrar": cruz_mover()},
        "colores": {"X": "#1b1716", "o": "#9b958c", "p": "#ff9ab8", "q": "#e0577f", "w": "#ff9ab8",
                    "y": "#ffd23f", "v": "#fff09a", "z": "#c7951a", "g": ("#fff3d6", 90)},
        "luz": "#c9c3b8", "sombra": "#5e5953", "proyectada": 110,
    },
    "tinta": {
        "nombre": "Amador",
        "dibujos": {"flecha": daga(), "mano": corazon(), "texto": aguja(), "espera": halo(agrandar(CALAVERA)),
                    "prohibido": halo(prohibido("o")), "lupa-mas": halo(lupa("+", "o", "g", "o")),
                    "lupa-menos": halo(lupa("-", "o", "g", "o")), "mira": halo(mira("o", "o", 3)),
                    "mapa": halo(alfiler("h", "i")), "arrastrar": halo(cruz_mover())},
        "colores": {"X": "#0b0b0b", "W": "#f4f2ea", "o": "#d4142e", "h": "#d4142e", "i": "#ffffff", "b": "#f4ecd6",
                    "r": "#d4142e", "g": ("#2a9d5c", 140), "c": "#bdb39a", "k": "#0b0b0b"},
        "luz": "#ff6b7d", "sombra": "#6e0614", "proyectada": 0,
    },
    "rosita": {
        "nombre": "Rosita",
        "dibujos": {"flecha": rosita_flecha(), "mano": sol_rayado(), "texto": ibeam(), "espera": flor(),  # 12.8: intercambiados
                    "prohibido": prohibido("p"), "lupa-mas": lupa("+", "b", "g", "p"), "lupa-menos": lupa("-", "b", "g", "p"),
                    "mira": mira("p", "b", 4), "mapa": alfiler("p", "b"), "arrastrar": cruz_mover("b")},
        "colores": {"X": "#2b1a3d", "o": "#ffd3e4", "p": "#ffb7d2", "l": "#e2c4f2", "b": "#9fdcff", "w": "#ffe4ef",
                    "g": ("#d8f3ff", 150)},
        "luz": "#ffffff", "sombra": "#b98fc9", "proyectada": 110,
        "relleno_por_fila": lambda t: "#ffd0e3" if t < .34 else "#f0cbec" if t < .55 else "#cfd8fb" if t < .72 else "#aee2ff",
    },
    # ---- 14.1 ----
    "bling": {
        "nombre": "Bling",
        "dibujos": {"flecha": bling_flecha(), "mano": anillo(), "texto": ibeam(), "espera": medallon(),
                    "prohibido": prohibido("o"), "lupa-mas": lupa("+", "o", "g", "d"), "lupa-menos": lupa("-", "o", "g", "d"),
                    "mira": mira("o", "e", 4), "mapa": alfiler("o", "e"), "arrastrar": cruz_mover()},
        "colores": {"X": "#2b1700", "o": "#ffd54f", "d": "#b86e00", "w": "#fffbe6", "e": "#e9fcff", "f": "#ffc83d",
                    "g": ("#fff0b3", 110), "h": "#ff9f1a", "t": ("#ffffff", 60)},
        "luz": "#fffbe6", "sombra": "#8a5200", "proyectada": 110,
        "relleno_por_fila": lambda t: "#fff3c4" if t < .2 else "#ffd54f" if t < .46 else "#e08a00" if t < .58 else "#ffc83d",
    },
    "neon": {
        "nombre": "Neón",
        "dibujos": {"flecha": halo(neon_flecha(), "g"), "mano": halo(palmera(), "g"), "texto": ibeam(), "espera": casete(),
                    "prohibido": prohibido("p"), "lupa-mas": lupa("+", "b", "g", "p"), "lupa-menos": lupa("-", "b", "g", "p"),
                    "mira": mira("p", "b", 4), "mapa": alfiler("p", "b"), "arrastrar": cruz_mover("b")},
        "colores": {"X": "#12002b", "o": "#ff4fd8", "p": "#ff4fd8", "l": "#b14cff", "b": "#35f2ff", "w": "#ffffff",
                    "d": "#2a0b52", "g": ("#35f2ff", 120)},
        "luz": "#ffd1f5", "sombra": "#6b1fd1", "proyectada": 0,
        "relleno_por_fila": lambda t: "#ff4fd8" if t < .34 else "#d34cf5" if t < .55 else "#9b5cff" if t < .72 else "#35f2ff",
    },
    "marea": {
        "nombre": "Marea",
        "dibujos": {"flecha": pez_flecha(), "mano": ancla(), "texto": ibeam(), "espera": medusa(),
                    "prohibido": prohibido("o"), "lupa-mas": lupa("+", "o", "g", "d"), "lupa-menos": lupa("-", "o", "g", "d"),
                    "mira": mira("o", "w", 4), "mapa": alfiler("o", "w"), "arrastrar": cruz_mover()},
        "colores": {"X": "#021c2b", "o": "#3ee6d6", "d": "#0b7f86", "w": "#c9fff7", "e": "#6ff5e6", "f": "#19d3c5",
                    "g": ("#c9fff7", 110), "h": "#12aeb0", "t": ("#c9fff7", 70)},
        "luz": "#c9fff7", "sombra": "#075a6b", "proyectada": 110,
        "relleno_por_fila": lambda t: "#c9fff7" if t < .2 else "#6ff5e6" if t < .45 else "#19d3c5" if t < .7 else "#0b7f86",
    },
    "kraft": {
        "nombre": "Kraft",
        "dibujos": {"flecha": kraft_flecha(), "mano": tijeras(), "texto": ibeam(), "espera": cinta_rollo(),
                    "prohibido": prohibido(), "lupa-mas": lupa("+"), "lupa-menos": lupa("-"), "mira": mira(),
                    "mapa": alfiler("r", "o"), "arrastrar": cruz_mover()},
        "colores": {"X": "#1a0f05", "o": "#cf9f61", "r": "#d8231b", "w": "#f1dfc0", "s": "#c9ccd1", "k": "#8a5a2b",
                    "t": ("#f4e7c0", 215), "y": "#e3b05a", "g": ("#f1dfc0", 90)},
        "luz": "#f1dfc0", "sombra": "#8a5a2b", "proyectada": 110,
    },
    "xerox": {
        "nombre": "Xerox",
        "dibujos": {"flecha": halo(xerox_flecha()), "mano": halo(clip()), "texto": halo(ibeam()), "espera": halo(hoja_impresa()),
                    "prohibido": halo(prohibido("o")), "lupa-mas": halo(lupa("+", "o", "g", "o")), "lupa-menos": halo(lupa("-", "o", "g", "o")),
                    "mira": halo(registro()), "mapa": halo(alfiler("o", "W")), "arrastrar": halo(cruz_mover())},
        "colores": {"X": "#0b0b0b", "W": "#f2f0e8", "o": "#f2f0e8", "r": "#0b0b0b", "s": "#0b0b0b", "k": "#0b0b0b",
                    "b": "#f2f0e8", "c": "#8c8a84", "i": "#0b0b0b", "h": "#0b0b0b", "g": ("#cfcdc4", 120)},
        "luz": "#ffffff", "sombra": "#8c8a84", "proyectada": 0,
    },
    "jugador": {
        "nombre": "Jugador 1",
        "dibujos": {"flecha": pixel_flecha(), "mano": mando(), "texto": bloque_texto(), "espera": cartucho(),
                    "prohibido": prohibido("r"), "lupa-mas": lupa("+", "o", "g", "r"), "lupa-menos": lupa("-", "o", "g", "r"),
                    "mira": mira("r", "r", 4), "mapa": alfiler("r", "o"), "arrastrar": cruz_mover()},
        "colores": {"X": "#000000", "o": "#c8c4bc", "r": "#d8231b", "l": "#2f6bff", "d": "#5c5a55", "a": "#c8c4bc",
                    "n": ("#000000", 150), "b": "#a9a59c", "c": "#8c887f", "e": "#6f6c64", "g": ("#9fe8ff", 100)},
        "luz": "#ffffff", "sombra": "#7d7a73", "proyectada": 110,
    },
    "cachureo": {
        "nombre": "Cachureo",
        "dibujos": {"flecha": flecha_base(), "mano": halo(bolsa()), "texto": ibeam(), "espera": lata(),
                    "prohibido": prohibido("r"), "lupa-mas": lupa("+", "o", "g", "b"), "lupa-menos": lupa("-", "o", "g", "b"),
                    "mira": mira("r", "o"), "mapa": alfiler("r", "o"), "arrastrar": cruz_mover()},
        "colores": {"X": "#0b0b0b", "W": "#d9d6cf", "o": "#7c8a3a", "b": "#26282b", "h": "#5d636b", "k": "#0b0b0b", "w": "#d9d6cf",
                    "r": "#d8231b", "s": "#b8b5ad", "g": ("#d9d6cf", 90)},
        "luz": "#b6c46a", "sombra": "#4a5520", "proyectada": 110,
    },
    "estuche": {
        "nombre": "Estuche",
        "dibujos": {"flecha": lapiz(), "mano": spray(), "texto": ibeam(), "espera": goma(),
                    "prohibido": prohibido("p"), "lupa-mas": lupa("+", "o", "g", "y"), "lupa-menos": lupa("-", "o", "g", "y"),
                    "mira": mira("p", "o"), "mapa": alfiler("p", "o"), "arrastrar": cruz_mover()},
        "colores": {"X": "#1b1716", "o": "#f4f1e8", "k": "#3a3a3a", "m": "#f0c98e", "y": "#ffcf26", "s": "#b8b5ad",
                    "p": "#ff7aa8", "b": "#3a7bd5", "w": "#ffffff", "g": ("#fff3c2", 90)},
        "luz": "#ffffff", "sombra": "#bdb7a8", "proyectada": 110,
    },
}


def pintar(m, juego):
    alto, ancho = len(m), len(m[0])
    img = Image.new("RGBA", (ancho + 1, alto + 1), (0, 0, 0, 0))
    px = img.load()
    colores = juego["colores"]
    if juego["proyectada"]:  # sombra proyectada de 1 pixel abajo a la derecha
        for y in range(alto):
            for x in range(ancho):
                if m[y][x] != ".":
                    px[x + 1, y + 1] = (0, 0, 0, juego["proyectada"])
    vecino = lambda x, y: m[y][x] if 0 <= x < ancho and 0 <= y < alto else "."
    for y in range(alto):
        for x in range(ancho):
            letra = m[y][x]
            if letra == ".":
                continue
            if letra == "o" and juego.get("luz"):
                if vecino(x + 1, y) == "X" or vecino(x, y + 1) == "X":
                    color = hexa(juego["sombra"])
                elif vecino(x - 1, y) == "X" or vecino(x, y - 1) == "X":
                    color = hexa(juego["luz"])
                elif "relleno_por_fila" in juego:
                    color = hexa(juego["relleno_por_fila"](y / max(1, alto - 1)))
                else:
                    color = hexa(colores["o"])
            else:
                color = hexa(colores.get(letra, colores.get("o", "#ff00ff")))
            px[x, y] = color
    return img


def caliente(nombre, m, juego):
    """Dónde «hace clic» cada cursor: la punta en las flechas y manos que apuntan, el centro en lo demás."""
    pintados = [(x, y) for y, f in enumerate(m) for x, c in enumerate(f) if c != "."]
    if nombre == "flecha":
        return min(pintados, key=lambda p: (p[0] + p[1], p[1]))
    if nombre == "mano" and juego == "basura":
        y = min(p[1] for p in pintados)
        xs = [p[0] for p in pintados if p[1] == y]
        return (round(sum(xs) / len(xs)), y)
    if nombre == "mapa":  # la punta del alfiler
        y = max(p[1] for p in pintados)
        return (round(sum(p[0] for p in pintados if p[1] == y) / len([p for p in pintados if p[1] == y])), y)
    if nombre.startswith("lupa") and juego != "fosforo":  # el centro del vidrio («g»), donde está el signo
        vidrio = [(x, y) for x, y in pintados if m[y][x] == "g"]
        return ((min(x for x, _ in vidrio) + max(x for x, _ in vidrio)) // 2, (min(y for _, y in vidrio) + max(y for _, y in vidrio)) // 2)
    return (len(m[0]) // 2, len(m) // 2)


def escribir_css():
    def bloque(juego):
        filas = []
        for n in CURSORES:
            x, y = caliente(n, JUEGOS[juego]["dibujos"][n], juego)
            filas.append(f'    --cursor-{n}: url("/assets/cursores/{juego}/{n}.png?v={VERSION}") {x} {y}, {RESPALDO[n]};')
        return "\n".join(filas)
    otros = "\n".join(f'  :root[data-cursor="{j}"] {{\n{bloque(j)}\n  }}' for j in JUEGOS if j != "basura")
    nombres = ", ".join(f'{j} ({d["nombre"]})' for j, d in JUEGOS.items())
    css = f"""/* ==========================================================================
   Cursores: pixel art 1:1. ESTE ARCHIVO LO ESCRIBE herramientas/cursores.py:
   no lo editen a mano (cambien el dibujo allá y vuelvan a correrlo).
   Juegos: {nombres}.
   Se eligen en el selector de tema (clic en BM//OS). Cada regla del sitio usa
   var(--cursor-…) en vez de pointer, text, wait, etc. Las rutas parten de la raíz
   del dominio porque una variable con url() se resuelve donde se usa.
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
    /* El mapa del circuito: alfiler para recorrerlo, cruz al arrastrarlo, mano sobre los locales */
    .mapa-circuito,
    .mapa-circuito .leaflet-grab {{
      cursor: var(--cursor-mapa);
    }}
    .mapa-circuito.leaflet-dragging .leaflet-grab,
    .mapa-circuito .leaflet-dragging .leaflet-grab {{
      cursor: var(--cursor-arrastrar);
    }}
    .mapa-circuito .leaflet-interactive,
    .mapa-circuito .leaflet-control a {{
      cursor: var(--cursor-mano);
    }}
  }}
}}
"""
    (RAIZ / "css" / "componentes" / "cursores.css").write_text(css)


def main():
    for nombre_juego, juego in JUEGOS.items():
        carpeta = DESTINO / nombre_juego
        carpeta.mkdir(parents=True, exist_ok=True)
        for viejo in carpeta.glob("*.png"):
            viejo.unlink()
        for nombre in CURSORES:
            pintar(juego["dibujos"][nombre], juego).save(carpeta / f"{nombre}.png", optimize=True)
    escribir_css()
    print(f"cursores: {len(JUEGOS)} juegos × {len(CURSORES)} cursores en assets/cursores/ y css/componentes/cursores.css")
    if "--muestra" in sys.argv:
        escala, celda = 5, 36
        lamina = Image.new("RGBA", (celda * escala * len(CURSORES), celda * escala * len(JUEGOS) * 2), (0, 0, 0, 255))
        for j, juego in enumerate(JUEGOS.values()):
            for fondo in (0, 1):
                for i, nombre in enumerate(CURSORES):
                    img = pintar(juego["dibujos"][nombre], juego)
                    cuadro = Image.new("RGBA", (celda, celda), (236, 234, 226, 255) if fondo else (16, 16, 16, 255))
                    cuadro.alpha_composite(img, (2, 2))
                    lamina.paste(cuadro.resize((celda * escala, celda * escala), Image.NEAREST),
                                 (i * celda * escala, (j * 2 + fondo) * celda * escala))
        i = sys.argv.index("--muestra")
        salida = Path(sys.argv[i + 1]) if len(sys.argv) > i + 1 else RAIZ / "muestra-cursores.png"
        lamina.save(salida)
        print("lámina:", salida)


if __name__ == "__main__":
    main()
