"""python3 herramientas/test_importar_radio.py — la pestaña «Radio» de la planilla a 66.6 EN VIVO."""
import unittest

from importar_radio import segundos, temas, video

T, L, D = "Título (como sale en la radio)", "Link de YouTube", "Duración (m:ss)"


class Radio(unittest.TestCase):
    def test_links(self):
        for url in ["https://www.youtube.com/watch?v=LD2cY-UMZ4Q", "https://youtu.be/LD2cY-UMZ4Q?si=x", "https://m.youtube.com/watch?feature=x&v=LD2cY-UMZ4Q&list=PL1",
                    "https://www.youtube.com/shorts/LD2cY-UMZ4Q", "https://www.youtube.com/embed/LD2cY-UMZ4Q"]:
            self.assertEqual(video(url), "LD2cY-UMZ4Q", url)
        self.assertIsNone(video("https://www.youtube.com/playlist?list=PLQeGxsTShDws"))

    def test_duracion(self):
        self.assertEqual(segundos("4:53"), 293)
        self.assertEqual(segundos(" 1:02:03 "), 3723)
        self.assertEqual(segundos("10:05"), 605)
        for malo in ["", "4.53", "4:5", "0:00", "cuatro"]:
            self.assertIsNone(segundos(malo), malo)

    def test_filas(self):
        conocidos = {"AAAAAAAAAAA": {"id": "AAAAAAAAAAA", "titulo": "Viejo", "segundos": 60}, "CCCCCCCCCCC": {"id": "CCCCCCCCCCC", "titulo": "Bloqueada", "segundos": 90, "bloqueado": True}}
        filas = [{"Vista": "", T: "Nuevo título", L: "https://youtu.be/AAAAAAAAAAA", D: "1:05"},
                 {T: "Otra", L: "https://www.youtube.com/watch?v=BBBBBBBBBBB", D: ""},
                 {T: "Repetida", L: "https://youtu.be/AAAAAAAAAAA", D: "2:00"},
                 {T: "Sin link", L: "", D: "3:00"},
                 {T: "Mal", L: "https://vimeo.com/123", D: "3:00"},
                 {T: "", L: "https://youtu.be/CCCCCCCCCCC", D: "1:30"}]
        self.assertEqual(temas(filas, conocidos), [
            {"id": "AAAAAAAAAAA", "titulo": "NUEVO TÍTULO", "segundos": 65},     # la planilla manda, también en la duración
            {"id": "BBBBBBBBBBB", "titulo": "OTRA"},                              # sin duración: el sitio no la pone
            {"id": "CCCCCCCCCCC", "titulo": "BLOQUEADA", "segundos": 90, "bloqueado": True}])  # sin título usa el que tenía

    def test_borrar(self):  # 18.11: «BORRAR» en COMENTARIOS la saca; «REVISAR…» no
        filas = [{T: "Fuera", L: "https://youtu.be/DDDDDDDDDDD", D: "1:00", "COMENTARIOS RANDOM": "BORRAR"},
                 {T: "Queda", L: "https://youtu.be/EEEEEEEEEEE", D: "1:00", "COMENTARIOS RANDOM": "REVISAR SI NO GUEBEA"}]
        self.assertEqual([t["id"] for t in temas(filas, {})], ["EEEEEEEEEEE"])

    def test_frecuencia(self):  # 19.5: de la celda vale la letra; vacía o rara, solo en la 66.6X
        filas = [{T: "a", L: "https://youtu.be/AAAAAAAAAAA", D: "1:00", "Frecuencia (A, B, C, D o E)": "C · RADIO MEMZ"},
                 {T: "b", L: "https://youtu.be/BBBBBBBBBBB", D: "1:00", "Frecuencia (A, B, C, D o E)": ""},
                 {T: "c", L: "https://youtu.be/CCCCCCCCCCC", D: "1:00", "Frecuencia (A, B, C, D o E)": "z"}]
        self.assertEqual([t.get("frecuencia") for t in temas(filas, {})], ["C", None, None])

if __name__ == "__main__":
    unittest.main()
