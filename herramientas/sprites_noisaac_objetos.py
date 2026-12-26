"""Íconos de los objetos de NOISAAC (15.2), el HUD y el minimapa. Todo dibujado por código (herramientas/pixel.py).

Cada objeto tiene su ícono de 24 × 24 («obj-<id>»), pensado para leerse chico: silueta clara, un color
dominante, luz arriba a la izquierda. Los stickers llevan borde blanco recortado; las chapitas, brillo de
metal. armar() devuelve un diccionario nombre -> imagen; sprites_noisaac.py lo junta en el atlas.
"""
import math

from pixel import Lienzo, rampa, hexa, mezcla, texto_chico

S = {}
BLANCO = (250, 248, 240)
BRILLO = (255, 252, 230)


def R(c, n=5, **k):
    return rampa(c, n, **k)


def nuevo(w=24, h=24):
    return Lienzo(w, h)


def fin(l, nombre):
    l.contorno()
    S[nombre] = l.imagen()


# ---- piezas que se repiten ------------------------------------------------------------------------
def botella(l, x, vidrio, etiqueta, tapa=(220, 200, 60), ancho=4.5):
    l.pintar(l.m_capsula(x, 10, x, 19, ancho), R(vidrio, 5), alto=0.8)
    l.pintar(l.m_rect(x - 1.5, 3, 3, 8), R(vidrio, 5), alto=0.3)
    l.plano(l.m_rect(x - 2, 2, 4, 2), tapa)
    l.pintar(l.m_rect(x - 4, 12, 8, 5), R(etiqueta, 4), alto=0.2)
    l.linea(x - 3, 9, x - 3, 18, mezcla(hexa(vidrio), BRILLO, 0.55))


def lata(l, color, franja=(250, 248, 240), simbolo=None):
    l.pintar(l.m_rect(7, 4, 10, 17), R(color, 5), alto=0.6)
    l.plano(l.m_rect(7, 3, 10, 2), (190, 190, 200))
    l.plano(l.m_rect(7, 20, 10, 2), (150, 150, 160))
    l.plano(l.m_rect(7, 10, 10, 3), franja)
    if simbolo:
        simbolo(l)
    l.linea(8, 5, 8, 19, mezcla(hexa(color), BRILLO, 0.5))


def tecla(l, x, y, w, texto, color="#d8d4cc"):
    l.pintar(l.m_rect(x, y, w, 10), R(color, 4), alto=0.3)
    l.plano(l.m_rect(x + 1, y + 1, w - 2, 7), mezcla(hexa(color), BRILLO, 0.35))
    texto_chico(l, texto, x + 2, y + 2, (40, 36, 48))


def borde_sticker(l):
    """Borde blanco de recorte alrededor de lo dibujado (antes del contorno)."""
    import numpy as np
    lleno = l.alfa.copy()
    for _ in range(2):
        cerca = lleno.copy()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            cerca |= np.roll(np.roll(lleno, dy, 0), dx, 1)
        lleno = cerca
    borde = lleno & ~l.alfa
    l.rgb[borde] = BLANCO
    l.alfa |= borde


def chapa(l, fondo, dibujo):
    l.pintar(l.m_elipse(12, 12, 10, 10), R(fondo, 5), alto=0.6)
    dibujo(l)
    for x, y in ((6, 7), (7, 6), (8, 5)):
        l.pixel(x, y, BRILLO)


