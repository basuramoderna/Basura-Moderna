"""66.6 EN VIVO (13.2): lee la lista de YouTube de data/radio.json («enVivo.lista») y anota cada tema
con su duración en «enVivo.temas» (salta los que YouTube no deja reproducir fuera de su página). El sitio calcula con eso qué suena ahora y en qué segundo, igual
para todos, sin servidor. Si YouTube no responde, se queda la lista que ya estaba.

    python3 herramientas/en_vivo.py
"""
import json
import re
import urllib.error
import urllib.request

from comun import escribir_json, leer_json

RUTA = "data/radio.json"


def temas_de(html):
    """Los videos de la página de una lista: [{"id", "titulo", "segundos"}]."""
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    if not m:
        return []

    def buscar(o):
        if isinstance(o, dict):
            if "playlistVideoRenderer" in o:
                yield o["playlistVideoRenderer"]
            for v in o.values():
                yield from buscar(v)
        elif isinstance(o, list):
            for v in o:
                yield from buscar(v)

    temas = []
    for v in buscar(json.loads(m.group(1))):
        segundos = int(v.get("lengthSeconds") or 0)
        if v.get("videoId") and segundos > 0:  # los privados o borrados vienen sin duración
            temas.append({"id": v["videoId"], "titulo": "".join(r["text"] for r in v["title"]["runs"]), "segundos": segundos})
    return temas


def se_puede_insertar(video):
    """YouTube responde 401/403/404 en oEmbed si el video no deja verse fuera de YouTube."""
    url = "https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + video
    try:
        urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=10).close()
        return True
    except urllib.error.HTTPError as e:
        return e.code not in (401, 403, 404)
    except Exception:
        return True  # sin respuesta no se sabe: mejor no sacarlo


def generar(con_red=True):
    datos = leer_json(RUTA)
    vivo = datos.get("enVivo") or {}
    lista = (vivo.get("lista") or "").strip()
    if not con_red or not lista:
        return
    # shortcut: la página trae los primeros 100 videos; con listas más largas, sumar la continuación.
    pedido = urllib.request.Request("https://www.youtube.com/playlist?list=" + lista,
                                    headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "es-CL"})
    try:
        with urllib.request.urlopen(pedido, timeout=20) as r:
            temas = [t for t in temas_de(r.read().decode("utf-8")) if se_puede_insertar(t["id"])]
    except Exception as e:
        print("en_vivo: no se pudo leer la lista:", e)
        return
    if temas and temas != vivo.get("temas"):
        vivo["temas"] = temas
        datos["enVivo"] = vivo
        escribir_json(RUTA, datos)
        print(f"en_vivo: {len(temas)} temas, {sum(t['segundos'] for t in temas) // 60} min")


if __name__ == "__main__":
    generar()
