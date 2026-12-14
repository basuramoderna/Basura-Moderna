"""Imágenes livianas y copias locales.

1. Afiches: si una tocata tiene afiche pero le falta la miniatura (360 px) o la versión mediana
   (1040 px), las crea en WEBP junto al original y las anota en data/tocatas.json. Así el panel
   queda a prueba de olvidos: basta con subir el afiche.
2. Espejo: copia a assets/espejo/ las portadas externas de «En rotación» (Spotify) y las imágenes
   de los videos de YouTube, y anota el reemplazo en data/espejo.json. El sitio usa la copia local,
   así quien visita no le entrega su IP a esos servicios solo por abrir la página.
3. Leaflet: deja una copia de leaflet.js en vendor/leaflet/ (el CSS y las imágenes ya están ahí).
"""
import hashlib
import io
import urllib.request

from PIL import Image

from comun import RAIZ, escribir_json, leer_json

TAMANOS = {"mini": 360, "medio": 1040}
LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"


def reducir(origen, ancho, destino):
    imagen = Image.open(origen)
    imagen = imagen.convert("RGBA" if imagen.mode in ("RGBA", "LA", "P") else "RGB")
    if imagen.width > ancho:
        imagen = imagen.resize((ancho, round(imagen.height * ancho / imagen.width)), Image.LANCZOS)
    imagen.save(destino, "WEBP", quality=80, method=6)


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
                reducir(origen, ancho, destino)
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
    imagenes = {}
    for clave, urls in pedidos.items():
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
    if escribir_json("data/espejo.json", {"imagenes": dict(sorted(imagenes.items()))}) or imagenes != anterior:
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


def generar(con_red=True):
    afiches_livianos()
    if con_red:
        espejo()
        leaflet()


if __name__ == "__main__":
    generar()
