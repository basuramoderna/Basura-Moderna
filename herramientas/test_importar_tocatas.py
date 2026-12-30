"""python3 herramientas/test_importar_tocatas.py — aforo y texto del afiche desde la planilla (18.12)."""
import unittest

from importar_tocatas import aplicar, sin_aforo


class Importar(unittest.TestCase):
    def test_vacio_deja_lo_de_antes_y_avisa_desconocidos(self):
        ts = [{"id": "a", "alt": "viejo"}, {"id": "b"}]
        filas = [{"ID (no tocar)": "a", "Texto del afiche": "", "Aforo": "1.200"},
                 {"ID (no tocar)": "b", "Texto del afiche": " Afiche  rojo. "}, {"ID (no tocar)": "z"}]
        self.assertEqual(aplicar(ts, filas), (2, ["z"]))
        self.assertEqual(ts, [{"id": "a", "alt": "viejo", "aforo": 1200}, {"id": "b", "alt": "Afiche rojo."}])

    def test_aforo_malo_falla(self):
        for malo in ("cien", "0"):
            with self.assertRaises(ValueError):
                aplicar([{"id": "a"}], [{"ID (no tocar)": "a", "Aforo": malo}])


class Aforo(unittest.TestCase):
    def test_venta_propia_pide_aforo(self):
        self.assertEqual(sin_aforo([{"id": "a", "ventaPropia": True}, {"id": "b", "ventaPropia": True, "aforo": 80},
                                    {"id": "c"}, {"id": "d", "ventaPropia": True, "aforo": "80"}]), ["a", "d"])


if __name__ == "__main__":
    unittest.main()
