"""cartelera/index.html (18.2): la cartelera para el celular, pensada para el enlace de la bio de Instagram.

Una sola página liviana y quieta: la próxima tocata con su afiche (que lleva a sus entradas), lo que se
viene después, un carrusel de tocatas pasadas, quiénes somos y el enlace a la página oficial.
Sin JavaScript del sitio, sin logros, sin estilos a elegir (solo Noctan) y sin guardar nada en el teléfono.
El CSS va dentro del HTML. Las imágenes son copias chicas hechas aquí (assets/afiches/celu/).
La página se arma de nuevo en cada construcción (también la diaria de las 05:17), así que «la próxima»
y la cuenta de días se mantienen al día solas.
"""
import html
import re
from urllib.parse import quote_plus
from datetime import date, datetime
from zoneinfo import ZoneInfo

from PIL import Image

from comun import RAIZ, SITIO, leer_json

CARPETA = RAIZ / "assets" / "afiches" / "celu"
PASADAS = 10
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

e = html.escape
usadas = set()  # copias de esta construcción: las demás (tocatas que ya salieron de la página) se borran


def limpiar(texto):
    return re.sub(r"\[\[([^\]]+)\]\]", r"\1", texto or "").strip()


def negritas(texto):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", e(texto or ""))


def pesos(n):
    return "$" + f"{n:,}".replace(",", ".")


def fecha_larga(f):
    d = date.fromisoformat(f)
    return f"{DIAS[d.weekday()]} {d.day} de {MESES[d.month - 1]} {d.year}"


def fecha_corta(f):
    d = date.fromisoformat(f)
    return f"{d.day} {MESES[d.month - 1][:3]} {d.year}"


def copia(origen, ancho, calidad):
    """Copia chica del afiche (se rehace solo si el afiche cambió). Devuelve (ruta, ancho, alto) o None."""
    fuente = RAIZ / (origen or "")
    if not origen or not fuente.is_file():
        return None
    destino = CARPETA / f"{fuente.stem.removesuffix('-mini').removesuffix('-medio')}-{ancho}.webp"
    if not (destino.is_file() and destino.stat().st_mtime >= fuente.stat().st_mtime):
        CARPETA.mkdir(parents=True, exist_ok=True)
        with Image.open(fuente) as im:
            im = im.convert("RGB")
            im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
            im.save(destino, "WEBP", quality=calidad, method=6)
    usadas.add(destino)
    with Image.open(destino) as im:
        return "../" + destino.relative_to(RAIZ).as_posix(), im.width, im.height


def agenda(tocatas):
    """Igual que agendaDe() en js/inicio.js: cada tocata y sus otras fechas, sin las ocultas ni la simulada."""
    for t in tocatas:
        if t.get("simulada") or t.get("visibleCartelera") is False or not t.get("id"):
            continue
        yield t
        for p in t.get("otrasFechas") or []:
            if p and p.get("fecha") and p.get("visibleCartelera") is not False:
                yield {**t, "hora": "", "direccion": "", "entrada": "", **p}


def entradas(t, rutas=None):
    """El afiche y el botón llevan a la página de entradas de la tocata (o a la venta de afuera).
    Con entrada liberada no hay venta: el afiche lleva a la ficha de la tocata."""
    if t.get("entradaLiberada"):
        ruta = (rutas or {}).get(t["id"])
        return ("../" + ruta[1] if ruta else "../tocatas/"), False
    if (RAIZ / "entradas" / f"{t['id']}.html").is_file():
        return f"../entradas/{t['id']}", False
    if t.get("entrada"):
        return t["entrada"], True
    return "../ticketera", False


def enlace(href, afuera, clase, contenido, extra=""):
    destino = ' target="_blank" rel="noopener noreferrer"' if afuera else ""
    return f'<a class="{clase}" href="{e(href)}"{destino}{extra}>{contenido}</a>'


def cuenta(dias):
    if dias <= 0:
        return "¡Es hoy!"
    return "¡Es mañana!" if dias == 1 else f"Faltan {dias} días"


