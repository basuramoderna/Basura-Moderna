"""Pasa la pestaña «Colegas» de la planilla de Google a data/colegas.json (15.3).

Columnas: Orden, Nombre, Región, Logo, Instagram, Otra red, Enlace otra red. Cada fila es un sello,
colectivo o productora del carrusel «Colegas» del inicio. «Logo» es el nombre del archivo en
assets/colegas/ (cuadrado, .webp). «Otra red» es el nombre que se muestra (Página web, Linktree…);
si va vacío, se adivina por el enlace. A los enlaces se les quitan los rastreadores (utm_…, fbclid…).

    python3 herramientas/importar_colegas.py Colegas.csv

Las filas sin nombre se saltan.
"""
import csv
import sys
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from comun import escribir_json

AYUDA = ("Sellos, colectivos y productoras del carrusel «Colegas» del inicio. Se editan en la pestaña "
         "«Colegas» de la planilla y se pasan con herramientas/importar_colegas.py. Logo: archivo en assets/colegas/.")
RASTREO = ("utm_", "fbclid", "igsh", "igshid", "si", "aem_")


def sin_rastreo(url):
    url = (url or "").strip()
    if not url:
        return ""
    if not url.startswith(("http://", "https://")):
        url = "https://" + url
    p = urlsplit(url)
    limpio = [(k, v) for k, v in parse_qsl(p.query, keep_blank_values=True) if not k.lower().startswith(RASTREO)]
    return urlunsplit((p.scheme, p.netloc, p.path, urlencode(limpio), ""))


def colegas(filas):
    lista = []
    for fila in filas:
        nombre = (fila.get("Nombre") or "").strip()
        if not nombre:
            continue
        try:
            orden = float(fila.get("Orden") or "inf")
        except ValueError:
            orden = float("inf")
        redes = []
        if (fila.get("Instagram") or "").strip():
            redes.append({"nombre": "Instagram", "url": sin_rastreo(fila["Instagram"])})
        otra = sin_rastreo(fila.get("Enlace otra red"))
        if otra:
            redes.append({"nombre": (fila.get("Otra red") or "").strip(), "url": otra})
        lista.append((orden, {"nombre": nombre, "region": (fila.get("Región") or "").strip(),
                              "logo": "assets/colegas/" + (fila.get("Logo") or "").strip(), "redes": redes}))
    return [c for _, c in sorted(lista, key=lambda x: x[0])]


def main():
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        nuevos = colegas(csv.DictReader(f))
    escribir_json("data/colegas.json", {"_ayuda": AYUDA, "colegas": nuevos})
    print(f"colegas: {len(nuevos)}")


if __name__ == "__main__":
    # Prueba mínima: rastreadores fuera, orden por columna, filas vacías fuera, «otra red» opcional
    assert sin_rastreo("https://linktr.ee/x?utm_source=ig&fbclid=abc") == "https://linktr.ee/x"
    assert sin_rastreo("beacons.ai/a.htm?utm_medium=s&ref=1") == "https://beacons.ai/a.htm?ref=1"
    assert colegas([{"Orden": "2", "Nombre": "B", "Instagram": "https://instagram.com/b/"}, {"Orden": "1", "Nombre": "A", "Región": "V", "Logo": "a.webp",
                     "Otra red": "Web", "Enlace otra red": "https://a.cl/"}, {"Nombre": ""}]) == [
        {"nombre": "A", "region": "V", "logo": "assets/colegas/a.webp", "redes": [{"nombre": "Web", "url": "https://a.cl/"}]},
        {"nombre": "B", "region": "", "logo": "assets/colegas/", "redes": [{"nombre": "Instagram", "url": "https://instagram.com/b/"}]}]
    main()
