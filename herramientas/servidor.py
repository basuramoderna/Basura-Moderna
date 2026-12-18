"""Servidor de prueba local que se porta como GitHub Pages (10.3).

    python3 herramientas/servidor.py          → http://localhost:8000
    python3 herramientas/servidor.py 8792     → otro puerto

Igual que basuramoderna.cl: sirve las páginas sin «.html» (/radio, /tocatas/BMT001/…, /artistas/BMA001/…)
y, si algo no existe, responde con 404.html (con su búsqueda de direcciones mal escritas).
El servidor que trae Python (python3 -m http.server) no hace ninguna de las dos cosas.
"""
import http.server
import os
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

RAIZ = Path(__file__).resolve().parent.parent


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(RAIZ), **kwargs)

    def _archivo(self):
        ruta = unquote(urlsplit(self.path).path)
        local = (RAIZ / ruta.lstrip("/")).resolve()
        if RAIZ not in local.parents and local != RAIZ:
            return None
        if local.is_dir():
            indice = local / "index.html"
            return indice if indice.is_file() else None
        if local.is_file():
            return local
        con_html = local.with_name(local.name + ".html")
        return con_html if con_html.is_file() else None

    def send_head(self):
        archivo = self._archivo()
        if archivo is None:
            pagina = (RAIZ / "404.html").read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(pagina)))
            self.end_headers()
            import io
            return io.BytesIO(pagina)
        partes = urlsplit(self.path)
        self.path = "/" + os.path.relpath(archivo, RAIZ).replace(os.sep, "/") + (("?" + partes.query) if partes.query else "")
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"Basura Moderna en http://localhost:{puerto}  (Ctrl + C para cerrar)")
    http.server.ThreadingHTTPServer(("", puerto), Manejador).serve_forever()
