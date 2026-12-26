"""Pasa la pestaña «Inicio» de la planilla de Google a data/inicio.json («manifiesto»).

Columnas: Orden, Ventana, Ícono, Texto. Cada fila es una ventana del manifiesto del inicio (16.1), en el
orden de la columna «Orden»: «Ventana» es el nombre de archivo de su barra de título (vacío → manifiesto_N.txt)
e «Ícono» el dibujo de al lado (uno de ICONOS; otro valor → info). En el texto, lo que va entre
**dobles asteriscos** sale en negrita.

    python3 herramientas/importar_inicio.py Inicio.csv

Solo cambia «manifiesto»: las fotos quedan como estaban. Las filas sin texto se saltan.
"""
import csv
import sys

from comun import escribir_json, leer_json

# Los íconos de las ventanitas (css/componentes/webcore.css, .ventanita-icono-…)
ICONOS = {"info", "pregunta", "error", "alerta", "biopeligro", "correo", "documentos", "cd", "pintura", "buscar",
          "configuracion", "ayuda", "itunes", "msn", "instagram", "youtube", "carpeta", "rata", "avatar", "espiral",
          "sonrisa", "gato", "dientes"}


def columna(fila, nombre):
    """El valor de la columna cuyo título empieza con «nombre» (los títulos llevan ayuda entre paréntesis)."""
    return next((v for k, v in fila.items() if k and k.strip().lower().startswith(nombre)), "") or ""


def ventanas(filas):
    lista = []
    for fila in filas:
        texto = columna(fila, "texto").strip()
        if not texto:
            continue
        try:
            orden = float(columna(fila, "orden") or "inf")
        except ValueError:
            orden = float("inf")
        icono = columna(fila, "ícono").strip().lower() or columna(fila, "icono").strip().lower()
        lista.append((orden, {"ventana": columna(fila, "ventana").strip(), "icono": icono if icono in ICONOS else "info", "texto": texto}))
    lista = [v for _, v in sorted(lista, key=lambda x: x[0])]
    for n, v in enumerate(lista, 1):
        v["ventana"] = v["ventana"] or f"manifiesto_{n}.txt"
    return lista


def main():
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        nuevos = ventanas(csv.DictReader(f))
    datos = leer_json("data/inicio.json")
    datos["manifiesto"] = nuevos
    escribir_json("data/inicio.json", datos)
    print(f"inicio: {len(nuevos)} ventanas")


if __name__ == "__main__":
    # Prueba mínima: orden por columna, ícono desconocido → info, ventana vacía → manifiesto_N.txt, filas vacías fuera
    assert ventanas([{"Orden": "2", "Ventana": "b.exe", "Ícono (…)": "Alerta", "Texto (…)": "b"},
                     {"Orden": "1", "Ventana": "", "Ícono (…)": "x", "Texto (…)": "a"}, {"Orden": "3", "Texto (…)": ""}]) == [
        {"ventana": "manifiesto_1.txt", "icono": "info", "texto": "a"}, {"ventana": "b.exe", "icono": "alerta", "texto": "b"}]
    main()
