"""Partes compartidas de las páginas y versión del sitio.

Cada HTML marca con comentarios dónde van las partes que se repiten en todas las páginas:

    <!-- comun:cabeza -->          … <!-- /comun -->   ícono, precarga de letra, script previo y CSS
    <!-- comun:cabecera -->        … <!-- /comun -->   saltar al contenido y barra de sistema (negra)
    <!-- comun:menu tocatas -->    … <!-- /comun -->   menú rojo (con la página actual marcada). Desde la 11.4 va
                                                        bajo el banner, donde antes iba la marquesina
    <!-- comun:scripts archivo mapa --> … <!-- /comun -->   scripts: los de la página van entre los comunes
    <!-- comun:pie -->             … <!-- /comun -->   pie con los botones 88×31

Este script reemplaza lo que hay entre cada marca por la plantilla de herramientas/plantillas/,
y pone la versión de data/sitio.json («version») en todos los ?v= (HTML, css/sitio.css y los cursores) para
que los navegadores no se queden con archivos viejos. Para cambiar el menú o el pie, edita la
plantilla y corre:  python3 herramientas/construir.py --sin-red
"""
import re

from comun import RAIZ, leer_json

PLANTILLAS = RAIZ / "herramientas/plantillas"
PAGINAS = ["index.html", "tocatas/index.html", "artistas/index.html", "tocata.html", "artista.html", "editorial.html", "radio.html", "ticketera.html", "privacidad.html", "feedback.html", "registro.html", "404.html", "The_Bolsing_Of_Noisac.html", "no_me_olvides.html", "portero.html"]
SECCIONES = ["inicio", "tocatas", "artistas", "editorial", "radio", "ticketera"]
SCRIPTS_ANTES = ["textos", "datos", "comun"]  # 14.1: js/textos.js lo escribe importar_textos.py desde la planilla
SCRIPTS_DESPUES = ["y2k", "ps2", "webcore", "ventanitas", "poligonos", "logros", "juegos"]
MARCA = re.compile(r"(?P<sangria>[ \t]*)<!-- comun:(?P<nombre>\w+)(?P<args>[^>]*?) -->\n.*?(?P=sangria)<!-- /comun -->", re.S)


def plantilla(nombre, **valores):
    texto = (PLANTILLAS / f"{nombre}.html").read_text(encoding="utf-8")
    for clave, valor in valores.items():  # no se usa str.format: las plantillas traen llaves de JavaScript
        texto = texto.replace("{" + clave + "}", valor)
    return texto


def bloque(nombre, args, version):
    if nombre == "cabeza":
        return plantilla("cabeza", version=version)
    if nombre == "cabecera":
        return plantilla("cabecera")
    if nombre == "menu":
        actual = args[0] if args else ""
        return plantilla("menu", **{f"actual_{s}": ' aria-current="page"' if s == actual else "" for s in SECCIONES})
    if nombre == "pie":
        return plantilla("pie")
    if nombre == "scripts":
        return "\n".join(f'<script src="js/{s}.js?v={version}" defer></script>' for s in [*SCRIPTS_ANTES, *args, *SCRIPTS_DESPUES]) + "\n"
    raise ValueError(f"Marca desconocida: comun:{nombre}")


def sangrar(texto, sangria):
    return "".join(sangria + linea if linea.strip() else linea for linea in texto.splitlines(True))


def generar():
    version = leer_json("data/sitio.json").get("version", "0")
    cambiadas = []
    for nombre in PAGINAS:
        archivo = RAIZ / nombre
        antes = archivo.read_text(encoding="utf-8")

        def poner(m):
            contenido = bloque(m["nombre"], m["args"].split(), version)
            return f'{m["sangria"]}<!-- comun:{m["nombre"]}{m["args"]} -->\n{sangrar(contenido, m["sangria"])}{m["sangria"]}<!-- /comun -->'

        despues = MARCA.sub(poner, antes)
        despues = re.sub(r'(<html[^>]*data-version=")[^"]*"', rf'\g<1>{version}"', despues)
        despues = re.sub(r'(\.(?:css|js)\?v=)[\w.-]+', rf'\g<1>{version}', despues)
        if despues != antes:
            archivo.write_text(despues, encoding="utf-8")
            cambiadas.append(nombre)
    for hoja in ["css/sitio.css", "css/mapa-vendor.css"]:
        archivo = RAIZ / hoja
        antes = archivo.read_text(encoding="utf-8")
        despues = re.sub(r'(\.css\?v=)[\w.-]+', rf'\g<1>{version}', antes)
        if despues != antes:
            archivo.write_text(despues, encoding="utf-8")
            cambiadas.append(hoja)
    # Los cursores también llevan ?v=: si no, el navegador sigue mostrando la imagen vieja un rato
    hoja = RAIZ / "css" / "componentes" / "cursores.css"
    if hoja.exists():
        antes = hoja.read_text(encoding="utf-8")
        despues = re.sub(r'(\.png)(\?v=[\w.-]+)?"', rf'\g<1>?v={version}"', antes)
        if despues != antes:
            hoja.write_text(despues, encoding="utf-8")
            cambiadas.append("css/componentes/cursores.css")
    print(f"páginas: versión {version}" + (f", actualizadas: {', '.join(cambiadas)}" if cambiadas else ", sin cambios"))


if __name__ == "__main__":
    generar()
