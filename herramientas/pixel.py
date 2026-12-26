"""Herramientas de pixel art por código para NOISAAC (15.2).

Cada sprite se arma con formas (elipses, polígonos, rectángulos, líneas) sobre un lienzo chico. Cada forma
lleva una rampa de color con cambio de tono (sombras hacia violeta, luces hacia amarillo) y se sombrea
sola con una luz fija arriba a la izquierda, a partir de su silueta. Al final va el contorno oscuro con
«sel-out» (el contorno toma un tono oscuro de la zona que encierra). Todo el dibujo es propio.

    lienzo = Lienzo(32, 32)
    lienzo.elipse(16, 12, 10, 9, rampa(PIEL))
    lienzo.contorno()
    imagen = lienzo.imagen()
"""
import colorsys
import math

import numpy as np
from PIL import Image
from scipy import ndimage

LUZ = np.array([-0.55, -0.68, 0.48])
LUZ = LUZ / np.linalg.norm(LUZ)
TINTA = (24, 14, 32)


def hexa(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def rampa(base, n=5, giro=18, claro=0.30, oscuro=0.36, sat=0.0):
    """Rampa de n tonos alrededor de un color base, con cambio de tono: las sombras giran hacia el violeta
    (tono +giro° hacia 270°) y las luces hacia el amarillo (60°). Devuelve tuplas RGB de oscuro a claro."""
    r, g, b = [v / 255 for v in (hexa(base) if isinstance(base, str) else base)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    tonos = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1  # -1 (sombra) .. 1 (luz)
        hacia = 270 / 360 if t < 0 else 60 / 360
        d = ((hacia - h + 0.5) % 1) - 0.5  # distancia angular firmada
        hh = (h + max(-abs(d), min(abs(d), d)) * abs(t) * (giro / 60)) % 1
        ll = min(0.97, max(0.03, l + (claro if t > 0 else oscuro) * t))
        ss = min(1, max(0, s + sat * (1 - abs(t)) - 0.12 * max(t, 0)))
        rr, gg, bb = colorsys.hls_to_rgb(hh, ll, ss)
        tonos.append((round(rr * 255), round(gg * 255), round(bb * 255)))
    return tonos


def mezcla(a, b, t):
    return tuple(round(int(a[i]) + (int(b[i]) - int(a[i])) * t) for i in range(3))


class Lienzo:
    def __init__(self, ancho, alto):
        self.w, self.h = ancho, alto
        self.rgb = np.zeros((alto, ancho, 3), np.uint8)
        self.alfa = np.zeros((alto, ancho), bool)
        self.zona = np.full((alto, ancho), -1, np.int32)  # qué forma pintó cada pixel (para el sel-out)
        self.rampas = []
        yy, xx = np.mgrid[0:alto, 0:ancho]
        self.xx, self.yy = xx + 0.5, yy + 0.5

    # ---- máscaras --------------------------------------------------------------------------------
    def m_elipse(self, cx, cy, rx, ry):
        return ((self.xx - cx) / max(rx, 0.01)) ** 2 + ((self.yy - cy) / max(ry, 0.01)) ** 2 <= 1.0

    def m_rect(self, x, y, w, h):
        return (self.xx >= x) & (self.xx < x + w) & (self.yy >= y) & (self.yy < y + h)

    def m_poligono(self, puntos):
        x, y = self.xx, self.yy
        dentro = np.zeros(x.shape, bool)
        n = len(puntos)
        for i in range(n):
            x1, y1 = puntos[i]
            x2, y2 = puntos[(i + 1) % n]
            cruza = ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / ((y2 - y1) or 1e-9) + x1)
            dentro ^= cruza
        return dentro

    def m_capsula(self, x1, y1, x2, y2, r):
        dx, dy = x2 - x1, y2 - y1
        largo2 = dx * dx + dy * dy or 1e-9
        t = np.clip(((self.xx - x1) * dx + (self.yy - y1) * dy) / largo2, 0, 1)
        px, py = x1 + t * dx, y1 + t * dy
        return (self.xx - px) ** 2 + (self.yy - py) ** 2 <= r * r

    # ---- pintar ----------------------------------------------------------------------------------
    def pintar(self, mascara, tonos, plano=None, alto=1.0, curva=None, sobre=None):
        """Pinta una máscara con sombreado propio. plano=índice fija un tono sin sombrear.
        alto: cuánto «abomba» la forma (0 plano, 1 esfera). sobre: limita a lo ya pintado."""
        if sobre is not None:
            mascara = mascara & sobre
        if not mascara.any():
            return mascara
        idx = len(self.rampas)
        self.rampas.append(tonos)
        n = len(tonos)
        if plano is not None:
            nivel = np.full(mascara.shape, min(plano, n - 1))
        else:
            dist = ndimage.distance_transform_edt(np.pad(mascara, 1))[1:-1, 1:-1]
            radio = max(2.0, float(dist.max()))
            altura = np.sqrt(np.clip(dist / radio, 0, 1)) * radio * alto
            gy, gx = np.gradient(ndimage.gaussian_filter(altura, 0.6))
            normal = np.dstack([-gx, -gy, np.ones_like(gx)])
            normal /= np.linalg.norm(normal, axis=2, keepdims=True)
            luz = normal @ LUZ
            if curva is not None:
                luz = curva(luz)
            # cortes por percentil dentro de la forma: poca sombra, mucho tono medio, brillo chico
            reparto = {1: [], 2: [45], 3: [22, 80], 4: [14, 45, 88], 5: [10, 30, 72, 95], 6: [8, 22, 50, 80, 96]}
            valores = luz[mascara]
            cortes = np.percentile(valores, reparto.get(n, list(np.linspace(10, 95, n - 1))))
            nivel = np.digitize(luz, cortes)
        for k in range(n):
            sel = mascara & (nivel == k)
            self.rgb[sel] = tonos[k]
        self.alfa |= mascara
        self.zona[mascara] = idx
        return mascara

    def plano(self, mascara, color):
        color = hexa(color) if isinstance(color, str) else color
        return self.pintar(mascara, [color], plano=0)

    def pixel(self, x, y, color):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.rgb[y, x] = hexa(color) if isinstance(color, str) else color
            self.alfa[y, x] = True

    def pixeles(self, lista, color):
        for x, y in lista:
            self.pixel(x, y, color)

    def linea(self, x1, y1, x2, y2, color):
        pasos = int(max(abs(x2 - x1), abs(y2 - y1))) + 1
        for i in range(pasos):
            t = i / max(1, pasos - 1)
            self.pixel(round(x1 + (x2 - x1) * t), round(y1 + (y2 - y1) * t), color)

    def borrar(self, mascara):
        self.alfa &= ~mascara
        self.zona[mascara] = -1

    def brillo(self, x, y, color=(255, 252, 230)):
        self.pixel(x, y, color)

    # ---- contorno --------------------------------------------------------------------------------
    def contorno(self, color=None, selout=True, interior=False):
        """Contorno de 1 px por fuera. Con sel-out, el contorno de arriba/izquierda toma el tono más oscuro
        de la forma vecina (más suave) y el de abajo/derecha va en tinta."""
        tinta = hexa(color) if isinstance(color, str) else (color or TINTA)
        lleno = self.alfa
        afuera = ~lleno
        vecino = np.zeros_like(lleno)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            vecino |= np.roll(np.roll(np.pad(lleno, 1), dy, 0), dx, 1)[1:-1, 1:-1]
        borde = afuera & vecino
        ys, xs = np.nonzero(borde)
        for y, x in zip(ys, xs):
            c = tinta
            if selout:
                # ¿hay forma abajo o a la derecha? entonces este borde mira hacia arriba/izquierda
                for dy, dx in ((1, 0), (0, 1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < self.h and 0 <= xx < self.w and lleno[yy, xx] and self.zona[yy, xx] >= 0:
                        oscuro = self.rampas[self.zona[yy, xx]][0]
                        c = mezcla(oscuro, tinta, 0.45)
                        break
            self.rgb[y, x] = c
        self.alfa |= borde
        if interior:
            # separa zonas distintas con una línea interior oscura (solo donde el cambio es fuerte)
            z = self.zona
            for dy, dx in ((0, 1), (1, 0)):
                a, b = z[:-dy or None, :-dx or None], z[dy:, dx:]
                cambio = (a != b) & (a >= 0) & (b >= 0)
                yy, xx = np.nonzero(cambio)
                for y, x in zip(yy + dy, xx + dx):
                    self.rgb[y, x] = mezcla(tuple(self.rgb[y, x]), tinta, 0.35)
        return self

    def imagen(self):
        a = np.dstack([self.rgb, (self.alfa * 255).astype(np.uint8)])
        return Image.fromarray(a, "RGBA")


def voltear(imagen):
    return imagen.transpose(Image.FLIP_LEFT_RIGHT)


def recolorear(imagen, cambios):
    """Cambia colores exactos (para campeones o variantes)."""
    a = np.array(imagen)
    for viejo, nuevo in cambios.items():
        v = hexa(viejo) if isinstance(viejo, str) else viejo
        n = hexa(nuevo) if isinstance(nuevo, str) else nuevo
        sel = (a[..., 0] == v[0]) & (a[..., 1] == v[1]) & (a[..., 2] == v[2])
        a[sel, :3] = n
    return Image.fromarray(a, "RGBA")


def ruido_valor(w, h, escala, semilla, octavas=3):
    """Ruido de valor suave y continuo en los bordes (sirve para texturas de baldosa que se repiten)."""
    rng = np.random.default_rng(semilla)
    total = np.zeros((h, w))
    amp, suma = 1.0, 0.0
    for o in range(octavas):
        n = max(2, int(escala * 2 ** o))
        red = rng.random((n, n))
        red = np.pad(red, ((0, 1), (0, 1)), mode="wrap")
        ys = np.linspace(0, n, h, endpoint=False)
        xs = np.linspace(0, n, w, endpoint=False)
        y0, x0 = ys.astype(int), xs.astype(int)
        fy, fx = ys - y0, xs - x0
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a = red[y0][:, x0]
        b = red[y0][:, x0 + 1]
        c = red[y0 + 1][:, x0]
        d = red[y0 + 1][:, x0 + 1]
        capa = (a * (1 - fx) + b * fx) * (1 - fy)[:, None] + (c * (1 - fx) + d * fx) * fy[:, None]
        total += capa * amp
        suma += amp
        amp *= 0.5
    return total / suma


BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def cuantizar(valor, tonos, tramado=0.5):
    """Lleva un campo 0..1 a una rampa de tonos con tramado ordenado suave."""
    h, w = valor.shape
    umbral = np.tile(BAYER4, (h // 4 + 1, w // 4 + 1))[:h, :w] - 0.5
    v = np.clip(valor + umbral * tramado / len(tonos), 0, 0.999)
    idx = (v * len(tonos)).astype(int)
    out = np.zeros((h, w, 3), np.uint8)
    for k, t in enumerate(tonos):
        out[idx == k] = t
    return out


# Letra chica de 3 × 5 para rótulos dentro de los sprites (carteles, pantallas, «404»)
GLIFOS3x5 = {
    "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001011001111", "4": "101101111001001",
    "5": "111100111001111", "6": "111100111101111", "7": "111001001010010", "8": "111101111101111", "9": "111101111001111",
    "A": "010101111101101", "B": "110101110101110", "C": "011100100100011", "D": "110101101101110", "E": "111100110100111",
    "F": "111100110100100", "G": "011100101101011", "H": "101101111101101", "I": "111010010010111", "J": "001001001101010",
    "K": "101101110101101", "L": "100100100100111", "M": "101111111101101", "N": "110101101101101", "O": "111101101101111",
    "P": "110101110100100", "Q": "010101101110011", "R": "110101110101101", "S": "011100010001110", "T": "111010010010010",
    "U": "101101101101111", "V": "101101101101010", "W": "101101111111101", "X": "101101010101101", "Y": "101101010010010",
    "Z": "111001010100111", "?": "111001011000010", "!": "010010010000010", ":": "000010000010000", "/": "001001010100100",
    "<": "001010100010001", ">": "100010001010100", "(": "010100100100010", ")": "010001001001010", "$": "011110010011110",
    "+": "000010111010000", "-": "000000111000000", ".": "000000000000010", "%": "101001010100101", "#": "101111101111101",
}


def texto_chico(l, texto, x, y, color):
    """Escribe con la letra de 3 × 5 (mayúsculas); cada letra avanza 4 px."""
    for c in texto:
        g = GLIFOS3x5.get(c)
        if g:
            for k, b in enumerate(g):
                if b == "1":
                    l.pixel(x + k % 3, y + k // 3, color)
        x += 4
