"""python3 herramientas/test_importar_artistas.py — géneros de la columna «Descripción»."""
import unittest

from importar_artistas import generos


class Generos(unittest.TestCase):
    def test_unifica_y_sin_repetir(self):
        self.assertEqual(generos("[[midwestemo]] ; [[INDIE ROCK]] [[MIDWEST-EMO]]"), (["MIDWEST-EMO", "INDIE-ROCK"], ""))

    def test_marcas_y_restos_no_son_descripcion(self):
        self.assertEqual(generos("[reemplazar] no tocó"), ([], ""))
        self.assertEqual(generos("[["), ([], ""))

    def test_texto_suelto_se_queda(self):
        self.assertEqual(generos("Banda de Quilpué"), ([], "Banda de Quilpué"))


if __name__ == "__main__":
    unittest.main()
