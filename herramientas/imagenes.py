"""Imágenes livianas y copias locales.

1. Afiches: si una tocata tiene afiche pero le falta la miniatura (360 px) o la versión mediana
   (1040 px), las crea en WEBP junto al original y las anota en data/tocatas.json. Así el panel
   queda a prueba de olvidos: basta con subir el afiche.
2. Espejo: copia a assets/espejo/ las portadas externas de «En rotación» (Spotify) y las imágenes
   de los videos de YouTube, y anota el reemplazo en data/espejo.json. El sitio usa la copia local,
   así quien visita no le entrega su IP a esos servicios solo por abrir la página.
   Desde la 9.1 también copia la portada de cada disco de la discografía de los artistas (Spotify,
   SoundCloud y YouTube por oEmbed; Bandcamp y otras páginas por su og:image) y calcula un color
   complementario a la portada para la tarjeta del disco («colores» en data/espejo.json).
   Desde la 11.2 calcula además los dos tonos que mandan en cada afiche («afiches» en
   data/espejo.json), para que cada ficha de tocata tome los colores de su propio afiche.
3. Leaflet: deja una copia de leaflet.js en vendor/leaflet/ (el CSS y las imágenes ya están ahí).
4. Planilla (10.1): una miniatura JPG de 120 px de cada afiche en assets/afiches/planilla/<id>.jpg,
   para la columna «Afiche» de la pestaña Tocatas de la planilla (la función IMAGE de Google Sheets
   no muestra WEBP). Se nombra por el id de la tocata, así la planilla la encuentra con la columna ID.
"""
import colorsys
import hashlib
import io
import json
import re
import urllib.request
from urllib.parse import quote

from PIL import Image

from comun import RAIZ, escribir_json, leer_json

TAMANOS = {"mini": 360, "medio": 1040, "celu": 720}
# Calidad WebP de cada versión (9.9): la miniatura se ve chica en el archivo y puede ir más liviana.
# 18.13: «celu» (720 px) es la que baja el celular en la ficha y la de fondo de la cabecera: la mitad de peso que «medio»
CALIDAD = {"mini": 70, "medio": 78, "celu": 72}
LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"


def reducir(origen, ancho, destino, calidad=78):
    imagen = Image.open(origen)
    imagen = imagen.convert("RGBA" if imagen.mode in ("RGBA", "LA", "P") else "RGB")
    if imagen.width > ancho:
        imagen = imagen.resize((ancho, round(imagen.height * ancho / imagen.width)), Image.LANCZOS)
    imagen.save(destino, "WEBP", quality=calidad, method=6, alpha_quality=70)


def afiches_livianos():
    datos = leer_json("data/tocatas.json")
    creadas = 0
    for t in datos.get("tocatas", []):
        afiche = t.get("afiche")
        origen = RAIZ / (afiche or "")
        if not afiche or not origen.is_file():
            continue
        for campo, ancho in TAMANOS.items():
            actual = t.get(campo)
            if actual and (RAIZ / actual).is_file():
                continue
            destino = origen.with_name(f"{origen.stem}-{campo}.webp")
            if not destino.is_file():
                reducir(origen, ancho, destino, CALIDAD[campo])
                creadas += 1
            t[campo] = destino.relative_to(RAIZ).as_posix()
    if escribir_json("data/tocatas.json", datos) or creadas:
        print(f"imágenes: {creadas} versiones livianas de afiches nuevas")


def descargar(url, tiempo=20):
    pedido = urllib.request.Request(url, headers={"User-Agent": "BasuraModerna-espejo/1.0"})
    with urllib.request.urlopen(pedido, timeout=tiempo) as respuesta:
        return respuesta.read()


def id_youtube(url):
    from urllib.parse import parse_qs, urlparse
    try:
        u = urlparse(url or "")
    except ValueError:
        return ""
    if u.hostname and u.hostname.endswith("youtu.be"):
        return u.path.strip("/").split("/")[0]
    if "v" in parse_qs(u.query):
        return parse_qs(u.query)["v"][0]
    partes = u.path.split("/")
    for marca in ("shorts", "embed", "live"):
        if marca in partes and partes.index(marca) + 1 < len(partes):
            return partes[partes.index(marca) + 1]
    return ""


def portadas_de_disco(url):
    """Lista de enlaces de imagen para probar como portada del disco que está en «url»."""
    try:
        if "open.spotify.com" in url:
            datos = json.loads(descargar("https://open.spotify.com/oembed?url=" + quote(url, safe=""), 15))
            return [datos["thumbnail_url"]] if datos.get("thumbnail_url") else []
        if "soundcloud.com" in url:
            datos = json.loads(descargar("https://soundcloud.com/oembed?format=json&url=" + quote(url, safe=""), 15))
            miniatura = datos.get("thumbnail_url") or ""
            return [miniatura.replace("-t300x300", "-t500x500"), miniatura] if miniatura else []
        if "youtube.com" in url or "youtu.be" in url:
            vid = id_youtube(url)
            if vid:
                return [f"https://i.ytimg.com/vi/{vid}/{t}.jpg" for t in ("hqdefault", "mqdefault")]
            datos = json.loads(descargar("https://www.youtube.com/oembed?format=json&url=" + quote(url, safe=""), 15))
            return [datos["thumbnail_url"]] if datos.get("thumbnail_url") else []
        if url.startswith("http"):  # Bandcamp y el resto: la imagen que la página declara para compartir
            html = descargar(url, 15)[:400000].decode("utf-8", "ignore")
            m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', html) \
                or re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image', html)
            return [m.group(1)] if m else []
    except Exception as error:  # sin red, enlace roto o servicio caído: el disco queda sin portada
        print(f"espejo: sin portada para {url} ({error})")
    return []


