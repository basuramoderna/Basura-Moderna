"""66.6 EN VIVO (13.2): las canciones están en data/radio.json («enVivo.temas»). El sitio calcula con su duración qué
suena ahora y en qué segundo, igual para todos, sin servidor.

18.6: la lista (con la duración de cada canción) sale de la pestaña «Radio» de la planilla
(herramientas/importar_radio.py); la lista de YouTube ya no se lee. Este paso, con red (en la construcción diaria),
18.7: si la pestaña está publicada en la web («enVivo.planilla», el link CSV de Archivo → Compartir → Publicar en
la web), la construcción diaria la lee sola y no hace falta importarla a mano. Después pregunta a YouTube por su vía
oficial (oEmbed) qué videos no dejan verse fuera de su página y los marca con
«bloqueado»: el sitio se los salta. Si YouTube no responde, no se marca nada.

    python3 herramientas/en_vivo.py
"""
import csv
import io
import urllib.error
import urllib.request

from comun import escribir_json, leer_json
from importar_radio import temas as temas_de_planilla

RUTA = "data/radio.json"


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


def leer_planilla(url, conocidos):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20) as r:
        return temas_de_planilla(csv.DictReader(io.StringIO(r.read().decode("utf-8"))), conocidos)


def generar(con_red=True):
    datos = leer_json(RUTA)
    vivo = datos.get("enVivo") or {}
    if not con_red:
        return
    cambio = False
    if vivo.get("planilla"):
        try:
            nuevos = leer_planilla(vivo["planilla"], {t["id"]: t for t in vivo.get("temas", [])})
        except Exception as e:
            nuevos = None
            print("en_vivo: no se pudo leer la pestaña «Radio»:", e)
        if nuevos and nuevos != vivo.get("temas"):  # vacía o sin respuesta: se queda la lista que había
            vivo["temas"], cambio = nuevos, True
    temas = vivo.get("temas", [])
    if not temas:
        return
    for t in temas:
        bloqueado = not se_puede_insertar(t["id"])
        if bloqueado != bool(t.get("bloqueado")):
            cambio = True
            if bloqueado:
                t["bloqueado"] = True
            else:
                t.pop("bloqueado", None)
    if cambio:
        escribir_json(RUTA, datos)
    print(f"en_vivo: {len(temas)} canciones, {sum(bool(t.get('bloqueado')) for t in temas)} bloqueadas fuera de YouTube")


if __name__ == "__main__":
    generar()
