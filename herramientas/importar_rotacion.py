"""Pasa la pestaña «Rotación» de la planilla de Google a data/radio.json («semanas»).

Cada fila es una semana (cambia cada lunes) y cada casilla «Disco N» es un disco, con sus datos
separados por punto y coma, siempre en este orden:

    Tema; Banda; Ciudad; YouTube; Spotify; Bandcamp

Lo que falta se deja vacío entre «;;». La portada no se escribe: la construcción automática la
copia sola desde Spotify o YouTube. Con enlace de YouTube, el disco suena en la página.

    python3 herramientas/importar_rotacion.py Rotacion.csv

Solo cambia «semanas»: la semana que está al aire («rotacionSemana») y el resto de Warén FM
quedan como estaban. Las filas sin número de semana (como la de ayuda) se saltan.
"""
import csv
import sys

from comun import RAIZ, escribir_json, leer_json

CAMPOS = ["tema", "banda", "ciudad", "youtube", "spotify", "bandcamp"]


def disco(casilla):
    partes = [p.strip() for p in (casilla or "").split(";")]
    if not any(partes):
        return None
    datos = dict(zip(CAMPOS, partes + [""] * (len(CAMPOS) - len(partes))))
    if not datos["tema"] or not datos["banda"]:
        print(f"rotación: falta tema o banda en «{casilla}», se salta")
        return None
    return datos


def main(ruta):
    with open(ruta, newline="", encoding="utf-8") as archivo:
        filas = list(csv.reader(archivo))
    semanas = []
    for fila in filas[1:]:
        numero = (fila[0] if fila else "").strip()
        if not numero.isdigit():
            continue
        discos = [d for d in (disco(c) for c in fila[1:]) if d]
        if discos:
            semanas.append({"semana": int(numero), "discos": discos})
    semanas.sort(key=lambda s: s["semana"])
    radio = leer_json("data/radio.json")
    # La tocata de cada disco no está en la planilla: se conserva la que ya tenía (mismo tema y banda)
    tocatas = {(d.get("tema"), d.get("banda")): d["tocata"] for s in radio.get("semanas", []) for d in s.get("discos", []) if d.get("tocata")}
    for semana in semanas:
        for d in semana["discos"]:
            if (d["tema"], d["banda"]) in tocatas:
                d["tocata"] = tocatas[(d["tema"], d["banda"])]
    radio["semanas"] = semanas
    escribir_json("data/radio.json", radio)
    print(f"rotación: {len(semanas)} semanas, {sum(len(s['discos']) for s in semanas)} discos en data/radio.json")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
