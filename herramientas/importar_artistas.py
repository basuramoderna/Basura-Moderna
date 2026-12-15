"""Pasa la pestaña «Artistas» de la planilla de Google a data/artistas.json.

La planilla («Archivo de tocatas Basura Moderna», pestaña «Artistas») es donde varias
personas completan las fichas al mismo tiempo. Este script lee una exportación de esa
pestaña (Archivo → Descargar → CSV) y reescribe data/artistas.json.

    python3 herramientas/importar_artistas.py Artistas.csv

Columnas: ID · Nombre · Tipo · Otros nombres (alias) · Ciudad · Región · Descripción ·
Instagram · Spotify · Bandcamp · SoundCloud · YouTube · Otras redes · Discografía ·
Tocatas · Afiches · Comentarios para Claude.
- «Otras redes»: «Nombre: enlace», varias separadas con « ; » (o una por línea).
- «Discografía»: «Título (año): enlace», varios separados con « ; » (o uno por línea).
- Tocatas, Afiches y Comentarios no se copian: los cuenta el sitio o son para quien importa.
Una fila sin nada más que nombre, tipo y región igual se guarda (así el cartel la agrupa).
"""
import csv
import re
import sys

from artistas import slug
from comun import escribir_json

REDES = ["Instagram", "Spotify", "Bandcamp", "SoundCloud", "YouTube"]


def partes(texto):
    return [p.strip() for p in re.split(r"\s*;\s*|\n", texto or "") if p.strip()]


def otras_redes(texto):
    redes = []
    for p in partes(texto):
        nombre, _, url = p.partition(":")
        if url.strip().startswith("//"):  # escribieron solo el enlace, sin nombre
            nombre, url = "Enlace", p
        redes.append({"red": nombre.strip(), "url": url.strip()})
    return redes


def discos(texto):
    lista = []
    # Tolera "Disco (2024): url : Otro (2025): url" (dos puntos en vez de
    # punto y coma) y "Disco (2024) url" (sin los dos puntos).
    trozos = [t for p in partes(texto) for t in re.split(r"(?<=\S)\s+:\s+(?!//)", p) if t.strip()]
    for p in trozos:
        m = re.match(r"^(?P<titulo>.*?)(?:\s*\((?P<anio>\d{4})\))?\s*(?::?\s*(?P<url>https?://\S+))?$", p.strip())
        disco = {"titulo": m["titulo"].strip()}
        if m["anio"]:
            disco["anio"] = m["anio"]
        if m["url"]:
            disco["url"] = m["url"]
        lista.append(disco)
    return lista


def fila_a_artista(f):
    nombre = (f.get("Nombre") or "").strip()
    if not nombre:
        return None
    a = {"nombre": nombre, "tipo": (f.get("Tipo") or "musical").strip()}
    alias = [x.strip() for x in (f.get("Otros nombres (alias)") or "").split(",") if x.strip()]
    if alias:
        a["alias"] = alias
    for campo, columna in [("region", "Región"), ("ciudad", "Ciudad"), ("descripcion", "Descripción")]:
        valor = (f.get(columna) or "").strip()
        if valor:
            a[campo] = valor
    redes = [{"red": r, "url": f[r].strip()} for r in REDES if (f.get(r) or "").strip()]
    redes += otras_redes(f.get("Otras redes"))
    if redes:
        a["redes"] = redes
    disco = discos(f.get("Discografía"))
    if disco:
        a["discografia"] = disco
    a["id"] = (f.get("ID (no tocar)") or "").strip() or slug(nombre)
    return a


def main(ruta):
    with open(ruta, encoding="utf-8") as archivo:
        filas = list(csv.DictReader(archivo))
    artistas = [a for a in map(fila_a_artista, filas) if a]
    ids = [a["id"] for a in artistas]
    repetidos = {i for i in ids if ids.count(i) > 1}
    if repetidos:
        sys.exit(f"IDs repetidos en la planilla: {', '.join(sorted(repetidos))}")
    escribir_json("data/artistas.json", {"artistas": artistas})
    print(f"artistas: {len(artistas)} fichas en data/artistas.json")


if __name__ == "__main__":
    main(sys.argv[1])