def proxima(t, numero, dias, rutas=None):
    href, afuera = entradas(t, rutas)
    libre = bool(t.get("entradaLiberada"))
    img = copia(t.get("afiche") or t.get("medio"), 720, 66)
    lugar = ", ".join(p for p in [t.get("sala"), t.get("direccion"), t.get("ciudad")] if p)
    mapa = e("https://www.google.com/maps/search/?api=1&query=" + quote_plus(lugar))
    organiza = {o.get("nombre") for o in t.get("organiza") or []}
    bandas = "".join(f'<li{" class=organiza" if b in organiza else ""}>{e(b)}</li>' for b in t.get("bandas") or [])
    tramos = "".join(
        f'<li{" class=agotada" if x.get("agotado") else ""}><span>{e(x["nombre"])}</span>'
        f'<b>{pesos(x["precio"])}</b>{"<em>Agotada</em>" if x.get("agotado") else ""}</li>'
        for x in t.get("tramos") or [] if isinstance(x.get("precio"), int))
    venta = f'<p class="nota">Venta por {e(t["ventaEntradas"])}.</p>' if t.get("ventaEntradas") else ""
    afiche = ""
    if img:
        afiche = enlace(href, afuera, "afiche",
                        f'<img src="{img[0]}" width="{img[1]}" height="{img[2]}" fetchpriority="high" '
                        f'alt="{e(t.get("alt") or "Afiche de " + t["titulo"])}">',
                        f' aria-label="{"Ficha de" if libre else "Entradas para"} {e(t["titulo"])}"')
    return f"""
  <section class="proxima" id="proxima" aria-labelledby="titulo-proxima">
    <h2 class="pildora">Próxima tocata</h2>
    <p class="cuenta"><b>{cuenta(dias)}</b></p>
    {('<p class="ayuda">Entrada liberada: toca el afiche para ver su ficha <span aria-hidden="true">↓</span></p>' if libre else '<p class="ayuda">Toca el afiche para ir a su ticketera <span aria-hidden="true">↓</span></p>') if img else ''}
    {afiche}
    <article class="boleto">
      <p class="numero">Nº {numero:03d}</p>
      <h3 id="titulo-proxima">{e(t["titulo"])}</h3>
      {f'<p class="desc">{e(limpiar(t["descripcion"]))}</p>' if t.get("descripcion") else ''}
      {f'<ul class="bandas" aria-label="En el cartel">{bandas}</ul>' if bandas else ''}
      <dl>
        <div><dt>Fecha</dt><dd>{fecha_larga(t["fecha"])}</dd></div>
        {f'<div><dt>Hora</dt><dd>{e(t["hora"])} h</dd></div>' if t.get("hora") else ''}
        {f'<div><dt>Lugar</dt><dd>{e(lugar)}<br><a href="{mapa}" target="_blank" rel="noopener noreferrer">Cómo llegar ↗</a></dd></div>' if lugar else ''}
      </dl>
      {f'<ul class="tramos" aria-label="Precios">{tramos}</ul>' if tramos else ''}
      {'<p class="comprar liberada">Entrada liberada</p>' if libre else enlace(href, afuera, "comprar", "Comprar entradas <span aria-hidden=true>→</span>")}
      {venta}
      <button class="compartir" type="button" hidden data-titulo="{e(t["titulo"])}">Compartir esta tocata</button>
    </article>
  </section>"""


def sin_fechas():
    return """
  <section class="proxima" id="proxima">
    <h2 class="pildora">Próxima tocata</h2>
    <article class="boleto vacio">
      <h3>Se está cocinando la próxima</h3>
      <p>Pronto la anunciamos en <a href="https://www.instagram.com/basuramoderna.cl/">Instagram</a>.</p>
    </article>
  </section>"""


