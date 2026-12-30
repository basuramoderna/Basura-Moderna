"""python3 herramientas/test_compartir.py — datos de evento para Google en las fichas que vienen (18.12)."""
import json
import unittest

from compartir import evento_ld, previa_artista, previa_tocata

T = {"id": "x", "titulo": "T</script>", "fecha": "2027-01-09", "hora": "17:00", "sala": "S", "direccion": "Calle 1", "ciudad": "Valparaíso",
     "bandas": ["A"], "organiza": [], "afiche": "assets/afiches/x.webp",
     "tramos": [{"nombre": "P1", "precio": 5000, "agotado": True}, {"nombre": "G", "precio": 8000}]}


class Evento(unittest.TestCase):
    def test_proxima_con_hora_de_chile_y_precio_libre(self):
        texto = evento_ld(T, "tocatas/BMT001/t", "2026-12-30")
        self.assertNotIn("</script>", texto)
        d = json.loads(texto)
        self.assertEqual(d["startDate"], "2027-01-09T17:00:00-03:00")
        self.assertEqual(d["offers"]["price"], 8000)
        self.assertEqual(d["organizer"]["name"], "Basura Moderna")

    def test_agotada_liberada_pasada_y_sin_direccion(self):
        agotada = json.loads(evento_ld({**T, "tramos": [{"precio": 5000, "agotado": True}]}, "r", "2026-12-30"))
        self.assertTrue(agotada["offers"]["availability"].endswith("SoldOut"))
        libre = json.loads(evento_ld({**T, "tramos": None, "entradaLiberada": True}, "r", "2026-12-30"))
        self.assertEqual(libre["offers"]["price"], 0)
        self.assertIsNone(evento_ld(T, "r", "2027-02-01"))
        self.assertIsNone(evento_ld({**T, "direccion": ""}, "r", "2026-12-30"))


class Previa(unittest.TestCase):
    def test_tocata_escapa_enlaza_y_limpia_corchetes(self):
        t = {**T, "descripcion": "Con [[A]] <b>", "afiche": ""}
        h = previa_tocata(t, {"a": "artistas/BMA001/a"}, "alt")
        self.assertIn("<h1>T&lt;/script&gt;</h1>", h)
        self.assertIn('<a href="artistas/BMA001/a">A</a>', h)
        self.assertIn("Con A &lt;b&gt;", h)
        self.assertIn("9 de enero de 2027 · 17:00 h", h)

    def test_artista_lista_sus_tocatas(self):
        a = {"nombre": "A", "ciudad": "Quilpué", "region": "", "descripcion": "", "tocatas": [T], "afiches": [], "fotos": []}
        h = previa_artista(a, {"x": "tocatas/BMT001/t"})
        self.assertIn('<h2>Tocatas</h2><ul><li><a href="tocatas/BMT001/t">', h)
        self.assertNotIn("<h2>Afiches</h2>", h)


if __name__ == "__main__":
    unittest.main()
