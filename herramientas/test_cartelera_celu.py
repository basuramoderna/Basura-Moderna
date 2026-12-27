"""Prueba de herramientas/cartelera_celu.py: qué fechas entran a la cartelera del celular y cómo se escriben.
Uso: python3 herramientas/test_cartelera_celu.py"""
import cartelera_celu as c

base = {"id": "2030-01-05-x", "titulo": "X", "fecha": "2030-01-05", "hora": "20:00", "direccion": "Calle 1", "entrada": "https://afuera",
        "otrasFechas": [{"fecha": "2030-01-12", "ciudad": "Viña"}, {"fecha": "2030-01-19", "visibleCartelera": False}]}
lista = list(c.agenda([base, {"id": "s", "fecha": "2030-01-01", "simulada": True}, {"id": "o", "fecha": "2030-01-02", "visibleCartelera": False}]))
assert [t["fecha"] for t in lista] == ["2030-01-05", "2030-01-12"], lista
assert lista[1]["ciudad"] == "Viña" and lista[1]["hora"] == "" and lista[1]["entrada"] == "", "la otra fecha no hereda hora, dirección ni venta"
assert c.pesos(5000) == "$5.000" and c.pesos(12500) == "$12.500"
assert c.fecha_larga("2027-01-09") == "sábado 9 de enero 2027" and c.fecha_corta("2026-12-05") == "5 dic 2026"
assert [c.cuenta(d) for d in (0, 1, 13)] == ["¡Es hoy!", "¡Es mañana!", "Faltan 13 días"]
assert c.entradas({"id": "no-existe", "entrada": "https://afuera"}) == ("https://afuera", True)
assert c.entradas({"id": "no-existe"}) == ("../ticketera", False)
html = c.proxima({**base, "bandas": ["A", "B"], "organiza": [{"nombre": "A"}], "tramos": [{"nombre": "Pre", "precio": 1000, "agotado": True}]}, 7, 3)
assert "Nº 007" in html and 'class=organiza' in html and "Agotada" in html and "Faltan 3 días" in html and 'target="_blank"' in html
assert "Se está cocinando" in c.sin_fechas() and c.despues([]) == ""
print("cartelera_celu: ok")
