"""Tipografías de Editorial Laucha (11.3): deja lista cada fuente de data/editorial.json → «tipografias».

Todas las tipografías del sitio van bajo la SIL Open Font License 1.1 (OFL): subir una al panel es
aceptar esa licencia. Por cada fuente (un .otf o .ttf dentro de assets/tipografias/<carpeta>/):

1. Si su ficha interna no dice la licencia, se la escribe (OFL 1.1, con su enlace).
2. Crea la versión web .woff2 al lado (es la que carga la caja de muestra).
3. Arma el .zip de descarga: la fuente, OFL.txt (su copyright más el texto de la licencia) y LEEME.txt.
   El .zip se reescribe solo si cambió lo que lleva adentro, así no ensucia el historial.
4. Anota en el JSON «web», «descarga», «peso» (KB del .zip), «version» (de la ficha interna) y «faltan»: los caracteres obligatorios que no tiene
   (mayúsculas, minúsculas, Ñ, tildes, ¡¿, números y puntuación). Si falta algo, la caja dice «EN OBRA».
"""
import io
import re
import zipfile

from fontTools.ttLib import TTFont

from comun import RAIZ, escribir_json, leer_json

OBLIGATORIOS = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚÜÑáéíóúüñ0123456789"
    ".,;:¡!¿?'\"()-–—/&@#%*+=«»…"
)
LICENCIA = ("This Font Software is licensed under the SIL Open Font License, Version 1.1. "
            "This license is available with a FAQ at: https://openfontlicense.org")
TEXTO_OFL = RAIZ / "assets/fuentes/dotgothic16-OFL.txt"  # el texto de la licencia, sin el copyright de arriba
FECHA_FIJA = (2026, 1, 1, 0, 0, 0)


def con_licencia(fuente):
    """True si hubo que escribirle la licencia OFL en su tabla de nombres."""
    nombres = fuente["name"]
    actual = str(nombres.getName(13, 3, 1, 0x409) or "")
    if "Open Font License" in actual:
        return False
    nombres.setName(LICENCIA, 13, 3, 1, 0x409)
    nombres.setName("https://openfontlicense.org", 14, 3, 1, 0x409)
    return True


def texto_ofl(copyright):
    cuerpo = TEXTO_OFL.read_text(encoding="utf-8")
    cuerpo = cuerpo[cuerpo.index("This Font Software"):]
    return copyright.strip() + "\n\n" + cuerpo


def leeme(tipo, archivo, faltan):
    lineas = [
        f"{tipo['nombre']}",
        f"por {tipo.get('autor') or 'Basura Moderna'}",
        "",
        "Descargada de Editorial Laucha, https://basuramoderna.cl/editorial",
        "",
        f"Archivo: {archivo}. Instálalo con doble clic (o arrástralo a la carpeta de fuentes de tu sistema).",
        "",
        "Licencia: SIL Open Font License 1.1 (el texto completo está en OFL.txt).",
        "Puedes usarla gratis en lo que quieras, también en trabajos que vendas, compartirla y modificarla.",
        "Lo único que no se puede es vender la fuente sola, y una versión modificada debe seguir bajo la OFL.",
    ]
    if faltan:
        lineas += ["", "Fuente en obra: todavía le faltan estos caracteres: " + " ".join(faltan)]
    return "\n".join(lineas) + "\n"


def zip_fijo(destino, archivos):
    """Escribe el .zip solo si cambió su contenido."""
    memoria = io.BytesIO()
    with zipfile.ZipFile(memoria, "w", zipfile.ZIP_DEFLATED) as z:
        for nombre, datos in archivos:
            info = zipfile.ZipInfo(nombre, FECHA_FIJA)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, datos)
    nuevo = memoria.getvalue()
    # Se compara lo que lleva adentro, no los bytes: la compresión cambia entre versiones de Python
    # (la de GitHub y la de cada computador) aunque el contenido sea el mismo.
    if destino.is_file():
        try:
            with zipfile.ZipFile(destino) as viejo:
                if sorted((i.filename, viejo.read(i)) for i in viejo.infolist()) == sorted(archivos):
                    return False
        except zipfile.BadZipFile:
            pass
    destino.write_bytes(nuevo)
    return True


def generar():
    datos = leer_json("data/editorial.json")
    tipos = datos.get("tipografias") or []
    cambios = 0
    for tipo in tipos:
        archivo = tipo.get("archivo") or ""
        origen = RAIZ / archivo
        if not archivo or not origen.is_file():
            print(f"tipografías: no encuentro {archivo or '(sin archivo)'} de {tipo.get('nombre')}")
            continue
        fuente = TTFont(origen)
        if con_licencia(fuente):
            fuente.save(origen)
            fuente = TTFont(origen)
            cambios += 1
            print(f"tipografías: {origen.name} queda con licencia OFL 1.1")
        mapa = fuente.getBestCmap()
        faltan = [c for c in OBLIGATORIOS if ord(c) not in mapa]
        web = origen.with_suffix(".woff2")
        if not web.is_file() or web.stat().st_mtime < origen.stat().st_mtime:
            copia = TTFont(origen)
            copia.flavor = "woff2"
            copia.save(web)
            cambios += 1
        copyright = str(fuente["name"].getName(0, 3, 1, 0x409) or f"Copyright {tipo.get('autor', 'Basura Moderna')}")
        descarga = origen.with_name(re.sub(r"-Regular$", "", origen.stem) + ".zip")
        cambios += zip_fijo(descarga, [
            (origen.name, origen.read_bytes()),
            ("OFL.txt", texto_ofl(copyright).encode("utf-8")),
            ("LEEME.txt", leeme(tipo, origen.name, faltan).encode("utf-8")),
        ])
        tipo["web"] = web.relative_to(RAIZ).as_posix()
        tipo["descarga"] = descarga.relative_to(RAIZ).as_posix()
        tipo["faltan"] = "".join(faltan)
        # «Version 001.000» o «Version 1.000» → «1.0», para «Nombre 1.0 · por …»
        m = re.search(r"(\d+)\.(\d)", str(fuente["name"].getName(5, 3, 1, 0x409) or ""))
        tipo["version"] = f"{int(m[1])}.{m[2]}" if m else ""
        tipo["peso"] = max(1, round(descarga.stat().st_size / 1024))
    if escribir_json("data/editorial.json", datos) or cambios:
        print(f"tipografías: {len(tipos)} listas para descargar")


if __name__ == "__main__":
    generar()
