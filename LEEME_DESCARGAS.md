# Descarga de la app y precios — cómo funciona

## Qué se agregó
- **index.html**: nueva sección **App** (en el menú, entre *Planes* y *Gráficos*) con:
  - Tarjeta de descarga: versión, fecha, tamaño, novedades y huella SHA-256 (se llena sola desde el admin).
  - Precios de las keys: Mensual **$10**, Anual **$50**, De por vida **$100** (USD) y la versión gratis.
  - Los botones "Comprar key" usan el mismo carrito y el pedido por WhatsApp de siempre.
  - Las ofertas del admin también aplican a los planes de la app, y Mini Emmanuel ya conoce estos precios.
- **admin.html**: ahora tiene dos tarjetas: *Oferta actual* (con los 3 planes de la app agregados) e *Instalador de la app*.

## Publicar una actualización del instalador
1. Entra a `tusitio/admin.html` con tu correo y contraseña.
2. En **Instalador de la app** escribe la versión (ej. `5.5.1`) y las novedades (una por línea).
3. Elige el archivo `instalador alojado en MediaFire` y pulsa **Subir y publicar**.
4. Listo: la página muestra la nueva versión en segundos. Cada versión se guarda en `installers/v<versión>/`.
- *Guardar cambios sin subir* edita versión/novedades/visibilidad sin subir otro archivo.
- Quita la casilla *Descarga visible* para ocultar el botón sin borrar nada.

## Si no tienes Firebase Storage activo
Storage normalmente exige el plan **Blaze** (pago por uso, con cuota gratis). Si no lo quieres activar, usa la pestaña **Pegar enlace**
y pon un enlace directo (GitHub Releases, Google Drive, Mega…). Todo lo demás funciona igual.

## Reglas de Firebase (agrégalas a las que ya tienes; cambia TU_CORREO)
**Firestore** (la lectura pública de `config/descarga` es necesaria para que la página lo muestre):
```
match /config/{docId} {
  allow read: if true;
  allow write: if request.auth != null && request.auth.token.email == 'TU_CORREO@gmail.com';
}
```
**Storage**:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /installers/{version}/{file} {
      allow read: if true;
      allow write: if request.auth != null
                   && request.auth.token.email == 'TU_CORREO@gmail.com'
                   && request.resource.size < 200 * 1024 * 1024;
    }
  }
}
```

## Cambiar precios
- Página: `APP_PLANS` en `index.html` (busca `const APP_PLANS`).
- Admin (para las ofertas): lista `N` en `admin.html` (mismos nombres: `App Mensual`, `App Anual`, `App De por vida`).

## Avisos importantes
- **Clave de OpenRouter expuesta:** en `index.html` (`CHAT_IA.apiKey`, empieza con `sk-or-v1-5cb8…`) la clave está en texto plano y cualquiera
  puede verla desde el código de la página y gastar tu saldo. Revócala en openrouter.ai, crea otra y usa un `proxyUrl` (Cloudflare Worker o
  una función de Vercel) para que no quede en el HTML.
- **La app no se entera sola de esta descarga:** el aviso "Nueva versión" dentro de la app sale de tu panel del servidor (ver `LEEME_SERVIDOR.txt`
  de la app). Al subir una versión aquí, publica también el aviso allá con el mismo enlace.
- Si Windows o un antivirus muestra una alerta al ejecutar el instalador, tus clientes pueden comparar el SHA-256 de la página con el de su archivo.


Enlace de descarga del instalador (MediaFire):
https://www.mediafire.com/file/cgok16fi1d31zc9/instalador alojado en MediaFire/file
