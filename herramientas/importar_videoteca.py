"""Pasa la pestaña «Videoteca» de la planilla de Google a data/radio.json («videos»).

Cada fila es un canal de la tele de la Videoteca, en orden: la primera fila es CH01.
Columnas: Canal (se numera solo) · Enlace de YouTube · Título · Crédito · Comentarios.
Los comentarios no se publican. Las filas sin enlace de YouTube (como la de ayuda) se saltan.

    python3 herramientas/importar_videoteca.py Videoteca.csv

Solo cambia «videos»: el resto de Warén FM queda como estaba.
"""
import csv
import re
import sys

from comun import escribir_json, leer_json

YOUTUBE = re.compile(r"^https?://(www\.|m\.)?(youtube\.com|youtu\.be)/.+")


def main(ruta):
    with open(ruta, newline="", encoding="utf-8") as archivo:
        filas = list(csv.reader(archivo))
    videos = []
    for fila in filas[1:]:
        fila = [c.strip() for c in fila] + [""] * 4
        url, titulo, credito = fila[1], fila[2], fila[3]
        if not url or fila[0].startswith("("):  # vacía o la fila de ayuda
            continue
        if not YOUTUBE.match(url):
            print(f"videoteca: «{url}» no es un enlace de YouTube, se salta")
            continue
        videos.append({"titulo": titulo, "credito": credito, "url": url})
    radio = leer_json("data/radio.json")
    radio["videos"] = videos
    escribir_json("data/radio.json", radio)
    print(f"videoteca: {len(videos)} canales en data/radio.json")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
