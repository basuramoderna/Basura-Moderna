"""Una página por ficha, con su dirección propia (10.3):
    tocatas/BMT001/festival_no_somos_indies.html   →  basuramoderna.cl/tocatas/BMT001/festival_no_somos_indies
    artistas/BMA001/floresalegria.html             →  basuramoderna.cl/artistas/BMA001/floresalegria
Son copias de tocata.html y artista.html con su propio título, descripción e imagen (WhatsApp,
Instagram y compañía no ejecutan JavaScript: leen las etiquetas Open Graph del HTML), un <base> que
apunta a la raíz y data-ficha con el id. Los códigos y direcciones salen de data/codigos.json.
Las vistas previas quedan en assets/compartir/ (1200 × 630).

Desde la 10.4 ya no existen las páginas t/<id>.html ni t/artista-<id>.html (enlaces compartidos antes
de la 10.3): la 404 las reconoce por el id y manda a la dirección nueva. Las fichas de artista viven
en artistas/BMA001/… (antes, sueltas en la raíz).
"""
import html
import json
import re
import shutil
from datetime import datetime
from zoneinfo import ZoneInfo

from PIL import Image, ImageFilter

from artistas import clave, indice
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
        return destino.is_file()  # 18.12: sin afiches, vale una hecha a mano (la de Valentina «wawaxica» Díaz)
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


def _reemplazar_meta(texto, nombre, valor, atributo="property"):
    patron = re.compile(r'(<meta ' + atributo + r'="' + re.escape(nombre) + r'" content=")[^"]*(">)')
    return patron.sub(lambda m: m.group(1) + valor + m.group(2), texto, count=1)


def evento_ld(t, ruta, hoy):
    """18.12: datos de evento (schema.org MusicEvent) para que Google muestre la tocata en la búsqueda de eventos.
    Solo las que vienen, con dirección (sin dirección no hay marcado: puede ser una casa)."""
    if t.get("fecha", "") < hoy or not t.get("direccion"):
        return None
    hora = t.get("hora") or "20:00"
    inicio = datetime.fromisoformat(f"{t['fecha']}T{hora}").replace(tzinfo=ZoneInfo("America/Santiago"))
    datos = {
        "@context": "https://schema.org", "@type": "MusicEvent", "name": t["titulo"],
        "startDate": inicio.isoformat(), "url": SITIO + ruta,
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "location": {"@type": "Place", "name": t.get("sala") or t["direccion"],
                     "address": {"@type": "PostalAddress", "streetAddress": t["direccion"], "addressLocality": t.get("ciudad", ""),
                                 "addressRegion": "Región de Valparaíso", "addressCountry": "CL"}},
        "description": resumir(t.get("descripcion")) or t["titulo"],
        "performer": [{"@type": "MusicGroup", "name": b} for b in t.get("bandas") or []],
        "organizer": [{"@type": "Organization", "name": o["nombre"], **({"url": o["url"]} if o.get("url") else {})} for o in t.get("organiza") or [] if o.get("nombre")]
                     or {"@type": "Organization", "name": "Basura Moderna", "url": SITIO},
    }
    if t.get("afiche"):
        datos["image"] = [SITIO + t["afiche"]]
    libres = [x["precio"] for x in t.get("tramos") or [] if not x.get("agotado") and x.get("precio")]
    if t.get("entradaLiberada"):
        datos["isAccessibleForFree"] = True
        datos["offers"] = {"@type": "Offer", "price": 0, "priceCurrency": "CLP", "availability": "https://schema.org/InStock", "url": SITIO + ruta}
    elif t.get("tramos"):
        datos["offers"] = {"@type": "Offer", "price": min(libres) if libres else min(x["precio"] for x in t["tramos"]), "priceCurrency": "CLP",
                           "availability": "https://schema.org/InStock" if libres else "https://schema.org/SoldOut",
                           "url": SITIO + "entradas/" + t["id"]}
    return json.dumps(datos, ensure_ascii=False).replace("</", "<\\/")


MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def _fecha(f):
    a, m, d = f.split("-")
    return f"{int(d)} de {MESES[int(m) - 1]} de {a}"


