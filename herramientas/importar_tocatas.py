"""Pasa dos columnas de la pestaña «Tocatas» de la planilla a data/tocatas.json (18.12).

Solo lee «ID (no tocar)», «Aforo» y «Texto del afiche»; el resto de la tocata se edita en el panel.
- Aforo: cuántas personas caben. La venta propia no vende más que eso (sin dato, el de data/sitio.json).
- Texto del afiche: lo que lee un lector de pantalla en vez del afiche (y lo que ve Google).
Una celda vacía deja lo que ya estaba. Un ID que no está en data/tocatas.json se avisa y se salta.

    python3 herramientas/importar_tocatas.py Tocatas.csv
"""
import csv
import sys
from comun import escribir_json, leer_json


def aplicar(tocatas, filas):
    """Pone aforo y alt en las tocatas, por ID. Devuelve (cambios, ids desconocidos)."""
    por_id = {t.get("id"): t for t in tocatas}
    cambios, desconocidos = 0, []
    for fila in filas:
        i = (fila.get("ID (no tocar)") or "").strip()
        if not i:
            continue
        t = por_id.get(i)
        if t is None:
            desconocidos.append(i)
            continue
        alt = " ".join((fila.get("Texto del afiche") or "").split())
        aforo = (fila.get("Aforo") or "").strip().replace(".", "")
        if alt and t.get("alt") != alt:
            t["alt"] = alt
            cambios += 1
        if aforo:
            if not aforo.isdigit() or int(aforo) < 1:
                raise ValueError(f"Aforo «{aforo}» de {i}: tiene que ser un número entero mayor que 0")
            if t.get("aforo") != int(aforo):
                t["aforo"] = int(aforo)
                cambios += 1
    return cambios, desconocidos


def sin_aforo(tocatas):
    """Las tocatas con venta propia sin aforo propio: la construcción no sigue (18.12, punto 26 del estudio)."""
    return [t.get("id") for t in tocatas if t.get("ventaPropia") and not (isinstance(t.get("aforo"), int) and t["aforo"] > 0)]


def main():
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    datos = leer_json("data/tocatas.json")
    cambios, desconocidos = aplicar(datos.get("tocatas", []), filas)
    for i in desconocidos:
        print(f"tocatas: «{i}» no está en data/tocatas.json, se salta")
    escribir_json("data/tocatas.json", datos)
    print(f"tocatas: {cambios} cambios (aforo y texto del afiche)")


if __name__ == "__main__":
    main()
