"""Textos editables: la celda vacía no pisa el texto del código, y los logros toman sus columnas por nombre.
    python3 herramientas/test_importar_textos.py
"""
from importar_textos import logros, textos

assert textos([{"Clave (no cambiar)": "chiste.0.titulo", "Dónde sale": "x", "Texto (vacío = el de siempre)": " Hola "},
               {"Clave (no cambiar)": "chiste.0.texto", "Dónde sale": "x", "Texto (vacío = el de siempre)": ""}]) == {"chiste.0.titulo": "Hola"}
assert logros([{"#": "1", "Logro": "DONDE EMANA", "Cómo se consigue": "Entra.", "Frase (se ve al desbloquear)": "¡Hola!", "Pista (la da el DJ)": "",
                "ID (no cambiar los que están en el sitio)": "bienvenida", "Color del borde": "verde"}]) == \
    {"bienvenida": {"nombre": "DONDE EMANA", "como": "Entra.", "texto": "¡Hola!"}}
# 18.3: una fila por ventanita, una columna por parte; la celda vacía no pisa nada
assert textos([{"Vista": "", "Ventanita (cuándo sale)": "Chiste 0", "Título": "Hola", "Texto": "", "Botón 1": "ok", "Botón 2": "",
                "Clave base (no cambiar)": "chiste.0"},
               {"Vista": "", "Ventanita (cuándo sale)": "separador", "Título": "x", "Clave base (no cambiar)": ""}]) == \
    {"chiste.0.titulo": "Hola", "chiste.0.boton1": "ok"}
print("importar_textos: ok")

# 14.2: varias pestañas de textos en cualquier orden; cada archivo se reconoce por sus columnas
import csv, os, subprocess, tempfile
with tempfile.TemporaryDirectory() as d:
    def csv_de(nombre, filas):
        ruta = os.path.join(d, nombre)
        with open(ruta, "w", encoding="utf-8", newline="") as f:
            csv.writer(f).writerows(filas)
        return ruta
    a = csv_de("v.csv", [["Clave (no cambiar)", "Dónde sale", "Texto"], ["chiste.0.titulo", "x", "Hola"]])
    b = csv_de("l.csv", [["#", "Logro", "Cómo se consigue", "Frase", "Pista", "ID (no cambiar)"], ["1", "UNO", "", "", "", "uno"]])
    c = csv_de("e.csv", [["Clave (no cambiar)", "Dónde sale", "Texto"], ["estilo.oro.nombre", "x", "Oro"]])
    salida = os.path.join(d, "textos.js")
    import importar_textos
    importar_textos.RAIZ = __import__("pathlib").Path(d)
    os.makedirs(os.path.join(d, "js"))
    import sys as _sys
    _sys.argv = ["importar_textos.py", b, a, c]
    importar_textos.main()
    cuerpo = open(os.path.join(d, "js", "textos.js"), encoding="utf-8").read()
    import json
    datos = json.loads(cuerpo.split("window.BM_TEXTOS = ", 1)[1].rstrip().rstrip(";"))
    assert datos == {"textos": {"chiste.0.titulo": "Hola", "estilo.oro.nombre": "Oro"}, "logros": {"uno": {"nombre": "UNO"}}}, datos
print("importar_textos (varias pestañas): ok")
