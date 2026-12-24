"""Textos editables: la celda vacía no pisa el texto del código, y los logros toman sus columnas por nombre.
    python3 herramientas/test_importar_textos.py
"""
from importar_textos import logros, textos

assert textos([{"Clave (no cambiar)": "chiste.0.titulo", "Dónde sale": "x", "Texto (vacío = el de siempre)": " Hola "},
               {"Clave (no cambiar)": "chiste.0.texto", "Dónde sale": "x", "Texto (vacío = el de siempre)": ""}]) == {"chiste.0.titulo": "Hola"}
assert logros([{"#": "1", "Logro": "DONDE EMANA", "Cómo se consigue": "Entra.", "Frase (se ve al desbloquear)": "¡Hola!", "Pista (la da el DJ)": "",
                "ID (no cambiar los que están en el sitio)": "bienvenida", "Color del borde": "verde"}]) == \
    {"bienvenida": {"nombre": "DONDE EMANA", "como": "Entra.", "texto": "¡Hola!"}}
print("importar_textos: ok")
