"""Pasa la pestaña «Radio» de la planilla de Google a data/radio.json («enVivo.temas»): las canciones de 66.6 EN VIVO.

18.6: la planilla manda (la lista de YouTube ya no se lee). Cada fila es una canción. Columnas: Vista (la miniatura,
sale sola) · Título (como sale en la radio; con «Artista - Tema» la radio evita el mismo artista seguido) ·
Link de YouTube · Duración (m:ss o h:mm:ss, como la muestra YouTube). Los títulos pasan en mayúsculas (18.7). Las filas sin link se saltan; un video repetido
va una vez; una canción sin duración no suena hasta que se le ponga; «BORRAR» en COMENTARIOS la saca (18.11). El orden no importa: la radio mezcla.
La construcción diaria (herramientas/en_vivo.py) marca las que YouTube bloquea fuera de su página.

    python3 herramientas/importar_radio.py Radio.csv
"""
import csv
import re
import sys

from comun import escribir_json, leer_json
from importar_textos import columna

VIDEO = re.compile(r"(?:[?&]v=|youtu\.be/|/shorts/|/embed/|/live/)([A-Za-z0-9_-]{11})")
DURACION = re.compile(r"^(?:(\d+):)?(\d{1,2}):(\d{2})$")
FRECUENCIAS = "ABCDE"  # 19.5: 66.6A a 66.6E; la 66.6X es la mezcla


def video(url):
    """El código de 11 letras del video, desde cualquier forma de link de YouTube."""
    m = VIDEO.search(url or "")
    return m.group(1) if m else None


def segundos(texto):
    """«4:53» → 293, «1:02:03» → 3723; None si no se entiende."""
    m = DURACION.match((texto or "").strip())
    if not m:
        return None
    total = int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
    return total or None


def temas(filas, conocidos):
    lista, vistos = [], set()
    for f in filas:
        url, titulo = columna(f, "Link"), columna(f, "Título")
        if not url:
            continue
        # 18.11: «BORRAR» en los comentarios saca la canción de la radio sin tener que borrar la fila
        if re.search(r"\bBORRAR\b", columna(f, "COMENTARIOS"), re.I):
            print(f"radio: «{titulo or url}» dice BORRAR, se salta")
            continue
        v = video(url)
        if not v:
            print(f"radio: «{url}» no es el link de un video de YouTube, se salta")
            continue
        if v in vistos:
            print(f"radio: «{titulo or url}» está dos veces, va una")
            continue
        vistos.add(v)
        antes = conocidos.get(v, {})
        tema = {"id": v, "titulo": (titulo or antes.get("titulo", "")).upper()}  # 18.7: todo en mayúsculas
        s = segundos(columna(f, "Duración"))
        if s:
            tema["segundos"] = s
        else:
            print(f"radio: «{tema['titulo']}» no tiene duración (m:ss): no suena hasta que se la pongas")
        # 19.5: la frecuencia (A a E): de la celda se toma solo la letra («A · TOLOZA SOUNDSYSTEMS» → A), así un cambio
        # de nombre no pierde las ya asignadas. Sin letra, suena solo en la 66.6X (la mezcla de todas).
        letra = columna(f, "Frecuencia")[:1].upper()
        if letra and letra in FRECUENCIAS:
            tema["frecuencia"] = letra
        if antes.get("bloqueado"):
            tema["bloqueado"] = True  # lo revisa de nuevo la construcción diaria
        lista.append(tema)
    return lista


def main(ruta):
    with open(ruta, newline="", encoding="utf-8") as archivo:
        filas = list(csv.DictReader(archivo))
    radio = leer_json("data/radio.json")
    vivo = radio.setdefault("enVivo", {})
    vivo["temas"] = temas(filas, {t["id"]: t for t in vivo.get("temas", [])})
    escribir_json("data/radio.json", radio)
    print(f"radio: {len(vivo['temas'])} canciones en data/radio.json, {sum(t.get('segundos', 0) for t in vivo['temas']) // 60} min")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
