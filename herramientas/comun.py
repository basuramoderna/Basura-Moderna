"""Rutas y lectura/escritura de los datos, compartidas por todas las herramientas."""
import json
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITIO = "https://basuramoderna.cl/"


def leer_json(ruta):
    archivo = RAIZ / ruta
    return json.loads(archivo.read_text(encoding="utf-8")) if archivo.is_file() else {}


def nfc(dato):
    """Letras con tilde en su forma compuesta: una «ó» pegada desde algunos programas viene como
    «o» + tilde suelta, se ve igual pero el buscador y las comparaciones no la reconocen (10.2)."""
    if isinstance(dato, str):
        return unicodedata.normalize("NFC", dato)
    if isinstance(dato, list):
        return [nfc(d) for d in dato]
    if isinstance(dato, dict):
        return {k: nfc(v) for k, v in dato.items()}
    return dato


# 15.3/15.4: a los enlaces de las planillas se les quitan los rastreadores (regla de la casa: sin rastreo)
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



def escribir_json(ruta, datos):
    """Mismo formato que el panel (Pages CMS): dos espacios y salto de línea final. Solo escribe si cambió."""
    archivo = RAIZ / ruta
    texto = json.dumps(nfc(datos), indent=2, ensure_ascii=False) + "\n"
    if archivo.is_file() and archivo.read_text(encoding="utf-8") == texto:
        return False
    archivo.write_text(texto, encoding="utf-8")
    return True
