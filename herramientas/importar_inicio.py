"""Pasa la pestaña «Inicio» de la planilla de Google a data/inicio.json («manifiesto»).

Columnas: Orden, Papel, Texto. Cada fila es un papel del manifiesto del inicio, en el orden de la
columna «Orden». «Papel» es el estilo: hueso, rojo, acido, cuaderno, negro o diario (otro valor
queda en hueso). En el texto, lo que va entre **dobles asteriscos** sale subrayado en rojo.

    python3 herramientas/importar_inicio.py Inicio.csv

Solo cambia «manifiesto»: las fotos quedan como estaban. Las filas sin texto se saltan.
"""
import csv
import sys

from comun import escribir_json, leer_json

PAPELES = {"hueso", "rojo", "acido", "cuaderno", "negro", "diario"}


def papeles(filas):
    lista = []
    for fila in filas:
        texto = (fila.get("Texto") or next((v for k, v in fila.items() if k and k.startswith("Texto")), "") or "").strip()
        if not texto:
            continue
        papel = (fila.get("Papel") or "").strip().lower()
        try:
            orden = float(fila.get("Orden") or "inf")
        except ValueError:
            orden = float("inf")
        lista.append((orden, {"papel": papel if papel in PAPELES else "hueso", "texto": texto}))
    return [p for _, p in sorted(lista, key=lambda x: x[0])]


def main():
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        nuevos = papeles(csv.DictReader(f))
    datos = leer_json("data/inicio.json")
    datos["manifiesto"] = nuevos
    escribir_json("data/inicio.json", datos)
    print(f"inicio: {len(nuevos)} papeles")


if __name__ == "__main__":
    # Prueba mínima: orden por columna, papel desconocido → hueso, filas vacías fuera
    assert papeles([{"Orden": "2", "Papel": "Rojo", "Texto": "b"}, {"Orden": "1", "Papel": "x", "Texto": "a"}, {"Orden": "3", "Texto": ""}]) == [
        {"papel": "hueso", "texto": "a"}, {"papel": "rojo", "texto": "b"}]
    main()
