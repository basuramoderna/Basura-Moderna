"""python3 herramientas/test_en_vivo.py — 66.6 EN VIVO marca las canciones bloqueadas fuera de YouTube."""
import unittest
from unittest import mock

import en_vivo


class Bloqueadas(unittest.TestCase):
    def test_marca_y_desmarca(self):
        datos = {"enVivo": {"temas": [{"id": "a", "segundos": 60}, {"id": "b", "segundos": 60, "bloqueado": True}, {"id": "c", "segundos": 60}]}}
        guardado = {}
        with mock.patch.object(en_vivo, "leer_json", return_value=datos), \
             mock.patch.object(en_vivo, "escribir_json", side_effect=lambda ruta, d: guardado.update(d)), \
             mock.patch.object(en_vivo, "se_puede_insertar", side_effect=lambda v: v != "a"):
            en_vivo.generar()
        self.assertEqual([t.get("bloqueado") for t in guardado["enVivo"]["temas"]], [True, None, None])


if __name__ == "__main__":
    unittest.main()