def despues(lista, rutas=None):
    if not lista:
        return ""
    filas = []
    for t in lista:
        href, afuera = entradas(t, rutas)
        img = copia(t.get("afiche") or t.get("mini"), 160, 66)
        foto = f'<img src="{img[0]}" width="{img[1]}" height="{img[2]}" loading="lazy" decoding="async" alt="">' if img else '<span class="sin-afiche"></span>'
        lugar = " · ".join(p for p in [t.get("sala"), t.get("ciudad")] if p)
        filas.append("<li>" + enlace(href, afuera, "fila", f'{foto}<span><time datetime="{t["fecha"]}">{fecha_larga(t["fecha"])}{" · entrada liberada" if t.get("entradaLiberada") else ""}</time>'
                                     f'<b>{e(t["titulo"])}</b><small>{e(lugar)}</small></span>') + "</li>")
    return f"""
  <section class="despues" aria-labelledby="titulo-despues">
    <h2 id="titulo-despues" class="pildora">También se viene</h2>
    <ul>{''.join(filas)}</ul>
  </section>"""


def pasadas(lista, rutas):
    tarjetas = []
    for t in lista:
        img = copia(t.get("afiche") or t.get("mini"), 240, 52)
        ruta = rutas.get(t["id"])
        if not img or not ruta:
            continue
        tarjetas.append(f'<li><a href="../{ruta[1]}"><img src="{img[0]}" width="{img[1]}" height="{img[2]}" loading="lazy" decoding="async" alt="">'
                        f'<time datetime="{t["fecha"]}">{fecha_corta(t["fecha"])}</time><b>{e(t["titulo"])}</b></a></li>')
    if not tarjetas:
        return ""
    return f"""
  <section class="pasadas" aria-labelledby="titulo-pasadas">
    <h2 id="titulo-pasadas" class="pildora">Tocatas pasadas</h2>
    <p class="ayuda">Desliza hacia el lado <span aria-hidden="true">→</span></p>
    <ul class="carrusel" tabindex="0" aria-label="Tocatas pasadas, de la más nueva a la más antigua">{''.join(tarjetas)}
      <li class="todas"><a href="../tocatas/">Ver el archivo completo <span aria-hidden="true">→</span></a></li>
    </ul>
  </section>"""


def nosotros(manifiesto):
    """Quiénes somos, con las ventanas del manifiesto del inicio (data/inicio.json): la primera frase completa,
    por qué lo hacemos y qué hacemos. Si una ventana cambia de nombre, simplemente no sale."""
    por = {v.get("ventana"): (v.get("texto") or "").strip() for v in manifiesto}
    punto = lambda x: x if not x or x[-1] in ".!?" else x + "."
    frases = [punto(", ".join(x for x in [por.get("quienes_somos.txt"), por.get("region_v.sys")] if x)),
              punto(por.get("autogestion.exe", "")), por.get("tocatas_y_mas.exe", "")]
    parrafos = "".join(f"<p>{negritas(x)}</p>" for x in frases if x)
    return f"""
  <section class="nosotros" aria-labelledby="titulo-nosotros">
    <h2 id="titulo-nosotros" class="pildora">Quiénes somos</h2>
    {parrafos}
    <a class="oficial" href="../">Ver la página oficial <span aria-hidden="true">→</span></a>
  </section>"""


def franja(vienen, rutas):
    """18.12: «Próximas fechas» arriba de la cartelera del inicio, escrita en el HTML (no espera al JavaScript):
    fecha, título con enlace a la ficha, lugar y hora, y el botón de entradas o el sello de entrada liberada."""
    filas = []
    for t in vienen[:3]:
        d = date.fromisoformat(t["fecha"])
        ruta = rutas.get(t["id"])
        ficha = ruta[1] if ruta and ruta[1] else "tocata?id=" + quote_plus(t["id"])
        lugar = " · ".join(p for p in [t.get("sala"), t.get("ciudad"), t.get("hora") and t["hora"] + " h"] if p)
        if t.get("entradaLiberada"):
            accion = '<span class="sello-liberada">Liberada</span>'
        else:
            destino, afuera = entradas(t, rutas)
            destino = destino.removeprefix("../")
            extra = ' target="_blank" rel="noopener"' if afuera else ""
            accion = f'<a class="boton rojo" href="{e(destino)}"{extra}>Entradas<span class="solo-lector"> para {e(t["titulo"])}{" (se abre en otra pestaña)" if afuera else ""}</span></a>'
        filas.append(f'<li><span class="pf-fecha"><b>{d.day}</b> {MESES[d.month - 1][:3].upper()}</span>'
                     f'<span class="pf-texto"><a href="{e(ficha)}">{e(t["titulo"])}</a><span class="pf-lugar">{e(lugar)}</span></span>{accion}</li>')
    if not filas:
        return ""
    return ('<div class="proximas-fechas"><h3 class="pf-titulo">Próximas fechas</h3>\n<ul>\n'
            + "\n".join(filas) + "\n</ul></div>\n")