def previa_tocata(t, rutas_artistas, alt):
    """18.13: lo esencial de la ficha escrito en el HTML (título, fecha, lugar, afiche, cartel y descripción), para
    Google y para quien no tiene JavaScript. Con JavaScript queda invisible, guardando el lugar, y js/archivo.js lo
    reemplaza por la ficha entera."""
    e = lambda x: html.escape(str(x), quote=True)
    cuando = " · ".join(p for p in [_fecha(t["fecha"]), t.get("hora") and t["hora"] + " h"] if p)
    donde = ", ".join(p for p in [t.get("sala"), t.get("direccion"), t.get("ciudad")] if p)
    partes = [f"<h1>{e(t['titulo'])}</h1>", f'<p class="previa-datos"><time datetime="{e(t["fecha"])}">{e(cuando)}</time>' + (f" · {e(donde)}" if donde else "") + "</p>"]
    origen = RAIZ / (t.get("medio") or t.get("afiche") or "")
    if t.get("afiche") and origen.is_file():
        with Image.open(origen) as im:
            ancho, alto = im.size
        imagen = f'<img src="{e(t.get("medio") or t["afiche"])}" alt="{e(alt)}" width="{ancho}" height="{alto}">'
        # 18.14: en celular la liviana, en computador la mediana: las mismas que usa la ficha armada (se bajan una vez)
        partes.append(f'<picture><source media="(max-width: 760px)" srcset="{e(t["celu"])}">{imagen}</picture>' if t.get("celu") else imagen)
    if t.get("bandas"):
        items = "".join(f'<li><a href="{e(rutas_artistas[clave(b)])}">{e(b)}</a></li>' if clave(b) in rutas_artistas else f"<li>{e(b)}</li>" for b in t["bandas"])
        partes.append(f"<h2>Cartel</h2><ul>{items}</ul>")
    if limpiar(t.get("descripcion")):
        partes.append(f"<p>{e(limpiar(t['descripcion']))}</p>")
    return '<div class="ficha-previa">' + "".join(partes) + "</div>"


def previa_artista(a, rutas_tocatas):
    """18.13: igual que previa_tocata, para la ficha de artista (js/artistas.js la reemplaza)."""
    e = lambda x: html.escape(str(x), quote=True)
    partes = [f"<h1>{e(a['nombre'])}</h1>"]
    procedencia = ", ".join(p for p in [a.get("ciudad"), a.get("region")] if p)
    if procedencia:
        partes.append(f'<p class="previa-datos">{e(procedencia)}</p>')
    if limpiar(a.get("descripcion")):
        partes.append(f"<p>{e(limpiar(a['descripcion']))}</p>")
    for rotulo, lista in [("Tocatas", a["tocatas"]), ("Afiches", a["afiches"]), ("Fotos", a["fotos"])]:
        if lista:
            items = "".join(f'<li><a href="{e(rutas_tocatas.get(t["id"], "tocata?id=" + t["id"]))}">{e(t["titulo"])}</a> · {e(_fecha(t["fecha"]))}</li>' for t in lista)
            partes.append(f"<h2>{rotulo}</h2><ul>{items}</ul>")
    return '<div class="ficha-previa">' + "".join(partes) + "</div>"


def ficha(plantilla, ruta, id_, codigo, titulo, descripcion, alt, imagen, noindex=False, ld=None, previa=None, precarga=None, solo_celu=False):
    """Copia de tocata.html o artista.html con su dirección propia. noindex: fuera de Google (la tocata simulada)."""
    e = lambda s: html.escape(s, quote=True)
    profundidad = ruta.count("/")
    texto = plantilla
    texto = texto.replace("<html lang=\"es-CL\"", f"<html lang=\"es-CL\" data-ficha=\"{e(id_)}\" data-codigo=\"{e(codigo)}\"", 1)
    texto = texto.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n    <base href="' + "../" * profundidad + '">', 1)
    if noindex:
        texto = texto.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n    <meta name="robots" content="noindex">', 1)
    texto = re.sub(r"<title>[^<]*</title>", lambda m: f"<title>{e(titulo)} · {e(codigo[:3])}#{e(codigo[3:])} — Basura Moderna</title>", texto, count=1)
    texto = _reemplazar_meta(texto, "description", e(descripcion), "name")
    texto = _reemplazar_meta(texto, "og:title", e(titulo))
    texto = _reemplazar_meta(texto, "og:description", e(descripcion))
    texto = _reemplazar_meta(texto, "og:image", e(imagen))
    texto = _reemplazar_meta(texto, "og:image:alt", e(alt))
    url = SITIO + ruta
    # 18.11: la plantilla puede traer su propio canonical (ticketera.html, para las entradas): va el de esta página
    texto = re.sub(r'\s*<meta property="og:url" content="[^"]*">|\s*<link rel="canonical" href="[^"]*">', "", texto)
    texto = texto.replace('<meta property="og:image"', f'<meta property="og:url" content="{e(url)}">\n    <link rel="canonical" href="{e(url)}">\n    <meta property="og:image"', 1)
    if precarga:  # 18.13: el afiche de la cabecera, pedido antes que todo (es lo más grande que se ve)
        # 18.14: cada pantalla pide la versión que de verdad va a usar (antes el computador bajaba las dos)
        celu, medio = precarga
        enlaces = f'<link rel="preload" as="image" href="{e(celu)}" fetchpriority="high" media="(max-width: 760px)">'
        if medio and not solo_celu:
            enlaces += f'\n    <link rel="preload" as="image" href="{e(medio)}" fetchpriority="high" media="(min-width: 761px)">'
        texto = texto.replace("</title>", "</title>\n    " + enlaces, 1)
    if previa:  # 18.13: el contenido de la ficha, en vez del «Ficha de tocata» de la plantilla
        texto, n = re.subn(r"<h1>Ficha de (?:tocata|artista)</h1>", lambda m: previa, texto, count=1)
        assert n == 1, "la plantilla de ficha ya no trae <h1>Ficha de …</h1>"
    if ld:
        texto = texto.replace("</head>", f'  <script type="application/ld+json">{ld}</script>\n  </head>', 1)
    destino = RAIZ / (ruta + ".html")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(texto, encoding="utf-8")


