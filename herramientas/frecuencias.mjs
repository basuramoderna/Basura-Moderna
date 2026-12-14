// Frecuencias impresas: cifra las transmisiones secretas de la cabina de Warén FM.
//
// Los códigos («BM#…») solo existen en papel. Este script lee un archivo PRIVADO,
// herramientas/frecuencias-privadas.json (está en .gitignore: nunca se sube), y escribe
// data/frecuencias.json con la huella de cada código y su transmisión cifrada con el mismo código.
// En el sitio no queda escrito ningún código: hay que tenerlo para leer la transmisión.
//
// Formato del archivo privado:
//   { "frecuencias": [ { "codigo": "BM#…", "titulo": "…", "lineas": ["…", "…"] } ] }
//
// Uso (desde la carpeta del repositorio):  node herramientas/frecuencias.mjs
// Debe usar los mismos números que js/comun.js (FRECUENCIA).
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const FRECUENCIA = { vueltas: 150000, salId: "bm:frecuencia:id", salClave: "bm:frecuencia:clave" };
const raiz = new URL("..", import.meta.url);
const normalizar = texto => String(texto || "").toUpperCase().replace(/\s+/g, "");
const texto = s => new TextEncoder().encode(s);
const b64 = bytes => Buffer.from(bytes).toString("base64");

async function derivar(codigo, sal, uso) {
  const base = await crypto.subtle.importKey("raw", texto(codigo), "PBKDF2", false, ["deriveBits", "deriveKey"]);
  const parametros = { name: "PBKDF2", hash: "SHA-256", salt: texto(sal), iterations: FRECUENCIA.vueltas };
  return uso === "clave"
    ? crypto.subtle.deriveKey(parametros, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"])
    : crypto.subtle.deriveBits(parametros, base, 256);
}

const privadas = JSON.parse(readFileSync(new URL("herramientas/frecuencias-privadas.json", raiz), "utf8")).frecuencias;
const salida = [];
for (const { codigo, ...transmision } of privadas) {
  const limpio = normalizar(codigo);
  if (!/^BM#[A-Z0-9]{4,}$/.test(limpio)) throw new Error("Código con formato raro (debe ser BM# y letras o números)");
  const huella = Buffer.from(await derivar(limpio, FRECUENCIA.salId)).toString("hex");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const clave = await derivar(limpio, FRECUENCIA.salClave, "clave");
  const datos = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, clave, texto(JSON.stringify(transmision)));
  salida.push({ id: huella, iv: b64(iv), datos: b64(new Uint8Array(datos)) });
}
salida.sort((a, b) => a.id.localeCompare(b.id));  // el orden no delata el orden del archivo privado
writeFileSync(new URL("data/frecuencias.json", raiz), JSON.stringify({ frecuencias: salida }, null, 2) + "\n");
console.log(`frecuencias: ${salida.length} transmisiones cifradas en data/frecuencias.json`);
