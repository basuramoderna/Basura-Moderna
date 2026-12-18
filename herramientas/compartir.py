"""Una página por ficha, con su dirección propia (10.3):
    tocatas/BMT001/festival_no_somos_indies.html   →  basuramoderna.cl/tocatas/BMT001/festival_no_somos_indies
    BMA001/floresalegria.html                      →  basuramoderna.cl/BMA001/floresalegria
Son copias de tocata.html y artista.html con su propio título, descripción e imagen (WhatsApp,
Instagram y compañía no ejecutan JavaScript: leen las etiquetas Open Graph del HTML), un <base> que
apunta a la raíz y data-ficha con el id. Los códigos y direcciones salen de data/codigos.json.
Las vistas previas quedan en assets/compartir/ (1200 × 630).

Las páginas viejas t/<id>.html y t/artista-<id>.html (enlaces compartidos antes de la 10.3) siguen
existiendo y mandan a la dirección nueva.
"""
import html
import json
import re
import shutil

from PIL import Image, ImageFilter

from artistas import indice
from codigos import ARCHIVO as CODIGOS
from comun import RAIZ, SITIO, leer_json

ANCHO, ALTO = 1200, 630
FONDO = (16, 16, 16)


def limpiar(texto):
    return re.sub(r"\[\[([^\]]+)\]\]", r"\1", texto or "").strip()


def resumir(texto, largo=180):
    texto = limpiar(texto)
    return texto if len(texto) <= largo else texto[:largo - 3].rsplit(" ", 1)[0] + "…"


def _al_dia(destino, origenes):
    return destino.is_file() and all(destino.stat().st_mtime >= o.stat().st_mtime for o in origenes)


def _fondo_desenfocado(imagen):
    escala = max(ANCHO / imagen.width, ALTO / imagen.height)
    fondo = imagen.resize((round(imagen.width * escala), round(imagen.height * escala)))
    izq, arr = (fondo.width - ANCHO) // 2, (fondo.height - ALTO) // 2
    fondo = fondo.crop((izq, arr, izq + ANCHO, arr + ALTO)).filter(ImageFilter.GaussianBlur(28))
    return Image.blend(fondo, Image.new("RGB", fondo.size, FONDO), .55)


def _guardar(imagen, destino, calidad=78):
    destino.parent.mkdir(parents=True, exist_ok=True)
    imagen.save(destino, "JPEG", quality=calidad, optimize=True, progressive=True)


