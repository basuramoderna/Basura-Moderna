"""Tarjetas de artista (18.9): pasa los dibujos de Ignacio al sitio.

    python3 herramientas/tarjetas.py TARJETA_FLORES.png TARJETA_LA_BEBE.jpg ...

Cada archivo se llama TARJETA_<NOMBRE DEL ARTISTA> (sin espacios ni tildes da igual: se compara solo letras y
números, «&» vale como «Y»). TARJETA_PLACEHOLDER es la tarjeta de quien todavía no tiene dibujo.
Deja assets/tarjetas/<id>.webp (1120×800) y <id>-chica.webp (448×320), y la lista data/tarjetas.json que lee
js/logros.js. Los originales (enormes) no se guardan en el repo.
Si un archivo viene sin transparencia (JPG), se le recortan las esquinas con la forma de un PNG del mismo lote.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
RAIZ = Path(__file__).resolve().parent.parent
CARPETA = RAIZ / "assets" / "tarjetas"
LISTA = RAIZ / "data" / "tarjetas.json"
TAMANOS = {"": (1120, 800), "-chica": (448, 320)}


def clave(texto):
    texto = unicodedata.normalize("NFKD", texto.replace("&", "Y")).encode("ascii", "ignore").decode().upper()
    return re.sub(r"[^A-Z0-9]", "", texto)


def artista_de(nombre_archivo, artistas):
    """El id del artista de TARJETA_<NOMBRE>: igual exacto; si no, el único cuyo nombre empieza así."""
    buscado = clave(re.sub(r"^TARJETA_", "", Path(nombre_archivo).stem, flags=re.I))
    if buscado == "PLACEHOLDER":
        return "placeholder"
    exactos = [a["id"] for a in artistas if clave(a["nombre"]) == buscado]
    if exactos:
        return exactos[0]
    parecidos = [a["id"] for a in artistas if clave(a["nombre"]).startswith(buscado)]
    return parecidos[0] if len(parecidos) == 1 else None


def main(archivos):
    datos = json.loads((RAIZ / "data" / "artistas.json").read_text(encoding="utf-8"))
    artistas = datos if isinstance(datos, list) else datos["artistas"]
    CARPETA.mkdir(parents=True, exist_ok=True)
    abiertos = [(f, Image.open(f)) for f in archivos]
    molde = next((im for _, im in abiertos if im.mode == "RGBA"), None)
    hechos = set(json.loads(LISTA.read_text(encoding="utf-8"))) if LISTA.exists() else set()
    for archivo, imagen in abiertos:
        id_ = artista_de(archivo, artistas)
        if not id_:
            print("SIN ARTISTA:", archivo)
            continue
        imagen = imagen.convert("RGBA")
        for sufijo, (ancho, alto) in TAMANOS.items():
            chica = imagen.resize((ancho, alto), Image.LANCZOS)
            if Image.open(archivo).mode != "RGBA" and molde:  # JPG: las esquinas del molde
                chica.putalpha(molde.getchannel("A").resize((ancho, alto), Image.LANCZOS))
            chica.save(CARPETA / f"{id_}{sufijo}.webp", "WEBP", quality=86, method=6, alpha_quality=90)
        if id_ != "placeholder":
            hechos.add(id_)
        print(archivo, "→", id_)
    LISTA.write_text(json.dumps(sorted(hechos), ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:])