def poner_franja(html_franja):
    inicio = RAIZ / "index.html"
    texto = inicio.read_text(encoding="utf-8")
    nuevo = re.sub(r"(<!-- proximas -->\n).*?([ \t]*<!-- /proximas -->)", lambda m: m[1] + html_franja + m[2], texto, count=1, flags=re.S)
    assert nuevo != texto or html_franja in texto, "index.html no tiene la marca <!-- proximas -->"
    if nuevo != texto:
        inicio.write_text(nuevo, encoding="utf-8")


def generar():
    hoy = datetime.now(ZoneInfo("America/Santiago")).date()
    tocatas = leer_json("data/tocatas.json").get("tocatas", [])
    rutas = leer_json("data/codigos.json").get("tocatas", {})
    limite = leer_json("data/sitio.json").get("limiteCartelera", 5)
    # 18.11: igual que el inicio, las fechas con venta de entradas van antes que las de entrada liberada.
    con_venta = lambda t: not t.get("entradaLiberada") and bool(t.get("entrada") or t.get("tramos"))
    vienen = sorted((t for t in agenda(tocatas) if t["fecha"] >= hoy.isoformat()), key=lambda t: (not con_venta(t), t["fecha"], t.get("hora") or ""))[:limite]
    reales = [t for t in tocatas if t.get("id") and not t.get("simulada") and t.get("fecha", "") < hoy.isoformat()]
    viejas = sorted(reales, key=lambda t: t["fecha"], reverse=True)[:PASADAS]

    if vienen:
        t = vienen[0]
        principal = proxima(t, rutas.get(t["id"], [0])[0], (date.fromisoformat(t["fecha"]) - hoy).days, rutas)
        descripcion = f"Próxima tocata: {t['titulo']}, {fecha_larga(t['fecha'])}. " + ("Entrada liberada." if t.get("entradaLiberada") else "Entradas aquí.")
        vista = RAIZ / "assets" / "compartir" / f"{t['id']}.jpg"
        imagen = SITIO + (f"assets/compartir/{t['id']}.jpg" if vista.is_file() else "assets/compartir.jpg")
    else:
        principal, descripcion, imagen = sin_fechas(), "La cartelera de Basura Moderna: próximas tocatas y entradas.", SITIO + "assets/compartir.jpg"

    plantilla = (RAIZ / "herramientas" / "cartelera_celu.html").read_text(encoding="utf-8")
    pagina = (plantilla
              .replace("{{descripcion}}", e(descripcion))
              .replace("{{imagen}}", e(imagen))
              .replace("{{url}}", SITIO + "cartelera/")
              .replace("{{cuerpo}}", principal + despues(vienen[1:], rutas) + pasadas(viejas, rutas) + nosotros(leer_json("data/inicio.json").get("manifiesto", [])))
              .replace("{{anio}}", str(hoy.year)))
    for vieja in CARPETA.glob("*.webp"):
        if vieja not in usadas:
            vieja.unlink()
    destino = RAIZ / "cartelera" / "index.html"
    destino.parent.mkdir(exist_ok=True)
    destino.write_text(pagina, encoding="utf-8")
    poner_franja(franja(vienen, rutas))
    print(f"cartelera de celular: {len(vienen)} fechas que vienen y {len(viejas)} pasadas en cartelera/index.html")


if __name__ == "__main__":
    generar()
