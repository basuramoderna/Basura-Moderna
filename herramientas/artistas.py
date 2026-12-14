"""Índice de artistas, igual al que arma js/datos.js en el navegador.

Todo nombre que aparece en un cartel, como afichista o como fotógrafx tiene ficha;
data/artistas.json suma lo que no sale del archivo (ciudad, redes, discografía…).
Si cambias las reglas aquí, cámbialas también en js/datos.js (indiceDeArtistas).
"""
import re
import unicodedata

NO_SON_ARTISTAS = {"artistaslocales"}


def _sin_dj_set(nombre):
    return re.sub(r"\s*\(dj set\)\s*$", "", str(nombre).strip(), flags=re.I)


def _sin_tildes(texto):
    texto = unicodedata.normalize("NFKD", texto.lower())
    return "".join(c for c in texto if not unicodedata.combining(c))


def clave(nombre):
    return re.sub(r"[^a-z0-9]", "", _sin_tildes(_sin_dj_set(nombre)).replace("&", " y "))


def slug(nombre):
    return re.sub(r"[^a-z0-9]+", "-", _sin_tildes(_sin_dj_set(nombre)).replace("&", "y")).strip("-")


def nombres_de_afichistas(texto):
    return [n.strip() for n in re.split(r"\s*,\s*|\s+y\s+", texto or "") if n.strip()]


def indice(tocatas, fichas):
    """Devuelve la lista de artistas con sus tocatas, afiches y fotos (las más recientes primero)."""
    por_clave, lista = {}, []

    def alta(base, tipo):
        artista = {"alias": [], "ciudad": "", "region": "", "descripcion": "", "redes": [], "discografia": [], **base,
                   "tipo": base.get("tipo") or tipo, "tocatas": [], "afiches": [], "fotos": []}
        artista["id"] = artista.get("id") or slug(artista["nombre"])
        for n in [artista["nombre"], *artista["alias"]]:
            por_clave[clave(n)] = artista
        lista.append(artista)
        return artista

    for ficha in fichas:
        if ficha and ficha.get("nombre"):
            alta(ficha, "musical")

    def asegurar(nombre, tipo):
        return por_clave.get(clave(nombre)) or alta({"nombre": _sin_dj_set(nombre), "automatico": True}, tipo)

    def sumar(destino, tocata):
        if tocata not in destino:
            destino.append(tocata)

    for t in tocatas:
        for banda in t.get("bandas") or []:
            if clave(banda) not in NO_SON_ARTISTAS:
                sumar(asegurar(banda, "musical")["tocatas"], t)
        for nombre in nombres_de_afichistas(t.get("afichista")):
            sumar(asegurar(nombre, "visual")["afiches"], t)
        for foto in t.get("fotos") or []:
            if foto and foto.get("autor"):
                sumar(asegurar(foto["autor"], "visual")["fotos"], t)
    for a in lista:
        for campo in ("tocatas", "afiches", "fotos"):
            a[campo].sort(key=lambda t: t["fecha"], reverse=True)
    return lista
