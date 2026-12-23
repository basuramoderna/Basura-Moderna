"""python3 herramientas/test_en_vivo.py — lectura de la lista de 66.6 EN VIVO."""
import json
import unittest

from en_vivo import temas_de


class Temas(unittest.TestCase):
    def test_lee_videos_y_salta_los_sin_duracion(self):
        datos = {"a": [{"playlistVideoRenderer": {"videoId": "x1", "lengthSeconds": "61", "title": {"runs": [{"text": "Uno"}, {"text": " y dos"}]}}},
                       {"playlistVideoRenderer": {"videoId": "x2", "title": {"runs": [{"text": "Privado"}]}}}]}
        html = "<script>var ytInitialData = " + json.dumps(datos) + ";</script>"
        self.assertEqual(temas_de(html), [{"id": "x1", "titulo": "Uno y dos", "segundos": 61}])
        self.assertEqual(temas_de("<html>nada</html>"), [])


if __name__ == "__main__":
    unittest.main()
