"""Títulos recortados de los años del muro de Tocatas (18.1, estilo Noctan).

Los PNG de Ignacio traen solo la tinta negra (letras, bordes gastados, manchas) sobre fondo transparente.
19.2: igual que el título BASURA EN VIVO (basura-en-vivo-blanco.webp), la tinta pasa a blanco y lo transparente
queda transparente (antes se rellenaba de blanco el papel de cada recorte).

Uso:  python3 herramientas/recortes_anio.py <imagen.png> <año o «todos»>
      → assets/muro/anio-<año>.webp   (después, sumar el año a RECORTES en js/poste.js)
"""
import sys

import numpy as np
from PIL import Image

from comun import RAIZ


def en_blanco(ruta):
    im = np.asarray(Image.open(ruta).convert("RGBA")).copy()
    im[..., :3] = 255
    return Image.fromarray(im)


if __name__ == "__main__":
    origen, anio = sys.argv[1], sys.argv[2]
    destino = RAIZ / f"assets/muro/anio-{anio}.webp"
    en_blanco(origen).save(destino, quality=90, method=6, exact=False)
    print("recorte:", destino.relative_to(RAIZ))