def color_complementario(ruta):
    """Fondo y texto para la tarjeta de un disco: el tono opuesto al que domina en la portada."""
    imagen = Image.open(ruta).convert("RGB").resize((40, 40))
    cubetas = {}
    for r, g, b in imagen.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        peso = s * v
        if peso < .12:
            continue
        clave = int(h * 24) % 24
        suma = cubetas.setdefault(clave, [0, 0, 0, 0])
        suma[0] += h * peso; suma[1] += s * peso; suma[2] += v * peso; suma[3] += peso
    if not cubetas or sum(c[3] for c in cubetas.values()) < 40:
        return {"fondo": "#c6ff1a", "texto": "#050505"}  # portada casi sin color: el ácido del sitio
    h, s, v, peso = max(cubetas.values(), key=lambda c: c[3])
    h, s = (h / peso + .5) % 1, min(.85, max(.5, s / peso))
    r, g, b = colorsys.hsv_to_rgb(h, s, .88)
    luz = .2126 * r + .7152 * g + .0722 * b
    fondo = "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))
    return {"fondo": fondo, "texto": "#050505" if luz > .45 else "#ffffff"}


def luz_relativa(r, g, b):
    lineal = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in (r, g, b)]
    return .2126 * lineal[0] + .7152 * lineal[1] + .0722 * lineal[2]


def hexa(h, s, v):
    """Un tono que se lea como texto sobre el fondo negro del sitio: si es muy oscuro (morados,
    azules), se aclara hacia el blanco hasta tener contraste."""
    r, g, b = colorsys.hsv_to_rgb(h, s, v)
    while luz_relativa(r, g, b) < .26 and s > .2:
        s -= .04
        r, g, b = colorsys.hsv_to_rgb(h, s, v)
    luz = .2126 * r + .7152 * g + .0722 * b
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255)), ("#050505" if luz > .45 else "#ffffff")


def tonos_de_afiche(ruta):
    """Los dos tonos vivos que más pesan en un afiche: acento (el que domina) y otro bien distinto.
    Si el afiche casi no tiene color, quedan el rojo y el ácido del sitio."""
    imagen = Image.open(ruta).convert("RGB").resize((48, 48))
    cubetas = {}
    for r, g, b in imagen.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        peso = s * s * v
        if s < .3 or v < .25:
            continue
        clave = int(h * 24) % 24
        suma = cubetas.setdefault(clave, [0, 0, 0, 0])
        suma[0] += h * peso; suma[1] += s * peso; suma[2] += v * peso; suma[3] += peso
    orden = sorted(cubetas.items(), key=lambda c: -c[1][3])
    if not orden or orden[0][1][3] < 25:
        return {"acento": "#ff372f", "tinta": "#050505", "otro": "#c6ff1a", "tintaOtro": "#050505"}
    def tono(c):
        h, s, v, peso = c
        return h / peso, min(.95, max(.62, s / peso)), min(1, max(.9, v / peso))
    primero = orden[0]
    # el segundo tono: el más pesado que quede a 4 cubetas (60°) o más del primero; si no, el opuesto
    lejos = [c for c in orden[1:] if min(abs(c[0] - primero[0]), 24 - abs(c[0] - primero[0])) >= 4 and c[1][3] > primero[1][3] * .12]
    h1, s1, v1 = tono(primero[1])
    h2, s2, v2 = tono(lejos[0][1]) if lejos else ((h1 + .5) % 1, s1, v1)
    acento, tinta = hexa(h1, s1, v1)
    otro, tinta_otro = hexa(h2, s2, v2)
    return {"acento": acento, "tinta": tinta, "otro": otro, "tintaOtro": tinta_otro}


def tonos_afiches():
    datos = leer_json("data/tocatas.json")
    actual = leer_json("data/espejo.json")
    tonos = {}
    for t in datos.get("tocatas", []):
        afiche = t.get("medio") or t.get("afiche")
        if afiche and (RAIZ / afiche).is_file() and t.get("afiche"):
            try:
                tonos[t["afiche"]] = tonos_de_afiche(RAIZ / afiche)
            except Exception as error:
                print(f"imágenes: sin tonos para {afiche} ({error})")
    if escribir_json("data/espejo.json", {**actual, "afiches": dict(sorted(tonos.items()))}):
        print(f"imágenes: tonos de {len(tonos)} afiches")


