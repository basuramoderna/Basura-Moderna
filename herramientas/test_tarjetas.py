"""Prueba de herramientas/tarjetas.py: cada TARJETA_<NOMBRE> encuentra a su artista, sin adivinar."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tarjetas import artista_de

A = [{"id": "flores", "nombre": "Flores"}, {"id": "floresalegria", "nombre": "Floresalegría"}, {"id": "la-bebe", "nombre": "La Bebé"},
     {"id": "seba-y-el-monstruo", "nombre": "Seba & el Monstruo"}, {"id": "seba-encina", "nombre": "Seba Encina"}]
assert artista_de("TARJETA_FLORES.png", A) == "flores"  # exacto antes que el que empieza igual
assert artista_de("TARJETA_LABEB_.jpg", A) == "la-bebe"  # la tilde perdida
assert artista_de("TARJETA_SEBAYELMONSTRUO.png", A) == "seba-y-el-monstruo"  # «&» como Y
assert artista_de("TARJETA_SEBA.png", A) is None  # dos posibles: no adivina
assert artista_de("TARJETA_PLACEHOLDER.png", A) == "placeholder"
print("test_tarjetas: ok")
