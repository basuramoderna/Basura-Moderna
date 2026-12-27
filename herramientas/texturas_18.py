# Texturas de las interfaces 18.0, hechas desde cero: muro con restos de afiches (poste de Tocatas) y arrugas de engrudo
# (encima de cada afiche). En gris: cada estilo las tiñe con CSS. Uso: python3 herramientas/texturas_18.py assets/decoracion
import numpy as np, sys, os
from PIL import Image, ImageFilter
rng = np.random.default_rng(1813)
def ruido_ciclico(n, escalas=((4, 1), (8, .5), (16, .25), (32, .14), (64, .07), (128, .04))):
    # suma de ruido de valores con interpolación suave, que se repite sin costura
    total = np.zeros((n, n))
    for celdas, peso in escalas:
        g = rng.uniform(-1, 1, (celdas, celdas))
        x = np.linspace(0, celdas, n, endpoint=False)
        i0 = np.floor(x).astype(int); f = x - i0; f = f * f * (3 - 2 * f); i1 = (i0 + 1) % celdas
        fila = g[:, i0] * (1 - f) + g[:, i1] * f
        total += peso * (fila[i0, :] * (1 - f)[:, None] + fila[i1, :] * f[:, None])
    return (total - total.min()) / (total.max() - total.min())
def muro(n=512):
    base = .22 + .26 * ruido_ciclico(n)                       # cemento con manchas
    base -= .10 * (rng.uniform(0, 1, (n, n)) < .02)          # poros
    fino = ruido_ciclico(n, ((64, 1), (128, .6)))
    img = base.copy()
    yy, xx = np.mgrid[:n, :n]
    for _ in range(22):                                          # restos de afiches viejos, rasgados en los bordes
        w, h = rng.integers(50, 190, 2); x0, y0 = rng.integers(0, n, 2); tono = rng.uniform(.5, .97)
        dx = (xx - x0) % n; dy = (yy - y0) % n
        borde = np.minimum(np.minimum(dx, w - dx), np.minimum(dy, h - dy))   # distancia al borde del papel
        rasgo = 4 + 16 * fino[(yy + 37) % n, (xx + 91) % n]
        papel = (dx < w) & (dy < h) & (borde > rasgo * rng.uniform(.4, 1.2))
        sombra = (dx < w + 3) & (dy < h + 3) & ~papel & (borde > -3)
        img[sombra] *= .78
        contenido = np.full((n, n), tono)
        tipo = rng.integers(0, 3)
        if tipo == 0:   # renglones de texto impreso
            contenido -= .38 * (((dy // 6) % 2 == 0) & ((dx // rng.integers(3, 9)) % 4 != 0) & (dy % 6 < 3))
        elif tipo == 1: # trama de puntos de fotocopia
            contenido -= .32 * ((((dx % 7) - 3) ** 2 + ((dy % 7) - 3) ** 2) < 5)
        else:           # tinta pareja, como un afiche de un color
            contenido -= rng.uniform(.25, .55)
        img[papel] = contenido[papel] * .9 + fino[papel] * .1
    for _ in range(46):                                          # chorreones de engrudo y rayas
        x = rng.integers(0, n); y = rng.integers(0, n); largo = rng.integers(20, 140)
        img[(y + np.arange(largo)) % n, x] -= .06
    img += rng.normal(0, .03, (n, n))
    return np.clip(img, 0, 1)
def arrugas(n=384):
    a = ruido_ciclico(n, ((3, 1), (6, .6), (12, .3), (48, .1)))
    lineas = np.abs(np.sin(a * 22)) ** .25                       # pliegues del engrudo al secarse
    img = .78 + .22 * lineas + rng.normal(0, .02, (n, n))
    return np.clip(img, 0, 1)
destino = sys.argv[1]
for nombre, matriz, calidad in [("muro-afiches", muro(), 62), ("arrugas-engrudo", arrugas(), 55)]:
    im = Image.fromarray((matriz * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(.6))
    ruta = os.path.join(destino, nombre + ".webp"); im.save(ruta, quality=calidad, method=6)
    print(nombre, os.path.getsize(ruta))
