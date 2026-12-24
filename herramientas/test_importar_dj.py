"""La pestaña «DJ» en bloques: cabeceras «## …» con su campo, filas libres, correo de dos columnas y bloques retirados.
    python3 herramientas/test_importar_dj.py
"""
from importar_dj import bloques

filas = [
    ["DJ TOLOZA · todos los diálogos", "campo (no cambiar)", "Para qué sirve"],
    [],
    ["## Pista · Entrada", "campo: pistaInicio", ""],
    ["¿UNA PISTA???"], [""], ["¡SE VIENE UNA PISTA!!!", ""], ["", ""],
    ["## Correo · Carta y respuesta", "campo: correo", ""],
    ["Querido DJ: ¿qué hago? —Yo, Quilpué", "¡NADA!!!"],
    ["## Consejo (retirado) · Entrada", "", ""],
    ["Esto no se usa"],
]
assert bloques(filas) == {
    "pistaInicio": ["¿UNA PISTA???", "¡SE VIENE UNA PISTA!!!"],
    "correo": [{"carta": "Querido DJ: ¿qué hago? —Yo, Quilpué", "respuesta": "¡NADA!!!"}],
}, bloques(filas)
print("importar_dj: ok")
