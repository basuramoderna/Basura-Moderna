"""Plantillas de Photoshop para dibujar a mano a Noise y a los jefes de NOISAAC (15.3).

    python3 herramientas/plantillas_noisaac.py armar CARPETA      # arma las plantillas .psd y las hojas .png
    python3 herramientas/plantillas_noisaac.py leer ARCHIVO.psd   # pasa lo dibujado a assets/noisaac/dibujos/

Cada plantilla es un personaje. Cada píxel del juego es un cuadrado de ESCALA × ESCALA en la plantilla, para
dibujar cómodo con el lápiz y la cuadrícula. «leer» toma la capa «DIBUJA AQUÍ», mira el centro de cada
cuadrado de cada recuadro y guarda un .png por cuadro, del tamaño exacto del juego. Después,
herramientas/sprites_noisaac.py usa esos .png en lugar de los dibujos hechos por código.
"""
import math
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
DIBUJOS = RAIZ / "assets/noisaac/dibujos"
ESCALA = 10
MARGEN, ESPACIO, ALTO_ROTULO, ANCHO_MIN = 60, 50, 64, 1500
LETRA = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
NEGRITA = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

GENERAL = [
    "CÓMO SE USA (léelo una vez, después ya no hace falta):",
    "1. Dibuja SOLO en la capa «DIBUJA AQUÍ». Las otras capas son ayudas: no las muevas ni borres.",
    "2. Cada cuadrito gris de la cuadrícula es UN píxel del juego. Pinta cuadritos enteros con el Lápiz (B) de 10 px.",
    "   Para que el lápiz calce solo: Edición > Preferencias > Guías, cuadrícula: «cada 10 píxeles», subdivisiones 1;",
    "   y Vista > Mostrar > Cuadrícula + Vista > Ajustar a > Cuadrícula. Si un cuadrito queda a medias, vale el color del centro.",
    "3. Dibuja dentro del recuadro rojo de cada cuadro. Lo que quede afuera no entra al juego.",
    "4. Todo MIRA A LA DERECHA (el juego lo da vuelta solo). El fondo queda transparente: no pintes el fondo.",
    "5. La capa «Referencia» es el dibujo de ahora, a media luz: úsala de guía o apágala (el ojito). Los colores son libres.",
    "6. Consejo: un contorno oscuro de 1 píxel alrededor ayuda a que se lea sobre el piso. La sombra la pone el juego.",
    "7. Guarda el .psd tal cual (Archivo > Guardar) y devuélvelo a la carpeta. Nosotros lo pasamos al juego.",
]

DIRS = {"abajo": "mirando hacia abajo (de frente)", "arriba": "mirando hacia arriba (de espaldas)", "lado": "de lado, mirando a la derecha"}
PASO = ["parado", "un pie adelante", "parado", "el otro pie adelante"]
TIRO = {"abajo": "boca abierta; en el 2 y el 4 cierra los ojos", "arriba": "de espaldas no se ve la cara: puede quedar igual que arriba",
        "lado": "puedes abrirle la boca o dejarlo igual"}


