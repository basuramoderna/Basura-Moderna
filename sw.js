// Guardián de caché de basuramoderna.cl (17.3). Un «service worker»: corre en el navegador de cada visita y
// decide, archivo por archivo, si lo saca de una copia guardada o lo pide a la red. No guarda nada de la persona:
// solo copias de archivos públicos del sitio (ver /privacidad). GitHub Pages guarda cada archivo solo 10 minutos,
// así que sin esto cada visita repetida volvía a preguntar por 60 a 90 archivos antes de pintar.
//   · .js y .css con ?v=<huella> (10 letras de su SHA-1, herramientas/paginas.py): ese contenido nunca cambia → de la copia.
//     Los que llevan la versión del sitio (?v=17.3) pasan directo: con ese sello sí podrían cambiar sin cambiar de nombre.
//   · Imágenes, letras y sonidos: de la copia al instante; si la copia tiene más de una hora, se renueva por detrás.
//   · Páginas y datos (data/*.json): primero la red, para que siempre estén al día; sin conexión, la última copia.
//   · Todo lo demás (videos, otros sitios, formularios, pedidos por partes): como si esto no existiera.
// Cada caché tiene un tope de archivos: cuando se pasa, se van los más antiguos.
const CACHES = { estatico: ["bm-estatico-1", 150], imagenes: ["bm-imagenes-1", 250], red: ["bm-red-1", 80] };
const HORA = 3600e3;
let olvidar = false;  // la persona apretó «borrar» en /privacidad: desde ya no se guarda nada (la página sigue abierta)
const borrarTodo = async () => { for (const nombre of await caches.keys()) if (nombre.startsWith("bm-")) await caches.delete(nombre); };
self.addEventListener("message", evento => { if (evento.data === "borrar") { olvidar = true; evento.waitUntil(borrarTodo()); } });

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", evento => evento.waitUntil((async () => {
  const vigentes = Object.values(CACHES).map(([nombre]) => nombre);  // se van los de versiones anteriores de este archivo
  for (const nombre of await caches.keys()) if (nombre.startsWith("bm-") && !vigentes.includes(nombre)) await caches.delete(nombre);
  // El navegador pide la página a la red mientras despierta al guardián, en vez de esperarlo (en celulares lentos, cientos de ms)
  await self.registration.navigationPreload?.enable();
  await self.clients.claim();
})()));

self.addEventListener("fetch", evento => {
  const pedido = evento.request, url = new URL(pedido.url);
  if (olvidar || pedido.method !== "GET" || url.origin !== location.origin || pedido.headers.has("range") || url.pathname.endsWith("/sw.js")) return;
  if (pedido.mode === "navigate" || url.pathname.includes("/data/")) evento.respondWith(redPrimero(evento, CACHES.red));
  else if (/\.(?:js|css)$/.test(url.pathname) && /^[0-9a-f]{10}$/.test(url.searchParams.get("v"))) evento.respondWith(copiaPrimero(evento, CACHES.estatico));
  else if (/\.(?:webp|png|jpe?g|gif|svg|avif|ico|woff2?|ttf|otf|mp3)$/i.test(url.pathname)) evento.respondWith(alInstante(evento, CACHES.imagenes));
});

const sirve = respuesta => respuesta && respuesta.ok && respuesta.type === "basic";
async function guardar([nombre, tope], llave, respuesta) {
  const cache = await caches.open(nombre);
  await cache.put(llave, respuesta);
  const llaves = await cache.keys();  // en orden de llegada
  if (llaves.length > tope) await Promise.all(llaves.slice(0, llaves.length - tope).map(vieja => cache.delete(vieja)));
}

// A la red, y la copia se guarda por detrás: la página recibe el archivo mientras llega, sin esperar a que se escriba.
async function traer(evento, cache, llave = evento.request) {
  const respuesta = await evento.preloadResponse || await fetch(evento.request);
  if (sirve(respuesta)) evento.waitUntil(guardar(cache, llave, respuesta.clone()).catch(() => {}));
  return respuesta;
}

async function copiaPrimero(evento, cache) {
  return await caches.match(evento.request, { cacheName: cache[0] }) || traer(evento, cache);
}

async function alInstante(evento, cache) {
  const copia = await caches.match(evento.request, { cacheName: cache[0] });
  if (!copia) return traer(evento, cache);
  const edad = Date.now() - Date.parse(copia.headers.get("date"));  // sin fecha: NaN, y se renueva
  if (!(edad < HORA)) evento.waitUntil(traer(evento, cache).catch(() => {}));
  return copia;
}

async function redPrimero(evento, cache) {
  const url = new URL(evento.request.url);
  // Las páginas se guardan sin lo que va después del «?»: ahí puede ir la clave de unas entradas (ticketera?entradas=…),
  // y el archivo es el mismo con o sin eso.
  const llave = evento.request.mode === "navigate" ? url.origin + url.pathname : evento.request;
  try {
    return await traer(evento, cache, llave);
  } catch (error) {
    const copia = await caches.match(llave, { cacheName: cache[0] });
    if (copia) return copia;
    throw error;
  }
}
