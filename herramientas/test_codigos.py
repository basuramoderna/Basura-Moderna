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

# 13.9: cada publicación de Laucha tiene su código LAU-00n fijo, único y con ese formato
# (si falta, editorial.js usa el puesto en la lista, que cambia al reordenar: mejor escribirlo).
import json, re
from pathlib import Path
editorial = json.loads((Path(__file__).parent.parent / "data/editorial.json").read_text(encoding="utf-8"))
# Por lista: las publicaciones reales pueden volver a empezar en LAU-001 cuando reemplacen a los ejemplos.
for clave in ("ejemplos", "publicaciones"):
    lau = [o["codigo"] for o in editorial.get(clave, []) if o.get("codigo")]
    assert all(re.fullmatch(r"LAU-\d{3}", c) for c in lau), (clave, lau)
    assert len(lau) == len(set(lau)), "código LAU repetido en " + clave + ": " + str(lau)
print("codigos: ok")