# =================================================================================================
# Pasivos: stats y comida
# =================================================================================================
def pasivos():
    l = nuevo(); botella(l, 12, "#6a3a14", "#f0e6c8"); l.plano(l.m_rect(9, 13, 6, 1), (200, 40, 40)); l.plano(l.m_rect(9, 15, 6, 1), (40, 40, 40)); fin(l, "obj-chela")
    # completo: pan, vienesa, tomate, palta y mayo
    l = nuevo()
    l.pintar(l.m_capsula(4, 15, 20, 11, 4.6), R("#d89a50", 5), alto=0.7)
    l.pintar(l.m_capsula(3, 13, 21, 9, 2.2), R("#c8502a", 4), alto=0.6)
    l.pintar(l.m_capsula(6, 12, 18, 9, 1.6), R("#e8322b", 4), plano=2)
    l.pintar(l.m_capsula(6, 11, 18, 8, 1.4), R("#7ab83a", 4), plano=2)
    for x in range(6, 19, 2):
        l.pixel(x, 9 - (x - 6) // 3 + (x % 4 == 0), (250, 250, 240))
    fin(l, "obj-completo")
    # sopaipilla con pebre
    l = nuevo()
    l.pintar(l.m_elipse(12, 13, 9, 7.5), R("#d88a2a", 5), alto=0.5)
    l.pintar(l.m_elipse(12, 13, 5, 4), R("#e8a040", 4), plano=2)
    for x, y, c in ((9, 11, (220, 40, 30)), (13, 10, (60, 150, 40)), (15, 13, (220, 40, 30)), (11, 15, (60, 150, 40)), (14, 16, (240, 240, 230))):
        l.pixel(x, y, c); l.pixel(x + 1, y, c)
    fin(l, "obj-sopaipilla")
    # mote con huesillo
    l = nuevo()
    l.pintar(l.m_poligono([(5, 4), (19, 4), (17, 21), (7, 21)]), R("#c88a3a", 5), alto=0.3)
    l.plano(l.m_rect(5, 4, 14, 2), (230, 230, 220))
    l.pintar(l.m_elipse(12, 12, 3.5, 3.2), R("#a85a2a", 4))
    for x, y in ((8, 17), (11, 18), (14, 17), (9, 19), (13, 19), (15, 15)):
        l.pixel(x, y, (250, 236, 190))
    l.linea(16, 1, 13, 10, (200, 200, 210))
    fin(l, "obj-mote")
    # café de máquina
    l = nuevo()
    l.pintar(l.m_poligono([(6, 8), (18, 8), (16, 21), (8, 21)]), R("#ecece4", 4), alto=0.3)
    l.plano(l.m_rect(7, 8, 10, 3), (90, 50, 28))
    l.plano(l.m_rect(7, 14, 10, 2), (200, 40, 40))
    for k, x in enumerate((9, 12, 15)):
        l.pixel(x, 5 - k % 2, (200, 200, 210)); l.pixel(x + 1, 3 + k % 2, (200, 200, 210))
    fin(l, "obj-cafe")
    l = nuevo(); lata(l, "#9ad81a", (30, 30, 36), lambda l: l.pixeles([(12, 7), (11, 8), (12, 8), (11, 9), (13, 9), (12, 10), (11, 15), (12, 15), (12, 16), (13, 17)], (255, 230, 40))); fin(l, "obj-energetica")
    # lentes oscuros
    l = nuevo()
    for x in (7, 17):
        l.pintar(l.m_elipse(x, 13, 5, 4), R("#24202c", 4), alto=0.5)
        l.pixel(x - 2, 11, (200, 230, 255)); l.pixel(x - 1, 11, (200, 230, 255))
    l.plano(l.m_rect(10, 11, 4, 1.5), (40, 36, 48))
    l.linea(2, 12, 0, 10, (40, 36, 48)); l.linea(22, 12, 23, 10, (40, 36, 48))
    fin(l, "obj-lentes")
    # tatuaje casero: brazo con un corazón y una flecha
    l = nuevo()
    l.pintar(l.m_capsula(2, 18, 22, 8, 6), R("#e8b890", 5), alto=0.6)
    for x, y in ((10, 11), (11, 10), (13, 10), (14, 11), (14, 12), (13, 13), (12, 14), (11, 13), (10, 12)):
        l.pixel(x, y, (40, 50, 110))
    l.linea(6, 16, 17, 9, (40, 50, 110))
    fin(l, "obj-tatuaje")
    # aro en la nariz
    l = nuevo()
    l.pintar(l.m_poligono([(12, 3), (17, 18), (12, 20), (7, 18)]), R("#e8c0a0", 5), alto=0.5)
    l.pintar(l.m_elipse(14, 19, 3.2, 3.2), R("#c8ccd8", 4))
    l.borrar(l.m_elipse(14, 19, 1.6, 1.6))
    fin(l, "obj-aro")
    # mohicano
    l = nuevo()
    l.pintar(l.m_elipse(12, 18, 9, 5), R("#e8d0c0", 4), alto=0.6)
    for k, x in enumerate(range(5, 20, 3)):
        l.pintar(l.m_poligono([(x, 15), (x + 3, 15), (x + 1.5, 2 + abs(k - 2) * 2)]), R(("#e8322b", "#b8f21a")[k % 2], 4), alto=0.4)
    fin(l, "obj-mohicano")
    # polera de banda
    l = nuevo()
    l.pintar(l.m_poligono([(7, 4), (17, 4), (22, 8), (19, 11), (17, 10), (17, 21), (7, 21), (7, 10), (5, 11), (2, 8)]), R("#2a2633", 5), alto=0.3)
    l.plano(l.m_elipse(12, 12, 3.4, 3.2), (240, 236, 226))
    l.pixel(11, 12, (30, 30, 30)); l.pixel(13, 12, (30, 30, 30)); l.plano(l.m_rect(11, 14, 3, 2), (240, 236, 226))
    l.plano(l.m_rect(10, 4, 4, 1.5), (90, 86, 96))
    fin(l, "obj-polera")
    # walkman
    l = nuevo()
    l.pintar(l.m_rect(4, 5, 16, 15), R("#3a6ad8", 5), alto=0.3)
    l.plano(l.m_rect(6, 8, 12, 7), (30, 30, 40))
    l.pintar(l.m_elipse(9, 11.5, 1.6, 1.6), R("#e8e8f0", 3)); l.pintar(l.m_elipse(15, 11.5, 1.6, 1.6), R("#e8e8f0", 3))
    l.plano(l.m_rect(6, 17, 4, 2), (255, 200, 40))
    l.linea(19, 5, 22, 1, (30, 30, 36))
    fin(l, "obj-walkman")
    # cumbia: maracas
    l = nuevo()
    for x, c, d in ((8, "#e8322b", -1), (16, "#f0c020", 1)):
        l.pintar(l.m_elipse(x, 8, 4.5, 5), R(c, 5))
        l.pintar(l.m_capsula(x, 12, x + d * 3, 21, 1.4), R("#a86a3a", 4))
        l.pixel(x - 1, 7, (60, 200, 220)); l.pixel(x + 1, 9, (60, 200, 220))
    fin(l, "obj-cumbia")
    # trébol de cuatro
    l = nuevo()
    for cx, cy in ((9, 8), (15, 8), (9, 14), (15, 14)):
        l.pintar(l.m_elipse(cx, cy, 3.8, 3.8), R("#3aa83a", 5), alto=0.6)
    l.linea(12, 15, 15, 22, (40, 110, 40))
    fin(l, "obj-trebol")
    # espejo roto
    l = nuevo()
    l.pintar(l.m_rect(5, 3, 14, 19), R("#8a5a2a", 4), alto=0.3)
    l.pintar(l.m_rect(7, 5, 10, 15), R("#9ad0f0", 5), alto=0.2)
    l.linea(9, 6, 13, 12, (240, 250, 255)); l.linea(13, 12, 10, 18, (240, 250, 255)); l.linea(13, 12, 16, 15, (240, 250, 255))
    fin(l, "obj-espejo")
    # casete compilado
    l = nuevo()
    l.pintar(l.m_rect(2, 5, 20, 14), R("#2a2633", 4), alto=0.3)
    l.plano(l.m_rect(4, 7, 16, 6), (245, 240, 225))
    l.linea(5, 8, 18, 8, (220, 40, 40)); l.linea(5, 11, 14, 11, (40, 40, 180))
    l.pintar(l.m_elipse(8, 15.5, 1.8, 1.8), R("#e8e8f0", 3)); l.pintar(l.m_elipse(16, 15.5, 1.8, 1.8), R("#e8e8f0", 3))
    fin(l, "obj-compilado")
    # disco de oro
    l = nuevo()
    l.pintar(l.m_rect(2, 2, 20, 20), R("#3a2a1e", 4), alto=0.2)
    l.pintar(l.m_elipse(12, 12, 8, 8), R("#f0c040", 5), alto=0.8)
    l.plano(l.m_elipse(12, 12, 2.2, 2.2), (120, 30, 30))
    l.linea(7, 9, 9, 7, BRILLO)
    fin(l, "obj-discodeoro")
    # marca del diablo: contrato quemado con sello rojo
    l = nuevo()
    l.pintar(l.m_poligono([(5, 3), (19, 3), (19, 18), (16, 21), (5, 21)]), R("#e8dcb8", 4), alto=0.2)
    for y in (6, 9, 12):
        l.linea(7, y, 17, y, (150, 130, 110))
    l.pintar(l.m_elipse(14, 16, 3.5, 3.5), R("#c8201a", 4))
    l.pixel(12, 13, (200, 30, 26)); l.pixel(16, 13, (200, 30, 26)); l.pixel(12, 12, (200, 30, 26)); l.pixel(16, 12, (200, 30, 26))
    l.plano(l.m_poligono([(16, 21), (19, 18), (19, 21)]), (60, 30, 20))
    fin(l, "obj-marca")


# =================================================================================================
# Pasivos: disparo, defensa y utilidad
# =================================================================================================
def pasivos_disparo():
    l = nuevo(); l.pintar(l.m_poligono([(4, 5), (20, 5), (18, 12), (12, 21), (6, 12)]), R("#e8322b", 5), alto=0.6); l.linea(7, 7, 10, 7, BRILLO); fin(l, "obj-pua")
    # micrófono
    l = nuevo()
    l.pintar(l.m_elipse(14, 7, 5, 5), R("#a8aab4", 5), alto=0.9)
    for y in range(4, 11, 2):
        l.linea(10, y, 18, y, (110, 112, 124))
    l.pintar(l.m_capsula(11, 11, 5, 21, 2.2), R("#2a2830", 4))
    fin(l, "obj-microfono")
    # vino en caja
    l = nuevo()
    l.pintar(l.m_rect(5, 5, 14, 17), R("#7a1a3a", 5), alto=0.3)
    l.plano(l.m_poligono([(5, 5), (12, 1), (19, 5)]), (230, 220, 200))
    for x, y in ((10, 12), (13, 12), (11, 14), (14, 14), (12, 16), (12, 10)):
        l.pintar(l.m_elipse(x, y, 1.6, 1.6), R("#b84ad8", 3))
    l.plano(l.m_rect(7, 18, 10, 2), (240, 220, 120))
    fin(l, "obj-vino")
    # fanzine
    l = nuevo()
    l.pintar(l.m_poligono([(3, 5), (12, 3), (21, 5), (21, 21), (12, 19), (3, 21)]), R("#ecece4", 4), alto=0.2)
    l.linea(12, 3, 12, 19, (120, 120, 120))
    l.plano(l.m_rect(5, 8, 5, 5), (30, 30, 30)); texto_chico(l, "BM", 14, 7, (200, 30, 30))
    l.linea(14, 14, 19, 14, (60, 60, 60)); l.linea(14, 16, 18, 16, (60, 60, 60)); l.linea(5, 16, 9, 16, (60, 60, 60))
    fin(l, "obj-fanzine")
    # cable pelado
    l = nuevo()
    l.pintar(l.m_capsula(2, 20, 14, 10, 2.2), R("#2a2830", 4))
    for c, d in (((200, 120, 60), -1), ((220, 200, 80), 1)):
        l.linea(14, 10, 17 + d, 5, c)
    for x, y in ((19, 3), (20, 6), (17, 2), (21, 4)):
        l.pixel(x, y, (255, 240, 80))
    fin(l, "obj-cable")
    # módem 56k
    l = nuevo()
    l.pintar(l.m_poligono([(2, 12), (20, 8), (22, 16), (4, 20)]), R("#d8d0b8", 5), alto=0.3)
    for k, x in enumerate((6, 9, 12, 15)):
        l.pixel(x, 15 - k, (60, 240, 60) if k % 2 else (240, 60, 40))
    fin(l, "obj-modem")
    # wifi del vecino
    l = nuevo()
    for r, c in ((10, "#b8f21a"), (7, "#b8f21a"), (4, "#b8f21a")):
        l.pintar(l.m_elipse(12, 18, r, r) & ~l.m_elipse(12, 18, r - 2, r - 2) & (l.yy < 17 - (10 - r) * 0.1) & (abs(l.xx - 12) < l.yy * 0.9 + 1), R(c, 4), plano=2)
    l.pintar(l.m_elipse(12, 18, 1.8, 1.8), R("#b8f21a", 4))
    fin(l, "obj-wifi")
    # fotocopia
    l = nuevo()
    for k in range(3):
        l.pintar(l.m_rect(5 + k * 2, 3 + k * 2, 13, 16), R("#d8d8d0", 4), plano=2 - k)
    for y in (12, 15, 18):
        l.linea(12, y, 20, y, (80, 80, 80))
    l.plano(l.m_rect(12, 8, 4, 2), (40, 40, 40))
    fin(l, "obj-fotocopia")
    # antena de conejo
    l = nuevo()
    l.pintar(l.m_elipse(12, 18, 7, 4), R("#3a3640", 4), alto=0.6)
    l.linea(10, 15, 4, 2, (200, 200, 210)); l.linea(14, 15, 20, 2, (200, 200, 210))
    l.pixel(4, 2, (240, 60, 40)); l.pixel(20, 2, (240, 60, 40))
    fin(l, "obj-antena")
    # pila botón
    l = nuevo()
    l.pintar(l.m_elipse(12, 13, 8.5, 7), R("#b8bcc8", 5), alto=0.7)
    l.plano(l.m_elipse(12, 12, 5.5, 4.5), (220, 224, 232))
    l.plano(l.m_rect(9, 11, 6, 1.5), (90, 90, 100)); l.plano(l.m_rect(11.25, 9, 1.5, 6), (90, 90, 100))
    fin(l, "obj-pila")
    # bengala
    l = nuevo()
    l.pintar(l.m_capsula(8, 21, 13, 9, 2), R("#c8201a", 4))
    l.pintar(l.m_elipse(14, 7, 3.5, 3.5), R("#ffb040", 4))
    l.pixel(14, 6, (255, 250, 210))
    for x, y in ((17, 3), (12, 2), (19, 6), (10, 4)):
        l.pintar(l.m_elipse(x, y, 1.8, 1.6), R("#e85a5a", 3), plano=2)
    fin(l, "obj-bengala")
    # raspado
    l = nuevo()
    l.pintar(l.m_poligono([(6, 11), (18, 11), (12, 22)]), R("#e8dcc0", 4), alto=0.3)
    l.pintar(l.m_elipse(12, 9, 7, 5.5), R("#f0f4ff", 4), alto=0.6)
    l.pintar(l.m_elipse(9, 8, 3, 2.5), R("#e8322b", 3), plano=1)
    l.pintar(l.m_elipse(15, 9, 3, 2.5), R("#3a7ae8", 3), plano=1)
    fin(l, "obj-raspado")
    # glitch: bloques corridos de colores
    l = nuevo()
    for x, y, w, c in ((4, 4, 12, "#ff2fd0"), (7, 8, 13, "#2ff3ff"), (3, 12, 10, "#c6ff1a"), (9, 15, 11, "#ff2fd0"), (5, 18, 8, "#2ff3ff")):
        l.pintar(l.m_rect(x, y, w, 3), R(c, 3), plano=1)
    fin(l, "obj-glitch")
    # ojo de vidrio
    l = nuevo()
    l.pintar(l.m_elipse(12, 12, 8.5, 8.5), R("#f0ece4", 5), alto=0.9)
    l.pintar(l.m_elipse(14, 12, 4, 4), R("#3a7ae8", 4))
    l.plano(l.m_elipse(14.5, 12, 1.8, 1.8), (16, 12, 20))
    l.pixel(13, 10, BRILLO); l.linea(6, 9, 8, 15, (220, 90, 90))
    fin(l, "obj-ojovidrio")
    # fibra óptica: hilos que brillan
    l = nuevo()
    l.pintar(l.m_capsula(3, 21, 10, 12, 2.5), R("#2a2830", 4))
    for k, (x, y) in enumerate(((20, 3), (21, 8), (16, 2), (22, 13))):
        l.linea(10, 12, x, y, (90, 240, 255) if k % 2 else (200, 255, 255))
        l.pixel(x, y, BRILLO)
    fin(l, "obj-fibra")
    # faso (cigarro armado con humo)
    l = nuevo()
    l.pintar(l.m_capsula(3, 19, 17, 12, 1.8), R("#ece8dc", 4), alto=0.5)
    l.pintar(l.m_capsula(15, 13, 17, 12, 1.8), R("#e8a040", 3))
    l.pixel(18, 11, (255, 90, 40))
    for k, (x, y) in enumerate(((19, 8), (17, 5), (20, 3))):
        l.pintar(l.m_elipse(x, y, 2 + k * 0.4, 1.6), R("#b8b4c0", 3), plano=2)
    fin(l, "obj-faso")
    # bombo
    l = nuevo()
    l.pintar(l.m_elipse(12, 12, 9.5, 9.5), R("#c8201a", 5), alto=0.4)
    l.pintar(l.m_elipse(12, 12, 7, 7), R("#f0ece0", 4), alto=0.2)
    texto_chico(l, "BM", 9, 10, (30, 30, 30))
    fin(l, "obj-bombo")
    # audífonos
    l = nuevo()
    l.pintar(l.m_elipse(12, 12, 9, 9) & ~l.m_elipse(12, 12, 7, 7) & (l.yy < 13), R("#2a2830", 4), plano=2)
    for x in (4, 20):
        l.pintar(l.m_elipse(x, 15, 3.5, 5), R("#3a3640", 4), alto=0.7)
        l.pixel(x - 1, 13, (90, 240, 255))
    fin(l, "obj-audifonos")
    # cinta de obra (huincha)
    l = nuevo()
    l.pintar(l.m_elipse(11, 12, 8.5, 8.5), R("#9a9aa6", 5), alto=0.7)
    l.borrar(l.m_elipse(11, 12, 3.6, 3.6))
    l.pintar(l.m_poligono([(18, 15), (23, 18), (21, 22), (16, 18)]), R("#9a9aa6", 4), plano=2)
    fin(l, "obj-cinta")
    # entrada preventa
    l = nuevo()
    l.pintar(l.m_poligono([(2, 7), (22, 4), (22, 17), (2, 20)]), R("#ffe14a", 5), alto=0.2)
    l.linea(16, 5, 16, 18, (160, 120, 30))
    texto_chico(l, "BM", 5, 9, (200, 30, 30))
    l.plano(l.m_rect(5, 15, 8, 1), (120, 90, 20))
    fin(l, "obj-preventa")
    # tinnitus: oreja con ondas
    l = nuevo()
    l.pintar(l.m_elipse(8, 12, 5, 8), R("#e8b890", 5), alto=0.6)
    l.pintar(l.m_elipse(8.5, 12, 2.2, 4.5), R("#b87860", 3), plano=1)
    for r in (4, 7):
        for a in range(-40, 41, 12):
            l.pixel(int(13 + r * math.cos(math.radians(a))), int(12 + r * math.sin(math.radians(a))), (255, 224, 102))
    fin(l, "obj-tinnitus")
    # antivirus: escudo con un visto
    l = nuevo()
    l.pintar(l.m_poligono([(4, 4), (20, 4), (19, 14), (12, 21), (5, 14)]), R("#2aa84a", 5), alto=0.6)
    l.linea(8, 12, 11, 15, BLANCO); l.linea(11, 15, 16, 8, BLANCO); l.linea(8, 11, 11, 14, BLANCO); l.linea(11, 14, 16, 7, BLANCO)
    fin(l, "obj-antivirus")
    # vpn: globo con candado
    l = nuevo()
    l.pintar(l.m_elipse(10, 10, 8, 8), R("#3a7ae8", 5), alto=0.8)
    l.linea(2, 10, 18, 10, (150, 200, 255)); l.linea(10, 2, 10, 18, (150, 200, 255))
    l.pintar(l.m_rect(13, 13, 9, 8), R("#e8c040", 4), alto=0.3)
    l.pintar(l.m_elipse(17.5, 13, 3, 3.5) & ~l.m_elipse(17.5, 13, 1.6, 2) & (l.yy < 14), R("#c8ccd8", 3), plano=1)
    l.plano(l.m_rect(17, 15, 1.5, 3), (60, 40, 10))
    fin(l, "obj-vpn")
    # chaqueta de cuero con tachas
    l = nuevo()
    l.pintar(l.m_poligono([(7, 3), (17, 3), (22, 8), (21, 21), (3, 21), (2, 8)]), R("#2a2430", 5), alto=0.3)
    l.linea(12, 6, 12, 21, (12, 10, 16))
    for x, y in ((5, 9), (19, 9), (6, 12), (18, 12), (9, 5), (15, 5)):
        l.pixel(x, y, (220, 224, 232))
    fin(l, "obj-chaqueta")
    # bototos
    l = nuevo()
    l.pintar(l.m_poligono([(6, 2), (14, 2), (14, 15), (21, 17), (21, 21), (4, 21), (5, 13)]), R("#2a2430", 5), alto=0.4)
    l.plano(l.m_rect(4, 20, 17, 2), (100, 90, 80))
    for y in range(5, 15, 3):
        l.linea(7, y, 12, y + 1, (200, 190, 170))
    fin(l, "obj-bototos")
    # parches cosidos
    l = nuevo()
    l.pintar(l.m_rect(3, 3, 11, 11), R("#e8322b", 4), alto=0.2)
    l.pintar(l.m_elipse(15, 15, 6, 6), R("#3a7ae8", 4), alto=0.2)
    for x in range(4, 14, 2):
        l.pixel(x, 4, BLANCO); l.pixel(x, 12, BLANCO)
    l.plano(l.m_rect(12, 14, 6, 2), (255, 224, 102)); l.plano(l.m_rect(14, 12, 2, 6), (255, 224, 102))
    fin(l, "obj-parches")
    # disquete
    l = nuevo()
    l.pintar(l.m_poligono([(3, 3), (19, 3), (21, 5), (21, 21), (3, 21)]), R("#2a4ac8", 5), alto=0.2)
    l.plano(l.m_rect(7, 3, 10, 6), (200, 204, 212)); l.plano(l.m_rect(13, 4, 2, 4), (40, 40, 50))
    l.plano(l.m_rect(6, 12, 12, 9), (245, 240, 228)); l.linea(8, 15, 16, 15, (200, 40, 40))
    fin(l, "obj-disquete")
    # bloqueador de anuncios: octágono rojo con barra
    l = nuevo()
    l.pintar(l.m_poligono([(8, 2), (16, 2), (22, 8), (22, 16), (16, 22), (8, 22), (2, 16), (2, 8)]), R("#d82020", 5), alto=0.4)
    l.plano(l.m_rect(6, 10.5, 12, 3), BLANCO)
    fin(l, "obj-adblock")
    # captcha: casilla marcada y letras torcidas
    l = nuevo()
    l.pintar(l.m_rect(2, 6, 20, 12), R("#ecece8", 4), alto=0.1)
    l.plano(l.m_rect(4, 9, 6, 6), (255, 255, 255))
    l.linea(5, 12, 6, 13, (40, 170, 60)); l.linea(6, 13, 9, 9, (40, 170, 60))
    for x in range(12, 20, 2):
        l.pixel(x, 11 + (x % 3), (60, 60, 160)); l.pixel(x + 1, 12 - (x % 3), (60, 60, 160))
    fin(l, "obj-captcha")
    # correo spam: sobre con una moneda
    l = nuevo()
    l.pintar(l.m_rect(2, 7, 18, 12), R("#f0ece0", 4), alto=0.1)
    l.linea(2, 7, 11, 14, (150, 140, 130)); l.linea(19, 7, 11, 14, (150, 140, 130))
    l.pintar(l.m_elipse(18, 7, 4.5, 4.5), R("#e8c040", 5))
    texto_chico(l, "$", 17, 5, (120, 80, 10))
    fin(l, "obj-spam")
    # cookies
    l = nuevo()
    l.pintar(l.m_elipse(12, 12, 9, 8.5), R("#c88a4a", 5), alto=0.5)
    for x, y in ((8, 9), (14, 8), (11, 13), (16, 14), (8, 16)):
        l.plano(l.m_rect(x, y, 2, 2), (70, 40, 20))
    l.borrar(l.m_elipse(20, 5, 3.5, 3.5))
    fin(l, "obj-cookies")
    # abono de la tocata: credencial con cordón
    l = nuevo()
    l.linea(6, 1, 10, 8, (200, 30, 30)); l.linea(18, 1, 14, 8, (200, 30, 30))
    l.pintar(l.m_rect(6, 8, 12, 14), R("#c6ff1a", 4), alto=0.2)
    l.plano(l.m_rect(8, 10, 8, 5), (30, 30, 36))
    texto_chico(l, "ALL", 7, 16, (30, 30, 36))
    fin(l, "obj-abono")
    # pendrive
    l = nuevo()
    l.pintar(l.m_capsula(6, 18, 15, 9, 3.4), R("#2a2830", 4), alto=0.5)
    l.pintar(l.m_poligono([(15, 5), (20, 10), (17, 13), (12, 8)]), R("#c8ccd8", 4), plano=2)
    l.pixel(9, 15, (255, 60, 60))
    fin(l, "obj-pendrive")
    # gps: alfiler sobre un mapita
    l = nuevo()
    l.pintar(l.m_poligono([(2, 14), (8, 12), (15, 14), (22, 12), (22, 21), (15, 22), (8, 21), (2, 22)]), R("#d8e8c0", 4), alto=0.1)
    l.linea(8, 12, 8, 21, (150, 170, 130)); l.linea(15, 14, 15, 22, (150, 170, 130))
    l.pintar(l.m_elipse(12, 7, 4.5, 4.5) | l.m_poligono([(8.5, 9), (15.5, 9), (12, 16)]), R("#e8322b", 5), alto=0.7)
    l.plano(l.m_elipse(12, 7, 1.6, 1.6), BLANCO)
    fin(l, "obj-gps")
    # croquis a mano en una servilleta
    l = nuevo()
    l.pintar(l.m_rect(3, 3, 18, 18), R("#f4f0e4", 4), alto=0.1)
    for x, y, w, h in ((6, 6, 4, 3), (11, 6, 3, 3), (11, 10, 3, 3), (15, 10, 3, 3), (11, 14, 3, 3)):
        l.plano(l.m_rect(x, y, w, h), (60, 60, 150))
    l.pixel(16, 11, (200, 30, 30))
    fin(l, "obj-croquis")
    # billetera
    l = nuevo()
    l.pintar(l.m_rect(3, 7, 18, 13), R("#7a4a2a", 5), alto=0.3)
    l.pintar(l.m_rect(6, 4, 12, 5), R("#5ab84a", 4), plano=2)
    l.plano(l.m_rect(3, 12, 18, 1), (60, 34, 20))
    l.pixel(18, 15, (220, 200, 60))
    fin(l, "obj-billetera")
    # llavero
    l = nuevo()
    l.pintar(l.m_elipse(8, 8, 5, 5) & ~l.m_elipse(8, 8, 3.4, 3.4), R("#c8ccd8", 4), plano=2)
    for k, (x, y) in enumerate(((13, 11), (11, 14), (14, 15))):
        c = R(("#e8c040", "#c8ccd8", "#c87a3a")[k], 4)
        l.pintar(l.m_capsula(x, y, x + 6, y + 5 - k, 1.4), c)
        l.pintar(l.m_elipse(x, y, 2, 2), c)
    fin(l, "obj-llavero")
    # petardo
    l = nuevo()
    for x in (8, 13, 18):
        l.pintar(l.m_rect(x - 2, 8, 4, 13), R("#d82020", 4), alto=0.5)
        l.plano(l.m_rect(x - 2, 12, 4, 2), (250, 230, 60))
    l.linea(13, 8, 15, 3, (200, 190, 170)); l.pixel(15, 2, (255, 200, 40)); l.pixel(16, 1, (255, 250, 200))
    fin(l, "obj-petardo")


# =================================================================================================
# Familiares (ícono del objeto)
# =================================================================================================
def familiares_iconos():
    l = nuevo(); l.pintar(l.m_elipse(12, 14, 7, 6), R("#8a8a96", 5)); l.pintar(l.m_elipse(7, 8, 2.8, 2.8), R("#e8a0b0", 4)); l.pintar(l.m_elipse(17, 8, 2.8, 2.8), R("#e8a0b0", 4)); l.pixel(9, 13, (20, 10, 10)); l.pixel(15, 13, (20, 10, 10)); l.pintar(l.m_elipse(12, 17, 1.5, 1.2), R("#e87080", 3)); fin(l, "obj-ratita")
    l = nuevo(); l.pintar(l.m_elipse(12, 14, 8, 7), R("#2a2430", 5)); l.pintar(l.m_poligono([(5, 11), (6, 3), (11, 8)]), R("#2a2430", 4)); l.pintar(l.m_poligono([(19, 11), (18, 3), (13, 8)]), R("#2a2430", 4)); l.plano(l.m_rect(8, 12, 2, 2), (200, 240, 60)); l.plano(l.m_rect(14, 12, 2, 2), (200, 240, 60)); l.pixel(12, 16, (240, 140, 160)); fin(l, "obj-gato")
    l = nuevo()
    for y, x0 in ((14, 3), (9, 6), (19, 6)):
        for x in range(x0, 21, 6):
            l.pintar(l.m_rect(x, y, 5, 4), R("#c8502a", 4), alto=0.2)
    for x, y in ((8, 7), (14, 5), (18, 8)):
        l.pintar(l.m_poligono([(x - 2, y + 2), (x + 2, y + 2), (x, y - 4)]), R("#ffb040", 3), plano=2)
    fin(l, "obj-firewall")
    l = nuevo(); l.pintar(l.m_rect(5, 7, 14, 12), R("#5a6ae8", 5), alto=0.4); l.linea(12, 7, 12, 3, (200, 200, 210)); l.pixel(12, 2, (255, 60, 60)); l.plano(l.m_rect(8, 11, 2, 3), (240, 250, 255)); l.plano(l.m_rect(14, 11, 2, 3), (240, 250, 255)); l.plano(l.m_rect(9, 16, 6, 1), (30, 30, 60)); fin(l, "obj-bot")
    l = nuevo(); l.pintar(l.m_rect(8, 10, 8, 6), R("#3a3640", 4), alto=0.4)
    for x in (3, 21):
        l.linea(x - 2, 8, x + 2, 8, (200, 200, 210)); l.linea(x, 9, 12 if x < 12 else 12, 12, (90, 90, 100))
    l.pintar(l.m_elipse(12, 17, 2, 2), R("#1a1a20", 3)); l.pixel(14, 11, (255, 40, 40)); fin(l, "obj-dron")
    l = nuevo(); l.pintar(l.m_elipse(11, 14, 7, 5), R("#f0f0f4", 5)); l.pintar(l.m_elipse(17, 9, 3.5, 3.5), R("#f0f0f4", 4)); l.pixel(18, 8, (20, 20, 20)); l.plano(l.m_poligono([(20, 9), (23, 10), (20, 11)]), (240, 160, 40)); l.pintar(l.m_poligono([(5, 12), (12, 11), (8, 6)]), R("#d8d8e0", 3), plano=1); fin(l, "obj-palomaamaestrada")


# =================================================================================================
# Activos
# =================================================================================================
def activos():
    # megáfono
    l = nuevo()
    l.pintar(l.m_poligono([(4, 9), (10, 9), (20, 3), (20, 20), (10, 14), (4, 14)]), R("#e8322b", 5), alto=0.4)
    l.pintar(l.m_rect(16, 3, 4, 17), R("#f0ece4", 4), alto=0.3)
    l.plano(l.m_rect(6, 14, 3, 6), (40, 36, 48))
    fin(l, "obj-megafono")
    # encendedor
    l = nuevo()
    l.pintar(l.m_rect(7, 10, 10, 12), R("#3a7ae8", 5), alto=0.4)
    l.plano(l.m_rect(7, 7, 10, 3), (200, 204, 212))
    l.pintar(l.m_elipse(12, 4, 2.5, 3.5), R("#ffb040", 4))
    l.pixel(12, 4, (255, 250, 200))
    fin(l, "obj-encendedor")
    # afiche con cinta
    l = nuevo()
    l.pintar(l.m_rect(4, 3, 16, 19), R("#ff2fd0", 4), alto=0.1)
    l.plano(l.m_elipse(12, 10, 4, 4), (30, 30, 36))
    texto_chico(l, "BM", 9, 16, (250, 248, 240))
    for x, y in ((3, 2), (18, 2)):
        l.plano(l.m_rect(x, y, 4, 2), (230, 220, 180))
    fin(l, "obj-afiche")
    # pedal de distorsión
    l = nuevo()
    l.pintar(l.m_rect(5, 3, 14, 19), R("#e8701a", 5), alto=0.3)
    for x in (8, 12, 16):
        l.pintar(l.m_elipse(x, 7, 1.7, 1.7), R("#2a2830", 3))
    l.pintar(l.m_elipse(12, 16, 3, 3), R("#c8ccd8", 4))
    l.pixel(12, 11, (255, 40, 40))
    fin(l, "obj-pedal")
    # cassette rebobinado con lápiz
    l = nuevo()
    l.pintar(l.m_rect(2, 7, 20, 13), R("#e8e0d0", 4), alto=0.2)
    l.plano(l.m_rect(5, 11, 14, 5), (40, 36, 48))
    l.pintar(l.m_elipse(8, 13.5, 1.6, 1.6), R("#f0ece4", 3)); l.pintar(l.m_elipse(16, 13.5, 1.6, 1.6), R("#f0ece4", 3))
    l.pintar(l.m_capsula(7, 2, 18, 13, 1.4), R("#f0c020", 4))
    l.pixel(18, 13, (240, 160, 160))
    fin(l, "obj-cassette")
    # lata de spray
    l = nuevo()
    l.pintar(l.m_capsula(12, 8, 12, 20, 5), R("#c6ff1a", 5), alto=0.6)
    l.plano(l.m_rect(10, 3, 4, 3), (40, 36, 48)); l.plano(l.m_rect(9, 6, 6, 2), (200, 204, 212))
    for x, y in ((16, 3), (18, 2), (19, 4), (17, 5)):
        l.pixel(x, y, (255, 47, 208))
    fin(l, "obj-spray")
    l = nuevo(); tecla(l, 1, 7, 14, "CTL"); tecla(l, 16, 7, 7, "Z"); fin(l, "obj-ctrlz")
    l = nuevo(); tecla(l, 2, 7, 20, "IMPR"); l.pintar(l.m_rect(8, 18, 8, 4), R("#3a3640", 3), plano=1); fin(l, "obj-imprpant")
    # guitarra eléctrica
    l = nuevo()
    l.pintar(l.m_elipse(8, 16, 5.5, 5) | l.m_elipse(11, 12, 4, 3.5), R("#e8322b", 5), alto=0.6)
    l.pintar(l.m_capsula(11, 13, 20, 3, 1.2), R("#c8925a", 4))
    l.plano(l.m_rect(19, 1, 3, 3), (40, 36, 48))
    l.plano(l.m_rect(7, 15, 4, 1), BLANCO)
    fin(l, "obj-guitarrazo")
    # alt+tab: dos ventanas y una flecha
    l = nuevo()
    l.pintar(l.m_rect(2, 3, 13, 10), R("#e8e8f0", 4), alto=0.1); l.plano(l.m_rect(2, 3, 13, 2), (60, 90, 200))
    l.pintar(l.m_rect(9, 10, 13, 10), R("#e8e8f0", 4), alto=0.1); l.plano(l.m_rect(9, 10, 13, 2), (200, 40, 40))
    l.linea(4, 18, 8, 18, (40, 40, 50)); l.linea(7, 16, 8, 18, (40, 40, 50)); l.linea(7, 20, 8, 18, (40, 40, 50))
    fin(l, "obj-alttab")
    # corte de luz: ampolleta apagada
    l = nuevo()
    l.pintar(l.m_elipse(12, 9, 6.5, 6.5), R("#6a6a7a", 5), alto=0.8)
    l.pintar(l.m_rect(9, 14, 6, 6), R("#b8bcc8", 4), alto=0.3)
    for y in (16, 18):
        l.linea(9, y, 14, y, (90, 90, 100))
    l.linea(3, 3, 21, 21, (230, 40, 40)); l.linea(4, 3, 22, 21, (230, 40, 40))
    fin(l, "obj-cortedeluz")
    # pásame una luca: billete genérico
    l = nuevo()
    l.pintar(l.m_rect(1, 6, 22, 12), R("#7ab86a", 5), alto=0.1)
    l.plano(l.m_elipse(7, 12, 3, 3.5), (200, 230, 180))
    texto_chico(l, "1000", 7, 10, (30, 70, 30))
    fin(l, "obj-luca")
    # chaya: confeti y serpentina
    l = nuevo()
    for k, (x, y) in enumerate(((5, 5), (11, 3), (18, 6), (7, 12), (15, 11), (20, 15), (4, 18), (12, 19), (17, 20))):
        l.plano(l.m_rect(x, y, 2, 2), ("#ff2fd0", "#2ff3ff", "#c6ff1a", "#ffe14a")[k % 4])
    for x in range(3, 21):
        l.pixel(x, int(12 + 3 * math.sin(x * 0.7)), (255, 90, 90))
    fin(l, "obj-chaya")
    # selfie: teléfono con flash
    l = nuevo()
    l.pintar(l.m_rect(7, 2, 10, 20), R("#2a2830", 4), alto=0.3)
    l.plano(l.m_rect(8, 4, 8, 14), (90, 200, 255))
    l.plano(l.m_elipse(12, 10, 2, 2), (240, 220, 200))
    for x, y in ((3, 4), (21, 4), (2, 10), (22, 10)):
        l.pixel(x, y, (255, 250, 200))
    fin(l, "obj-selfie")
    # parlante bluetooth
    l = nuevo()
    l.pintar(l.m_capsula(5, 12, 19, 12, 6), R("#2a2830", 5), alto=0.6)
    for x in range(6, 19, 2):
        for y in range(8, 17, 2):
            l.pixel(x, y, (70, 66, 80))
    l.pixel(12, 18, (60, 150, 255))
    fin(l, "obj-parlantebt")
    # máquina de humo
    l = nuevo()
    l.pintar(l.m_rect(2, 13, 14, 8), R("#3a3640", 4), alto=0.3)
    l.plano(l.m_rect(15, 15, 3, 3), (90, 90, 100))
    for k, (x, y) in enumerate(((19, 13), (20, 8), (16, 5), (21, 3))):
        l.pintar(l.m_elipse(x, y, 2.4 + k * 0.3, 2), R("#c8c4d0", 3), plano=2)
    fin(l, "obj-bombadehumo")


# =================================================================================================
# Stickers y chapitas
# =================================================================================================
def stickers():
    def st(nombre, dibujar):
        l = nuevo()
        dibujar(l)
        borde_sticker(l)
        fin(l, "obj-" + nombre)
    st("st-mapa", lambda l: (l.pintar(l.m_poligono([(4, 6), (9, 4), (15, 6), (20, 4), (20, 18), (15, 20), (9, 18), (4, 20)]), R("#e8d8a8", 4), alto=0.1),
                             l.linea(9, 4, 9, 18, (170, 150, 110)), l.linea(15, 6, 15, 20, (170, 150, 110)), l.pixel(12, 11, (220, 30, 30)), l.pixel(13, 12, (220, 30, 30))))
    st("st-tesoro", lambda l: (l.pintar(l.m_poligono([(8, 5), (16, 5), (20, 8), (18, 11), (16, 10), (16, 19), (8, 19), (8, 10), (6, 11), (4, 8)]), R("#c6ff1a", 4), alto=0.2),
                               texto_chico(l, "BM", 9, 11, (30, 30, 36))))
    st("st-jefe", lambda l: (l.pintar(l.m_rect(4, 15, 16, 5), R("#7a4a2a", 4), alto=0.2), l.linea(12, 15, 12, 6, (60, 60, 70)),
                             l.pintar(l.m_elipse(12, 6, 2.6, 2.6), R("#9a9aa6", 3)), l.pixel(6, 4, (255, 224, 102)), l.pixel(18, 4, (255, 224, 102))))
    st("st-boom", lambda l: (l.pintar(l.m_poligono([(12, 2), (14, 8), (21, 5), (17, 11), (22, 16), (15, 15), (13, 22), (10, 16), (3, 18), (7, 12), (2, 6), (9, 8)]), R("#ffb040", 5), alto=0.3),
                             texto_chico(l, "BUM", 6, 10, (200, 30, 30))))
    st("st-llaves", lambda l: [(l.pintar(l.m_capsula(x, 6, x, 18, 1.2), R("#e8c040", 4)), l.pintar(l.m_elipse(x, 6, 2.6, 2.6), R("#e8c040", 4)), l.pixel(x + 1, 16, (200, 150, 40))) for x in (9, 15)])
    st("st-corazon", lambda l: l.pintar(l.m_elipse(9, 9, 4.5, 4.5) | l.m_elipse(15, 9, 4.5, 4.5) | l.m_poligono([(5, 11), (12, 19), (19, 11), (12, 7)]), R("#e8322b", 5), alto=0.6))
    st("st-azul", lambda l: l.pintar(l.m_elipse(9, 9, 4.5, 4.5) | l.m_elipse(15, 9, 4.5, 4.5) | l.m_poligono([(5, 11), (12, 19), (19, 11), (12, 7)]), R("#3a7ae8", 5), alto=0.6))
    st("st-quincena", lambda l: (l.pintar(l.m_elipse(12, 14, 7, 6.5), R("#c8a050", 5), alto=0.5), l.pintar(l.m_poligono([(9, 4), (15, 4), (13, 8), (11, 8)]), R("#c8a050", 4)),
                                 texto_chico(l, "$", 11, 12, (90, 60, 10))))
    st("st-f5", lambda l: (l.pintar(l.m_elipse(12, 12, 7.5, 7.5) & ~l.m_elipse(12, 12, 5, 5) & ~((l.xx > 12) & (l.yy < 10)), R("#2ff3ff", 4), plano=2),
                           l.pintar(l.m_poligono([(13, 3), (19, 6), (14, 9)]), R("#2ff3ff", 4), plano=2)))
    st("st-salida", lambda l: (l.pintar(l.m_rect(4, 4, 16, 16), R("#2aa84a", 5), alto=0.1), l.plano(l.m_rect(7, 7, 6, 11), (250, 248, 240)),
                               l.linea(14, 12, 18, 12, (250, 248, 240)), l.linea(16, 10, 18, 12, (250, 248, 240)), l.linea(16, 14, 18, 12, (250, 248, 240))))
    st("st-dios", lambda l: (l.pintar(l.m_poligono([(12, 3), (14, 9), (20, 9), (15, 13), (17, 20), (12, 16), (7, 20), (9, 13), (4, 9), (10, 9)]), R("#ffe14a", 5), alto=0.6),
                             l.pintar(l.m_elipse(12, 3, 5, 1.6) & ~l.m_elipse(12, 3, 3.4, 0.8), R("#fff4b0", 3), plano=2)))
    st("st-404", lambda l: (l.pintar(l.m_rect(3, 6, 18, 12), R("#ecece8", 4), alto=0.1), texto_chico(l, "404", 6, 10, (200, 30, 30))))


def chapitas():
    def ch(nombre, fondo, dibujo):
        l = nuevo()
        chapa(l, fondo, dibujo)
        fin(l, "obj-" + nombre)
    ch("ch-rata", "#8a8a96", lambda l: (l.pintar(l.m_elipse(12, 13, 5, 4), R("#5a5a66", 4)), l.pintar(l.m_elipse(8, 9, 2, 2), R("#e8a0b0", 3)), l.pintar(l.m_elipse(16, 9, 2, 2), R("#e8a0b0", 3)), l.pixel(10, 12, (20, 10, 10)), l.pixel(14, 12, (20, 10, 10))))
    ch("ch-anarquia", "#1a1a20", lambda l: (l.pintar(l.m_elipse(12, 12, 6.5, 6.5) & ~l.m_elipse(12, 12, 5, 5), R("#e8322b", 3), plano=2), l.linea(8, 17, 12, 6, (232, 50, 43)), l.linea(16, 17, 12, 6, (232, 50, 43)), l.linea(7, 13, 17, 13, (232, 50, 43))))
    ch("ch-casete", "#ffe14a", lambda l: (l.plano(l.m_rect(6, 8, 12, 8), (40, 36, 48)), l.plano(l.m_elipse(9, 12, 1.5, 1.5), (240, 236, 226)), l.plano(l.m_elipse(15, 12, 1.5, 1.5), (240, 236, 226))))
    ch("ch-ojo", "#2ff3ff", lambda l: (l.plano(l.m_elipse(12, 12, 6, 3.5), (250, 248, 240)), l.plano(l.m_elipse(12, 12, 2.4, 2.4), (30, 30, 80)), l.pixel(11, 11, (255, 255, 255))))
    ch("ch-corazon", "#ff2fd0", lambda l: l.plano(l.m_elipse(10, 10, 2.8, 2.8) | l.m_elipse(14, 10, 2.8, 2.8) | l.m_poligono([(7.5, 11), (12, 17), (16.5, 11), (12, 9)]), (250, 248, 240)))
    ch("ch-peso", "#c8a050", lambda l: (l.plano(l.m_elipse(12, 12, 5, 5), (230, 200, 120)), texto_chico(l, "$1", 9, 10, (100, 70, 20))))
    ch("ch-boom", "#ff8a24", lambda l: (l.plano(l.m_elipse(12, 13, 4.5, 4.5), (40, 36, 48)), l.linea(14, 8, 16, 5, (200, 190, 170)), l.pixel(17, 4, (255, 240, 120))))
    ch("ch-llave", "#3a7ae8", lambda l: (l.plano(l.m_elipse(9, 12, 2.6, 2.6), (240, 200, 70)), l.plano(l.m_rect(11, 11, 7, 2), (240, 200, 70)), l.plano(l.m_rect(15, 13, 1.5, 2), (240, 200, 70))))
    ch("ch-vinilo", "#c6ff1a", lambda l: (l.plano(l.m_elipse(12, 12, 6, 6), (24, 22, 28)), l.plano(l.m_elipse(12, 12, 2, 2), (232, 50, 43)), l.pixel(9, 9, (120, 120, 130))))
    ch("ch-calavera", "#1a1a20", lambda l: (l.plano(l.m_elipse(12, 11, 5, 4.5), (240, 236, 226)), l.plano(l.m_rect(9.5, 14, 5, 3), (240, 236, 226)), l.plano(l.m_rect(9, 10, 2, 2), (20, 16, 24)), l.plano(l.m_rect(13, 10, 2, 2), (20, 16, 24))))
    ch("ch-estrella", "#e8322b", lambda l: l.plano(l.m_poligono([(12, 5), (14, 10), (19, 10), (15, 13), (16.5, 18), (12, 15), (7.5, 18), (9, 13), (5, 10), (10, 10)]), (255, 224, 102)))
    ch("ch-sinsenal", "#f1f0e9", lambda l: ([l.plano(l.m_rect(7 + k * 3, 15 - k * 2, 2, 2 + k * 2), (60, 60, 70)) for k in range(4)], l.linea(6, 6, 18, 18, (232, 50, 43))))


def desconocido():
    l = nuevo()
    l.pintar(l.m_rect(4, 4, 16, 16), R("#3a3640", 4), alto=0.2)
    texto_chico(l, "?", 10, 9, (198, 255, 26))
    fin(l, "obj-desconocido")


# =================================================================================================
# HUD y minimapa
# =================================================================================================
def mapa_bits(nombre, filas, color):
    l = Lienzo(len(filas[0]), len(filas))
    for y, f in enumerate(filas):
        for x, c in enumerate(f):
            if c == "#":
                l.pixel(x, y, color)
            elif c == "o":
                l.pixel(x, y, (24, 14, 32))
    S[nombre] = l.imagen()


def hud(corazon):
    S["hud-corazon-lleno"] = corazon("rojo", tam=11)
    S["hud-corazon-vacio"] = corazon("vacio", tam=11)
    medio = corazon("vacio", tam=11).copy()
    mitad = corazon("rojo", True, tam=11)
    medio.alpha_composite(mitad)
    S["hud-corazon-medio"] = medio
    S["hud-corazon-azul"] = corazon("azul", tam=11)
    S["hud-corazon-azul-medio"] = corazon("azul", True, tam=11)
    mapa_bits("hud-moneda", [".ooooo.", "o#####o", "o##o##o", "o#o###o", "o##o##o", "o###o#o", "o##o##o", "o#####o", ".ooooo."], (232, 192, 64))
    mapa_bits("hud-bomba", ["....o..", "...o#o.", "..ooo..", ".o###o.", "o#####o", "o##o##o", "o#####o", ".o###o.", "..ooo.."], (70, 70, 84))
    mapa_bits("hud-llave", [".ooo.....", "o###o....", "o#o#ooooo", "o#######o", ".ooo#o#o.", "....o.o.."], (232, 192, 64))
    stats = {
        "vel": ["..##.", ".####", "#####", "##...", "##...", "####.", "#####"],
        "cad": ["#.#.#", "#.#.#", "#.#.#", ".....", "#####", "#####", "....."],
        "dano": ["...##", "..###", ".###.", "###..", "##...", "#.#..", ".#..."],
        "alc": [".###.", "#...#", "#.#.#", "#...#", ".###.", "..#..", "..#.."],
        "vdisp": ["#....", "##...", "####.", "#####", "####.", "##...", "#...."],
        "suerte": [".#.#.", "##.##", ".###.", "##.##", ".#.#.", "..#..", "..#.."],
    }
    colores = {"vel": (90, 200, 255), "cad": (255, 224, 102), "dano": (232, 50, 43), "alc": (198, 255, 26), "vdisp": (255, 47, 208), "suerte": (90, 220, 90)}
    for k, f in stats.items():
        mapa_bits("hud-st-" + k, f, colores[k])
    iconos = {
        "jefe": ([".###.", "#o#o#", "#####", ".#.#.", "....."], (232, 50, 43)),
        "tesoro": (["#.#.#", "#####", "#####", "#####", "....."], (255, 224, 102)),
        "kiosco": ([".###.", "#.#..", ".###.", "..#.#", ".###."], (198, 255, 26)),
        "secreta": (["###..", "..#..", ".##..", ".....", ".#..."], (200, 200, 210)),
        "ultra": (["..#..", ".###.", "#####", ".###.", ".#.#."], (255, 47, 208)),
        "arcade": (["..#..", "..#..", ".###.", "#####", "#####"], (47, 243, 255)),
        "pirata": (["#...#", ".#.#.", "..#..", ".#.#.", "#...#"], (240, 236, 226)),
    }
    for k, (f, c) in iconos.items():
        mapa_bits("mapa-" + k, f, c)


def armar(corazon):
    S.clear()
    pasivos()
    pasivos_disparo()
    familiares_iconos()
    activos()
    stickers()
    chapitas()
    desconocido()
    hud(corazon)
    return dict(S)
