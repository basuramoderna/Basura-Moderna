"""Pasa la pestaña «DJ» de la planilla de Google a data/radio.json («codec»): todo lo que dicen DJ TOLOZA
y el hombre del diálogo secreto en La cabina (14.1: antes eran diez pestañas «DJ · …»).

La pestaña va en bloques. Cada bloque empieza con una fila cuya columna A dice «## …» y cuya columna B
dice «campo: X» (X es la clave en «codec»); debajo, una frase por fila en la columna A. En el bloque
«correo», A es la carta del oyente y B la respuesta del DJ. Las filas vacías se saltan, así que cada
bloque puede tener filas libres para seguir escribiendo. Un bloque sin «campo» (lo retirado) no se usa.

    python3 herramientas/importar_dj.py DJ.csv

Solo cambia los campos que trae la pestaña; lo demás de «codec» queda como estaba.
"""
import csv
import sys

from comun import escribir_json, leer_json


def bloques(filas):
    """{campo: [frases]} en el orden de la pestaña; en «correo», cada frase es {carta, respuesta}."""
    campos, campo = {}, None
    for fila in filas:
        a, b = ((fila + ["", ""])[0] or "").strip(), ((fila + ["", ""])[1] or "").strip()
        if a.startswith("## "):
            campo = b.split(":", 1)[1].strip() if b.lower().startswith("campo:") else None
            if campo:
                campos.setdefault(campo, [])
            continue
        if campo and a:
            campos[campo].append({"carta": a, "respuesta": b} if campo == "correo" else a)
    return campos


def main():
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as archivo:
        nuevos = bloques(list(csv.reader(archivo)))
    radio = leer_json("data/radio.json")
    codec = radio["codec"]
    for campo, frases in nuevos.items():
        if not frases:
            continue
        # los campos de una sola frase (la aparición y el «sin señal» del diálogo secreto) siguen siendo texto
        codec[campo] = frases[0] if isinstance(codec.get(campo), str) else frases
    escribir_json("data/radio.json", radio)
    print("dj:", ", ".join(f"{c} ({len(f)})" for c, f in nuevos.items() if f))


if __name__ == "__main__":
    main()
