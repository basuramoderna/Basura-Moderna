"""Genera una página para compartir por cada tocata (t/<id>.html) con su vista previa (assets/compartir/<id>.jpg).

WhatsApp, Instagram y compañía no ejecutan JavaScript: leen las etiquetas Open Graph del HTML.
Como tocata.html?id=... es una sola página para todas las fichas, cada tocata necesita su propio
HTML con su título, descripción e imagen. Esa página manda a la ficha real apenas se abre.

Uso (desde la carpeta del repositorio):  python3 herramientas/generar_compartir.py
Se corre sola en GitHub cada vez que cambia data/tocatas.json (.github/workflows/compartir.yml).
"""
import html
import json
import re
from pathlib import Path

from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
SITIO = "https://basuramoderna.github.io/Basura-Moderna/"
ANCHO, ALTO = 1200, 630


def limpiar(texto):
    return re.sub(r"\[\[([^\]]+)\]\]", r"\1", texto or "").strip()


def vista_previa(tocata, destino):
    """Afiche centrado sobre una versión desenfocada de sí mismo, en 1200×630."""
    origen = RAIZ / (tocata.get("medio") or tocata.get("afiche") or "")
    if not tocata.get("afiche") or not origen.is_file():
        return False
    if destino.is_file() and destino.stat().st_mtime >= origen.stat().st_mtime:
        return True
    afiche = Image.open(origen).convert("RGB")
    escala = max(ANCHO / afiche.width, ALTO / afiche.height)
    fondo = afiche.resize((round(afiche.width * escala), round(afiche.height * escala)))
    izq, arr = (fondo.width - ANCHO) // 2, (fondo.height - ALTO) // 2
    fondo = fondo.crop((izq, arr, izq + ANCHO, arr + ALTO)).filter(ImageFilter.GaussianBlur(28))
    fondo = Image.blend(fondo, Image.new("RGB", fondo.size, (16, 16, 16)), .55)
    alto = ALTO - 60
    frente = afiche.resize((round(afiche.width * alto / afiche.height), alto), Image.LANCZOS)
    fondo.paste(frente, ((ANCHO - frente.width) // 2, 30))
    destino.parent.mkdir(parents=True, exist_ok=True)
    fondo.save(destino, "JPEG", quality=78, optimize=True, progressive=True)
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
    <link rel="icon" href="../assets/marcas/icono.png">
    <script>location.replace("../tocata.html?id={id_js}");</script>
    <style>body{{background:#101010;color:#f1f0e9;font:16px/1.5 sans-serif;padding:2rem}}a{{color:#ff372f}}</style>
  </head>
  <body>
    <p>Abriendo la ficha de <a href="../tocata.html?id={id_url}">{titulo}</a>…</p>
  </body>
</html>
"""


def main():
    datos = json.loads((RAIZ / "data/tocatas.json").read_text(encoding="utf-8"))
    carpeta = RAIZ / "t"
    carpeta.mkdir(exist_ok=True)
    vigentes = set()
    for t in datos.get("tocatas", []):
        if not t.get("id") or t.get("simulada"):
            continue
        partes = [p for p in [t.get("sala"), t.get("ciudad")] if p]
        resumen = limpiar(t.get("descripcion")) or "Tocata del archivo de Basura Moderna."
        if len(resumen) > 180:
            resumen = resumen[:177].rsplit(" ", 1)[0] + "…"
        fecha = "-".join(reversed(t["fecha"].split("-")))
        descripcion = f"{fecha} · {' · '.join(partes)}. {resumen}"
        jpg = RAIZ / "assets/compartir" / f"{t['id']}.jpg"
        imagen = SITIO + f"assets/compartir/{t['id']}.jpg" if vista_previa(t, jpg) else SITIO + "assets/compartir.jpg"
        e = lambda s: html.escape(s, quote=True)
        pagina = PLANTILLA.format(
            titulo=e(t["titulo"]), descripcion=e(descripcion), alt=e(t.get("alt") or "Afiche de " + t["titulo"]),
            url=e(SITIO + f"t/{t['id']}.html"), imagen=e(imagen), ficha=e(SITIO + f"tocata.html?id={t['id']}"),
            id_js=json.dumps(t["id"])[1:-1], id_url=e(t["id"]))
        (carpeta / f"{t['id']}.html").write_text(pagina, encoding="utf-8")
        vigentes.add(t["id"])
    for viejo in carpeta.glob("*.html"):
        if viejo.stem not in vigentes:
            viejo.unlink()
    print(f"{len(vigentes)} páginas para compartir en t/")


if __name__ == "__main__":
    main()
