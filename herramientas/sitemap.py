"""sitemap.xml y robots.txt (18.11): para que Google encuentre las secciones, las fichas y las entradas.

Entran las secciones públicas, las fichas con dirección propia (tocatas/BMT…, artistas/BMA…) y las páginas de
entradas de tocatas reales. Quedan fuera las pruebas, la tocata simulada y las páginas escondidas: esas no se
nombran ni aquí ni en robots.txt (se protegen con «noindex», nunca con una lista).
"""
from xml.sax.saxutils import escape

from comun import RAIZ, SITIO, leer_json

SECCIONES = ["", "tocatas/", "artistas/", "editorial", "radio", "ticketera", "cartelera/", "privacidad", "feedback", "registro"]


def direcciones():
    simuladas = {t["id"] for t in leer_json("data/tocatas.json").get("tocatas", []) if t.get("simulada")}
    fichas = sorted(p.relative_to(RAIZ).with_suffix("").as_posix() for carpeta in ("tocatas", "artistas")
                    for p in RAIZ.glob(carpeta + "/BM[TA][0-9]*/*.html"))
    entradas = sorted("entradas/" + p.stem for p in RAIZ.glob("entradas/*.html") if p.stem not in simuladas)
    return [SITIO + d for d in SECCIONES + fichas + entradas]


def generar():
    lista = direcciones()
    cuerpo = "".join(f"  <url><loc>{escape(d)}</loc></url>\n" for d in lista)
    (RAIZ / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                                      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + cuerpo + "</urlset>\n",
                                      encoding="utf-8")
    (RAIZ / "robots.txt").write_text("User-agent: *\nAllow: /\n\nSitemap: " + SITIO + "sitemap.xml\n", encoding="utf-8")
    print(f"sitemap: {len(lista)} direcciones en sitemap.xml, y robots.txt")


if __name__ == "__main__":
    generar()
