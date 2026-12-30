"""Pasa las pestañas de artistas de la planilla de Google a data/artistas.json.

La planilla («Archivo de tocatas Basura Moderna», pestaña «Artistas») es donde varias
personas completan las fichas al mismo tiempo. Este script lee una exportación de esa
pestaña (Archivo → Descargar → CSV) y reescribe data/artistas.json.

    python3 herramientas/importar_artistas.py "Artistas musicales.csv" "Artistas visuales.csv"

18.11: la planilla tiene dos pestañas, «Artistas musicales» y «Artistas visuales». Se pasan las dos juntas
(en cualquier orden): importar una sola borraría la otra del sitio. Con una sola, avisa y no escribe nada,
salvo con --solo-una.

Columnas: ID · Nombre · Tipo · Otros nombres (alias) · Ciudad · Región · Descripción ·
Instagram · Spotify · Bandcamp · SoundCloud · YouTube · Otras redes · Discografía ·
Tocatas · Afiches · Comentarios para Claude.
- «Otras redes»: «Nombre: enlace», varias separadas con « ; » (o una por línea).
- «Discografía»: «Título (año): enlace», varios separados con « ; » (o uno por línea).
- «Descripción»: géneros como «[[INDIE-ROCK]] ; [[SHOEGAZE]]» → «generos» (unificados con
  GENEROS_IGUALES); texto suelto queda como descripción, salvo marcas tipo «[reemplazar] …».
- Tocatas, Afiches y Comentarios no se copian: los cuenta el sitio o son para quien importa.
Una fila sin nada más que nombre, tipo y región igual se guarda (así el cartel la agrupa).
"""
import csv
import re
import sys

from artistas import slug
from comun import escribir_json, sin_rastreo

# Variantes escritas distinto en la planilla → una sola forma (12.9)
GENEROS_IGUALES = {
    "MIDWESTEMO": "MIDWEST-EMO", "EMOPOP": "EMO-POP", "POSTPUNK": "POST-PUNK", "POSROCK": "POST-ROCK",
    "POSTHARDCORE": "POST-HARDCORE", "RIOTGRRL": "RIOT-GRRL", "INDIE ROCK": "INDIE-ROCK",
    "ROCK-PSICODELICO": "ROCK-PSICODÉLICO", "TRASH-METAL": "THRASH-METAL", "SKA-FUSION": "SKA-FUSIÓN",
    "SLACKER": "SLACKER-ROCK", "ARTPUNK": "ART-PUNK", "DREAMPOP": "DREAM-POP", "CITYPOP": "CITY-POP",
}
REDES = ["Instagram", "Spotify", "Bandcamp", "SoundCloud", "YouTube"]


def partes(texto):
    # 15.4: «n/a» en la planilla quiere decir que no hay
    return [p.strip() for p in re.split(r"\s*;\s*|\n", texto or "") if p.strip() and p.strip().lower() != "n/a"]


def otras_redes(texto):
    redes = []
    for p in partes(texto):
        nombre, _, url = p.partition(":")
        if url.strip().startswith("//"):  # escribieron solo el enlace, sin nombre
            nombre, url = "Enlace", p
        redes.append({"red": nombre.strip(), "url": sin_rastreo(url.strip())})
    return redes


def discos(texto):
    lista = []
    # Tolera "Disco (2024): url : Otro (2025): url" (dos puntos en vez de
    # punto y coma) y "Disco (2024) url" (sin los dos puntos).
    trozos = [t for p in partes(texto) for t in re.split(r"(?<=\S)\s+:\s+(?!//)", p) if t.strip()]
    for p in trozos:
        m = re.match(r"^(?P<titulo>.*?)(?:\s*\((?P<anio>\d{4})\))?\s*(?::?\s*(?P<url>https?://\S+))?$", p.strip())
        disco = {"titulo": m["titulo"].strip()}
        if m["anio"]:
            disco["anio"] = m["anio"]
        if m["url"]:
            disco["url"] = sin_rastreo(m["url"])
        lista.append(disco)
    return lista


def generos(texto):
    """«[[A]] ; [[b]] texto» → (["A", "B"], "texto"). Las marcas «[…]» sueltas no son descripción."""
    lista = []
    for g in re.findall(r"\[\[([^\]]+)\]\]", texto or ""):
        g = re.sub(r"\s+", " ", g.strip().upper())
        g = GENEROS_IGUALES.get(g, g)
        if g not in lista:
            lista.append(g)
    resto = re.sub(r"\[\[[^\]]+\]\]|;", " ", texto or "").strip()
    return lista, "" if resto.startswith("[") else re.sub(r"\s+", " ", resto)


def fila_a_artista(f):
    nombre = (f.get("Nombre") or "").strip()
    if not nombre:
        return None
    a = {"nombre": nombre, "tipo": (f.get("Tipo") or "musical").strip()}
    alias = [x.strip() for x in (f.get("Otros nombres (alias)") or "").split(",") if x.strip()]
    if alias:
        a["alias"] = alias
    for campo, columna in [("region", "Región"), ("ciudad", "Ciudad")]:
        valor = (f.get(columna) or "").strip()
        if valor:
            a[campo] = valor
    lista, descripcion = generos(f.get("Descripción"))
    if descripcion:
        a["descripcion"] = descripcion
    if lista:
        a["generos"] = lista
    redes = [{"red": r, "url": sin_rastreo(f[r])} for r in REDES if (f.get(r) or "").strip().lower() not in ("", "n/a")]
    redes += otras_redes(f.get("Otras redes"))
    if redes:
        a["redes"] = redes
    disco = discos(f.get("Discografía"))
    if disco:
        a["discografia"] = disco
    a["id"] = (f.get("ID (no tocar)") or "").strip() or slug(nombre)
    return a


def leer(rutas):
    """Las filas de todas las pestañas, en el orden en que vienen, ya convertidas en artistas."""
    filas = []
    for ruta in rutas:
        with open(ruta, encoding="utf-8-sig") as archivo:
            filas += list(csv.DictReader(archivo))
    artistas = [a for a in map(fila_a_artista, filas) if a]
    ids = [a["id"] for a in artistas]
    repetidos = {i for i in ids if ids.count(i) > 1}
    if repetidos:
        raise ValueError(f"IDs repetidos en la planilla: {', '.join(sorted(repetidos))}")
    return artistas


def main(argumentos):
    rutas = [a for a in argumentos if not a.startswith("--")]
    if not rutas:
        sys.exit(__doc__)
    if len(rutas) == 1 and "--solo-una" not in argumentos:
        sys.exit("Falta una pestaña: pasa «Artistas musicales» y «Artistas visuales» juntas (o --solo-una si de verdad es una).")
    try:
        artistas = leer(rutas)
    except ValueError as error:
        sys.exit(str(error))
    escribir_json("data/artistas.json", {"artistas": artistas})
    tipos = {t: sum(a["tipo"] == t for a in artistas) for t in {a["tipo"] for a in artistas}}
    print(f"artistas: {len(artistas)} fichas en data/artistas.json ({', '.join(f'{n} {t}' for t, n in sorted(tipos.items()))})")


if __name__ == "__main__":
    main(sys.argv[1:])
