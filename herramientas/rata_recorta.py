"""Rata Recorta (11.3): tipografía de carta de rescate «inspirada en» los títulos recortados del sitio.

No reemplaza ni cambia los títulos del sitio (esos los arma recortar() en js/comun.js). Es una fuente
aparte para descargar desde Editorial Laucha, bajo la SIL Open Font License 1.1.

Cómo es:
- Solo negro. Cada carácter es un papelito recortado y torcido: o un papel negro con la letra calada
  (contraforma) o la letra negra dentro de un marco de papel (forma), según toque.
- Cinco versiones de cada carácter, cada una con una letra distinta. Con la función «calt»
  (alternativas contextuales) van rotando solas al escribir: nunca salen dos iguales seguidas.
- Mayúsculas, minúsculas, Ñ, tildes, ¡¿, números y puntuación completa.

Las letras de cada versión salen de cinco fuentes libres (OFL 1.1), sin usar sus nombres reservados:
Archivo Black, Playfair Display Black, DM Serif Display Italic, Courier Prime Bold y Alfa Slab One.
No están en el repositorio. Para volver a generar la fuente:

    mkdir -p /tmp/rr && cd /tmp/rr && npm i @fontsource/archivo-black @fontsource/playfair-display \\
        @fontsource/dm-serif-display @fontsource/courier-prime @fontsource/alfa-slab-one
    pip install fonttools skia-pathops brotli
    python3 herramientas/rata_recorta.py /tmp/rr/node_modules/@fontsource

Escribe assets/tipografias/rata-recorta/RataRecorta-Regular.otf y .woff2 (y el .zip con la
licencia lo arma herramientas/tipografias.py).
"""
import math
import random
import sys
from pathlib import Path

import pathops
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "assets/tipografias/rata-recorta"

FUENTES = [
    "archivo-black/files/archivo-black-latin-400-normal.woff2",
    "playfair-display/files/playfair-display-latin-900-normal.woff2",
    "dm-serif-display/files/dm-serif-display-latin-400-italic.woff2",
    "courier-prime/files/courier-prime-latin-700-normal.woff2",
    "alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2",
]
VARIANTES = len(FUENTES)
CARACTERES = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    "ÁÉÍÓÚÜÑáéíóúüñÀÈÌÒÙàèìòùÇç"
    "0123456789"
    ".,;:¡!¿?'\"()[]{}-–—_/\\&@#%*+=<>«»…·$°“”‘’|~^`´¨"
)
ALTO_MAYUSCULA = 640   # todas las letras se igualan a esta altura de mayúscula
UPM = 1000


def nombre_glifo(caracter, variante):
    base = "uni%04X" % ord(caracter)
    return base if variante == 0 else f"{base}.v{variante}"


def papel(x0, y0, x1, y1, azar, rasgado):
    """Un rectángulo con las esquinas corridas y, si toca, un borde rasgado en zigzag."""
    j = lambda m: azar.uniform(-m, m)
    esquinas = [(x0 + j(16), y0 + j(14)), (x1 + j(16), y0 + j(14)), (x1 + j(16), y1 + j(14)), (x0 + j(16), y1 + j(14))]
    puntos = []
    for i in range(4):
        a, b = esquinas[i], esquinas[(i + 1) % 4]
        puntos.append(a)
        if i in rasgado:
            largo = math.dist(a, b)
            pasos = max(3, int(largo / 38))
            nx, ny = (b[1] - a[1]) / largo, -(b[0] - a[0]) / largo  # normal hacia afuera
            for k in range(1, pasos):
                t = k / pasos
                salto = azar.uniform(4, 13) * (1 if k % 2 else -1)
                puntos.append((a[0] + (b[0] - a[0]) * t + nx * salto, a[1] + (b[1] - a[1]) * t + ny * salto))
    camino = pathops.Path()
    lapiz = camino.getPen()
    lapiz.moveTo(puntos[0])
    for p in puntos[1:]:
        lapiz.lineTo(p)
    lapiz.closePath()
    return camino


def transformar(camino, matriz):
    salida = pathops.Path()
    camino.draw(TransformPen(salida.getPen(), matriz))
    return salida


def recorte(fuente, caracter, variante):
    """El glifo de un carácter en una variante: papel + letra, ya torcido. Devuelve (camino, avance)."""
    semilla = sum(ord(c) * (i + 3) for i, c in enumerate(caracter + str(variante))) * 7919
    azar = random.Random(semilla)
    origen, escala = fuente
    nombre = origen.getBestCmap()[ord(caracter)]
    letra = pathops.Path()
    juego = origen.getGlyphSet()
    grabado = DecomposingRecordingPen(juego)  # resuelve los acentos armados con componentes
    juego[nombre].draw(grabado)
    grabado.replay(TransformPen(letra.getPen(), (escala, 0, 0, escala, 0, 0)))
    letra = pathops.op(letra, pathops.Path(), pathops.PathOp.UNION)  # quita traslapes de la fuente
    x0, y0, x1, y1 = letra.bounds
    ancho, alto = x1 - x0, y1 - y0
    margen_x = 44 + azar.uniform(-6, 10)
    margen_y = 48 + azar.uniform(-6, 12)
    # Los signos chicos (punto, coma, guion) igual van en un papel de tamaño razonable
    if ancho < 150:
        margen_x += (150 - ancho) / 2
    if alto < 170:
        margen_y += (170 - alto) / 2
    rasgado = set(azar.sample(range(4), azar.choice([1, 1, 2])))
    hoja = papel(x0 - margen_x, y0 - margen_y, x1 + margen_x, y1 + margen_y, azar, rasgado)
    # Contraforma (papel negro, letra calada) o forma (letra negra dentro de un marco de papel)
    calada = azar.random() < .62
    if calada:
        pieza = pathops.op(hoja, letra, pathops.PathOp.DIFFERENCE)
    else:
        grosor = 28 + azar.uniform(-3, 6)
        hueco = papel(x0 - margen_x + grosor, y0 - margen_y + grosor, x1 + margen_x - grosor, y1 + margen_y - grosor, azar, set())
        marco = pathops.op(hoja, hueco, pathops.PathOp.DIFFERENCE)
        pieza = pathops.op(marco, letra, pathops.PathOp.UNION)
    # Torcer y subir o bajar un poco, como pegado a mano
    giro = math.radians(azar.uniform(-7, 7))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    c, s = math.cos(giro), math.sin(giro)
    dy = azar.uniform(-28, 28)
    pieza = transformar(pieza, (c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy + dy))
    bx0, _, bx1, _ = pieza.bounds
    pieza = transformar(pieza, (1, 0, 0, 1, 30 - bx0, 0))
    return pieza, round(bx1 - bx0 + 60)


