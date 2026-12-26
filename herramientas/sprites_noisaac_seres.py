"""Enemigos, jefes, familiares y el kiosquero de NOISAAC (15.2), dibujados por código (herramientas/pixel.py).

Todos miran a la derecha (el juego los voltea). Cada uno tiene dos cuadros («-0», «-1») y algunos un cuadro
de aviso («-ataque», la pose antes de atacar) o de mareo. Las serpientes tienen «-cola». Los jefes miden
entre 40 y 112 px. La onda internetcore va en los detalles: ventanas de error, cursores, pantallas, cables.
armar() devuelve nombre -> imagen.
"""
import math

import numpy as np

from pixel import Lienzo, rampa, hexa, mezcla, texto_chico

S = {}
TINTA = (24, 14, 32)
BLANCO = (250, 248, 240)
BRILLO = (255, 252, 230)
ROJO_OJO = (255, 40, 60)


def R(c, n=5, **k):
    return rampa(c, n, **k)


def fin(l, nombre):
    l.contorno()
    S[nombre] = l.imagen()


def ojos(l, x, y, sep=4, color=ROJO_OJO, tam=1, enojado=False):
    """Dos ojos: con tam 1 son puntos de color; más grandes llevan blanco y pupila. enojado: cejas en V."""
    for k, dx in enumerate((0, sep)):
        if tam > 1:
            l.plano(l.m_rect(x + dx, y, tam + 1, tam + 1), (250, 248, 240))
            l.plano(l.m_rect(x + dx + tam - 1, y + 1, 1, tam), color)
        else:
            l.plano(l.m_rect(x + dx, y, 2, 2), color)
        if enojado:
            izq = k == 0
            l.linea(x + dx - 1, y - (3 if izq else 2), x + dx + tam + 1, y - (2 if izq else 3), TINTA)


def cuadros(nombre, dibujar, n=2, extra=()):
    for c in range(n):
        dibujar(c, nombre + "-" + str(c))
    for e in extra:
        dibujar(e, nombre + "-" + e)