def personajes():
    """[(id, título, notas, [(título del grupo, [(sprite, rótulo), ...]), ...]), ...] en el orden del juego."""
    noise_grupos = []
    for d, texto in DIRS.items():
        noise_grupos.append((f"Cabeza {texto} · el pelo de estática cambia un poco en cada cuadro (se pasan solos, en loop)",
                             [(f"noise-cabeza-{d}-{c}", f"{c + 1} de 4") for c in range(4)]))
        noise_grupos.append((f"Cabeza {texto} · DISPARANDO ({TIRO[d]})",
                             [(f"noise-cabeza-{d}-tiro-{c}", f"{c + 1} de 4") for c in range(4)]))
    for d, texto in DIRS.items():
        noise_grupos.append((f"Cuerpo {texto} · caminando, 4 pasos en loop",
                             [(f"noise-cuerpo-{d}-{c}", f"{c + 1}: {PASO[c]}") for c in range(4)]))
    lista = [("noise", "NOISE", [
        "Noise se arma con dos piezas: la CABEZA va encima del CUERPO, centradas.",
        "La parte de abajo de la cabeza tapa los 4 píxeles de arriba del cuerpo: es la línea verde de los recuadros.",
        "Para la izquierda el juego usa el dibujo «de lado» dado vuelta.",
    ], noise_grupos)]
    datos = (RAIZ / "js/noisaac/datos.js").read_text(encoding="utf-8")
    jefes = re.findall(r'^\s+(\w+):\s+\{ nombre: "([^"]+)", frase: "([^"]+)", vida: \d+, r: (\d+)', datos, re.M)
    cuadros = set(atlas())
    for idj, nombre, frase, r in jefes:
        if idj == "daemon":
            grupos = [("Fase 1, 2 y 3 · cada fase más rota que la anterior; los dos cuadros de cada fase se alternan",
                       [(f"jefe-daemon-f{f}-{c}", f"fase {f} · {'A' if c == 0 else 'B'}") for f in (1, 2, 3) for c in (0, 1)]),
                      ("Retrato (sale en el álbum)", [("jefe-daemon-0", "A"), ("jefe-daemon-1", "B")])]
        else:
            fila = [(f"jefe-{idj}-0", "A · quieto"), (f"jefe-{idj}-1", "B · se alterna con A")]
            if f"jefe-{idj}-ataque" in cuadros:
                fila.append((f"jefe-{idj}-ataque", "AVISO · la pose justo antes de atacar"))
            grupos = [("Los cuadros A y B se alternan solos (respira, se mueve). El AVISO sale un momento antes de cada ataque: exagéralo", fila)]
            if f"jefe-{idj}-cola" in cuadros:
                grupos.append(("Cola · un pedazo que se repite detrás de la cabeza", [(f"jefe-{idj}-cola", "pedazo de cola")]))
        notas = [f"«{frase}»"]
        if int(r):
            notas.append("El círculo punteado azul es donde le llegan los disparos: el cuerpo debería llenarlo.")
        lista.append((idj, nombre, notas, grupos))
    return lista


def atlas():
    import json
    s = (RAIZ / "js/noisaac/atlas.js").read_text(encoding="utf-8")
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def actual(nombre, cache={}):
    if not cache:
        img = Image.open(RAIZ / "assets/noisaac/atlas.webp").convert("RGBA")
        cache.update({k: img.crop((x, y, x + w, y + h)) for k, (x, y, w, h) in atlas().items()})
    return cache[nombre]


def envolver(dibujo, texto, letra, ancho):
    lineas, linea = [], ""
    for palabra in texto.split(" "):
        prueba = (linea + " " + palabra).strip()
        if dibujo.textlength(prueba, font=letra) > ancho and linea:
            lineas.append(linea)
            linea = palabra
        else:
            linea = prueba
    return lineas + [linea]


def diagramar(grupos):
    """Dónde va cada recuadro: [(sprite, rótulo, x, y, w, h)], los títulos de grupo y el ancho total."""
    cajas, titulos, y = [], [], 0
    ancho = max(ANCHO_MIN, min(2200, max(sum(actual(s).width * ESCALA + ESPACIO for s, _ in fila) for _, fila in grupos)) + 2 * MARGEN)
    for titulo, fila in grupos:
        titulos.append((titulo, y))
        y += ALTO_ROTULO
        x, alto = MARGEN, 0
        for sprite, rotulo in fila:
            w, h = actual(sprite).width * ESCALA, actual(sprite).height * ESCALA
            if x + w > ancho - MARGEN:
                x, y = MARGEN, y + alto + ALTO_ROTULO
                alto = 0
            cajas.append((sprite, rotulo, x, y + 34, w, h))
            x += w + ESPACIO
            alto = max(alto, h + 34)
        y += alto + ESPACIO
    return cajas, titulos, ancho, y


