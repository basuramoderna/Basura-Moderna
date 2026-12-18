"""Códigos fijos del archivo (10.3): BMT#001… para las tocatas y BMA#001… para los artistas.

Cada tocata recibe un número por orden de fecha (001 = la más antigua) y cada artista, por orden de
primera aparición en el archivo (en un cartel, como afichista o como fotógrafx; quien todavía no
aparece en ninguna tocata va al final, por nombre). El número queda fijo para siempre: lo que se
agregue después, aunque sea más antiguo, recibe el número siguiente. Así ningún enlace cambia.

Los números viven en data/codigos.json (lo escribe este paso; no se edita a mano). Ahí también va la
dirección de cada ficha, que sale del código y del nombre actual:
    basuramoderna.cl/tocatas/BMT001/festival_no_somos_indies
    basuramoderna.cl/artistas/BMA001/floresalegria   (desde la 10.4, dentro de artistas/)
Si cambia el título o el nombre cambia la última parte; el código no. La 404 reconoce el código
aunque el resto de la dirección esté mal o vieja.

Laucha (BML) y Warén (BMW) quedan para más adelante.
"""
import json
import re
import unicodedata

from artistas import clave, indice
from comun import leer_json, nfc, RAIZ

ARCHIVO = "data/codigos.json"


def nombre_en_direccion(texto):
    """«UdeC vs. Wanderers en Vienés» → «udec_vs_wanderers_en_vienes»."""
    texto = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode().lower()
    texto = texto.replace("&", " y ")
    return re.sub(r"[^a-z0-9]+", "_", texto).strip("_") or "ficha"


def _numerar(guardados, orden):
    """guardados: {id: número}; orden: ids en el orden en que deberían numerarse. Agrega los nuevos al final."""
    numeros = {i: n for i, n in guardados.items() if isinstance(n, int)}
    siguiente = max(numeros.values(), default=0) + 1
    for i in orden:
        if i not in numeros:
            numeros[i] = siguiente
            siguiente += 1
    return numeros


def generar():
    previo = leer_json(ARCHIVO) if (RAIZ / ARCHIVO).is_file() else {}
    todas = leer_json("data/tocatas.json").get("tocatas", [])
    tocatas = [t for t in todas if t.get("id") and t.get("titulo") and not t.get("simulada")]
    posicion = {t["id"]: i for i, t in enumerate(todas)}
    por_fecha = sorted(tocatas, key=lambda t: (t.get("fecha", ""), posicion[t["id"]]))

    def numero(d):
        return d[0] if isinstance(d, list) else d.get("numero")

    num_t = _numerar({i: numero(d) for i, d in (previo.get("tocatas") or {}).items()},
                     [t["id"] for t in por_fecha])

    lista = indice(tocatas, leer_json("data/artistas.json").get("artistas", []))
    # Primera aparición: se recorren las tocatas de la más antigua a la más nueva y, dentro de cada una,
    # el cartel en orden, después afichistas y fotógrafxs.
    primera = {}
    ids_por_tocata = {}
    for a in lista:
        for campo in ("tocatas", "afiches", "fotos"):
            for t in a[campo]:
                ids_por_tocata.setdefault(t["id"], []).append(a)
    orden_cartel = {}
    for t in por_fecha:
        nombres = [*(t.get("bandas") or []), *re.split(r"\s*,\s*|\s+y\s+", t.get("afichista") or ""),
                   *[f.get("autor") for f in t.get("fotos") or [] if f]]
        orden_cartel[t["id"]] = [n for n in nombres if n]
    for n_t, t in enumerate(por_fecha):
        presentes = ids_por_tocata.get(t["id"], [])
        claves = [clave(n) for n in orden_cartel[t["id"]]]

        def lugar(a):
            for k in [clave(a["nombre"]), *map(clave, a.get("alias") or [])]:
                if k in claves:
                    return claves.index(k)
            return len(claves)
        for a in sorted(presentes, key=lugar):
            primera.setdefault(a["id"], (n_t, lugar(a)))
    sin_tocatas = sorted((a for a in lista if a["id"] not in primera), key=lambda a: nombre_en_direccion(a["nombre"]))
    orden_a = [i for i, _ in sorted(primera.items(), key=lambda kv: kv[1])] + [a["id"] for a in sin_tocatas]
    num_a = _numerar({i: numero(d) for i, d in (previo.get("artistas") or {}).items()}, orden_a)

    vigentes_t = {t["id"]: t for t in tocatas}
    vigentes_a = {a["id"]: a for a in lista}
    datos = {
        "nota": "Lo escribe herramientas/codigos.py. No se edita a mano: los números quedan fijos aunque se borre o renombre algo.",
        "tocatas": {},
        "artistas": {},
    }
    for i, n in sorted(num_t.items(), key=lambda kv: kv[1]):
        entrada = {"numero": n, "codigo": f"BMT{n:03d}"}
        if i in vigentes_t:
            entrada["ruta"] = f"tocatas/BMT{n:03d}/{nombre_en_direccion(vigentes_t[i]['titulo'])}"
        datos["tocatas"][i] = entrada
    for i, n in sorted(num_a.items(), key=lambda kv: kv[1]):
        entrada = {"numero": n, "codigo": f"BMA{n:03d}"}
        if i in vigentes_a:
            entrada["ruta"] = f"artistas/BMA{n:03d}/{nombre_en_direccion(vigentes_a[i]['nombre'])}"
        datos["artistas"][i] = entrada
    # Compacto (10.4): se lee en cada página, así que va sin espacios y sin lo que se puede deducir:
    # {"tocatas": {"<id>": [numero, "ruta"]}, "artistas": {...}}. El código es BMT/BMA + número con tres cifras.
    compacto = {tipo: {i: [d["numero"], d.get("ruta", "")] for i, d in datos[tipo].items()} for tipo in ("tocatas", "artistas")}
    texto = json.dumps(nfc(compacto), ensure_ascii=False, separators=(",", ":")) + "\n"
    destino = RAIZ / ARCHIVO
    if not destino.is_file() or destino.read_text(encoding="utf-8") != texto:
        destino.write_text(texto, encoding="utf-8")
    print(f"codigos: {len(num_t)} tocatas (BMT), {len(num_a)} artistas (BMA)")
    return datos


if __name__ == "__main__":
    generar()
