"""Construye todo lo que el sitio genera a partir de data/: una sola puerta de entrada.

    python3 herramientas/construir.py            todo (necesita internet para el espejo y Leaflet)
    python3 herramientas/construir.py --sin-red  solo lo que se hace sin internet

En GitHub se corre sola cada vez que cambia algo en main, incluso desde el panel
(.github/workflows/construir.yml), y guarda lo generado con un commit automático.

Pasos:
  paginas      partes compartidas de los HTML y versión del sitio (?v=)     paginas.py
  imagenes     miniaturas de afiches, copias locales de portadas, Leaflet   imagenes.py
  compartir    t/<tocata>.html y t/artista-<id>.html con vista previa        compartir.py
  calendario   cartelera.ics para suscribirse                               calendario.py
"""
import sys

import calendario
import compartir
import imagenes
import paginas


def main():
    con_red = "--sin-red" not in sys.argv
    paginas.generar()
    imagenes.generar(con_red)
    compartir.generar()
    calendario.generar()


if __name__ == "__main__":
    main()