def espejo():
    radio = leer_json("data/radio.json")
    anterior = leer_json("data/espejo.json").get("imagenes", {})
    carpeta = RAIZ / "assets/espejo"
    carpeta.mkdir(parents=True, exist_ok=True)
    pedidos = {}  # clave en el sitio → lista de URLs a probar
    for tema in radio.get("rotacion", []):
        portada = tema.get("portada") or ""
        if portada.startswith("http"):
            pedidos[portada] = [portada]
        vid = id_youtube(tema.get("youtube"))
        if vid:
            pedidos["yt:" + vid] = [f"https://i.ytimg.com/vi/{vid}/{t}.jpg" for t in ("hq720", "hqdefault", "mqdefault")]
    for lista in ("videos", "xm"):
        for video in radio.get(lista, []):
            vid = id_youtube(video.get("url"))
            if vid:
                pedidos["yt:" + vid] = [f"https://i.ytimg.com/vi/{vid}/{t}.jpg" for t in ("hqdefault", "mqdefault")]
    # Portadas de la discografía de cada artista (la URL se resuelve solo si falta la copia).
    discos = {}
    for artista in leer_json("data/artistas.json").get("artistas", []):
        for disco in artista.get("discografia") or []:
            url = (disco or {}).get("url") or ""
            if url.startswith("http"):
                discos["disco:" + url] = url
    # Discos de En rotación (9.6): la portada sale del primer enlace que tengan (Spotify, YouTube o Bandcamp)
    for semana in radio.get("semanas", []):
        for disco in semana.get("discos") or []:
            url = next((disco.get(c) for c in ("spotify", "youtube", "bandcamp") if (disco.get(c) or "").startswith("http")), "")
            if url:
                discos["disco:" + url] = url
    imagenes = {}
    for clave, url in discos.items():
        destino = carpeta / (hashlib.sha1(clave.encode()).hexdigest()[:16] + ".webp")
        pedidos[clave] = [] if destino.is_file() else (lambda u=url: portadas_de_disco(u))
    for clave, urls in pedidos.items():
        if callable(urls):
            urls = urls()
        nombre = hashlib.sha1(clave.encode()).hexdigest()[:16] + ".webp"
        destino = carpeta / nombre
        if not destino.is_file():
            for url in urls:
                try:
                    imagen = Image.open(io.BytesIO(descargar(url))).convert("RGB")
                except Exception as error:  # sin red, enlace roto o imagen que no existe: se prueba la siguiente
                    print(f"espejo: no se pudo copiar {url} ({error})")
                    continue
                if imagen.width > 720:
                    imagen = imagen.resize((720, round(imagen.height * 720 / imagen.width)), Image.LANCZOS)
                imagen.save(destino, "WEBP", quality=78, method=6)
                break
        if destino.is_file():
            imagenes[clave] = destino.relative_to(RAIZ).as_posix()
    usados = set(imagenes.values())
    for archivo in carpeta.glob("*.webp"):
        if archivo.relative_to(RAIZ).as_posix() not in usados:
            archivo.unlink()
    colores = {}
    for clave, ruta in imagenes.items():
        if clave.startswith("disco:"):
            try:
                colores[clave] = color_complementario(RAIZ / ruta)
            except Exception as error:
                print(f"espejo: sin color para {clave} ({error})")
    afiches = leer_json("data/espejo.json").get("afiches", {})
    if escribir_json("data/espejo.json", {"imagenes": dict(sorted(imagenes.items())), "colores": dict(sorted(colores.items())), "afiches": afiches}) or imagenes != anterior:
        print(f"espejo: {len(imagenes)} imágenes copiadas en assets/espejo/")


def leaflet():
    destino = RAIZ / "vendor/leaflet/leaflet.js"
    if destino.is_file():
        return
    try:
        destino.write_bytes(descargar(LEAFLET))
        print("leaflet: copia local en vendor/leaflet/leaflet.js")
    except Exception as error:
        print(f"leaflet: no se pudo descargar ({error}); el mapa la pide a cdnjs mientras tanto")


def miniaturas_planilla():
    carpeta = RAIZ / "assets/afiches/planilla"
    carpeta.mkdir(parents=True, exist_ok=True)
    creadas = 0
    for t in leer_json("data/tocatas.json").get("tocatas", []):
        origen = RAIZ / (t.get("mini") or t.get("afiche") or "")
        if not t.get("id") or not origen.is_file():
            continue
        destino = carpeta / f"{t['id']}.jpg"
        if destino.is_file() and destino.stat().st_mtime >= origen.stat().st_mtime:
            continue
        imagen = Image.open(origen).convert("RGBA")
        fondo = Image.new("RGB", imagen.size, (255, 255, 255))
        fondo.paste(imagen, mask=imagen.getchannel("A"))
        fondo.thumbnail((120, 170), Image.LANCZOS)
        fondo.save(destino, "JPEG", quality=72, optimize=True)
        creadas += 1
    if creadas:
        print(f"imágenes: {creadas} miniaturas para la planilla")


def generar(con_red=True):
    afiches_livianos()
    miniaturas_planilla()
    if con_red:
        espejo()
        leaflet()
    tonos_afiches()


if __name__ == "__main__":
    generar()
