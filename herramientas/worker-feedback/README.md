# Worker de los formularios (feedback y registro)

Mientras `data/sitio.json` tenga `"feedback": ""`, el formulario de basuramoderna.cl/feedback abre el
correo de quien reporta con el texto listo (los pantallazos se adjuntan a mano). Para que llegue solo,
con los pantallazos adjuntos, hay que publicar este Worker una vez:

1. **Llave de Resend.** En resend.com → API Keys → *Create API Key*, permiso **Sending access**,
   dominio `basuramoderna.cl`. Copiarla (se ve una sola vez). «Enable receiving» sigue apagado.
2. **Crear el Worker.** En Cloudflare → Workers & Pages → *Create* → *Hello World*, nombre
   `bm-feedback`. *Edit code*, borrar lo que trae, pegar `worker.js` y *Deploy*.
3. **Secreto.** En el Worker → Settings → Variables and Secrets → *Add* → tipo **Secret**,
   nombre `RESEND_API_KEY`, valor: la llave del paso 1.
4. **Dirección.** Copiar la dirección del Worker (`https://bm-feedback.<cuenta>.workers.dev`),
   agregarle `/feedback` y ponerla en `data/sitio.json` → `"feedback"`.

5. **Para /registro (fotos de tocatas):** en Cloudflare → R2 → *Create bucket*, nombre
   `bm-registros`. En el Worker → Settings → Bindings → *Add* → **R2 bucket**, nombre de la
   variable `REGISTROS`, bucket `bm-registros`. Poner la dirección del Worker terminada en
   `/registro` en `data/sitio.json` → `"registro"` (la de feedback termina en `/feedback`).
   Los .zip quedan en R2 ordenados por tocata; se descargan desde ahí y, después de elegir las fotos,
   se borran (así lo promete /privacidad).

Los correos llegan a contacto@basuramoderna.cl desde `feedback@basuramoderna.cl`. Si la persona dejó
su correo, «Responder» le contesta directo.

Prueba local de la parte que revisa el formulario: `node --test herramientas/worker-feedback/worker.test.mjs`.

## Venta de entradas (13.0)

El mismo Worker cobra las entradas con Flow. Se configura una vez:

1. **Código:** volver a pegar `worker.js` completo en *Edit code* y *Deploy* (cada vez que cambie).
2. **Base de ventas:** Storage & databases → D1 → *Create* `bm-entradas`. En el Worker → Settings →
   Bindings → *Add* → D1 database, variable `VENTAS`. La tabla se crea sola con el primer pedido.
3. **Secretos** (Settings → Variables and Secrets, tipo Secret):
   - `FLOW_API_KEY`, `FLOW_SECRET_KEY`: flow.cl → Mis datos → Integraciones.
   - `BM1_PRIVADA`: abrir `herramientas/llave-entradas.html` en el navegador, *Crear la llave* y pegar
     la privada aquí. La pública va en `js/portero.js` (`LLAVES.BM1`). Se crea una sola vez.
   - `PUERTA_CLAVE`: la misma contraseña que se escribe en /portero. Con ella la puerta marca las
     entradas en la base compartida (13.1).
   - `CLAVE_PRUEBA` (opcional): cualquier palabra; con ella, `ticketera?prueba=<palabra>` puede comprar
     la tocata simulada para probar con plata real.
4. **Borrado automático:** Settings → Triggers → *Cron Triggers* → `0 9 * * *` (una vez al día). Borra
   nombre y correo de los pedidos 30 días después de cada tocata, como promete /privacidad.
5. En `data/sitio.json`, `"ventas"` es la dirección del Worker (sin ruta). Una tocata se vende aquí solo
   si tiene `ventaPropia: true` y precios (`tramos`); aforo por defecto 150 (`aforoPorTocata`).

Flujo: Ticketera → `/compra` (aparta en D1 y crea el pago en Flow) → la persona paga en Flow →
Flow avisa a `/flow/confirmacion` (se marca pagado, se numeran las entradas y sale el correo desde
entradas@ con el enlace) y la devuelve por `/flow/retorno` a `ticketera?entradas=<pedido>`, que
muestra las entradas con su QR firmado. Pruebas: `node --test herramientas/worker-feedback/worker.test.mjs`.

18.12: `/compra` exige `acepta: true` (la casilla de las condiciones de la página de entradas) y el correo de las
entradas repite las condiciones (`CONDICIONES` en `worker.js`). Publicar el Worker **después** de que el sitio 18.12
esté en línea: un Worker nuevo con el sitio viejo rechazaría todas las compras.
