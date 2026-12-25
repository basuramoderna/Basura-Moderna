"""Pasa las pestañas de textos y «Logros» de la planilla de Google a js/textos.js (14.1): los textos del sitio
que se pueden editar sin tocar el código, y el nombre, cómo, frase y pista de cada logro. 14.2: los textos
vienen en tres pestañas: «Ventanitas» (chistes, avisos útiles y reacciones), «Estilos y mouses» (BM//OS) y
«Textos» (tragamonedas de RANDOM y la lista del archivo).

    python3 herramientas/importar_textos.py Textos.csv Ventanitas.csv "Estilos y mouses.csv" Logros.csv

Se reconoce cada archivo por sus columnas, en cualquier orden. Pestañas de textos: «Clave», «Dónde sale» y
«Texto». Una celda vacía deja el texto de siempre (el del código). Lo que va entre llaves ({destino},
{dato}…) lo cambia el sitio por su valor.
«Logros»: se leen «ID», «Logro», «Cómo se consigue», «Frase» y «Pista»; el ID y el color no se cambian.
js/textos.js se carga antes que todo en cada página (herramientas/paginas.py).
"""
import csv
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CAMPOS_LOGRO = {"Logro": "nombre", "Cómo": "como", "Frase": "texto", "Pista": "pista"}


def leer(ruta):
    with open(ruta, encoding="utf-8-sig", newline="") as archivo:
        return list(csv.DictReader(archivo))


def columna(fila, inicio):
    """El valor de la columna cuyo nombre empieza con «inicio» (los nombres llevan aclaraciones)."""
    return next(((v or "").strip() for k, v in fila.items() if k and k.startswith(inicio)), "")


def textos(filas):
    return {columna(f, "Clave"): columna(f, "Texto") for f in filas if columna(f, "Clave") and columna(f, "Texto")}


def logros(filas):
    salida = {}
    for f in filas:
        datos = {campo: columna(f, col) for col, campo in CAMPOS_LOGRO.items() if columna(f, col)}
        if columna(f, "ID") and datos:
            salida[columna(f, "ID")] = datos
    return salida


def main():
    datos = {"textos": {}, "logros": {}}
    for ruta in sys.argv[1:]:
        filas = leer(ruta)
        if filas and any(k and k.startswith("Clave") for k in filas[0]):
            datos["textos"].update(textos(filas))
        elif filas and any(k and k.startswith("ID") for k in filas[0]):
            datos["logros"].update(logros(filas))
        else:
            sys.exit(f"{ruta}: no tiene la columna «Clave» ni «ID»")
    cuerpo = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))  # 14.2: sin espacios (va en todas las páginas)
    (RAIZ / "js/textos.js").write_text("// Lo escribe herramientas/importar_textos.py desde la planilla: no editar a mano.\n"
                                       f"window.BM_TEXTOS = {cuerpo};\n", encoding="utf-8")
    print(f"textos: {len(datos['textos'])} textos y {len(datos['logros'])} logros en js/textos.js")


if __name__ == "__main__":
    main()