def generar():
    tocatas = [t for t in leer_json("data/tocatas.json").get("tocatas", []) if t.get("id") and not t.get("simulada")]
    codigos = leer_json(CODIGOS)
    plantilla_t = (RAIZ / "tocata.html").read_text(encoding="utf-8")
    plantilla_a = (RAIZ / "artista.html").read_text(encoding="utf-8")
    # Las fichas se rehacen enteras: si cambia un título, la dirección vieja deja de existir (la 404 la reconoce por el código)
    # (solo las carpetas de fichas: tocatas/index.html es la página de Tocatas y artistas/index.html manda ahí)
    for carpeta in [*RAIZ.glob("tocatas/BMT[0-9]*"), *RAIZ.glob("artistas/BMA[0-9]*")]:
        if carpeta.is_dir():
            shutil.rmtree(carpeta)
    artistas = indice(tocatas, leer_json("data/artistas.json").get("artistas", []))
    rutas_artistas = {clave(n): codigos["artistas"][a["id"]][1] for a in artistas if a["id"] in codigos["artistas"] for n in [a["nombre"], *a.get("alias", [])]}
    rutas_tocatas = {i: r for i, (_, r) in codigos["tocatas"].items()}
    n_fichas = 0
    hoy = datetime.now(ZoneInfo("America/Santiago")).date().isoformat()
    imagen_general = SITIO + "assets/compartir.jpg"
    for t in tocatas:
        fecha = "-".join(reversed(t["fecha"].split("-")))
        lugar = " · ".join(p for p in [t.get("sala"), t.get("ciudad")] if p)
        descripcion = f"{fecha} · {lugar}. {resumir(t.get('descripcion')) or 'Tocata del archivo de Basura Moderna.'}"
        jpg = RAIZ / "assets/compartir" / f"{t['id']}.jpg"
        imagen = SITIO + f"assets/compartir/{t['id']}.jpg" if vista_tocata(t, jpg) else imagen_general
        numero, ruta = codigos["tocatas"][t["id"]]
        datos = {"codigo": f"BMT{numero:03d}", "ruta": ruta}
        alt = t.get("alt") or "Afiche de " + t["titulo"]
        ficha(plantilla_t, datos["ruta"], t["id"], datos["codigo"], t["titulo"], descripcion, alt, imagen, ld=evento_ld(t, datos["ruta"], hoy), previa=previa_tocata(t, rutas_artistas, alt), precarga=t.get("celu") and (t["celu"], t.get("medio")))
        n_fichas += 1

    for a in artistas:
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
        numero, ruta = codigos["artistas"][a["id"]]
        datos = {"codigo": f"BMA{numero:03d}", "ruta": ruta}
        alt = "Afiches de tocatas de " + a["nombre"]
        ficha(plantilla_a, datos["ruta"], a["id"], datos["codigo"], a["nombre"], descripcion, alt, imagen, previa=previa_artista(a, rutas_tocatas))
        n_fichas += 1

    # 13.9: cada tocata a la venta (las próximas y la simulada de prueba) tiene su página de entradas,
    # entradas/<id>.html: una copia de ticketera.html que muestra solo esa tocata (js/ticketera.js).
    # La Ticketera las abre en otra pestaña. Se rehacen enteras, como las fichas.
    carpeta = RAIZ / "entradas"
    if carpeta.is_dir():
        shutil.rmtree(carpeta)
    hoy = datetime.now(ZoneInfo("America/Santiago")).date().isoformat()
    plantilla_v = (RAIZ / "ticketera.html").read_text(encoding="utf-8")
    plantilla_v = plantilla_v.replace('class="pagina-ticketera', 'class="pagina-ticketera pagina-entradas', 1)
    n_entradas = 0
    for t in leer_json("data/tocatas.json").get("tocatas", []):
        if not t.get("id") or t.get("entradaLiberada") or (t.get("fecha", "") < hoy and not t.get("simulada")):
            continue
        codigo = f"BMT{codigos['tocatas'][t['id']][0]:03d}" if t["id"] in codigos["tocatas"] else "BMT000"
        lugar = " · ".join(p for p in [t.get("sala"), t.get("ciudad")] if p)
        descripcion = f"Entradas para {t['titulo']}, el {'-'.join(reversed(t['fecha'].split('-')))}" + (f" en {lugar}." if lugar else ".")
        jpg = RAIZ / "assets/compartir" / f"{t['id']}.jpg"
        imagen = SITIO + f"assets/compartir/{t['id']}.jpg" if jpg.exists() else imagen_general
        ficha(plantilla_v, "entradas/" + t["id"], t["id"], codigo, "Entradas · " + t["titulo"], descripcion, t.get("alt") or "Afiche de " + t["titulo"], imagen,
              noindex=bool(t.get("simulada")), precarga=t.get("celu") and (t["celu"], t.get("medio")), solo_celu=True)
        n_entradas += 1

    print(f"compartir: {n_fichas} fichas con dirección propia y {n_entradas} páginas de entradas")


if __name__ == "__main__":
    generar()
