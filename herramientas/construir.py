"""Construye todo lo que el sitio genera a partir de data/: una sola puerta de entrada.

    python3 herramientas/construir.py            todo (necesita internet para el espejo y Leaflet)
    python3 herramientas/construir.py --sin-red  solo lo que se hace sin internet

En GitHub se corre sola cada vez que cambia algo en main, incluso desde el panel
(.github/workflows/construir.yml), y guarda lo generado con un commit automático.

Pasos:
  paginas      partes compartidas de los HTML y versión del sitio (?v=)     paginas.py
  imagenes     miniaturas de afiches, copias locales de portadas, Leaflet   imagenes.py
  codigos      BMT#… de cada tocata y BMA#… de cada artista (data/codigos.json) codigos.py
  compartir    fichas con dirección propia (tocatas/BMT001/…, BMA001/…)      compartir.py
               y las páginas viejas de t/, que mandan a la nueva
  calendario   cartelera.ics para suscribirse                               calendario.py
  tipografias  versión web, licencia OFL y .zip de cada tipografía de Laucha  tipografias.py
"""
import sys

import calendario
import codigos
import compartir
import imagenes
import paginas
import tipografias


def main():
    con_red = "--sin-red" not in sys.argv
    paginas.generar()
    imagenes.generar(con_red)
    codigos.generar()
    compartir.generar()
    calendario.generar()
    tipografias.generar()


if __name__ == "__main__":
    main()
