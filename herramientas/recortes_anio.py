"""Títulos recortados de los años del muro de Tocatas (18.1, estilo Noctan).

Los PNG de Ignacio traen solo la tinta negra (letras, bordes gastados, manchas): el papel de cada recorte es
transparente. Este script rellena de blanco el interior de cada recorte, sin tocar el borde gastado ni los huecos
entre recortes, y guarda el WebP que usa el muro.

Uso:  python3 herramientas/recortes_anio.py <imagen.png> <año o «todos»>
      → assets/muro/anio-<año>.webp   (después, sumar el año a RECORTES en js/poste.js)
"""
import sys

import cv2
import numpy as np
from PIL import Image

from comun import RAIZ


def con_papel(ruta):
    im = np.asarray(Image.open(ruta).convert("RGBA")).copy()
    alfa = im[..., 3]
    alto, ancho = alfa.shape
    tinta = (alfa > 40).astype(np.uint8)
    # un recorte cortado por el borde de la imagen no cierra: se le pone una pared invisible ahí (solo para medir)
    pared = tinta.copy()
    if tinta[:, -2:].sum() > 20:
        pared[:, -1] = 1
    if tinta[:, :2].sum() > 20:
        pared[:, 0] = 1
    # se cierran los huecos del borde gastado y se pinta desde afuera: lo que no se alcanza es el adentro
    cerrado = cv2.morphologyEx(pared, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    relleno = np.pad((1 - cerrado).astype(np.uint8), 1, constant_values=1) * 255
    cv2.floodFill(relleno, np.zeros((alto + 4, ancho + 4), np.uint8), (0, 0), 128)
    adentro = relleno[1:-1, 1:-1] != 128
    salida = np.zeros_like(im)
    salida[adentro] = [255, 255, 255, 255]
    t = alfa.astype(np.float32) / 255
    for c in range(3):
        salida[..., c] = (salida[..., c] * (1 - t) + im[..., c] * t).astype(np.uint8)
    salida[..., 3] = np.maximum(salida[..., 3], alfa)
    return Image.fromarray(salida)


if __name__ == "__main__":
    origen, anio = sys.argv[1], sys.argv[2]
    destino = RAIZ / f"assets/muro/anio-{anio}.webp"
    con_papel(origen).save(destino, quality=90, method=6)
    print("recorte:", destino.relative_to(RAIZ))
