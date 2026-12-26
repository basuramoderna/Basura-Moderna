"""Sprites de NOISAAC (15.2): arma assets/noisaac/atlas.webp y js/noisaac/atlas.js.

Todo el arte es propio y se dibuja por código con herramientas/pixel.py (formas, rampas con cambio de
tono, luz arriba a la izquierda, contorno sel-out). Correr desde la raíz del repo:

    python3 herramientas/sprites_noisaac.py            # arma el atlas
    python3 herramientas/sprites_noisaac.py --muestra  # además, una hoja de muestra en /tmp/noisaac-muestra.png
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from pixel import Lienzo, rampa, hexa, mezcla, ruido_valor, cuantizar, texto_chico, TINTA  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
SPRITES = {}  # nombre -> Image (RGBA)


def guardar(nombre, imagen):
    SPRITES[nombre] = imagen


# ---- Paleta base (rampas compartidas) ----------------------------------------------------------
PIEL = [hexa(c) for c in ("#8a7d99", "#b8adc0", "#ddd6d6", "#f2ede2", "#fffbf1")]  # pálido, sombras lavanda
POLERON = rampa("#7d7486", 5)
PANTALON = rampa("#2f2b3f", 4, claro=0.25)
ACIDO = rampa("#b8f21a", 4)
ROJO = rampa("#e8322b", 5)
NEGRO = rampa("#2a2433", 4, claro=0.3)


def ojo(l, x, y, mira=(0, 0), cerrado=False):
    if cerrado:
        l.linea(x - 1, y + 1, x + 1, y + 1, TINTA)
        return
    l.pintar(l.m_elipse(x + 0.5, y + 1, 1.9, 2.4), NEGRO, plano=0)
    l.pixel(x + mira[0], y + mira[1], ACIDO[3])
    l.pixel(x + 1 + mira[0], y + mira[1], ACIDO[2])


def estatica(l, mascara, semilla):
    """Pelo de estática: ruido blanco y negro dentro de la máscara (cambia con la semilla = cuadro)."""
    rng = np.random.default_rng(semilla)
    tonos = [(20, 16, 26), (70, 64, 78), (150, 146, 156), (236, 232, 240)]
    ys, xs = np.nonzero(mascara)
    for y, x in zip(ys, xs):
        k = rng.integers(0, 4)
        if rng.random() < 0.07:
            l.pixel(x, y, ACIDO[3])
        else:
            l.pixel(x, y, tonos[k])
    l.alfa |= mascara


def cabeza_noise(direccion, cuadro=0, disparando=False):
    """Cabeza grande con pelo de estática. direccion: abajo, arriba, lado (mira a la derecha)."""
    l = Lienzo(32, 24)
    cx, cy = 16, 13
    craneo = l.m_elipse(cx, cy, 10.5, 9.5)
    l.pintar(craneo, PIEL, alto=0.9)
    if direccion == "arriba":
        pelo = craneo & (l.yy < cy + 5)
    elif direccion == "lado":
        pelo = craneo & ((l.yy < cy - 2.5) | ((l.xx < cx - 3) & (l.yy < cy + 4)))
    else:
        pelo = craneo & (l.yy < cy - 3.2 + 1.2 * np.sin((l.xx - cx) * 0.9))
    estatica(l, pelo, cuadro * 7 + {"abajo": 1, "arriba": 2, "lado": 3}[direccion])
    if direccion == "abajo":
        ojo(l, cx - 5, cy - 1, cerrado=disparando and cuadro % 2)
        ojo(l, cx + 4, cy - 1, cerrado=disparando and cuadro % 2)
        if disparando:
            l.pintar(l.m_elipse(cx, cy + 5, 2.2, 1.6), [ (60, 20, 30) ], plano=0)
        else:
            l.linea(cx - 1, cy + 5, cx + 1, cy + 5, (90, 50, 60))
        l.pixel(cx - 7, cy + 3, (240, 170, 170))
        l.pixel(cx + 7, cy + 3, (240, 170, 170))
    elif direccion == "lado":
        ojo(l, cx + 5, cy - 1, mira=(1, 0))
        l.linea(cx + 7, cy + 5, cx + 8, cy + 5, (90, 50, 60))
        l.pixel(cx + 2, cy + 3, (240, 170, 170))
    l.contorno()
    return l.imagen()


def cuerpo_noise(direccion, cuadro=0):
    """Cuerpo chico con polerón gris y parche rojo. cuadro 0..3 para caminar."""
    l = Lienzo(32, 14)
    paso = [0, 1, 0, -1][cuadro % 4]
    cx = 16
    if direccion == "lado":
        l.pintar(l.m_capsula(cx - 2 + paso, 8, cx - 3 + paso, 12, 1.8), PANTALON)
        l.pintar(l.m_capsula(cx + 2 - paso, 8, cx + 3 - paso, 12, 1.8), PANTALON)
        l.pintar(l.m_elipse(cx, 5, 5.5, 5), POLERON, alto=0.7)
        l.pintar(l.m_capsula(cx - paso, 4, cx + 1 - paso, 8, 1.6), POLERON)
    else:
        l.pintar(l.m_capsula(cx - 3, 8, cx - 3, 12 + (paso if paso > 0 else 0), 1.8), PANTALON)
        l.pintar(l.m_capsula(cx + 3, 8, cx + 3, 12 + (-paso if paso < 0 else 0), 1.8), PANTALON)
        l.pintar(l.m_elipse(cx, 5, 6.5, 5), POLERON, alto=0.7)
        l.pintar(l.m_capsula(cx - 7, 3, cx - 7, 7 - paso, 1.6), POLERON)
        l.pintar(l.m_capsula(cx + 7, 3, cx + 7, 7 + paso, 1.6), POLERON)
        if direccion == "abajo":
            l.pintar(l.m_rect(cx + 1, 4, 3, 3), ROJO, plano=3)
            l.pixel(cx + 2, 5, ROJO[1])
    l.contorno()
    return l.imagen()


def armar_noise():
    for d in ("abajo", "arriba", "lado"):
        for c in range(4):
            guardar(f"noise-cabeza-{d}-{c}", cabeza_noise(d, c))
            guardar(f"noise-cabeza-{d}-tiro-{c}", cabeza_noise(d, c, True))
            guardar(f"noise-cuerpo-{d}-{c}", cuerpo_noise(d, c))


def muestra(ruta, escala=4):
    imgs = list(SPRITES.items())
    ancho = 12
    celda = 40
    filas = math.ceil(len(imgs) / ancho)
    hoja = Image.new("RGBA", (ancho * celda, filas * celda), (58, 54, 66, 255))
    for i, (n, im) in enumerate(imgs):
        x, y = (i % ancho) * celda, (i // ancho) * celda
        hoja.alpha_composite(im, (x + (celda - im.width) // 2, y + (celda - im.height) // 2))
    hoja = hoja.resize((hoja.width * escala, hoja.height * escala), Image.NEAREST)
    hoja.save(ruta)


# =================================================================================================
# Pisos: suelo, paredes, rocas, pozos y decorados. Cada piso tiene su tema (rampas y dibujo propio),
# siempre con algo «infectado» por internet: ventanas de error, cursores, código, brillos de pantalla.
# =================================================================================================
def R(base, n=5, **k):
    return rampa(base, n, **k)


TEMAS = {
    "basural": dict(suelo=R("#6b6450", 5, claro=0.12, oscuro=0.18), pared=R("#7a4a30", 5), acento=R("#c8a050", 4),
                    roca=R("#6e6a5e", 5), brillo=(98, 228, 255), pozo=(14, 10, 12)),
    "caneria": dict(suelo=R("#3e5f5b", 5, claro=0.12, oscuro=0.18), pared=R("#4a5560", 5), acento=R("#2f8f86", 4),
                    roca=R("#5c5f58", 5), brillo=(255, 90, 210), pozo=(6, 16, 20)),
    "cerro": dict(suelo=R("#8a5a3e", 5, claro=0.12, oscuro=0.18), pared=R("#d8b44a", 5), acento=R("#4a86c8", 4),
                  roca=R("#8c8478", 5), brillo=(98, 228, 255), pozo=(18, 10, 8)),
    "ensayo": dict(suelo=R("#5a3e5e", 5, claro=0.10, oscuro=0.18), pared=R("#3a3640", 5), acento=R("#b04ad8", 4),
                   roca=R("#2e2c34", 5), brillo=(184, 242, 26), pozo=(8, 6, 12)),
    "fabrica": dict(suelo=R("#6a6862", 5, claro=0.12, oscuro=0.18), pared=R("#9a4a38", 5), acento=R("#e8c228", 4),
                    roca=R("#6a5848", 5), brillo=(255, 60, 160), pozo=(10, 9, 8)),
    "vagon": dict(suelo=R("#6e3a2a", 5, claro=0.12, oscuro=0.18), pared=R("#8e1c2c", 5), acento=R("#f0c040", 4),
                  roca=R("#5a3a2a", 5), brillo=(255, 120, 220), pozo=(12, 4, 6)),
    "cabina": dict(suelo=R("#2e4a68", 5, claro=0.12, oscuro=0.18), pared=R("#9a9aa6", 5), acento=R("#3ad8ff", 4),
                   roca=R("#c8c4b8", 5), brillo=(58, 216, 255), pozo=(2, 4, 10)),
    "daemon": dict(suelo=R("#1c1a2a", 5, claro=0.14, oscuro=0.10), pared=R("#26283a", 5), acento=R("#ff2a5a", 4),
                   roca=R("#3a2e50", 5), brillo=(255, 40, 90), pozo=(0, 0, 0)),
}
PISOS = list(TEMAS)


def textura(tonos, semilla, escala=3, tramado=0.6, contraste=1.0, centro=0.5):
    v = ruido_valor(32, 32, escala, semilla)
    v = np.clip((v - 0.5) * contraste + centro, 0, 1)
    return cuantizar(v, tonos, tramado)


def a_imagen(rgb, alfa=None):
    a = np.full(rgb.shape[:2], 255, np.uint8) if alfa is None else alfa
    return Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), "RGBA")


def suelo(piso, variante):
    t = TEMAS[piso]
    s = t["suelo"]
    rng = np.random.default_rng(PISOS.index(piso) * 16 + variante)  # semilla fija: el atlas sale igual cada vez
    # todas las variantes salen de la misma textura que se repite (sin costuras); cambian los detalles
    base = textura(s[1:4], 11 + PISOS.index(piso) * 101, escala=2, contraste=0.9)
    if variante:
        base = np.roll(base, (variante * 7, variante * 11), (0, 1))
    img = base.copy()
    if piso == "caneria":  # baldosas de 16 px con junta
        for k in (0, 16):
            img[k, :] = s[0]
            img[:, k] = s[0]
        if variante in (2, 5):  # charco con brillo de pantalla (no en la 0, que es la más común)
            yy, xx = np.mgrid[0:32, 0:32]
            charco = ((xx - 18) / 9.0) ** 2 + ((yy - 20) / 5.0) ** 2 < 1
            img[charco] = mezcla(s[1], (40, 60, 90), 0.5)
            img[(charco) & (yy == 18) & (xx % 3 == 0)] = mezcla(t["brillo"], s[2], 0.4)
    elif piso == "cerro":  # adoquines
        for y in range(0, 32, 8):
            img[y, :] = s[0]
            off = 0 if (y // 8) % 2 == 0 else 6
            for x in range(off, 32, 12):
                img[y:y + 8, x % 32] = s[0]
    elif piso == "ensayo":  # tablas de madera
        for y in range(0, 32, 8):
            img[y, :] = s[0]
            img[y + 1, :] = mezcla(s[3], s[2], 0.5)
        x = int(rng.integers(4, 28))
        img[(variante % 4) * 8:(variante % 4) * 8 + 8, x] = s[0]
    elif piso == "fabrica":  # concreto con grietas y aceite
        if variante == 3:  # mancha de aceite (no en la 0, que es la más común)
            yy, xx = np.mgrid[0:32, 0:32]
            mancha = ((xx - 12) / 8.0) ** 2 + ((yy - 14) / 6.0) ** 2 < 1
            img[mancha] = mezcla(s[0], (20, 18, 30), 0.5)
        x, y = rng.integers(4, 28, 2)
        for _ in range(10):
            if 0 <= x < 32 and 0 <= y < 32:
                img[y, x] = s[0]
            x += int(rng.integers(-1, 2))
            y += 1
    elif piso == "vagon":  # piso de escenario con tablas y luz de colores
        for x in range(0, 32, 8):
            img[:, x] = s[0]
        if variante % 2:
            yy, xx = np.mgrid[0:32, 0:32]
            luz = ((xx - 16) ** 2 + (yy - 16) ** 2) < 90
            img[luz] = [mezcla(tuple(p), t["brillo"], 0.12) for p in img[luz]]
    elif piso == "cabina":  # alfombra con patrón de puntos (escritorio de BM//OS)
        for y in range(2, 32, 8):
            for x in range((y // 8 % 2) * 4 + 2, 32, 8):
                img[y, x] = s[3]
    elif piso == "daemon":  # placa de circuito con pistas que brillan
        for _ in range(3):
            x, y = int(rng.integers(0, 32)), int(rng.integers(0, 32))
            dx, dy = (1, 0) if rng.random() < 0.5 else (0, 1)
            largo = int(rng.integers(6, 18))
            for i in range(largo):
                img[(y + i * dy) % 32, (x + i * dx) % 32] = mezcla(t["acento"][1], s[1], 0.3)
            img[(y + largo * dy) % 32, (x + largo * dx) % 32] = t["acento"][3]
    else:  # basural: tierra con piedritas y basurita
        for _ in range(5):
            x, y = rng.integers(0, 31, 2)
            img[y, x] = s[0]
            img[y, x + 1] = s[3]
    return a_imagen(img)


def decorado(piso, i):
    """Cosas sueltas en el suelo (32×32 con transparencia). i elige cuál."""
    t = TEMAS[piso]
    l = Lienzo(32, 32)
    rng = np.random.default_rng(1000 + PISOS.index(piso) * 50 + i)
    tipo = i % 6
    if tipo == 0:  # ventana de error tirada en el suelo (lo internetcore de todos los pisos)
        x, y = int(rng.integers(4, 10)), int(rng.integers(6, 14))
        l.plano(l.m_rect(x, y, 18, 12), (200, 200, 210))
        l.plano(l.m_rect(x, y, 18, 3), (40, 70, 200))
        l.plano(l.m_rect(x + 15, y + 0.5, 2, 2), (220, 60, 50))
        l.plano(l.m_rect(x + 2, y + 5, 3, 3), (230, 200, 40))
        l.linea(x + 7, y + 6, x + 15, y + 6, (60, 60, 70))
        l.linea(x + 7, y + 8, x + 12, y + 8, (60, 60, 70))
    elif tipo == 1:  # cursor pintado
        pts = [(10, 6), (10, 22), (14, 18), (17, 25), (20, 24), (17, 17), (22, 17)]
        l.plano(l.m_poligono(pts), mezcla((240, 240, 240), t["suelo"][2], 0.35))
    elif tipo == 2:  # mancha / charco del color del piso
        l.pintar(l.m_elipse(16, 18, 9, 5), [mezcla(t["suelo"][0], (0, 0, 0), 0.3), t["suelo"][0]], alto=0.3)
    elif tipo == 3:  # papelitos / chapitas
        for _ in range(4):
            x, y = int(rng.integers(6, 26)), int(rng.integers(6, 26))
            c = [t["acento"][2], (230, 230, 220), t["brillo"]][int(rng.integers(0, 3))]
            l.plano(l.m_rect(x, y, 2, 2), c)
    elif tipo == 4:  # cable
        x, y = 2, int(rng.integers(8, 24))
        for k in range(28):
            l.pixel(x + k, int(y + 3 * math.sin(k / 4.0 + i)), (24, 22, 28))
        l.pixel(x + 27, int(y + 3 * math.sin(27 / 4.0 + i)), t["brillo"])
    else:  # «404» o código pintado
        texto = ["404", "</>", "OK?", ":(", "BM"][i % 5]
        texto_chico(l, texto, 8, 12, mezcla(t["brillo"], t["suelo"][2], 0.45))
    return l.imagen()


def pared(piso, lado):
    """Pared de 32×32 que se repite a lo largo. lado: arriba, abajo, izq, der (las de los lados se rotan)."""
    t = TEMAS[piso]
    p = t["pared"]
    a = t["acento"]
    img = textura(p[1:4], 501 + PISOS.index(piso), escala=2, contraste=0.7)
    yy, xx = np.mgrid[0:32, 0:32]
    if piso == "basural":  # calamina oxidada con ondas verticales
        onda = (xx % 6 < 2)
        img[onda] = [mezcla(tuple(c), p[0], 0.35) for c in img[onda]]
        img[(xx % 6 == 2)] = p[3]
        oxido = ruido_valor(32, 32, 4, 77) > 0.62
        img[oxido] = mezcla(a[1], p[1], 0.4)
    elif piso == "caneria":  # ladrillo húmedo con tubería
        for y in range(0, 32, 8):
            img[y, :] = p[0]
            off = 0 if (y // 8) % 2 else 8
            img[y:y + 8, off::16] = p[0]
        img[20:26, :] = a[1]
        img[20, :] = a[3]
        img[25, :] = a[0]
        img[(yy > 26) & (xx % 11 == 3)] = mezcla(a[2], p[1], 0.5)  # goteo
    elif piso == "cerro":  # calamina pintada de colores con ventana
        img = textura(p[1:4], 503, escala=2, contraste=0.5)
        img[(xx % 5 == 0)] = p[1]
        img[6:18, 9:21] = (40, 50, 70)
        img[6:18, 9] = p[0]
        img[6:18, 20] = p[0]
        img[11, 9:21] = (230, 230, 220)
        img[6:11, 10:20] = mezcla(t["brillo"], (40, 50, 70), 0.6)
    elif piso == "ensayo":  # espuma acústica piramidal
        celda = ((xx // 8 + yy // 8) % 2 == 0)
        img = np.where(celda[..., None], np.array(p[1], np.uint8), np.array(p[2], np.uint8))
        diag = ((xx % 8) == (yy % 8)) | ((xx % 8) == 7 - (yy % 8))
        img[diag] = p[0]
        img[((xx % 8) < 2) & ((yy % 8) < 2)] = p[3]
    elif piso == "fabrica":  # ladrillo rojo con grafiti
        for y in range(0, 32, 6):
            img[y, :] = p[0]
            off = 0 if (y // 6) % 2 else 6
            img[y:y + 6, off::12] = p[0]
        tag = ((xx - 16) ** 2 / 90 + (yy - 16) ** 2 / 30) < 1
        tag &= (np.sin(xx * 0.8) + np.cos(yy * 0.6)) > 0.2
        img[tag] = t["brillo"]
    elif piso == "vagon":  # cortina roja con pliegues y luces de guirnalda
        pliegue = np.sin(xx / 32 * math.pi * 4) * 0.5 + 0.5
        img = cuantizar(np.clip(pliegue * 0.9 + 0.05, 0, 1) * np.ones((32, 32)), p[0:4], 0.3)
        for x in range(2, 32, 8):
            img[3, x] = [t["brillo"], a[3], (120, 220, 255), (180, 255, 120)][(x // 8) % 4]
    elif piso == "cabina":  # panel con monitores CRT
        img = textura(p[1:4], 507, escala=2, contraste=0.4)
        img[4:22, 4:28] = (20, 24, 30)
        img[6:20, 6:26] = mezcla(a[1], (10, 20, 30), 0.5)
        img[6:20:2, 6:26] = mezcla(a[2], (10, 20, 30), 0.4)  # líneas de barrido
        img[24:28, 6:12] = (80, 200, 90)
    elif piso == "daemon":  # racks de servidores con luces
        img[:, :] = p[1]
        img[(yy % 8) == 0] = p[0]
        img[:, 0] = p[0]
        img[:, 31] = p[3]
        for y in range(3, 32, 8):
            img[y, 4] = a[3]
            img[y, 7] = (60, 255, 140) if (y // 8) % 2 else a[2]
            img[y, 10:28] = p[0]
    if lado == "arriba":
        img[-2:, :] = mezcla(p[0], (0, 0, 0), 0.4)  # borde inferior (sombra sobre el suelo)
        imagen = a_imagen(img)
    elif lado == "abajo":
        img[:2, :] = p[4]
        imagen = a_imagen(img).transpose(Image.FLIP_TOP_BOTTOM)
    elif lado == "izq":
        img[-2:, :] = mezcla(p[0], (0, 0, 0), 0.4)
        imagen = a_imagen(img).transpose(Image.ROTATE_90)
    else:
        img[-2:, :] = mezcla(p[0], (0, 0, 0), 0.4)
        imagen = a_imagen(img).transpose(Image.ROTATE_270)
    return imagen


def esquina(piso):
    t = TEMAS[piso]
    p = t["pared"]
    img = textura(p[0:3], 900 + PISOS.index(piso), escala=2, contraste=0.6)
    img[:, -2:] = mezcla(p[0], (0, 0, 0), 0.4)
    img[-2:, :] = mezcla(p[0], (0, 0, 0), 0.4)
    return a_imagen(img)


def roca(piso, variante, marcada=False):
    t = TEMAS[piso]
    r = t["roca"]
    l = Lienzo(32, 32)
    rng = np.random.default_rng(300 + PISOS.index(piso) * 9 + variante)
    if piso == "basural" and variante == 1:  # neumático
        l.pintar(l.m_elipse(16, 18, 12, 9), R("#3a3640", 4))
        l.borrar(l.m_elipse(16, 18, 4.5, 3))
    elif piso == "basural" and variante == 2:  # montón de bolsas
        for (x, y, rx, ry) in ((10, 18, 8, 7), (22, 19, 8, 7), (16, 12, 8, 7)):
            l.pintar(l.m_elipse(x, y, rx, ry), R("#2e2a34", 4))
            l.pixel(x - 2, y - 3, (120, 116, 130))
    elif piso == "ensayo":  # ampli / caja de parlante
        l.pintar(l.m_rect(5, 7, 22, 21), R("#2a2830", 4), alto=0.25)
        l.pintar(l.m_elipse(16, 18, 7, 7), R("#4a4652", 4))
        l.pintar(l.m_elipse(16, 18, 3, 3), R("#16141a", 3))
        l.plano(l.m_rect(7, 9, 18, 2), (200, 160, 60) if variante % 2 else (180, 180, 190))
    elif piso == "fabrica" and variante != 0:  # tambor oxidado / máquina
        l.pintar(l.m_rect(8, 6, 16, 22), R("#8a4a2a", 5), alto=0.5)
        l.plano(l.m_rect(8, 11, 16, 2), R("#5a2e1a", 3)[0])
        l.plano(l.m_rect(8, 20, 16, 2), R("#5a2e1a", 3)[0])
    elif piso == "vagon":  # caja de cervezas / amplificador del local
        l.pintar(l.m_rect(5, 9, 22, 18), R("#c8a030", 5), alto=0.3)
        for x in range(8, 26, 5):
            l.plano(l.m_rect(x, 12, 3, 4), (60, 40, 20))
    elif piso == "cabina":  # monitor CRT viejo
        l.pintar(l.m_rect(5, 6, 22, 19), R("#c8c4b4", 5), alto=0.35)
        l.plano(l.m_rect(8, 9, 16, 12), (14, 22, 30))
        l.plano(l.m_rect(9, 10, 6, 3), TEMAS["cabina"]["brillo"])
        l.pintar(l.m_rect(11, 25, 10, 3), R("#9a968a", 4), alto=0.2)
    elif piso == "daemon":  # bloque de datos corrupto
        l.pintar(l.m_rect(6, 6, 20, 20), R("#3a2e50", 5), alto=0.3)
        for k in range(6):
            x, y = int(rng.integers(7, 24)), int(rng.integers(7, 24))
            l.plano(l.m_rect(x, y, int(rng.integers(2, 6)), 1), TEMAS["daemon"]["acento"][2 + k % 2])
    else:  # piedra / escombro / ladrillos
        pts = []
        n = 9
        for k in range(n):
            ang = k / n * math.tau
            rad = 11 + rng.uniform(-2.2, 2.2)
            pts.append((16 + math.cos(ang) * rad, 18 + math.sin(ang) * rad * 0.8))
        l.pintar(l.m_poligono(pts), r, alto=0.8)
        for k in range(3):
            x, y = int(rng.integers(9, 22)), int(rng.integers(12, 22))
            l.pixel(x, y, r[0])
            l.pixel(x + 1, y - 1, r[4])
    if marcada:  # la X de la roca que suelta algo: rayado con spray ácido
        verde = (184, 242, 26)
        for k in range(-5, 6):
            l.pixel(16 + k, 17 + k, verde)
            l.pixel(16 + k, 17 - k, verde)
            l.pixel(17 + k, 17 + k, verde)
            l.pixel(17 + k, 17 - k, verde)
    l.contorno()
    return l.imagen()


def bloque_metal(piso):
    l = Lienzo(32, 32)
    l.pintar(l.m_rect(3, 3, 26, 26), R("#7a8088", 5), alto=0.2)
    for (x, y) in ((6, 6), (24, 6), (6, 24), (24, 24)):
        l.pixel(x, y, (40, 44, 50))
        l.pixel(x + 1, y, (200, 205, 210))
    l.plano(l.m_rect(5, 15, 22, 2), (60, 64, 70))
    l.contorno()
    return l.imagen()


def pozo(piso, mascara_vecinos):
    """Pozo sin fondo con borde según qué vecinos también son pozo (bits: 1 arriba, 2 der, 4 abajo, 8 izq)."""
    t = TEMAS[piso]
    img = np.zeros((32, 32, 3), np.uint8)
    img[:] = t["pozo"]
    alfa = np.full((32, 32), 255, np.uint8)
    yy, xx = np.mgrid[0:32, 0:32]
    borde = t["suelo"][0]
    labio = t["suelo"][1]
    if not mascara_vecinos & 1:  # sin pozo arriba: borde de tierra que cae
        img[:6] = labio
        img[4:6] = borde
        img[6:10] = mezcla(t["pozo"], borde, 0.25)
    if not mascara_vecinos & 4:
        img[-2:] = borde
    if not mascara_vecinos & 8:
        img[:, :2] = borde
    if not mascara_vecinos & 2:
        img[:, -2:] = borde
    if t["brillo"] and PISOS.index(piso) >= 6:  # en la cabina y DAEMON el pozo tiene estática
        rng = np.random.default_rng(mascara_vecinos)
        ruido = rng.random((32, 32)) < 0.05
        img[ruido & (yy > 8)] = (60, 60, 70)
    return a_imagen(img, alfa)


def pinchos(piso, arriba=True):
    l = Lienzo(32, 32)
    l.plano(l.m_rect(3, 22, 26, 6), (50, 46, 54))
    if arriba:
        for x in (7, 13, 19, 25):
            l.pintar(l.m_poligono([(x - 3, 23), (x, 8), (x + 3, 23)]), R("#c8ccd4", 4), alto=0.4)
    else:
        for x in (7, 13, 19, 25):
            l.plano(l.m_rect(x - 2, 21, 4, 2), (120, 124, 134))
    l.contorno()
    return l.imagen()


def bolsa(dano):
    """Bolsa de basura verde oscuro con nudo y arrugas (que no se confunda con una bomba)."""
    l = Lienzo(32, 32)
    tam = [1.0, 0.82, 0.62][dano]
    base = 28 - 15 * tam
    verde = R("#3e5a3a", 5)
    cuerpo = l.m_poligono([(16 - 11 * tam, 28), (16 - 12 * tam, 22), (16 - 7 * tam, base + 2), (16 + 7 * tam, base + 2),
                           (16 + 12 * tam, 22), (16 + 11 * tam, 28)]) | l.m_elipse(16, 23, 12 * tam, 6)
    l.pintar(cuerpo, verde, alto=0.8)
    l.pintar(l.m_poligono([(14, base - 4), (18, base - 4), (17, base + 2), (15, base + 2)]), verde)
    l.pintar(l.m_elipse(13, base - 5, 3, 2), verde)
    l.pintar(l.m_elipse(19, base - 5, 3, 2), verde)
    for k in range(3):  # arrugas
        x = int(16 + (k - 1) * 6 * tam)
        l.linea(x, int(base + 5), x + (k - 1), 26, verde[1])
    if dano:
        l.borrar(l.m_elipse(20, 24, 2.5, 1.8))
        l.pixel(20, 25, (180, 240, 30))
    l.contorno()
    return l.imagen()


def garrafa():
    l = Lienzo(32, 32)
    l.pintar(l.m_rect(8, 9, 16, 19), R("#d8762a", 5), alto=0.6)
    l.pintar(l.m_elipse(16, 9, 8, 3), R("#d8762a", 5))
    l.plano(l.m_rect(13, 4, 6, 4), (90, 90, 100))
    l.plano(l.m_rect(10, 15, 12, 6), (250, 230, 60))
    l.plano(l.m_rect(12, 17, 8, 2), (40, 30, 30))
    l.contorno()
    return l.imagen()


def estufa(cuadro, prendida=True):
    l = Lienzo(32, 32)
    l.pintar(l.m_rect(7, 16, 18, 12), R("#4a4a52", 4), alto=0.3)
    l.plano(l.m_rect(9, 18, 14, 4), (30, 26, 28))
    if prendida:
        alto = [9, 11, 8][cuadro % 3]
        l.pintar(l.m_poligono([(9, 17), (16, 17 - alto - 4), (23, 17)]), R("#ff8a24", 4), alto=0.5)
        l.pintar(l.m_poligono([(12, 17), (16, 17 - alto), (20, 17)]), R("#ffd64a", 3), alto=0.5)
    l.contorno()
    return l.imagen()


def armar_pisos():
    for piso in PISOS:
        for v in range(6):
            guardar(f"suelo-{piso}-{v}", suelo(piso, v))
        for i in range(10):
            guardar(f"deco-{piso}-{i}", decorado(piso, i))
        for lado in ("arriba", "abajo", "izq", "der"):
            guardar(f"pared-{piso}-{lado}", pared(piso, lado))
        guardar(f"esquina-{piso}", esquina(piso))
        for v in range(3):
            guardar(f"roca-{piso}-{v}", roca(piso, v))
        guardar(f"roca-{piso}-x", roca(piso, 0, marcada=True))
        for m in range(16):
            guardar(f"pozo-{piso}-{m}", pozo(piso, m))
    guardar("metal", bloque_metal("basural"))
    guardar("pinchos-arriba", pinchos("basural", True))
    guardar("pinchos-abajo", pinchos("basural", False))
    for d in range(3):
        guardar(f"bolsa-{d}", bolsa(d))
    guardar("garrafa", garrafa())
    for c in range(3):
        guardar(f"estufa-{c}", estufa(c))
    guardar("estufa-apagada", estufa(0, False))


# =================================================================================================
# Puertas (64×32, de la pared de arriba; las otras se rotan en el juego), escotilla y pedestal
# =================================================================================================
TIPOS_PUERTA = ["normal", "tesoro", "jefe", "kiosco", "arcade", "backstage", "pirata"]


def puerta(piso, tipo, estado):
    """estado: abierta, cerrada, llave."""
    t = TEMAS[piso]
    l = Lienzo(64, 32)
    marco = {"normal": mezcla(t["pared"][0], (20, 16, 24), 0.3), "tesoro": (236, 186, 40), "jefe": (140, 20, 30),
             "kiosco": (230, 60, 50), "arcade": (255, 70, 200), "backstage": (150, 20, 40), "pirata": (60, 60, 70)}[tipo]
    rm = R(marco, 5)
    # pasillo oscuro
    l.plano(l.m_rect(18, 4, 28, 28), (10, 8, 14))
    l.plano(l.m_rect(18, 4, 28, 6), (4, 2, 6))
    # marco: dos pilares y dintel
    l.pintar(l.m_rect(12, 2, 7, 30), rm, alto=0.4)
    l.pintar(l.m_rect(45, 2, 7, 30), rm, alto=0.4)
    l.pintar(l.m_rect(12, 0, 40, 6), rm, alto=0.4)
    if tipo == "tesoro":
        for x in (15, 48, 31):
            l.pixel(x, 2, (255, 250, 200))
        l.pintar(l.m_poligono([(28, 1), (32, -2), (36, 1), (32, 4)]), R("#fff07a", 3))
    elif tipo == "jefe":  # calavera de rata y púas
        for x in range(14, 52, 6):
            l.pintar(l.m_poligono([(x, 6), (x + 3, 11), (x + 6, 6)]), R("#d8d0c0", 3))
        l.pintar(l.m_elipse(32, 3, 5, 3.5), R("#e8e0d0", 4))
        l.pixel(30, 3, (20, 10, 10))
        l.pixel(34, 3, (20, 10, 10))
    elif tipo == "kiosco":  # toldo a rayas
        for k, x in enumerate(range(12, 52, 5)):
            l.plano(l.m_rect(x, 0, 5, 7), (240, 236, 226) if k % 2 else (220, 50, 44))
        l.plano(l.m_rect(12, 7, 40, 1), (90, 20, 20))
    elif tipo == "arcade":  # neón
        l.plano(l.m_rect(13, 1, 38, 1), (120, 255, 250))
        l.plano(l.m_rect(13, 1, 1, 30), (120, 255, 250))
        l.plano(l.m_rect(50, 1, 1, 30), (120, 255, 250))
    elif tipo == "backstage":  # cartel VIP
        l.plano(l.m_rect(24, 0, 16, 7), (20, 16, 18))
        texto_chico(l, "VIP", 26, 1, (255, 210, 60))
    elif tipo == "pirata":  # disquete con calavera
        l.plano(l.m_rect(27, 0, 10, 8), (40, 50, 120))
        l.plano(l.m_rect(29, 0, 6, 3), (190, 190, 200))
        l.pixel(30, 5, (240, 240, 240))
        l.pixel(33, 5, (240, 240, 240))
        for x in range(14, 51, 5):
            l.pintar(l.m_poligono([(x, 6), (x + 2, 10), (x + 4, 6)]), R("#b0b4bc", 3))
    if estado == "cerrada":
        for x in range(19, 46, 4):
            l.pintar(l.m_rect(x, 5, 3, 27), R("#8a8e98", 4), alto=0.3)
    elif estado == "llave":
        l.pintar(l.m_rect(18, 5, 28, 27), R(mezcla(marco, (80, 70, 60), 0.5), 4), alto=0.2)
        l.pintar(l.m_rect(27, 14, 10, 9), R("#e8c040", 4), alto=0.4)
        l.pintar(l.m_elipse(32, 13, 4, 4), R("#e8c040", 4))
        l.borrar(l.m_elipse(32, 13, 2, 2) & ~l.m_rect(0, 14, 64, 20))
        l.plano(l.m_rect(31, 17, 2, 3), (40, 30, 20))
    l.contorno()
    return l.imagen()


def hoyo_secreto(piso, ultra=False):
    t = TEMAS[piso]
    l = Lienzo(64, 32)
    l.pintar(l.m_elipse(32, 22, 14, 12) & l.m_rect(0, 4, 64, 28), [(6, 4, 8), (14, 10, 16)], alto=0.3)
    rng = np.random.default_rng(7 + PISOS.index(piso))
    for _ in range(9):
        x, y = int(rng.integers(16, 48)), int(rng.integers(6, 30))
        l.pintar(l.m_elipse(x, y, 2.5, 2), t["pared"][1:4])
    if ultra:  # corrido RGB de pantalla rota
        l.plano(l.m_rect(20, 10, 3, 18), (255, 40, 90))
        l.plano(l.m_rect(42, 8, 2, 16), (40, 220, 255))
    l.contorno()
    return l.imagen()


def escotilla(abierta):
    l = Lienzo(32, 32)
    l.pintar(l.m_rect(3, 4, 26, 24), R("#6a5a48", 4), alto=0.2)
    if abierta:
        l.plano(l.m_rect(6, 7, 20, 18), (4, 2, 6))
        l.plano(l.m_rect(6, 7, 20, 3), (30, 24, 36))
        for y in range(11, 24, 4):
            l.plano(l.m_rect(9, y, 14, 1), (70, 60, 50))
    else:
        for y in range(6, 27, 5):
            l.plano(l.m_rect(5, y, 22, 1), (50, 40, 32))
        l.plano(l.m_rect(14, 14, 4, 3), (200, 200, 210))
    l.contorno()
    return l.imagen()


def pedestal():
    """Jaba de bebidas como pedestal de los objetos."""
    l = Lienzo(32, 32)
    l.pintar(l.m_rect(5, 14, 22, 14), R("#d83a2a", 5), alto=0.3)
    for x in range(8, 25, 5):
        l.plano(l.m_rect(x, 17, 3, 8), (110, 20, 16))
    l.plano(l.m_rect(5, 14, 22, 2), (250, 120, 100))
    l.contorno()
    return l.imagen()


# =================================================================================================
# Cosas que se recogen, proyectiles, efectos e interfaz
# =================================================================================================
def corazon(tipo="rojo", medio=False, tam=16):
    l = Lienzo(tam, tam)
    tonos = {"rojo": R("#e8322b", 5), "azul": R("#4a7cff", 5), "vacio": R("#3a2a36", 3)}[tipo]
    s = tam / 16
    m = l.m_elipse(5.2 * s, 6 * s, 3.6 * s, 3.6 * s) | l.m_elipse(10.8 * s, 6 * s, 3.6 * s, 3.6 * s) | \
        l.m_poligono([(1.7 * s, 7.5 * s), (8 * s, 14.6 * s), (14.3 * s, 7.5 * s), (8 * s, 5 * s)])
    l.pintar(m, tonos, alto=0.8)
    if medio:
        l.borrar(l.m_rect(8 * s, 0, tam, tam))
    if tipo != "vacio":
        l.pixel(int(4 * s), int(4 * s), (255, 240, 240))
    l.contorno()
    return l.imagen()


def moneda(valor):
    l = Lienzo(16, 16)
    color = {10: "#c87a3a", 100: "#c8ccd4", 500: "#e8c040"}[valor]
    r = {10: 4.6, 100: 5.6, 500: 6.6}[valor]
    l.pintar(l.m_elipse(8, 8, r, r), R(color, 5), alto=0.5)
    l.pintar(l.m_elipse(8, 8, r - 2, r - 2), R(color, 5), plano=1)
    l.pixel(7, 7, mezcla(hexa(color), (255, 255, 255), 0.6))
    l.contorno()
    return l.imagen()


def bomba(doble=False):
    l = Lienzo(16 if not doble else 22, 16)
    for k, x in enumerate([8] if not doble else [7, 14]):
        l.pintar(l.m_elipse(x, 10, 5.2, 5), R("#30303a", 5), alto=0.9)
        l.plano(l.m_rect(x - 1, 3, 3, 3), (90, 90, 100))
        l.pixel(x + 1, 2, (255, 180, 40))
        l.pixel(x + 2, 1, (255, 240, 120))
        l.plano(l.m_rect(x - 4, 9, 8, 2), (220, 40, 40))  # franja roja (petardo)
    l.contorno()
    return l.imagen()


def llave():
    l = Lienzo(16, 16)
    oro = R("#e8c040", 5)
    l.pintar(l.m_elipse(5, 6, 3.6, 3.6), oro)
    l.borrar(l.m_elipse(5, 6, 1.4, 1.4))
    l.pintar(l.m_rect(7, 5, 7, 2.2), oro, alto=0.3)
    l.plano(l.m_rect(11, 7, 1.5, 3), oro[2])
    l.plano(l.m_rect(13, 7, 1.5, 2), oro[2])
    l.contorno()
    return l.imagen()


def bateria():
    l = Lienzo(16, 16)
    l.pintar(l.m_rect(5, 3, 7, 11), R("#2a2a30", 4), alto=0.4)
    l.plano(l.m_rect(5, 3, 7, 5), (120, 230, 60))
    l.plano(l.m_rect(7, 1, 3, 2), (200, 200, 210))
    l.contorno()
    return l.imagen()


def sticker():
    l = Lienzo(16, 16)
    l.pintar(l.m_poligono([(3, 2), (13, 2), (13, 10), (9, 14), (3, 14)]), R("#f0e8ff", 4), alto=0.2)
    l.plano(l.m_poligono([(9, 14), (13, 10), (9, 10)]), (180, 170, 200))
    l.plano(l.m_rect(5, 5, 5, 4), (255, 90, 200))
    l.pixel(6, 6, (120, 240, 255))
    l.contorno()
    return l.imagen()


def chapita():
    l = Lienzo(16, 16)
    l.pintar(l.m_elipse(8, 8, 6, 6), R("#d83a2a", 5), alto=0.7)
    l.plano(l.m_elipse(8, 8, 3.5, 3.5), (250, 240, 230))
    l.plano(l.m_rect(7, 6, 2, 4), (20, 16, 24))
    l.contorno()
    return l.imagen()


def caja(tipo):
    l = Lienzo(24, 20)
    if tipo == "carton":
        l.pintar(l.m_rect(2, 5, 20, 13), R("#b8864a", 5), alto=0.3)
        l.plano(l.m_rect(11, 5, 2, 13), (220, 200, 140))
        l.plano(l.m_rect(2, 5, 20, 2), (210, 170, 110))
    else:  # caja fuerte
        l.pintar(l.m_rect(2, 4, 20, 14), R("#7a808a", 5), alto=0.3)
        l.pintar(l.m_elipse(12, 11, 3, 3), R("#e8c040", 4))
        l.plano(l.m_rect(11, 10, 2, 2), (30, 30, 30))
    l.contorno()
    return l.imagen()


def bit(tam, tonos, forma="cuadro"):
    """Proyectil de Noise: un pixel de ruido grande, con núcleo claro."""
    l = Lienzo(tam + 2, tam + 2)
    c = (tam + 2) / 2
    if forma == "cuadro":
        m = l.m_rect(1, 1, tam, tam) & l.m_elipse(c, c, tam * 0.62, tam * 0.62)
    else:
        m = l.m_elipse(c, c, tam / 2, tam / 2)
    l.pintar(m, tonos, alto=0.7)
    l.pixel(int(c - tam * 0.2), int(c - tam * 0.2), (255, 255, 250))
    l.contorno()
    return l.imagen()


def bala(tam, tonos):
    """Proyectil enemigo: anillo con núcleo brillante y contorno oscuro (distinto del de Noise)."""
    l = Lienzo(tam + 2, tam + 2)
    c = (tam + 2) / 2
    l.pintar(l.m_elipse(c, c, tam / 2, tam / 2), tonos, alto=0.9)
    l.pintar(l.m_elipse(c, c, tam / 4, tam / 4), [(255, 250, 240)], plano=0)
    l.contorno((10, 4, 12))
    return l.imagen()


COLORES_BIT = {"normal": R("#d8f0e0", 4), "acido": R("#b8f21a", 4), "fuego": R("#ff8a24", 4), "veneno": R("#4ad860", 4),
               "hielo": R("#7ae0ff", 4), "rayo": R("#ffe040", 4), "espectral": R("#b08aff", 4), "sangre": R("#e8322b", 4)}
COLORES_BALA = {"roja": R("#ff3a4a", 4), "morada": R("#c04aff", 4), "verde": R("#6ae040", 4), "cian": R("#3ad8ff", 4),
                "naranja": R("#ff9a2a", 4)}


def salpicadura(cuadro, tonos):
    l = Lienzo(16, 16)
    r = [3, 5, 6, 6][cuadro]
    n = 6
    for k in range(n):
        ang = k / n * math.tau + cuadro * 0.3
        x, y = 8 + math.cos(ang) * r, 8 + math.sin(ang) * r
        tam = [2.2, 1.8, 1.3, 0.8][cuadro]
        l.pintar(l.m_elipse(x, y, tam, tam), tonos, plano=2 if cuadro < 2 else 1)
    if cuadro == 0:
        l.pintar(l.m_elipse(8, 8, 3, 3), tonos, plano=3)
    return l.imagen()


def humo(cuadro):
    l = Lienzo(24, 24)
    r = [4, 6, 8, 9][cuadro]
    gris = R("#a8a4b0", 4)
    for k in range(5):
        ang = k / 5 * math.tau + cuadro
        l.pintar(l.m_elipse(12 + math.cos(ang) * r * 0.6, 12 + math.sin(ang) * r * 0.5, r * 0.55, r * 0.5), gris,
                 plano=[3, 2, 1, 0][cuadro])
    return l.imagen()


def armar_cosas():
    for piso in PISOS:
        for tipo in TIPOS_PUERTA:
            for estado in ("abierta", "cerrada", "llave"):
                if tipo in ("jefe", "arcade", "backstage", "pirata") and estado == "llave":
                    continue
                guardar(f"puerta-{piso}-{tipo}-{estado}", puerta(piso, tipo, estado))
        guardar(f"hoyo-{piso}", hoyo_secreto(piso))
        guardar(f"hoyo-ultra-{piso}", hoyo_secreto(piso, True))
    guardar("escotilla-abierta", escotilla(True))
    guardar("escotilla-cerrada", escotilla(False))
    guardar("pedestal", pedestal())
    for tipo in ("rojo", "azul"):
        guardar(f"corazon-{tipo}", corazon(tipo))
        guardar(f"corazon-{tipo}-medio", corazon(tipo, True))
    guardar("corazon-vacio", corazon("vacio"))
    for v in (10, 100, 500):
        guardar(f"moneda-{v}", moneda(v))
    guardar("bomba", bomba())
    guardar("bomba-doble", bomba(True))
    guardar("llave", llave())
    guardar("bateria", bateria())
    guardar("sticker", sticker())
    guardar("chapita", chapita())
    guardar("caja-carton", caja("carton"))
    guardar("caja-fuerte", caja("fuerte"))
    for nombre, tonos in COLORES_BIT.items():
        for tam in (6, 8, 10, 12, 14, 16):
            guardar(f"bit-{nombre}-{tam}", bit(tam, tonos))
        for c in range(4):
            guardar(f"salpica-{nombre}-{c}", salpicadura(c, tonos))
    for nombre, tonos in COLORES_BALA.items():
        for tam in (6, 8, 10, 12, 16):
            guardar(f"bala-{nombre}-{tam}", bala(tam, tonos))
        for c in range(4):
            guardar(f"salpica-bala-{nombre}-{c}", salpicadura(c, tonos))
    for c in range(4):
        guardar(f"humo-{c}", humo(c))


# =================================================================================================
# Letra: «Basura Pixel» (fuente del colectivo) como mapa de bits blanco, un sprite por letra
# =================================================================================================
LETRAS = ("ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ0123456789.,:;!¡?¿'\"()[]-+×=/%$#&*<>«»_…·@↑↓←→♥★")


def armar_letra():
    """La letra está hecha de cuadraditos de 100 unidades (1 px = 100): se leen directo del contorno, sin
    rasterizar (FreeType corre una fila la barra de la «I» a este tamaño). Fila 11 = línea base."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import RecordingPen
    fuente = TTFont(str(RAIZ / "assets/fuentes/basura-pixel.woff2"))
    glifos, cmap = fuente.getGlyphSet(), fuente.getBestCmap()
    anchos = {}
    for ch in LETRAS:
        if ord(ch) not in cmap:
            continue
        pluma = RecordingPen()
        glifos[cmap[ord(ch)]].draw(pluma)
        celdas, puntos = set(), []
        for op, args in pluma.value:
            if op in ("moveTo", "lineTo"):
                puntos.append(args[0])
            elif op == "closePath":
                xs, ys = [a for a, _ in puntos], [b for _, b in puntos]
                for x in range(min(xs) // 100, max(xs) // 100):
                    for y in range(min(ys) // 100, max(ys) // 100):
                        celdas.add((x, 11 - y))
                puntos = []
        if not celdas:
            continue
        x0 = min(x for x, _ in celdas)
        w = max(x for x, _ in celdas) - x0 + 1
        im = Image.new("RGBA", (w, 13), (255, 255, 255, 0))
        for x, y in celdas:
            if 0 <= y < 13:
                im.putpixel((x - x0, y), (255, 255, 255, 255))
        guardar(f"letra-{ord(ch)}", im)
        anchos[ch] = w
    return anchos



# =================================================================================================
# El doble negativo de Noise (DAEMON, fase 3) y el atlas
# =================================================================================================
def armar_doble():
    from PIL import ImageOps
    for c in range(2):
        hoja = Image.new("RGBA", (32, 36), (0, 0, 0, 0))
        hoja.alpha_composite(SPRITES[f"noise-cuerpo-abajo-{c * 2}"], (0, 22))
        hoja.alpha_composite(SPRITES[f"noise-cabeza-abajo-{c}"], (0, 2))
        rgb = ImageOps.invert(hoja.convert("RGB"))
        rgb.putalpha(hoja.getchannel("A"))
        guardar(f"en-doble-{c}", rgb)


def empacar(sprites, ancho=1024, margen=2):
    """Empaca en estantes (de más alto a más bajo), con 2 px vacíos entre sprites para que no se manchen."""
    orden = sorted(sprites.items(), key=lambda kv: (-kv[1].height, kv[0]))
    x = y = alto_fila = 0
    lugares = {}
    for nombre, im in orden:
        if x + im.width > ancho:
            x, y, alto_fila = 0, y + alto_fila + margen, 0
        lugares[nombre] = (x, y, im.width, im.height)
        x += im.width + margen
        alto_fila = max(alto_fila, im.height)
    atlas = Image.new("RGBA", (ancho, y + alto_fila), (0, 0, 0, 0))
    for nombre, (px, py, w, h) in lugares.items():
        atlas.alpha_composite(sprites[nombre], (px, py))
    return atlas, lugares


def dibujos_a_mano():
    """15.3: los cuadros dibujados a mano (assets/noisaac/dibujos/<sprite>.png, los deja herramientas/plantillas_noisaac.py)
    reemplazan a los dibujados por código, si miden lo mismo."""
    for archivo in sorted((RAIZ / "assets/noisaac/dibujos").glob("*.png")):
        nombre, img = archivo.stem, Image.open(archivo).convert("RGBA")
        if nombre in SPRITES and img.size == SPRITES[nombre].size:
            SPRITES[nombre] = img
        else:
            print("ojo: no calza", archivo.name)


def generar():
    import sprites_noisaac_objetos
    import sprites_noisaac_seres
    armar_noise()
    dibujos_a_mano()  # antes del doble de Noise, que se arma con su dibujo
    armar_pisos()
    armar_cosas()
    armar_letra()
    armar_doble()
    SPRITES.update(sprites_noisaac_objetos.armar(corazon))
    SPRITES.update(sprites_noisaac_seres.armar())
    dibujos_a_mano()
    atlas, lugares = empacar(SPRITES)
    (RAIZ / "assets/noisaac").mkdir(exist_ok=True)
    atlas.save(RAIZ / "assets/noisaac/atlas.webp", "WEBP", lossless=True, quality=100, method=6)
    datos = json.dumps({k: list(v) for k, v in sorted(lugares.items())}, separators=(",", ":"), ensure_ascii=False)
    (RAIZ / "js/noisaac/atlas.js").write_text(
        "// NOISAAC (15.2) · dónde está cada sprite en assets/noisaac/atlas.webp: [x, y, ancho, alto].\n"
        "// Lo escribe herramientas/sprites_noisaac.py: no editar a mano.\n"
        "window.NOISAAC_ATLAS = " + datos + ";\n", encoding="utf-8")
    return atlas, lugares


if __name__ == "__main__":
    atlas, lugares = generar()
    print("atlas:", atlas.size, len(lugares), "sprites")
    if "--muestra" in sys.argv:
        muestra("/tmp/noisaac-muestra.png")