# =================================================================================================
# Enemigos
# =================================================================================================
def enemigos():
    # mosca: cuerpo tornasol, alas que suben y bajan
    def mosca(c, n):
        l = Lienzo(16, 16)
        alas = R("#c8e0f0", 3)
        for x in (5, 11):
            l.pintar(l.m_elipse(x, 5 if c == 0 else 8, 3, 2.4), alas, plano=2)
        l.pintar(l.m_elipse(8, 10, 4, 3.5), R("#2a4a3a", 5))
        l.plano(l.m_rect(9, 9, 2, 2), ROJO_OJO)
        l.pixel(6, 9, (90, 200, 160))
        fin(l, n)
    cuadros("en-mosca", mosca)

    def raton(c, n, grande=False):
        w, h = (34, 28) if grande else (24, 18)
        l = Lienzo(w, h)
        s = 1.4 if grande else 1
        pelo = R("#7a6a6a" if grande else "#8a8a96", 5)
        l.linea(int(2 * s), int(12 * s), int(7 * s), int(10 * s) + (c if not grande else 0), (220, 140, 150))
        l.pintar(l.m_elipse(11 * s, 11 * s, 7 * s, 5 * s), pelo, alto=0.7)
        l.pintar(l.m_elipse(17 * s, 9.5 * s, 4.2 * s, 3.6 * s), pelo, alto=0.7)
        l.pintar(l.m_elipse(15 * s, 6 * s, 2.2 * s, 2.2 * s), R("#e8a0b0", 4))
        l.plano(l.m_rect(18 * s, 8 * s, 1.5 * s, 1.5 * s), ROJO_OJO)
        l.pixel(int(21 * s), int(10 * s), (240, 120, 140))
        if grande:
            l.plano(l.m_rect(19 * s, 11.5 * s, 2, 2), (250, 230, 120))
        for k, x in enumerate((7, 10, 13, 16)):
            dy = (k + c) % 2
            l.linea(int(x * s), int(15 * s), int(x * s) + (1 if dy else -1), int(16 * s) + dy, TINTA)
        fin(l, n)
    cuadros("en-raton", raton)
    cuadros("en-guaren", lambda c, n: raton(c, n, True))

    # bolsón: bolsa negra grande con nudo amarillo y ojos enojados
    def bolson(c, n):
        l = Lienzo(30, 30)
        squash = 1 if c == 0 else -1
        l.pintar(l.m_elipse(15, 18 + squash * 0.5, 11.5 + squash * 0.6, 10 - squash * 0.6), R("#2e2a36", 5), alto=0.9)
        l.pintar(l.m_poligono([(12, 7), (18, 7), (16, 10), (14, 10)]), R("#2e2a36", 4))
        l.pintar(l.m_elipse(11, 6, 2.5, 1.6), R("#f0c020", 3)); l.pintar(l.m_elipse(19, 6, 2.5, 1.6), R("#f0c020", 3))
        l.plano(l.m_rect(9, 15, 4, 3), BLANCO); l.plano(l.m_rect(17, 15, 4, 3), BLANCO)
        l.plano(l.m_rect(11, 16, 2, 2), ROJO_OJO); l.plano(l.m_rect(19, 16, 2, 2), ROJO_OJO)
        l.linea(9, 13, 13, 15, TINTA); l.linea(21, 13, 17, 15, TINTA)
        l.linea(8, 22, 22, 22, (70, 64, 80)); l.linea(6, 12, 9, 26, (80, 74, 90))
        fin(l, n)
    cuadros("en-bolson", bolson)

    # lata aplastada con patitas (carga en línea recta)
    def lata(c, n):
        l = Lienzo(20, 24)
        agacha = c == "ataque"
        y0 = 6 if agacha else 3
        l.pintar(l.m_poligono([(4, y0), (16, y0 + 1), (15, 19), (5, 19)]), R("#d8201a", 5), alto=0.6)
        l.plano(l.m_rect(5, y0 + 5, 10, 3), BLANCO)
        texto_chico(l, "BM", 6, y0 + 5, (200, 30, 30))
        l.plano(l.m_rect(4, y0 - 1, 12, 2), (200, 200, 210))
        if c == "mareado":
            l.pixel(7, 14, (255, 224, 102)); l.pixel(12, 14, (255, 224, 102)); l.pixel(8, 15, (255, 224, 102)); l.pixel(13, 15, (255, 224, 102))
        else:
            ojos(l, 7, 13, 5, enojado=True)
        for x in (7, 12):
            l.linea(x, 19, x + (1 if c == 1 else -1), 22, TINTA)
        fin(l, n)
    cuadros("en-lata", lata, extra=("ataque", "mareado"))

    # pop-up: ventanita de error con un ojo
    def popup(c, n, ancho=26, alto=22):
        l = Lienzo(ancho, alto)
        l.pintar(l.m_rect(1, 1, ancho - 2, alto - 2), R("#e8e8f0", 4), alto=0.1)
        for k, col in enumerate(((255, 179, 170), (224, 42, 34), (200, 30, 23))):
            l.plano(l.m_rect(1, 1 + k * 2, ancho - 2, 2), col)
        l.plano(l.m_rect(ancho - 7, 2, 4, 4), (250, 248, 240)); l.pixel(ancho - 6, 3, (200, 30, 23)); l.pixel(ancho - 5, 4, (200, 30, 23))
        l.pintar(l.m_poligono([(5, alto - 4), (9, 9), (13, alto - 4)]), R("#ffe14a", 4), plano=2)
        l.plano(l.m_rect(8.5, 12, 1, 3), TINTA); l.pixel(8, alto - 6, TINTA)
        l.plano(l.m_elipse(ancho - 9, 13, 4, 3 if c != 1 else 1), BLANCO)
        if c != 1:
            l.plano(l.m_rect(ancho - 9, 12, 2, 2), ROJO_OJO)
        fin(l, n)
    cuadros("en-popup", popup, extra=("ataque",))

    def cucaracha(c, n):
        l = Lienzo(16, 12)
        l.pintar(l.m_elipse(8, 6, 5.5, 3.2), R("#6a3a1a", 5), alto=0.8)
        l.pintar(l.m_elipse(13, 6, 2, 2), R("#4a2a10", 3))
        l.linea(14, 5, 16 - c, 1, (90, 60, 30)); l.linea(14, 7, 16, 3 + c, (90, 60, 30))
        for k, x in enumerate((5, 8, 11)):
            l.linea(x, 8, x + (1 if (k + c) % 2 else -1), 11, TINTA)
        fin(l, n)
    cuadros("en-cucaracha", cucaracha)

    # mancha de humedad con ojos (y núcleo de la Mancha jefe)
    def mancha(c, n, nucleo=False):
        l = Lienzo(28, 24)
        r = 1 + 0.06 * c
        l.pintar(l.m_elipse(14, 13, 11 * r, 8 * r) | l.m_elipse(8, 9, 4, 4) | l.m_elipse(21, 16, 4.5, 4), R("#3a8a3a" if not nucleo else "#2a6a4a", 5), alto=0.4)
        l.pintar(l.m_elipse(14, 13, 6, 4.5), R("#5ab84a", 4), plano=2)
        if nucleo:
            l.plano(l.m_elipse(14, 13, 3, 3), (20, 10, 24)); l.plano(l.m_rect(14, 12, 2, 2), ROJO_OJO)
        else:
            ojos(l, 10, 11, 6, tam=2)
        fin(l, n)
    cuadros("en-mancha", mancha)
    cuadros("en-nucleo", lambda c, n: mancha(c, n, True))

    # chupacablito: bicho que muerde cables
    def chupacablito(c, n):
        l = Lienzo(26, 24)
        l.pintar(l.m_elipse(12, 14, 8, 7), R("#2a3a6a", 5), alto=0.8)
        for x in (6, 10, 14):
            l.pintar(l.m_poligono([(x, 8), (x + 3, 8), (x + 1.5, 3)]), R("#4a5a9a", 3), plano=1)
        ojos(l, 13, 11, 5, color=(198, 255, 26), tam=2)
        l.linea(17, 17, 25, 15 + c, (232, 50, 43)); l.linea(17, 18, 25, 19 - c, (30, 30, 36))
        for x in (8, 15):
            l.linea(x, 20, x, 23, TINTA)
        fin(l, n)
    cuadros("en-chupacablito", chupacablito)
    l = Lienzo(26, 12)
    l.pintar(l.m_elipse(13, 8, 11, 4.5), R("#6a4a2a", 5), alto=0.6)
    for x, y in ((7, 6), (16, 5), (11, 9)):
        l.pixel(x, y, (140, 110, 70))
    fin(l, "montecito")

    # bolsa marina: bolsa plástica flotando como medusa
    def medusa(c, n):
        l = Lienzo(22, 28)
        l.pintar(l.m_elipse(11, 9, 8, 7), R("#d8e8f8", 4), alto=0.5)
        l.pintar(l.m_elipse(11, 8, 4, 3), R("#f0f8ff", 3), plano=2)
        for k, x in enumerate((5, 9, 13, 17)):
            for y in range(15, 26):
                l.pixel(x + int(1.5 * math.sin(y * 0.6 + c * 2 + k)), y, (190, 210, 235))
        ojos(l, 8, 9, 5, color=(40, 40, 80))
        fin(l, n)
    cuadros("en-medusa", medusa)

    # quiltro con pañuelo rojo
    def quiltro(c, n):
        l = Lienzo(28, 22)
        pelo = R("#a8743a", 5)
        l.pintar(l.m_elipse(12, 12, 8, 5), pelo, alto=0.6)
        l.pintar(l.m_elipse(20, 8, 4.5, 4), pelo, alto=0.6)
        l.pintar(l.m_poligono([(18, 4), (20, 1), (21, 5)]), R("#7a4a2a", 3), plano=1)
        l.pintar(l.m_elipse(24, 10 if c != "ataque" else 11, 2.5, 1.8), R("#e8d0a8", 3))
        l.plano(l.m_rect(16, 11, 4, 2), (220, 40, 40))
        l.pixel(21, 7, TINTA)
        if c == "ataque":
            l.plano(l.m_rect(23, 12, 3, 1), (200, 60, 80))
        l.linea(4, 10, 1, 6 + (c if c in (0, 1) else 0), pelo[1])
        for k, x in enumerate((7, 10, 15, 18)):
            l.linea(x, 16, x + (1 if (k + (c if c in (0, 1) else 0)) % 2 else -1), 20, TINTA)
        fin(l, n)
    cuadros("en-quiltro", quiltro, extra=("ataque",))

    def paloma(c, n, blanca=False):
        l = Lienzo(20, 18)
        pluma = R("#e8e8f0" if blanca else "#8a8a9a", 5)
        l.pintar(l.m_elipse(9, 11, 6.5, 4.5), pluma, alto=0.7)
        l.pintar(l.m_elipse(14, 6, 3, 3), pluma, alto=0.6)
        if not blanca:
            l.pintar(l.m_elipse(13, 9, 2.5, 1.6), R("#4a9a7a", 3), plano=2)
        l.plano(l.m_poligono([(17, 6), (19, 7), (17, 8)]), (240, 160, 60))
        l.pixel(15, 5, (240, 110, 40))
        l.pintar(l.m_poligono([(4, 9), (11, 8 - c * 2), (9, 13)]), R("#6a6a7a" if not blanca else "#c8c8d4", 3), plano=1)
        l.linea(8, 15, 7, 17, (220, 120, 120)); l.linea(11, 15, 12, 17, (220, 120, 120))
        fin(l, n)
    cuadros("en-paloma", paloma)

    def gaviota(c, n, escala=1, nombre=None):
        w, h = int(28 * escala), int(20 * escala)
        l = Lienzo(w, h)
        s = escala
        plumas = R("#f0f0f4", 5)
        alas = R("#9aa0b0" if escala == 1 else "#c8ccd8", 4)
        y_ala = 4 if c == 0 else 14
        l.pintar(l.m_poligono([(8 * s, 10 * s), (2 * s, y_ala * s), (14 * s, 9 * s)]), alas, alto=0.3)
        l.pintar(l.m_elipse(14 * s, 11 * s, 7 * s, 4 * s), plumas, alto=0.7)
        l.pintar(l.m_elipse(21 * s, 8 * s, 3.4 * s, 3.2 * s), plumas, alto=0.6)
        l.pintar(l.m_poligono([(15 * s, 10 * s), (26 * s, y_ala * s), (18 * s, 12 * s)]), alas, alto=0.3)
        l.plano(l.m_poligono([(24 * s, 8 * s), (27.5 * s, 9 * s), (24 * s, 10 * s)]), (240, 200, 40))
        l.plano(l.m_rect(22 * s, 7 * s, max(1, s), max(1, s)), TINTA)
        if escala > 1:  # corona de la reina del muelle
            l.pintar(l.m_poligono([(19 * s, 5 * s), (19.5 * s, 2 * s), (21 * s, 4 * s), (22.5 * s, 1.5 * s), (23.5 * s, 5 * s)]), R("#e8c040", 4), plano=2)
        fin(l, nombre or n)
    cuadros("en-gaviota", gaviota)

    # volantín con ojo, colas de papel
    def volantin(c, n):
        l = Lienzo(22, 28)
        l.pintar(l.m_poligono([(11, 1), (20, 9), (11, 19), (2, 9)]), R("#e8322b", 5), alto=0.2)
        l.pintar(l.m_poligono([(11, 1), (20, 9), (11, 9)]), R("#3a7ae8", 4), plano=2)
        l.pintar(l.m_poligono([(2, 9), (11, 9), (11, 19)]), R("#f0c020", 4), plano=2)
        l.plano(l.m_elipse(11, 9, 3, 2.4), BLANCO); l.plano(l.m_rect(11, 8, 2, 2), TINTA)
        for y in range(19, 28):
            l.pixel(11 + int(2 * math.sin(y * 0.8 + c * 2)), y, (240, 240, 230))
        fin(l, n)
    cuadros("en-volantin", volantin)

    # parlantito
    def parlantito(c, n):
        l = Lienzo(24, 28)
        l.pintar(l.m_rect(3, 2, 18, 24), R("#2a2830", 5), alto=0.2)
        cono = 5.5 if c != "ataque" else 6.5
        l.pintar(l.m_elipse(12, 17, cono, cono), R("#5a5866", 4), alto=0.9)
        l.plano(l.m_elipse(12, 17, 2, 2), (30, 28, 36))
        l.pintar(l.m_elipse(12, 6, 2.5, 2.5), R("#8a8896", 3))
        l.pixel(6, 4, (198, 255, 26))
        fin(l, n)
    cuadros("en-parlantito", parlantito, extra=("ataque",))

    # cable: cabeza de enchufe y cola de cable
    def cable(c, n, gusano=False):
        l = Lienzo(22 if gusano else 18, 22 if gusano else 18)
        if gusano:
            l.pintar(l.m_elipse(11, 11, 9, 8.5), R("#c84a8a", 5), alto=0.8)
            for y in (6, 10, 14):
                texto_chico(l, "01"[y % 2] + "1", 4, y - 2, (255, 200, 230))
            ojos(l, 12, 8, 4, color=(198, 255, 26), tam=2)
            l.plano(l.m_rect(14, 14, 6, 2 + c), (60, 10, 30))
        else:
            l.pintar(l.m_rect(3, 5, 9, 9), R("#b8bcc8", 5), alto=0.5)
            l.plano(l.m_rect(12, 6, 5, 2), (230, 200, 90)); l.plano(l.m_rect(12, 11, 5, 2), (230, 200, 90))
            ojos(l, 5, 8, 4)
        fin(l, n)
    cuadros("en-cable", cable)
    cuadros("en-gusano", lambda c, n: cable(c, n, True))
    l = Lienzo(14, 14); l.pintar(l.m_elipse(7, 7, 5, 5), R("#2a2830", 4), alto=0.8); l.pixel(5, 5, (90, 90, 100)); fin(l, "en-cable-cola")
    l = Lienzo(18, 18); l.pintar(l.m_elipse(9, 9, 7, 7), R("#a83a7a", 5), alto=0.8); l.pixel(6, 6, (255, 200, 230)); fin(l, "en-gusano-cola")

    # baqueta que salta
    def baqueta(c, n):
        l = Lienzo(14, 28)
        l.pintar(l.m_capsula(7, 3, 7, 25, 3 - (0.4 if c == "ataque" else 0)), R("#d8a060", 5), alto=0.6)
        l.pintar(l.m_elipse(7, 3, 3, 2.5), R("#f0d8b0", 3))
        ojos(l, 4, 10, 4)
        l.plano(l.m_rect(5, 15, 4, 1 + (c == 1)), (90, 40, 20))
        fin(l, n)
    cuadros("en-baqueta", baqueta, extra=("ataque",))

    # pedal kamikaze (LED rojo prendido = está por explotar)
    def pedal(c, n):
        l = Lienzo(22, 20)
        l.pintar(l.m_rect(2, 4, 18, 14), R("#3aa84a", 5), alto=0.3)
        for x in (6, 11, 16):
            l.pintar(l.m_elipse(x, 7, 1.8, 1.8), R("#2a2830", 3))
        l.pintar(l.m_elipse(11, 13, 3, 2.6), R("#c8ccd8", 4))
        l.plano(l.m_rect(16, 11, 2, 2), (255, 40, 40) if c == "ataque" or c == 1 else (90, 20, 20))
        for x in (5, 17):
            l.linea(x, 18, x + (1 if c == 1 else -1), 19, TINTA)
        fin(l, n)
    cuadros("en-pedal", pedal, extra=("ataque",))

    # grafitero con capucha y pañuelo
    def grafitero(c, n):
        l = Lienzo(22, 30)
        l.pintar(l.m_elipse(11, 18, 7, 8), R("#3a3a4a", 5), alto=0.6)
        l.pintar(l.m_elipse(11, 8, 6, 6), R("#3a3a4a", 5), alto=0.7)
        l.pintar(l.m_elipse(12, 9, 3.6, 3.6), R("#e8b890", 4))
        l.plano(l.m_rect(8, 10, 8, 3), (200, 40, 40))
        ojos(l, 10, 7, 3, color=TINTA)
        for x, y, col in ((6, 16, (255, 47, 208)), (14, 20, (47, 243, 255)), (9, 22, (198, 255, 26))):
            l.pixel(x, y, col); l.pixel(x + 1, y, col)
        l.pintar(l.m_capsula(18, 14, 19, 19, 1.8), R("#c6ff1a", 3))
        if c == "ataque":
            l.pixel(20, 12, (255, 47, 208)); l.pixel(21, 11, (255, 47, 208))
        l.linea(8, 25, 8 - c if c in (0, 1) else 8, 29, TINTA); l.linea(14, 25, 14 + (c if c in (0, 1) else 0), 29, TINTA)
        fin(l, n)
    cuadros("en-grafitero", grafitero, extra=("ataque",))

    # rata mecánica a cuerda
    def ratamecanica(c, n):
        l = Lienzo(24, 18)
        l.pintar(l.m_elipse(11, 11, 8, 5), R("#8a909a", 5), alto=0.8)
        l.pintar(l.m_elipse(18, 10, 3.6, 3), R("#9aa0aa", 4))
        l.plano(l.m_rect(19, 9, 1.5, 1.5), (255, 40, 40))
        for x in (6, 10, 14):
            l.pixel(x, 8, (200, 204, 212))
        l.linea(9, 6, 9, 3, (220, 200, 90)); l.plano(l.m_rect(7 + c, 1, 5 - 2 * c, 2), (220, 200, 90))
        l.linea(3, 11, 1, 13, (90, 90, 100))
        for x in (7, 13):
            l.linea(x, 15, x + (1 if c else -1), 17, TINTA)
        fin(l, n)
    cuadros("en-ratamecanica", ratamecanica)

    def chispa(c, n):
        l = Lienzo(10, 10)
        if c == 0:
            l.plano(l.m_poligono([(5, 0), (6, 4), (10, 5), (6, 6), (5, 10), (4, 6), (0, 5), (4, 4)]), (255, 240, 80))
        else:
            l.plano(l.m_poligono([(1, 1), (5, 4), (9, 1), (6, 5), (9, 9), (5, 6), (1, 9), (4, 5)]), (255, 240, 80))
        l.pixel(5, 5, BLANCO)
        fin(l, n)
    cuadros("en-chispa", chispa)

    # engranaje oxidado que rebota
    def engranaje(c, n):
        l = Lienzo(30, 30)
        dientes = 8
        puntos = []
        for k in range(dientes * 2):
            a = (k / (dientes * 2)) * math.tau + c * math.pi / dientes
            r = 13 if k % 2 == 0 else 10
            puntos.append((15 + r * math.cos(a), 15 + r * math.sin(a)))
        l.pintar(l.m_poligono(puntos), R("#9a6a3a", 5), alto=0.5)
        l.borrar(l.m_elipse(15, 15, 3, 3))
        ojos(l, 10, 10, 8, enojado=True)
        l.linea(11, 20, 19, 20, TINTA)
        fin(l, n)
    cuadros("en-engranaje", engranaje)

    # soldador con máscara (la ranura brilla al apuntar)
    def soldador(c, n):
        l = Lienzo(24, 30)
        l.pintar(l.m_rect(5, 12, 14, 13), R("#2a4a8a", 5), alto=0.4)
        l.pintar(l.m_rect(6, 2, 12, 11), R("#3a3640", 5), alto=0.5)
        l.plano(l.m_rect(8, 6, 8, 2), (255, 140, 40) if c == "ataque" else (90, 60, 30))
        l.pintar(l.m_capsula(18, 16, 22, 13, 1.6), R("#c8ccd8", 3))
        if c == "ataque":
            l.pixel(23, 12, (120, 220, 255)); l.pixel(22, 11, BLANCO)
        for x in (8, 15):
            l.linea(x, 25, x + (1 if c == 1 else 0), 29, TINTA)
        fin(l, n)
    cuadros("en-soldador", soldador, extra=("ataque",))

    def fantasma(c, n, escala=1.0, nombre=None):
        w, h = int(24 * escala), int(28 * escala)
        l = Lienzo(w, h)
        s = escala
        cuerpo = l.m_elipse(12 * s, 11 * s, 9 * s, 9 * s) | l.m_rect(3 * s, 11 * s, 18 * s, 12 * s)
        for k in range(4):
            x = (3 + k * 4.5 + 2.25) * s
            cuerpo &= ~l.m_elipse(x, (24 + (k + c) % 2) * s, 2 * s, 2.2 * s)
        l.pintar(cuerpo, R("#e8e0f8", 5), alto=0.6)
        l.plano(l.m_elipse(9 * s, 10 * s, 1.5 * s, 2 * s), (60, 40, 90)); l.plano(l.m_elipse(15 * s, 10 * s, 1.5 * s, 2 * s), (60, 40, 90))
        l.plano(l.m_elipse(12 * s, 16 * s, 2 * s, 1.2 * s), (90, 60, 120))
        fin(l, nombre or n)
    cuadros("en-fantasma", fantasma)

    # bola disco colgando
    def bolardisco(c, n):
        l = Lienzo(28, 32)
        l.linea(14, 0, 14, 5, (150, 150, 160))
        l.pintar(l.m_elipse(14, 17, 11, 11), R("#9aa0b8", 5), alto=0.9)
        for y in range(8, 28, 3):
            for x in range(4, 26, 3):
                if ((x - 14) ** 2 + (y - 17) ** 2) < 100 and (x + y + c) % 4 == 0:
                    l.pixel(x, y, BRILLO)
        ojos(l, 10, 15, 6, color=(255, 47, 208), tam=2)
        fin(l, n)
    cuadros("en-bolardisco", bolardisco)

    # curado con botella
    def borracho(c, n):
        l = Lienzo(24, 32)
        l.pintar(l.m_elipse(11, 21, 7, 8), R("#c8a050", 5), alto=0.6)
        l.pintar(l.m_elipse(11, 9, 5.5, 5.5), R("#e8b890", 5), alto=0.7)
        l.plano(l.m_elipse(15, 10, 1.6, 1.4), (240, 80, 80))
        l.linea(9, 7, 11, 8, TINTA); l.linea(13, 7, 14, 8, TINTA)
        l.plano(l.m_rect(5, 3, 12, 3), (60, 60, 70))
        braz = -4 if c == "ataque" else 0
        l.pintar(l.m_capsula(17, 18, 21, 13 + braz, 1.5), R("#c8a050", 4))
        l.pintar(l.m_capsula(21, 13 + braz, 22, 7 + braz, 1.6), R("#3a8a3a", 4))
        l.linea(8, 28, 7 + (c if c in (0, 1) else 0), 31, TINTA); l.linea(14, 28, 15, 31, TINTA)
        fin(l, n)
    cuadros("en-borracho", borracho, extra=("ataque",))

    # guardia de seguridad (el escudo es aparte)
    def guardia(c, n, escala=1.0, nombre=None):
        w, h = int(26 * escala), int(32 * escala)
        l = Lienzo(w, h)
        s = escala
        l.pintar(l.m_elipse(13 * s, 21 * s, 9 * s, 9 * s), R("#24222c", 5), alto=0.6)
        l.pintar(l.m_elipse(13 * s, 9 * s, 5.5 * s, 5.5 * s), R("#c89070", 5), alto=0.7)
        l.plano(l.m_rect(7 * s, 3 * s, 12 * s, 3 * s), (30, 30, 40))
        l.plano(l.m_rect(9 * s, 8 * s, 8 * s, 2 * s), (20, 20, 24))
        l.plano(l.m_rect(9 * s, 18 * s, 8 * s, 2 * s), (240, 200, 60))
        for x in (9, 16):
            l.linea(int(x * s), int(29 * s), int(x * s) + (1 if c == 1 else 0), int(31 * s), TINTA)
        fin(l, nombre or n)
    cuadros("en-guardia", guardia)
    l = Lienzo(10, 26)
    l.pintar(l.m_rect(2, 1, 6, 24), R("#5a7aa8", 5), alto=0.2)
    l.plano(l.m_rect(3, 4, 4, 2), (200, 230, 255))
    fin(l, "escudo")

    # cursor con ojos
    def cursor(c, n):
        l = Lienzo(14, 20)
        l.pintar(l.m_poligono([(2, 1), (2, 16), (6, 12), (9, 19), (11, 18), (8, 11), (13, 11)]), R("#f0f0f8", 4), alto=0.2)
        ojos(l, 4, 7 - c, 3, color=ROJO_OJO)
        fin(l, n)
    cuadros("en-cursor", cursor)

    def virus(c, n, r=9, nombre=None):
        w = int(r * 2 + 10)
        l = Lienzo(w, w)
        m = w / 2
        for k in range(8):
            a = k * math.tau / 8 + c * math.pi / 8
            x, y = m + (r + 2) * math.cos(a), m + (r + 2) * math.sin(a)
            l.pintar(l.m_elipse(x, y, 2, 2), R("#e84ad8", 3))
        l.pintar(l.m_elipse(m, m, r, r), R("#8a3ad8", 5), alto=0.9)
        ojos(l, int(m - r * 0.45), int(m - 2), max(3, int(r * 0.55)), color=(198, 255, 26), tam=2 if r > 7 else 1)
        l.linea(int(m - 3), int(m + r * 0.5), int(m + 3), int(m + r * 0.5), TINTA)
        fin(l, nombre or n)
    cuadros("en-virus", virus)
    cuadros("en-virusito", lambda c, n: virus(c, n, 6))

    # correo spam: sobre que se abre
    def spam(c, n):
        l = Lienzo(28, 22)
        l.pintar(l.m_rect(2, 5, 24, 15), R("#f0ece0", 4), alto=0.1)
        if c == 1 or c == "ataque":
            l.pintar(l.m_poligono([(2, 5), (14, -1), (26, 5)]), R("#e0dcd0", 3), plano=1)
            l.plano(l.m_rect(6, 8, 16, 6), (40, 20, 30))
        else:
            l.linea(2, 5, 14, 13, (150, 140, 130)); l.linea(26, 5, 14, 13, (150, 140, 130))
        l.pintar(l.m_elipse(22, 16, 3.5, 3.5), R("#e8322b", 4))
        texto_chico(l, "!", 21, 14, BLANCO)
        fin(l, n)
    cuadros("en-spam", spam, extra=("ataque",))

    # proceso zombi: cabeza de monitor con calavera
    def zombi(c, n):
        l = Lienzo(30, 32)
        l.pintar(l.m_elipse(15, 22, 9, 8), R("#4a6a3a", 5), alto=0.6)
        l.pintar(l.m_rect(6, 2, 18, 14), R("#c8c4b8", 5), alto=0.3)
        l.plano(l.m_rect(8, 4, 14, 10), (10, 20, 12))
        l.plano(l.m_elipse(15, 8, 3.5, 3), (120, 255, 140)); l.plano(l.m_rect(13.5, 10, 3, 2), (120, 255, 140))
        l.pixel(14, 8, (10, 20, 12)); l.pixel(16, 8, (10, 20, 12))
        alza = {0: 0, 1: 2, "ataque": 6}[c]
        l.pintar(l.m_capsula(22, 19, 28, 18 - alza, 1.8), R("#5a8a4a", 4))
        l.pintar(l.m_capsula(8, 19, 3, 18 + (alza if alza < 6 else -6), 1.8), R("#5a8a4a", 4))
        fin(l, n)
    cuadros("en-zombi", zombi, extra=("ataque",))

    # troyano: caballito de madera con ruedas que falla
    def troyano(c, n):
        l = Lienzo(26, 26)
        madera = R("#a8743a", 5)
        l.pintar(l.m_rect(4, 11, 15, 7), madera, alto=0.4)
        l.pintar(l.m_poligono([(16, 12), (19, 3), (24, 4), (22, 9), (19, 13)]), madera, alto=0.4)
        l.plano(l.m_rect(20, 5, 1.5, 1.5), ROJO_OJO)
        for x in (6, 16):
            l.linea(x, 18, x, 21, (90, 60, 30))
            l.pintar(l.m_elipse(x, 22, 2.4, 2.4), R("#3a3640", 3))
        if c == 1:
            l.plano(l.m_rect(3, 13, 6, 2), (47, 243, 255)); l.plano(l.m_rect(12, 15, 7, 1), (255, 47, 208))
        fin(l, n)
    cuadros("en-troyano", troyano)

    # daemonito: diablillo de cable con ojo triangular
    def daemonito(c, n):
        l = Lienzo(22, 22)
        l.pintar(l.m_elipse(11, 12, 7, 7), R("#4a2a6a", 5), alto=0.8)
        for x, d in ((6, -1), (16, 1)):
            l.pintar(l.m_poligono([(x - 2, 7), (x + 2, 7), (x + 3 * d, 1)]), R("#2a1a3a", 3), plano=1)
        l.plano(l.m_poligono([(8, 14), (14, 14), (11, 9)]), (255, 40, 90))
        l.pixel(11, 12, BRILLO)
        l.linea(4, 15, 1, 18 + c, (60, 40, 90))
        fin(l, n)
    cuadros("en-daemonito", daemonito)

    # ojo vigilante: ojo con párpado de cámara
    def ojo(c, n):
        l = Lienzo(28, 28)
        l.pintar(l.m_elipse(14, 14, 11, 11), R("#6a6a7a", 5), alto=0.5)
        l.pintar(l.m_elipse(14, 14, 8.5, 8.5 if c != 1 else 4), R("#f0ece4", 4), alto=0.8)
        if c != 1:
            l.plano(l.m_elipse(15, 14, 4, 4), (220, 30, 40) if c == "ataque" else (140, 30, 40))
            l.plano(l.m_elipse(15, 14, 1.8, 1.8), (10, 5, 10))
            l.pixel(13, 12, BRILLO)
        l.linea(6, 9, 9, 11, (220, 90, 90))
        fin(l, n)
    cuadros("en-ojo", ojo, extra=("ataque",))


