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


    def test_lee_la_planilla_publicada(self):
        datos = {"enVivo": {"planilla": "https://ejemplo/pub?output=csv", "temas": [{"id": "a", "segundos": 60}]}}
        guardado = {}
        csv = "Vista,Título,Link de YouTube,Duración\n,uno - dos,https://youtu.be/BBBBBBBBBBB,1:05\n"
        respuesta = mock.MagicMock()
        respuesta.__enter__.return_value.read.return_value = csv.encode()
        with mock.patch.object(en_vivo, "leer_json", return_value=datos), \
             mock.patch.object(en_vivo, "escribir_json", side_effect=lambda ruta, d: guardado.update(d)), \
             mock.patch.object(en_vivo.urllib.request, "urlopen", return_value=respuesta), \
             mock.patch.object(en_vivo, "se_puede_insertar", return_value=True):
            en_vivo.generar()
        self.assertEqual(guardado["enVivo"]["temas"], [{"id": "BBBBBBBBBBB", "titulo": "UNO - DOS", "segundos": 65}])


if __name__ == "__main__":
    unittest.main()
