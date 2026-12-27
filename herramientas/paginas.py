"""Partes compartidas de las páginas y versión del sitio.

Cada HTML marca con comentarios dónde van las partes que se repiten en todas las páginas:

    <!-- comun:cabeza -->          … <!-- /comun -->   ícono, precarga de letra, script previo y CSS
    <!-- comun:cabecera -->        … <!-- /comun -->   saltar al contenido y barra de sistema (negra)
    <!-- comun:menu tocatas -->    … <!-- /comun -->   menú rojo (con la página actual marcada). Desde la 11.4 va
                                                        bajo el banner, donde antes iba la marquesina
    <!-- comun:scripts archivo mapa --> … <!-- /comun -->   scripts: los de la página van entre los comunes
    <!-- comun:pie -->             … <!-- /comun -->   pie con los botones 88×31

Este script reemplaza lo que hay entre cada marca por la plantilla de herramientas/plantillas/,
y pone la versión de data/sitio.json («version») en los ?v= de css/sitio.css y los cursores. Desde la 17.3, los
?v= de los .js y del CSS de las páginas son la huella de cada archivo (los primeros 10 caracteres de su SHA-1):
cambian solo si el archivo cambia, nunca se olvida subirlos, y el guardián de caché (sw.js) puede usarlos sin
volver a preguntar. Para cambiar el menú o el pie, edita la
plantilla y corre:  python3 herramientas/construir.py --sin-red
"""
import hashlib
import re

from comun import RAIZ, leer_json

PLANTILLAS = RAIZ / "herramientas/plantillas"
PAGINAS = ["index.html", "tocatas/index.html", "artistas/index.html", "tocata.html", "artista.html", "editorial.html", "radio.html", "ticketera.html", "privacidad.html", "feedback.html", "registro.html", "404.html", "noisaac.html", "basuraware.html", "no_me_olvides.html", "el_profesional.html", "portero.html", "senal.html"]
SECCIONES = ["inicio", "tocatas", "artistas", "editorial", "radio", "ticketera"]
SCRIPTS_ANTES = ["textos", "datos", "comun"]  # 14.1: js/textos.js lo escribe importar_textos.py desde la planilla
SCRIPTS_DESPUES = ["y2k", "ps2", "webcore", "ventanitas", "poligonos", "logros", "juegos"]
MARCA = re.compile(r"(?P<sangria>[ \t]*)<!-- comun:(?P<nombre>\w+)(?P<args>[^>]*?) -->\n.*?(?P=sangria)<!-- /comun -->", re.S)


def plantilla(nombre, **valores):
    texto = (PLANTILLAS / f"{nombre}.html").read_text(encoding="utf-8")
    for clave, valor in valores.items():  # no se usa str.format: las plantillas traen llaves de JavaScript
        texto = texto.replace("{" + clave + "}", valor)
    return texto


def huella(ruta, respaldo):
    """Huella del contenido de un archivo del sitio (ruta desde la raíz); si no existe, el respaldo."""
    archivo = RAIZ / ruta
    return hashlib.sha1(archivo.read_bytes()).hexdigest()[:10] if archivo.is_file() else respaldo


def bloque(nombre, args, version):
    if nombre == "cabeza":
        return plantilla("cabeza", version=huella("css/todo.css", version))
    if nombre == "cabecera":
        return plantilla("cabecera")
    if nombre == "menu":
        actual = args[0] if args else ""
        return plantilla("menu", **{f"actual_{s}": ' aria-current="page"' if s == actual else "" for s in SECCIONES})
    if nombre == "pie":
        return plantilla("pie")
    if nombre == "scripts":
        return "\n".join(f'<script src="js/{s}.js?v={huella(f"js/{s}.js", version)}" defer></script>' for s in [*SCRIPTS_ANTES, *args, *SCRIPTS_DESPUES]) + "\n"
    raise ValueError(f"Marca desconocida: comun:{nombre}")


def sangrar(texto, sangria):
    return "".join(sangria + linea if linea.strip() else linea for linea in texto.splitlines(True))


def juntar_css():
    """14.2: css/todo.css es css/sitio.css con sus @import ya pegados, en el mismo orden: el navegador baja una
    hoja en vez de 36. Las fuentes siguen siendo los archivos sueltos (se edita en ellos, nunca en todo.css).
    Las rutas «../../» de las hojas de las subcarpetas pasan a «../», para seguir apuntando a lo mismo."""
    hoja = (RAIZ / "css/sitio.css").read_text(encoding="utf-8")
    partes = []
    for ruta in re.findall(r'@import url\("([^"?]+)(?:\?[^"]*)?"\);', hoja):
        archivo = RAIZ / "css" / ruta
        texto = archivo.read_text(encoding="utf-8")
        if archivo.parent != RAIZ / "css":
            texto = re.sub(r'url\((["\']?)\.\./\.\./', r'url(\1../', texto)
        partes.append(texto)
    # sin los comentarios (se leen en las fuentes) ni las líneas vacías: un 15 % menos que bajar
    cuerpo = re.sub(r"\n\s*\n+", "\n", re.sub(r"/\*.*?\*/", "", "\n".join(partes), flags=re.S))
    cuerpo = re.sub(r"^[ \t]+", "", cuerpo, flags=re.M)  # 17.3: ni la sangría (en CSS no significa nada): 13 % menos que leer
    destino = RAIZ / "css/todo.css"
    capas = re.search(r"@layer [^;{]+;", hoja).group(0)  # el orden de las capas, como en css/sitio.css
    nuevo = "/* Lo arma herramientas/paginas.py desde css/sitio.css y sus partes: no editar a mano. */\n" + capas + "\n" + cuerpo
    if not destino.exists() or destino.read_text(encoding="utf-8") != nuevo:
        destino.write_text(nuevo, encoding="utf-8")
        return True
    return False


def generar():
    version = leer_json("data/sitio.json").get("version", "0")
    cambiadas = []
    if juntar_css():  # primero: la huella de css/todo.css tiene que ser la del archivo ya armado
        cambiadas.append("css/todo.css")
    for nombre in PAGINAS:
        archivo = RAIZ / nombre
        antes = archivo.read_text(encoding="utf-8")

        def poner(m):
            contenido = bloque(m["nombre"], m["args"].split(), version)
            return f'{m["sangria"]}<!-- comun:{m["nombre"]}{m["args"]} -->\n{sangrar(contenido, m["sangria"])}{m["sangria"]}<!-- /comun -->'

        despues = MARCA.sub(poner, antes)
        despues = re.sub(r'(<html[^>]*data-version=")[^"]*"', rf'\g<1>{version}"', despues)
        despues = re.sub(r'((?:src|href)=")([^"?#:]+\.(?:css|js))\?v=[\w.-]+"', lambda m: f'{m[1]}{m[2]}?v={huella(m[2], version)}"', despues)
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
