"""Construye todo lo que el sitio genera a partir de data/: una sola puerta de entrada.

    python3 herramientas/construir.py            todo (necesita internet para el espejo y Leaflet)
    python3 herramientas/construir.py --sin-red  solo lo que se hace sin internet

En GitHub se corre sola cada vez que cambia algo en main, incluso desde el panel
(.github/workflows/construir.yml), y guarda lo generado con un commit automático.

Pasos:
  paginas      partes compartidas de los HTML y versión del sitio (?v=)     paginas.py
  imagenes     miniaturas de afiches, copias locales de portadas, Leaflet   imagenes.py
  codigos      BMT#… de cada tocata y BMA#… de cada artista (data/codigos.json) codigos.py
  compartir    fichas con dirección propia (tocatas/BMT001/…, artistas/BMA001/…) compartir.py
  calendario   cartelera.ics para suscribirse                               calendario.py
  tipografias  versión web, licencia OFL y .zip de cada tipografía de Laucha  tipografias.py
  en_vivo      canciones de 66.6 EN VIVO bloqueadas fuera de YouTube (con internet)  en_vivo.py
  sitemap      sitemap.xml y robots.txt (18.11)                              sitemap.py
"""
import sys

import calendario
import cartelera_celu
import codigos
import compartir
import en_vivo
import imagenes
import importar_tocatas
import paginas
import sitemap
import tipografias
from comun import leer_json


def main():
    con_red = "--sin-red" not in sys.argv
    # 18.12: con venta propia, cada tocata dice cuántas personas caben (columna «Aforo» de la planilla)
    faltan = importar_tocatas.sin_aforo(leer_json("data/tocatas.json").get("tocatas", []))
    if faltan:
        sys.exit("Falta el aforo de estas tocatas con venta propia: " + ", ".join(faltan) + " (columna «Aforo» de la planilla)")
    paginas.generar()
    imagenes.generar(con_red)
    codigos.generar()
    compartir.generar()
    cartelera_celu.generar()
    calendario.generar()
    tipografias.generar()
    en_vivo.generar(con_red)
    sitemap.generar()


if __name__ == "__main__":
    main()
