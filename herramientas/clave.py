import re, unicodedata
def clave(nombre):
    s = re.sub(r"\s*\(dj set\)\s*$", "", nombre.strip(), flags=re.I)
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c)).replace("&", " y ")
    return re.sub(r"[^a-z0-9]", "", s)
def slug(nombre):
    s = re.sub(r"\s*\(dj set\)\s*$", "", nombre.strip(), flags=re.I)
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c)).replace("&", "y")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