def vista_tocata(tocata, destino):
    """Afiche centrado sobre una versión desenfocada de sí mismo."""
    origen = RAIZ / (tocata.get("medio") or tocata.get("afiche") or "")
    if not tocata.get("afiche") or not origen.is_file():
        return False
    if _al_dia(destino, [origen]):
        return True
    afiche = Image.open(origen).convert("RGB")
    fondo = _fondo_desenfocado(afiche)
    alto = ALTO - 60
    frente = afiche.resize((round(afiche.width * alto / afiche.height), alto), Image.LANCZOS)
    fondo.paste(frente, ((ANCHO - frente.width) // 2, 30))
    _guardar(fondo, destino)
    return True


def vista_artista(artista, destino):
    """Mosaico con hasta cinco afiches de sus tocatas, como una pared de pegatinas."""
    tocatas = [*artista["tocatas"], *artista["afiches"], *artista["fotos"]]
    origenes = []
    for t in tocatas:
        ruta = RAIZ / (t.get("medio") or t.get("afiche") or "")
        if t.get("afiche") and ruta.is_file() and ruta not in origenes:
            origenes.append(ruta)
    origenes = origenes[:5]
    if not origenes:
        return False
    if _al_dia(destino, origenes):
        return True
    afiches = [Image.open(o).convert("RGB") for o in origenes]
    fondo = _fondo_desenfocado(afiches[0])
    alto = ALTO - 60
    piezas = [a.resize((round(a.width * alto / a.height), alto), Image.LANCZOS) for a in afiches]
    total = sum(p.width for p in piezas)
    paso = (ANCHO - 60 - piezas[-1].width) / max(1, len(piezas) - 1) if total > ANCHO - 60 else None
    x = 30 if paso else (ANCHO - total - 12 * (len(piezas) - 1)) // 2
    for p in piezas:
        fondo.paste(p, (round(x), 30))
        x += paso if paso else p.width + 12
    _guardar(fondo, destino, calidad=68)  # son muchas: un poco más livianas que las de las tocatas
    return True


PLANTILLA = """<!doctype html>
<html lang="es-CL">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{titulo} — Basura Moderna</title>
    <meta name="description" content="{descripcion}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="es_CL">
    <meta property="og:site_name" content="Basura Moderna">
    <meta property="og:title" content="{titulo}">
    <meta property="og:description" content="{descripcion}">
    <meta property="og:url" content="{url}">
    <meta property="og:image" content="{imagen}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="{alt}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="canonical" href="{ficha}">
    <link rel="icon" href="../assets/marcas/icono-rajon.png" type="image/png">
    <script>location.replace("../{destino_js}");</script>
    <style>body{{background:#101010;color:#f1f0e9;font:16px/1.5 Tahoma,Verdana,sans-serif;padding:2rem}}a{{color:#ff372f}}</style>
  </head>
  <body>
    <p>Abriendo la ficha de <a href="../{destino}">{titulo}</a>…</p>
  </body>
</html>
"""


def pagina(archivo, titulo, descripcion, alt, imagen, destino):
    """Página vieja de t/ (antes de la 10.3): conserva su vista previa y manda a la dirección nueva."""
    e = lambda s: html.escape(s, quote=True)
    (RAIZ / "t" / archivo).write_text(PLANTILLA.format(
        titulo=e(titulo), descripcion=e(descripcion), alt=e(alt), imagen=e(imagen),
        url=e(SITIO + "t/" + archivo), ficha=e(SITIO + destino), destino=e(destino),
        destino_js=json.dumps(destino)[1:-1]), encoding="utf-8")


def _reemplazar_meta(texto, nombre, valor, atributo="property"):
    patron = re.compile(r'(<meta ' + atributo + r'="' + re.escape(nombre) + r'" content=")[^"]*(">)')
    return patron.sub(lambda m: m.group(1) + valor + m.group(2), texto, count=1)


def ficha(plantilla, ruta, id_, codigo, titulo, descripcion, alt, imagen):
    """Copia de tocata.html o artista.html con su dirección propia."""
    e = lambda s: html.escape(s, quote=True)
    profundidad = ruta.count("/")
    texto = plantilla
    texto = texto.replace("<html lang=\"es-CL\"", f"<html lang=\"es-CL\" data-ficha=\"{e(id_)}\" data-codigo=\"{e(codigo)}\"", 1)
    texto = texto.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n    <base href="' + "../" * profundidad + '">', 1)
    texto = re.sub(r"<title>[^<]*</title>", lambda m: f"<title>{e(titulo)} · {e(codigo[:3])}#{e(codigo[3:])} — Basura Moderna</title>", texto, count=1)
    texto = _reemplazar_meta(texto, "description", e(descripcion), "name")
    texto = _reemplazar_meta(texto, "og:title", e(titulo))
    texto = _reemplazar_meta(texto, "og:description", e(descripcion))
    texto = _reemplazar_meta(texto, "og:image", e(imagen))
    texto = _reemplazar_meta(texto, "og:image:alt", e(alt))
    url = SITIO + ruta
    texto = texto.replace('<meta property="og:image"', f'<meta property="og:url" content="{e(url)}">\n    <link rel="canonical" href="{e(url)}">\n    <meta property="og:image"', 1)
    destino = RAIZ / (ruta + ".html")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(texto, encoding="utf-8")


def generar():
    tocatas = [t for t in leer_json("data/tocatas.json").get("tocatas", []) if t.get("id") and not t.get("simulada")]
    codigos = leer_json(CODIGOS)
    plantilla_t = (RAIZ / "tocata.html").read_text(encoding="utf-8")
    plantilla_a = (RAIZ / "artista.html").read_text(encoding="utf-8")
    # Las fichas se rehacen enteras: si cambia un título, la dirección vieja deja de existir (la 404 la reconoce por el código)
    shutil.rmtree(RAIZ / "tocatas", ignore_errors=True)
    for carpeta in RAIZ.glob("BMA[0-9][0-9][0-9]*"):
        if carpeta.is_dir():
            shutil.rmtree(carpeta)
    (RAIZ / "t").mkdir(exist_ok=True)
    vigentes = set()
    n_fichas = 0
    imagen_general = SITIO + "assets/compartir.jpg"
    for t in tocatas:
        fecha = "-".join(reversed(t["fecha"].split("-")))
        lugar = " · ".join(p for p in [t.get("sala"), t.get("ciudad")] if p)
        descripcion = f"{fecha} · {lugar}. {resumir(t.get('descripcion')) or 'Tocata del archivo de Basura Moderna.'}"
        jpg = RAIZ / "assets/compartir" / f"{t['id']}.jpg"
        imagen = SITIO + f"assets/compartir/{t['id']}.jpg" if vista_tocata(t, jpg) else imagen_general
        archivo = f"{t['id']}.html"
        datos = codigos["tocatas"][t["id"]]
        alt = t.get("alt") or "Afiche de " + t["titulo"]
        pagina(archivo, t["titulo"], descripcion, alt, imagen, datos["ruta"])
        ficha(plantilla_t, datos["ruta"], t["id"], datos["codigo"], t["titulo"], descripcion, alt, imagen)
        vigentes.add(archivo)
        n_fichas += 1

    for a in indice(tocatas, leer_json("data/artistas.json").get("artistas", [])):
        partes = []
        if a["tocatas"]:
            partes.append(f"{len(a['tocatas'])} {'tocata' if len(a['tocatas']) == 1 else 'tocatas'} en el archivo")
        if a["afiches"]:
            partes.append(f"{len(a['afiches'])} {'afiche' if len(a['afiches']) == 1 else 'afiches'}")
        procedencia = ", ".join(p for p in [a.get("ciudad"), a.get("region")] if p)
        datos_cortos = " · ".join(p for p in [procedencia, *partes] if p)
        descripcion = (datos_cortos + ". " if datos_cortos else "") + (resumir(a.get("descripcion")) or "Ficha del circuito de Basura Moderna.")
        jpg = RAIZ / "assets/compartir" / f"artista-{a['id']}.jpg"
        imagen = SITIO + f"assets/compartir/artista-{a['id']}.jpg" if vista_artista(a, jpg) else imagen_general
        datos = codigos["artistas"][a["id"]]
        alt = "Afiches de tocatas de " + a["nombre"]
        ficha(plantilla_a, datos["ruta"], a["id"], datos["codigo"], a["nombre"], descripcion, alt, imagen)
        n_fichas += 1
        if not (a["tocatas"] or a["afiches"] or a["fotos"]):
            continue
        archivo = f"artista-{a['id']}.html"
        pagina(archivo, a["nombre"], descripcion, alt, imagen, datos["ruta"])
        vigentes.add(archivo)

    for viejo in (RAIZ / "t").glob("*.html"):
        if viejo.name not in vigentes:
            viejo.unlink()
    print(f"compartir: {n_fichas} fichas con dirección propia y {len(vigentes)} páginas viejas en t/")


if __name__ == "__main__":
    generar()
