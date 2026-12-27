"""Pasa las pestañas de textos y «Logros» de la planilla de Google a js/textos.js (14.1): los textos del sitio
que se pueden editar sin tocar el código, y el nombre, cómo, frase y pista de cada logro. 14.2: los textos
vienen en tres pestañas: «Ventanitas» (chistes, avisos útiles y reacciones), «Estilos y mouses» (BM//OS) y
«Textos» (tragamonedas de RANDOM y la lista del archivo). 18.3: «Ventanitas» y «Estilos y mouses» van con una
fila por ventanita (o estilo, o mouse): columna «Clave base» y una columna por parte (Título, Texto, Botón 1…).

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


# 18.3: «Ventanitas» y «Estilos y mouses» van con una fila por ventanita (o por estilo o mouse): la columna
# «Clave base» y una columna por parte. Cada parte es la clave base más su final (chiste.0 + .titulo).
PARTES = {"Título": "titulo", "Texto": "texto", "Botón 1": "boton1", "Botón 2": "boton2", "Botón 3": "boton3",
          "Botón 4": "boton4", "Botón 5": "boton5", "Nombre": "nombre", "Frase": "frase"}


def textos(filas):
    if filas and any(k and k.startswith("Clave base") for k in filas[0]):
        return {columna(f, "Clave base") + "." + final: columna(f, col)
                for f in filas if columna(f, "Clave base") for col, final in PARTES.items() if columna(f, col)}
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
