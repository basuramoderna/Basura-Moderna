"""python3 herramientas/test_importar_artistas.py — géneros de la columna «Descripción» y las dos pestañas (18.11)."""
import os
import tempfile
import unittest

from importar_artistas import generos, leer


class Generos(unittest.TestCase):
    def test_unifica_y_sin_repetir(self):
        self.assertEqual(generos("[[midwestemo]] ; [[INDIE ROCK]] [[MIDWEST-EMO]]"), (["MIDWEST-EMO", "INDIE-ROCK"], ""))

    def test_marcas_y_restos_no_son_descripcion(self):
        self.assertEqual(generos("[reemplazar] no tocó"), ([], ""))
        self.assertEqual(generos("[["), ([], ""))

    def test_texto_suelto_se_queda(self):
        self.assertEqual(generos("Banda de Quilpué"), ([], "Banda de Quilpué"))



class DosPestanas(unittest.TestCase):
    def pestana(self, filas):
        f = tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8")
        f.write("ID (no tocar),Nombre,Tipo,Región\n" + "".join(",".join(fila) + "\n" for fila in filas))
        f.close()
        self.addCleanup(os.remove, f.name)
        return f.name

    def test_junta_musicales_y_visuales(self):
        musicales = self.pestana([("a", "Banda A", "musical", "Región de Valparaíso")])
        visuales = self.pestana([("b", "Dibujante B", "visual", "Región Metropolitana")])
        self.assertEqual([(a["id"], a["tipo"]) for a in leer([musicales, visuales])], [("a", "musical"), ("b", "visual")])

    def test_id_repetido_entre_pestanas_no_pasa(self):
        uno = self.pestana([("a", "Banda A", "musical", "")])
        otro = self.pestana([("a", "Otra A", "visual", "")])
        with self.assertRaises(ValueError):
            leer([uno, otro])


if __name__ == "__main__":
    unittest.main()