# =================================================================================================
# Jefes
# =================================================================================================
def jefes():
    def bolsamadre(c, n):
        l = Lienzo(58, 56)
        sq = 1 if c == 0 else -1
        l.pintar(l.m_elipse(29, 34 + sq, 24 + sq, 20 - sq), R("#2e2a36", 5), alto=0.9)
        for x, y in ((10, 46), (48, 44), (6, 34)):
            l.pintar(l.m_elipse(x, y, 6, 5), R("#3a3644", 4), alto=0.8)
        l.pintar(l.m_poligono([(24, 12), (34, 12), (31, 17), (27, 17)]), R("#2e2a36", 4))
        for x in (20, 29, 38):
            l.pintar(l.m_elipse(x, 9, 4, 2.4), R("#f0c020", 3))
        l.plano(l.m_rect(16, 26, 8, 6), BLANCO); l.plano(l.m_rect(34, 26, 8, 6), BLANCO)
        l.plano(l.m_rect(20, 28, 3, 3), ROJO_OJO); l.plano(l.m_rect(38, 28, 3, 3), ROJO_OJO)
        l.linea(15, 22, 24, 26, TINTA); l.linea(43, 22, 34, 26, TINTA)
        boca = 8 if c == "ataque" else 3
        l.plano(l.m_rect(20, 38, 18, boca), (60, 10, 20))
        for x in range(21, 38, 4):
            l.plano(l.m_rect(x, 38, 2, 2), BLANCO)
        fin(l, n)
    cuadros("jefe-bolsamadre", bolsamadre, extra=("ataque",))

    def reyrata(c, n):
        l = Lienzo(52, 52)
        l.pintar(l.m_rect(12, 34, 28, 16), R("#9aa0aa", 5), alto=0.4)  # el tarro-trono
        l.plano(l.m_rect(12, 38, 28, 2), (120, 124, 132))
        pelo = R("#6a5a5a", 5)
        l.pintar(l.m_elipse(26, 28, 13, 10), pelo, alto=0.7)
        l.pintar(l.m_elipse(34, 18, 9, 8), pelo, alto=0.7)
        l.pintar(l.m_elipse(29, 10, 3.5, 3.5), R("#e8a0b0", 4)); l.pintar(l.m_elipse(39, 10, 3.5, 3.5), R("#e8a0b0", 4))
        l.pintar(l.m_poligono([(27, 9), (28, 2), (31, 6), (34, 1), (37, 6), (40, 2), (41, 9)]), R("#c8a050", 4), plano=2)
        l.plano(l.m_rect(36, 16, 3, 3), ROJO_OJO); l.plano(l.m_rect(30, 16, 3, 3), ROJO_OJO)
        l.plano(l.m_rect(40, 22 if c != "ataque" else 21, 4, 3 if c != "ataque" else 5), (250, 230, 120))
        l.linea(14, 30, 4, 40 + c if c in (0, 1) else 40, (220, 140, 150))
        fin(l, n)
    cuadros("jefe-reyrata", reyrata, extra=("ataque",))
    l = Lienzo(18, 14)
    l.pintar(l.m_poligono([(1, 12), (2, 3), (6, 7), (9, 1), (12, 7), (16, 3), (17, 12)]), R("#c8a050", 5), alto=0.3)
    l.pixel(9, 8, (232, 50, 43))
    fin(l, "corona")

    def humedad(c, n):
        l = Lienzo(52, 44)
        l.pintar(l.m_elipse(26, 22, 23, 18) | l.m_elipse(10, 12, 8, 8) | l.m_elipse(42, 30, 9, 8), R("#3a7a3a", 5), alto=0.3)
        l.pintar(l.m_elipse(26, 22, 14, 11), R("#5ab84a", 4), plano=2)
        ojos(l, 16, 17, 16, tam=3)
        l.plano(l.m_rect(20, 30, 12, 3), (20, 40, 20))
        fin(l, n)
    cuadros("jefe-humedad", humedad)

    def chupacable(c, n):
        l = Lienzo(50, 46)
        l.pintar(l.m_elipse(24, 28, 19, 15), R("#2a3a6a", 5), alto=0.8)
        for k, x in enumerate(range(8, 38, 6)):
            l.pintar(l.m_poligono([(x, 16), (x + 5, 16), (x + 2.5, 4 + (k % 2) * 3)]), R("#4a5a9a", 3), plano=1)
        l.plano(l.m_rect(28, 22, 6, 5), (198, 255, 26)); l.plano(l.m_rect(38, 22, 5, 5), (198, 255, 26))
        l.plano(l.m_rect(31, 23, 2, 3), TINTA); l.plano(l.m_rect(40, 23, 2, 3), TINTA)
        for k, col in enumerate(((232, 50, 43), (30, 30, 36), (240, 200, 60))):
            l.linea(38, 33 + k, 49, 30 + k * 4 + (c if c in (0, 1) else 2), col)
        for x in (14, 30):
            l.linea(x, 41, x, 45, TINTA)
        fin(l, n)
    cuadros("jefe-chupacable", chupacable, extra=("ataque",))

    cuadros("jefe-gaviotaplata", _gaviota_grande, extra=("ataque",))

    def micro(c, n):
        l = Lienzo(112, 58)
        l.pintar(l.m_rect(4, 6, 104, 40), R("#f0c020", 5), alto=0.2)
        l.plano(l.m_rect(4, 6, 104, 3), (255, 240, 160))
        for x in range(10, 90, 14):
            l.plano(l.m_rect(x, 13, 11, 12), (60, 90, 120))
            l.plano(l.m_elipse(x + 5, 21, 3, 4), (40, 50, 60))
        l.plano(l.m_rect(92, 13, 14, 16), (90, 140, 180))
        l.plano(l.m_rect(84, 8, 22, 5), (30, 30, 30))
        texto_chico(l, "517", 88, 8, (255, 150, 40))
        l.plano(l.m_rect(4, 32, 104, 3), (40, 120, 60))
        for x in (22, 88):
            l.pintar(l.m_elipse(x, 46, 7, 7), R("#2a2830", 4), alto=0.6)
            l.plano(l.m_elipse(x, 46, 2.5, 2.5), (180, 180, 190))
            ang = c * math.pi / 4
            l.pixel(int(x + 4 * math.cos(ang)), int(46 + 4 * math.sin(ang)), (120, 120, 130))
        l.plano(l.m_rect(104, 36, 4, 4), (255, 240, 160))
        fin(l, n)
    cuadros("jefe-micro", micro)

    def buho(c, n):
        l = Lienzo(46, 46)
        l.pintar(l.m_elipse(23, 27, 17, 17), R("#7a5a8a", 5), alto=0.7)
        l.pintar(l.m_elipse(23, 31, 10, 11), R("#c8a8c8", 4), alto=0.3)
        for x, d in ((11, -1), (35, 1)):
            l.pintar(l.m_poligono([(x - 4, 14), (x + 4, 14), (x + 2 * d, 4)]), R("#5a3a6a", 3), plano=1)
        for x in (15, 31):
            l.pintar(l.m_elipse(x, 21, 6, 6), R("#ffe14a", 4), alto=0.3)
            l.plano(l.m_elipse(x + 1, 21, 2.6 if c != "ataque" else 3.4, 2.6 if c != "ataque" else 3.4), TINTA)
        l.plano(l.m_poligono([(21, 26), (25, 26), (23, 30)]), (240, 160, 40))
        l.pintar(l.m_elipse(23, 9, 15, 4) & ~l.m_elipse(23, 10, 13, 3), R("#2a2830", 3), plano=1)
        for x in (6, 40):
            l.pintar(l.m_elipse(x, 18, 4, 5), R("#2a2830", 4), alto=0.6)
        fin(l, n)
    cuadros("jefe-buho", buho, extra=("ataque",))

    def lardih(c, n):
        l = Lienzo(30, 30)
        l.pintar(l.m_elipse(15, 15, 11, 10), R("#6a2a8a", 5), alto=0.8)
        for d in (-1, 1):
            l.pintar(l.m_poligono([(24, 15 + d * 4), (29, 15 + d * (6 + c)), (24, 15 + d * 7)]), R("#e8c040", 3), plano=2)
        ojos(l, 15, 9, 0, color=(198, 255, 26), tam=3)
        ojos(l, 15, 18, 0, color=(198, 255, 26), tam=3)
        for x in (8, 12):
            l.linea(x, 4, x - 2, 1, (60, 30, 80))
        fin(l, n)
    cuadros("jefe-lardih", lardih)
    l = Lienzo(24, 24)
    l.pintar(l.m_elipse(12, 12, 9, 9), R("#5a2a7a", 5), alto=0.8)
    l.plano(l.m_rect(5, 11, 14, 2), (198, 255, 26))
    for x in (5, 19):
        l.linea(x, 19, x + (2 if x > 12 else -2), 23, TINTA)
    fin(l, "jefe-lardih-cola")

    def supertoner(c, n):
        l = Lienzo(54, 50)
        l.pintar(l.m_rect(4, 12, 46, 34), R("#c8c4b8", 5), alto=0.3)
        l.pintar(l.m_rect(6, 6, 42, 8), R("#9a968a", 4), alto=0.2)
        l.plano(l.m_rect(8, 18, 38, 3), (90, 255, 140) if c == "ataque" else (60, 160, 90))
        l.plano(l.m_rect(12, 26, 30, 9 if c == "ataque" else 4), (30, 20, 30))
        for x in range(13, 41, 5):
            l.plano(l.m_rect(x, 26, 3, 2), BLANCO)
        ojos(l, 14, 8, 22, tam=3)
        l.pintar(l.m_rect(40, 36, 9, 7), R("#2a2830", 3), plano=1)
        texto_chico(l, "BM", 42, 37, (232, 50, 43))
        fin(l, n)
    cuadros("jefe-supertoner", supertoner, extra=("ataque",))

    def itamovil(c, n):
        l = Lienzo(74, 46)
        l.pintar(l.m_poligono([(4, 22), (14, 20), (22, 8), (50, 8), (60, 20), (70, 22), (70, 36), (4, 36)]), R("#2a9a9a", 5), alto=0.3)
        l.plano(l.m_poligono([(25, 11), (36, 11), (36, 20), (19, 20)]), (150, 210, 230))
        l.plano(l.m_poligono([(39, 11), (48, 11), (55, 20), (39, 20)]), (150, 210, 230))
        l.plano(l.m_rect(64, 24, 6, 4), (255, 240, 160))
        for x, y in ((30, 28), (12, 26), (50, 30)):
            l.plano(l.m_elipse(x, y, 3, 2), (30, 110, 110))  # abolladuras
        for x in (17, 57):
            l.pintar(l.m_elipse(x, 37, 7, 7), R("#2a2830", 4), alto=0.6)
            l.plano(l.m_elipse(x, 37, 2.4, 2.4), (180, 180, 190))
            ang = c * math.pi / 4
            l.pixel(int(x + 4 * math.cos(ang)), int(37 + 4 * math.sin(ang)), (120, 120, 130))
        fin(l, n)
    cuadros("jefe-itamovil", itamovil)

    def hada(c, n):
        l = Lienzo(42, 50)
        for d in (-1, 1):
            l.pintar(l.m_elipse(21 + d * 10, 18 - c, 8, 11), R("#d8c8f8", 4), plano=1)
            l.borrar(l.m_elipse(21 + d * 13, 24, 2, 2))
        cuerpo = l.m_elipse(21, 22, 8, 10) | l.m_poligono([(13, 26), (29, 26), (32, 46), (10, 46)])
        for k in range(4):
            cuerpo &= ~l.m_elipse(12 + k * 6 + 3, 47 + (k + c) % 2, 2.5, 2.5)
        l.pintar(cuerpo, R("#f0d8f0", 5), alto=0.6)
        l.plano(l.m_elipse(18, 19, 1.5, 2.2), (60, 30, 80)); l.plano(l.m_elipse(24, 19, 1.5, 2.2), (60, 30, 80))
        l.linea(32, 24, 38, 14, (240, 200, 80))
        l.pintar(l.m_poligono([(38, 8), (39.5, 12), (43, 12), (40.5, 14.5), (41.5, 18), (38, 16), (34.5, 18), (35.5, 14.5), (33, 12), (36.5, 12)]), R("#ffe14a", 3), plano=2)
        fin(l, n)
    cuadros("jefe-hada", hada)

    cuadros("jefe-portero", _portero, extra=("ataque",))

    def djtoloza(c, n):
        l = Lienzo(48, 48)
        l.pintar(l.m_elipse(24, 24, 22, 22), R("#24222c", 5), alto=0.7)  # el vinilo
        for r in (18, 14, 10):
            l.pintar(l.m_elipse(24, 24, r, r) & ~l.m_elipse(24, 24, r - 1, r - 1), R("#3a3844", 3), plano=2)
        l.pintar(l.m_elipse(24, 21, 9, 9), R("#e8b890", 5), alto=0.7)
        l.plano(l.m_rect(15, 12, 18, 4), (232, 50, 43))  # jockey
        l.plano(l.m_rect(28, 12, 9, 2), (232, 50, 43))
        l.plano(l.m_rect(18, 20, 12, 3), (20, 20, 24))  # lentes
        l.pintar(l.m_elipse(14, 22, 3, 4), R("#c6ff1a", 3)); l.pintar(l.m_elipse(34, 22, 3, 4), R("#c6ff1a", 3))
        l.plano(l.m_rect(21, 26, 6, 1 + c), (90, 30, 30))
        l.plano(l.m_elipse(24, 38, 3, 3), (232, 50, 43))
        fin(l, n)
    cuadros("jefe-djtoloza", djtoloza)

    def popupgigante(c, n):
        l = Lienzo(82, 64)
        l.pintar(l.m_rect(2, 2, 78, 60), R("#e8e8f0", 4), alto=0.05)
        for k, col in enumerate(((255, 179, 170), (255, 106, 92), (224, 42, 34), (200, 30, 23), (163, 21, 15))):
            l.plano(l.m_rect(2, 2 + k * 2, 78, 2), col)
        l.plano(l.m_rect(70, 3, 8, 7), (250, 248, 240)); l.linea(71, 4, 76, 8, (200, 30, 23)); l.linea(76, 4, 71, 8, (200, 30, 23))
        texto_chico(l, "FELICIDADES!", 7, 16, (200, 30, 23))
        texto_chico(l, "GANASTE", 7, 24, (40, 40, 160))
        texto_chico(l, "$$$", 36, 24, (40, 140, 40))
        l.plano(l.m_elipse(58, 36, 10, 7 if c != 1 else 2), BLANCO)
        if c != 1:
            l.plano(l.m_elipse(59, 36, 4, 4), (200, 30, 40)); l.plano(l.m_rect(58, 35, 2, 2), TINTA)
        l.pintar(l.m_rect(8, 44, 30, 12), R("#3a7ae8", 4), alto=0.2)
        texto_chico(l, "CLIC", 15, 47, BLANCO)
        fin(l, n)
    cuadros("jefe-popupgigante", popupgigante)

    # DAEMON: escritorio, terminal y núcleo
    def daemon(f, c, n):
        l = Lienzo(58, 58)
        if f == 1:
            l.pintar(l.m_rect(3, 6, 52, 44), R("#26283a", 5), alto=0.1)
            l.plano(l.m_rect(3, 6, 52, 5), (232, 30, 70))
            for x, y in ((8, 16), (8, 28), (8, 40)):
                l.plano(l.m_rect(x, y, 7, 6), (90, 90, 120))
            l.plano(l.m_elipse(36, 28, 13, 9 if c == 0 else 6), (250, 240, 245))
            l.plano(l.m_elipse(37, 28, 5, 5), (255, 40, 90)); l.plano(l.m_rect(36, 27, 2, 2), TINTA)
        elif f == 2:
            l.pintar(l.m_rect(3, 4, 52, 46), R("#101418", 4), alto=0.05)
            for y in range(9, 44, 5):
                largo = 10 + (y * 7 + c * 13) % 30
                l.plano(l.m_rect(7, y, largo, 2), (90, 255, 140))
            l.plano(l.m_rect(40, 36, 8, 3), (255, 40, 90) if c == 0 else (120, 20, 50))
            texto_chico(l, "ROOT", 30, 9, (255, 40, 90))
        else:
            for k in range(6):
                a = k * math.tau / 6 + c * 0.3
                l.linea(29, 29, int(29 + 27 * math.cos(a)), int(29 + 27 * math.sin(a)), (120, 30, 60))
            l.pintar(l.m_elipse(29, 29, 17, 17), R("#c81a4a", 5), alto=1.0)
            l.pintar(l.m_elipse(29, 29, 8, 8), R("#ff5a8a", 4), alto=0.6)
            l.plano(l.m_elipse(29, 29, 3, 3), (255, 250, 230))
        fin(l, n)
    for f in (1, 2, 3):
        for c in (0, 1):
            daemon(f, c, f"jefe-daemon-f{f}-{c}")
    S["jefe-daemon-0"] = S["jefe-daemon-f1-0"]
    S["jefe-daemon-1"] = S["jefe-daemon-f1-1"]


