"""Los códigos BMT/BMA son para siempre: lo nuevo recibe el número siguiente y nada se renumera.
    python3 herramientas/test_codigos.py
"""
from codigos import _numerar

# Lo guardado no cambia aunque el orden por fecha diga otra cosa; lo nuevo va al final, aunque sea más antiguo.
assert _numerar({"b": 1, "c": 2}, ["a", "b", "c", "d"]) == {"b": 1, "c": 2, "a": 3, "d": 4}
# Sin nada guardado se numera en orden, desde 1.
assert _numerar({}, ["x", "y"]) == {"x": 1, "y": 2}
# Un número roto (no entero) no se reutiliza ni rompe la cuenta: esa ficha recibe uno nuevo.
assert _numerar({"a": "?", "b": 5}, ["a", "b"]) == {"b": 5, "a": 6}
print("codigos: ok")
