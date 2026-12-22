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