def _gaviota_grande(c, n):
    """Gaviota de plata: la misma forma de la gaviota, el doble de grande y con corona."""
    w, h = 56, 40
    l = Lienzo(w, h)
    s = 2
    plumas = R("#d8dce8", 5)
    alas = R("#a8b0c4", 4)
    y_ala = 4 if c in (0, "ataque") else 14
    l.pintar(l.m_poligono([(8 * s, 10 * s), (2 * s, y_ala * s), (14 * s, 9 * s)]), alas, alto=0.3)
    l.pintar(l.m_elipse(14 * s, 11 * s, 7 * s, 4 * s), plumas, alto=0.7)
    l.pintar(l.m_elipse(21 * s, 8 * s, 3.4 * s, 3.2 * s), plumas, alto=0.6)
    l.pintar(l.m_poligono([(15 * s, 10 * s), (26 * s, y_ala * s), (18 * s, 12 * s)]), alas, alto=0.3)
    l.plano(l.m_poligono([(24 * s, 8 * s), (27.5 * s, 9 * s), (24 * s, 10 * s)]), (240, 200, 40))
    l.plano(l.m_rect(22 * s, 7 * s, 2, 2), TINTA)
    l.pintar(l.m_poligono([(19 * s, 5 * s), (19.5 * s, 1.5 * s), (21 * s, 4 * s), (22.5 * s, 1 * s), (24 * s, 4 * s), (25 * s, 2 * s), (25 * s, 5 * s)]), R("#e8c040", 4), plano=2)
    fin(l, n)