def cargar_fuentes(carpeta):
    fuentes = []
    for archivo in FUENTES:
        origen = TTFont(Path(carpeta) / archivo)
        alto = getattr(origen["OS/2"], "sCapHeight", 0) or origen["head"].unitsPerEm * .7
        fuentes.append((origen, ALTO_MAYUSCULA / alto))
    return fuentes


def construir(carpeta):
    fuentes = cargar_fuentes(carpeta)
    orden = [".notdef", "space", "uni00A0"]
    cadenas, metricas, cmap = {}, {}, {32: "space", 0xA0: "uni00A0"}
    vacio = T2CharStringPen(280, None)
    cadenas[".notdef"] = cadenas["space"] = cadenas["uni00A0"] = vacio.getCharString()
    metricas[".notdef"] = metricas["space"] = metricas["uni00A0"] = (280, 0)
    alto_max, bajo_min = 0, 0
    for caracter in CARACTERES:
        # Qué letra lleva cada variante cambia según el carácter, para que el ciclo no se note
        corrimiento = (ord(caracter) * 3) % VARIANTES
        for v in range(VARIANTES):
            nombre = nombre_glifo(caracter, v)
            pieza, avance = recorte(fuentes[(v + corrimiento) % VARIANTES], caracter, v)
            lapiz = T2CharStringPen(avance, None)
            pieza.draw(lapiz)
            cadenas[nombre] = lapiz.getCharString()
            x0, y0, x1, y1 = pieza.bounds
            metricas[nombre] = (avance, round(x0))
            alto_max, bajo_min = max(alto_max, y1), min(bajo_min, y0)
            orden.append(nombre)
        cmap[ord(caracter)] = nombre_glifo(caracter, 0)
    fb = FontBuilder(UPM, isTTF=False)
    fb.setupGlyphOrder(orden)
    fb.setupCharacterMap(cmap)
    nombres = {
        # La OFL pide conservar el copyright de las fuentes de origen
        "copyright": "\n".join(["Copyright 2026 Basura Moderna (https://basuramoderna.cl). Letras derivadas de Archivo Black, Playfair Display, DM Serif Display, Courier Prime y Alfa Slab One (SIL OFL 1.1):"]
                                + [str(origen["name"].getName(0, 3, 1, 0x409)) for origen, _ in fuentes]),
        "familyName": "Rata Recorta",
        "styleName": "Regular",
        "uniqueFontIdentifier": "BasuraModerna: Rata Recorta: 2026",
        "fullName": "Rata Recorta",
        "version": "Version 1.000",
        "psName": "RataRecorta-Regular",
        "manufacturer": "Basura Moderna",
        "designer": "Basura Moderna",
        "description": "Letras de carta de rescate, solo en negro: cada carácter es un papel recortado. Cinco versiones por carácter que rotan solas al escribir.",
        "vendorURL": "https://basuramoderna.cl",
        "licenseDescription": "This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org",
        "licenseInfoURL": "https://openfontlicense.org",
    }
    fb.setupCFF(nombres["psName"], {"FullName": nombres["fullName"]}, cadenas, {})
    fb.setupHorizontalMetrics(metricas)
    ascenso, descenso = math.ceil(alto_max + 20), math.floor(bajo_min - 20)
    fb.setupHorizontalHeader(ascent=ascenso, descent=descenso)
    fb.setupNameTable(nombres)
    fb.setupOS2(sTypoAscender=ascenso, sTypoDescender=descenso, sTypoLineGap=60, usWinAscent=ascenso, usWinDescent=-descenso,
                sxHeight=480, sCapHeight=ALTO_MAYUSCULA, achVendID="BSMD", fsType=0, fsSelection=0x40)
    fb.setupPost()
    # Rotación: cada carácter toma la variante siguiente a la del anterior (0→1→2→3→4→0)
    clases = []
    for v in range(VARIANTES):
        clases.append(f"@v{v} = [{' '.join(nombre_glifo(c, v) for c in CARACTERES)}];")
    reglas = "\n".join(f"    sub @v{v} @v0' by @v{v + 1};" for v in range(VARIANTES - 1))
    fea = "\n".join(clases) + f"\nlookup rotar {{\n{reglas}\n}} rotar;\nfeature calt {{ lookup rotar; }} calt;\n"
    addOpenTypeFeaturesFromString(fb.font, fea)
    DESTINO.mkdir(parents=True, exist_ok=True)
    otf = DESTINO / "RataRecorta-Regular.otf"
    fb.font.save(otf)
    web = TTFont(otf)
    web.flavor = "woff2"
    web.save(DESTINO / "RataRecorta-Regular.woff2")
    print(f"rata recorta: {len(orden)} glifos, {otf.stat().st_size // 1024} KB")


if __name__ == "__main__":
    construir(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rr/node_modules/@fontsource")
