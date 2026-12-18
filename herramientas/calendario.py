"""cartelera.ics: todas las próximas fechas, para suscribirse desde Google Calendar, Apple u Outlook.

Al suscribirse (no importar), el calendario de cada persona vuelve a leer el archivo solo,
así que las fechas nuevas aparecen sin hacer nada. La hora es la de Chile continental.
Si cambias el formato aquí, revisa también descargarCalendario() en js/comun.js.
"""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from comun import RAIZ, SITIO, leer_json


def texto(valor):
    return str(valor or "").replace("\\", "\\\\").replace("\n", "\\n").replace(",", "\\,").replace(";", "\\;")


def fecha_hora(fecha, hora, horas_extra=0):
    anio, mes, dia = map(int, fecha.split("-"))
    h, m = (hora or "20:00").split(":")[:2]
    # Fechas imposibles (31 de febrero, 29:00) se corren al día que corresponde, igual que en el navegador.
    momento = datetime(anio, mes, 1) + timedelta(days=dia - 1, hours=int(h) + horas_extra, minutes=int(m or 0))
    return momento.strftime("%Y%m%dT%H%M%S")


def plegar(linea):
    """Las líneas de un .ics no deben pasar de 75 bytes: el resto sigue en la línea siguiente, con un espacio."""
    partes, actual = [], ""
    for c in linea:
        if len((actual + c).encode("utf-8")) > 74:
            partes.append(actual)
            actual = " "
        actual += c
    return "\r\n".join(partes + [actual])


def generar():
    hoy = datetime.now(ZoneInfo("America/Santiago")).date().isoformat()
    lineas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Basura Moderna//Cartelera//ES", "CALSCALE:GREGORIAN",
              "METHOD:PUBLISH", "X-WR-CALNAME:Basura Moderna", "X-WR-TIMEZONE:America/Santiago",
              "X-WR-CALDESC:Próximas tocatas de Basura Moderna", "REFRESH-INTERVAL;VALUE=DURATION:PT12H"]
    cuenta = 0
    codigos = leer_json("data/codigos.json") if (RAIZ / "data/codigos.json").is_file() else {}
    rutas = {i: d["ruta"] for i, d in (codigos.get("tocatas") or {}).items() if d.get("ruta")}
    for t in leer_json("data/tocatas.json").get("tocatas", []):
        if t.get("simulada") or t.get("visibleCartelera") is False or not t.get("id"):
            continue
        paradas = [t, *[{**t, "hora": "", "direccion": "", "entrada": "", **p} for p in t.get("otrasFechas") or []
                        if p and p.get("fecha") and p.get("visibleCartelera") is not False]]
        for n, ev in enumerate(paradas):
            if ev["fecha"] < hoy:
                continue
            lugar = ", ".join(p for p in [ev.get("sala"), ev.get("direccion"), ev.get("ciudad")] if p)
            detalle = "\n".join(p for p in [
                ev.get("bandas") and "Cartel: " + ", ".join(ev["bandas"]),
                ev.get("entrada") and "Entradas: " + ev["entrada"],
                "Ficha: " + SITIO + rutas.get(t["id"], "tocata?id=" + t["id"])] if p)
            lineas += ["BEGIN:VEVENT", f"UID:{t['id']}{'-' + str(n) if n else ''}@basuramoderna",
                       "DTSTAMP:" + ev["fecha"].replace("-", "") + "T000000Z",
                       "DTSTART;TZID=America/Santiago:" + fecha_hora(ev["fecha"], ev.get("hora")),
                       "DTEND;TZID=America/Santiago:" + fecha_hora(ev["fecha"], ev.get("hora"), 4),
                       "SUMMARY:" + texto(ev["titulo"])]
            if lugar:
                lineas.append("LOCATION:" + texto(lugar))
            lineas += ["DESCRIPTION:" + texto(detalle), "URL:" + SITIO + rutas.get(t["id"], "tocata?id=" + t["id"]), "END:VEVENT"]
            cuenta += 1
    lineas.append("END:VCALENDAR")
    contenido = "\r\n".join(plegar(l) for l in lineas) + "\r\n"
    archivo = RAIZ / "cartelera.ics"
    if not archivo.is_file() or archivo.read_bytes() != contenido.encode("utf-8"):
        archivo.write_bytes(contenido.encode("utf-8"))
    print(f"calendario: {cuenta} fechas en cartelera.ics")


if __name__ == "__main__":
    generar()