def _portero(c, n):
    """El Portero: guardia grande de traje negro, lentes y audífono (el escudo va aparte)."""
    l = Lienzo(44, 52)
    l.pintar(l.m_elipse(22, 34, 16, 16), R("#1a1820", 5), alto=0.6)
    l.plano(l.m_poligono([(18, 20), (26, 20), (22, 30)]), (240, 236, 226))
    l.plano(l.m_rect(21, 22, 2, 8), (200, 30, 30))
    l.pintar(l.m_elipse(22, 13, 8, 9), R("#b88060", 5), alto=0.7)
    l.plano(l.m_rect(14, 10, 16, 4), (16, 16, 20))
    l.pixel(16, 11, (120, 200, 255))
    l.linea(30, 14, 32, 20, (40, 40, 50))
    l.plano(l.m_rect(18, 18, 8, 1 + (c == "ataque")), (90, 40, 30))
    for x in (15, 29):
        l.linea(x, 48, x + (1 if c == 1 else 0), 51, TINTA)
    fin(l, n)


# =================================================================================================
# Familiares, kiosquero y efectos
# =================================================================================================
def familiares():
    def fam(nombre, dibujar):
        for c in (0, 1):
            l = Lienzo(20, 20)
            dibujar(l, c)
            fin(l, f"fam-{nombre}-{c}")
    fam("ratita", lambda l, c: (l.pintar(l.m_elipse(9, 12, 6, 4), R("#9a9aa6", 5)), l.pintar(l.m_elipse(14, 10, 3, 3), R("#9a9aa6", 4)),
                                l.pintar(l.m_elipse(13, 7, 1.6, 1.6), R("#e8a0b0", 3)), l.pixel(15, 9, (20, 10, 10)), l.linea(3, 12, 1, 9 + c, (220, 140, 150))))
    fam("gato", lambda l, c: (l.pintar(l.m_elipse(9, 13, 6, 4.5), R("#2a2430", 5)), l.pintar(l.m_elipse(14, 8, 4, 3.6), R("#2a2430", 5)),
                              l.pintar(l.m_poligono([(11, 6), (12, 2), (14, 5)]), R("#2a2430", 3)), l.pintar(l.m_poligono([(15, 5), (17, 2), (17.5, 6)]), R("#2a2430", 3)),
                              l.pixel(15, 8, (200, 240, 60)), l.linea(3, 12, 1, 7 + c, (40, 36, 48)), l.pixel(1, 7 + c, BLANCO)))
    fam("firewall", lambda l, c: ([l.pintar(l.m_rect(x, y, 5, 4), R("#c8502a", 4), alto=0.2) for x, y in ((3, 12), (9, 12), (6, 8), (12, 8))],
                                  [l.pintar(l.m_poligono([(x - 2, 8), (x + 2, 8), (x, 2 + c)]), R("#ffb040", 3), plano=2) for x in (6, 13)]))
    fam("bot", lambda l, c: (l.pintar(l.m_rect(4, 6, 12, 10), R("#5a6ae8", 5), alto=0.4), l.linea(10, 6, 10, 2, (200, 200, 210)), l.pixel(10, 1, (255, 60, 60) if c else (120, 30, 30)),
                             l.plano(l.m_rect(6, 9, 2, 3), (240, 250, 255)), l.plano(l.m_rect(12, 9, 2, 3), (240, 250, 255))))
    fam("dron", lambda l, c: (l.pintar(l.m_rect(6, 9, 8, 5), R("#3a3640", 4), alto=0.4), l.linea(1, 7, 6 if c else 4, 7, (200, 200, 210)), l.linea(14 if c else 16, 7, 19, 7, (200, 200, 210)),
                              l.linea(4, 8, 7, 10, (90, 90, 100)), l.linea(16, 8, 13, 10, (90, 90, 100)), l.pixel(10, 15, (255, 40, 40))))
    fam("paloma", lambda l, c: (l.pintar(l.m_elipse(9, 12, 6, 4), R("#f0f0f4", 5)), l.pintar(l.m_elipse(14, 8, 3, 3), R("#f0f0f4", 4)),
                                l.plano(l.m_poligono([(16, 8), (19, 9), (16, 10)]), (240, 160, 40)), l.pixel(15, 7, (20, 20, 20)),
                                l.pintar(l.m_poligono([(4, 10), (11, 9 - c * 3), (9, 13)]), R("#d8d8e0", 3), plano=1)))
    # kiosquero detrás de su mesón
    for c in (0, 1):
        l = Lienzo(34, 42)
        l.pintar(l.m_elipse(17, 20, 9, 9), R("#3a6ad8", 5), alto=0.6)
        l.pintar(l.m_elipse(17, 10, 6.5, 6.5), R("#e8b890", 5), alto=0.7)
        l.plano(l.m_rect(10, 3, 14, 3), (232, 50, 43)); l.plano(l.m_rect(20, 5, 7, 2), (232, 50, 43))
        l.plano(l.m_rect(13, 13, 8, 2), (90, 60, 40))  # bigote
        l.pixel(14, 9, TINTA); l.pixel(20, 9, TINTA)
        if c:
            l.pintar(l.m_capsula(26, 20, 30, 13, 1.8), R("#e8b890", 4))  # saluda
        l.pintar(l.m_rect(1, 26, 32, 15), R("#a8743a", 5), alto=0.2)
        l.plano(l.m_rect(1, 26, 32, 2), (220, 180, 120))
        texto_chico(l, "KIOSCO", 5, 32, (250, 240, 200))
        fin(l, f"kiosquero-{c}")
    # llama (fuego en el suelo y enemigos quemándose)
    for c in range(3):
        l = Lienzo(14, 18)
        alto_ = 13 + c
        l.pintar(l.m_poligono([(2, 17), (12, 17), (11, 10), (7 + (c - 1), 17 - alto_), (3, 10)]), R("#ff6a1a", 4), alto=0.4)
        l.pintar(l.m_poligono([(5, 17), (9, 17), (9, 12), (7, 17 - alto_ + 5), (5, 12)]), R("#ffe14a", 3), plano=2)
        fin(l, f"llama-{c}")


def armar():
    S.clear()
    enemigos()
    jefes()
    familiares()
    return dict(S)