def armar(carpeta):
    from psd_tools import PSDImage
    from psd_tools.api.layers import PixelLayer
    from psd_tools.constants import Compression
    carpeta = Path(carpeta)
    carpeta.mkdir(parents=True, exist_ok=True)
    chica, media, grande = (ImageFont.truetype(LETRA, 20), ImageFont.truetype(NEGRITA, 22), ImageFont.truetype(NEGRITA, 46))
    hechos = []
    for i, (idp, nombre, notas, grupos) in enumerate(personajes()):
        cajas, titulos, ancho, alto_cuerpo = diagramar(grupos)
        # cabecera: título, notas del personaje y las instrucciones generales
        borrador = ImageDraw.Draw(Image.new("L", (1, 1)))
        lineas = [(grande, f"NOISAAC · {nombre}", 64)]
        for n in notas:
            lineas += [(media, t, 32) for t in envolver(borrador, n, media, ancho - 2 * MARGEN)]
        lineas.append((chica, "", 16))
        for g in GENERAL:
            lineas += [(chica, t, 28) for t in envolver(borrador, g, chica, ancho - 2 * MARGEN)]
        cabeza = MARGEN + sum(a for _, _, a in lineas) + 40
        alto = cabeza + alto_cuerpo + MARGEN
        fondo = Image.new("RGBA", (ancho, alto), (236, 233, 226, 255))
        guias = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
        reja = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
        ref = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
        g, f, r = ImageDraw.Draw(guias), ImageDraw.Draw(fondo), ImageDraw.Draw(reja)
        y = MARGEN
        for letra, t, a in lineas:
            g.text((MARGEN, y), t, font=letra, fill=(20, 18, 24, 255))
            y += a
        for titulo, ty in titulos:
            g.text((MARGEN, cabeza + ty + 18), titulo, font=media, fill=(170, 20, 20, 255))
        for sprite, rotulo, x, y0, w, h in cajas:
            y0 += cabeza
            f.rectangle((x, y0, x + w - 1, y0 + h - 1), fill=(255, 255, 255, 255))
            for k in range(0, w + 1, ESCALA):
                r.line((x + k, y0, x + k, y0 + h), fill=(150, 150, 160, 110))
            for k in range(0, h + 1, ESCALA):
                r.line((x, y0 + k, x + w, y0 + k), fill=(150, 150, 160, 110))
            g.rectangle((x - 3, y0 - 3, x + w + 2, y0 + h + 2), outline=(220, 30, 30, 255), width=3)
            g.text((x, y0 - 30), rotulo, font=chica, fill=(20, 18, 24, 255))
            g.line((x + w // 2, y0 - 8, x + w // 2, y0 - 2), fill=(220, 30, 30, 255), width=2)  # marca del centro
            if sprite.startswith("noise-cabeza"):
                g.line((x, y0 + h - 4 * ESCALA, x + w, y0 + h - 4 * ESCALA), fill=(30, 160, 60, 255), width=2)
            if sprite.startswith("noise-cuerpo"):
                g.line((x, y0 + 4 * ESCALA, x + w, y0 + 4 * ESCALA), fill=(30, 160, 60, 255), width=2)
            ref.alpha_composite(actual(sprite).resize((w, h), Image.NEAREST), (x, y0))
        # círculo de golpe de los jefes
        if idp != "noise":
            m = re.search(rf'^\s+{idp}:\s+\{{.*?r: (\d+)', (RAIZ / "js/noisaac/datos.js").read_text(encoding="utf-8"), re.M)
            rr = int(m.group(1)) * ESCALA if m else 0
            for sprite, rotulo, x, y0, w, h in cajas:
                if rr and not sprite.endswith("-cola"):
                    cx, cy = x + w // 2, y0 + cabeza + h // 2
                    for ang in range(0, 360, 8):
                        a0, a1 = math.radians(ang), math.radians(ang + 4)
                        g.line((cx + rr * math.cos(a0), cy + rr * math.sin(a0), cx + rr * math.cos(a1), cy + rr * math.sin(a1)), fill=(40, 110, 230, 255), width=3)
        # la referencia a media luz
        ref.putalpha(ref.getchannel("A").point(lambda v: v * 40 // 100))
        psd = PSDImage.new("RGBA", (ancho, alto))
        for nombre_capa, imagen in [("Fondo (no dibujar)", fondo), ("Referencia: dibujo de ahora (apágala si quieres)", ref),
                                    ("DIBUJA AQUÍ", Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))),
                                    ("Cuadrícula: 1 cuadrito = 1 píxel", reja), ("Guías y textos (no dibujar)", guias)]:
            caja = imagen.getbbox() or (0, 0, 1, 1)  # cada capa solo del tamaño de lo que tiene: el .psd pesa mucho menos
            psd.append(PixelLayer.frompil(imagen.crop(caja), psd, nombre_capa, caja[1], caja[0], Compression.ZIP))
        # la imagen ya armada que guarda el .psd (la vista previa de Drive y de Finder), comprimida
        plana = fondo.copy()
        for capa in (ref, guias):  # sin la cuadrícula: comprime mucho mejor y es solo la vista previa
            plana.alpha_composite(capa)
        psd.low_level.image_data.compression = Compression.ZIP
        psd.low_level.image_data.set_data([c.tobytes() for c in plana.split()], psd.low_level.header)
        base = f"{i:02d} {nombre.title()}"
        psd.save(carpeta / f"NOISAAC {base} - plantilla.psd")
        hoja(cajas, cabeza, ancho, alto, fondo, guias).save(carpeta / f"NOISAAC {base} - sprites de ahora.png")
        hechos.append(base)
    return hechos


def hoja(cajas, cabeza, ancho, alto, fondo, guias):
    """La hoja de sprites de ahora, con los mismos rótulos que la plantilla (para mirar, no para editar)."""
    img = fondo.copy()
    for sprite, _, x, y0, w, h in cajas:
        img.alpha_composite(actual(sprite).resize((w, h), Image.NEAREST), (x, y0 + cabeza))
    img.alpha_composite(guias)
    return img.convert("RGB")


def leer(ruta_psd):
    """Lee lo dibujado en «DIBUJA AQUÍ» y guarda un .png por cuadro en assets/noisaac/dibujos/."""
    from psd_tools import PSDImage
    psd = PSDImage.open(ruta_psd)
    capa = next((c for c in psd if c.name.strip().upper().startswith("DIBUJA")), None)
    if capa is None:
        sys.exit("No encontré la capa «DIBUJA AQUÍ» en " + str(ruta_psd))
    dibujo = Image.new("RGBA", psd.size, (0, 0, 0, 0))
    pix = capa.topil()
    if pix is not None:
        dibujo.alpha_composite(pix.convert("RGBA"), (capa.left, capa.top))
    # el personaje sale del nombre del archivo («NOISAAC 03 Rey Rata - plantilla.psd») o de su número
    numero = int(Path(ruta_psd).name.split()[1])
    idp, _, _, grupos = personajes()[numero]
    cajas, _, _, alto_cuerpo = diagramar(grupos)
    cabeza = psd.size[1] - alto_cuerpo - MARGEN
    DIBUJOS.mkdir(parents=True, exist_ok=True)
    guardados = []
    for sprite, _, x, y0, w, h in cajas:
        y0 += cabeza
        celda = dibujo.crop((x, y0, x + w, y0 + h))
        if not celda.getbbox():
            continue  # cuadro sin dibujar: queda el de ahora
        chico = Image.new("RGBA", (w // ESCALA, h // ESCALA))
        for py in range(chico.height):
            for px in range(chico.width):
                p = celda.getpixel((px * ESCALA + ESCALA // 2, py * ESCALA + ESCALA // 2))
                chico.putpixel((px, py), p if p[3] >= 128 else (0, 0, 0, 0))
        chico.save(DIBUJOS / f"{sprite}.png")
        guardados.append(sprite)
    print(f"{idp}: {len(guardados)} cuadros dibujados → assets/noisaac/dibujos/")
    return guardados


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("armar", "leer"):
        sys.exit(__doc__)
    if sys.argv[1] == "armar":
        print("\n".join(armar(sys.argv[2])))
    else:
        leer(sys.argv[2])
