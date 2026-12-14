"""Rutas y lectura/escritura de los datos, compartidas por todas las herramientas."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITIO = "https://basuramoderna.github.io/Basura-Moderna/"


def leer_json(ruta):
    archivo = RAIZ / ruta
    return json.loads(archivo.read_text(encoding="utf-8")) if archivo.is_file() else {}


def escribir_json(ruta, datos):
    """Mismo formato que el panel (Pages CMS): dos espacios y salto de línea final. Solo escribe si cambió."""
    archivo = RAIZ / ruta
    texto = json.dumps(datos, indent=2, ensure_ascii=False) + "\n"
    if archivo.is_file() and archivo.read_text(encoding="utf-8") == texto:
        return False
    archivo.write_text(texto, encoding="utf-8")
    return True
