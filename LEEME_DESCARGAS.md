# Emmanuel Optimizer — instaladores mediante GitHub Releases

La subida ya no usa Firebase Storage. Los instaladores se guardan como activos de GitHub Releases en el mismo repositorio.

## Configuración obligatoria en Vercel

En Vercel → proyecto `emmanueloptimizer` → Settings → Environment Variables, crea:

- `GITHUB_OWNER` = `cuenta212355-design`
- `GITHUB_REPO` = `emmanueloptimizer`
- `ADMIN_EMAIL` = correo verificado del administrador de Firebase Authentication.
- `GITHUB_TOKEN` = Fine-grained Personal Access Token limitado a este repositorio y con permiso **Contents: Read and write**.
- `FIREBASE_SERVICE_ACCOUNT_JSON` = contenido JSON completo de una cuenta de servicio de Firebase del proyecto `emmanueloptimizer`.

Crea el token en GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens. No lo pongas en archivos del sitio. Para la cuenta de servicio: Firebase Console → Project settings → Service accounts → Generate new private key. Copia el JSON completo como secreto de Vercel. Nunca subas ese JSON a GitHub.

Después de agregar las variables, haz un redeploy de Vercel.

## Subir los archivos al mismo repositorio

Reemplaza `admin.html`, `README.md` y `LEEME_DESCARGAS.md`; agrega `package.json` y la carpeta `api/`. Mantén `index.html`, `firebase-config.js` y el archivo de verificación de Google. Sube todo a la raíz de `main`.

## Publicar

Abre `/admin.html`, inicia sesión con el usuario autorizado de Firebase Authentication, escribe versión y novedades, selecciona el instalador y pulsa **Subir a GitHub y publicar**. La página principal recibe el enlace a través de Firestore.

La función admite archivos de hasta **4 MB** por los límites de carga de Vercel Functions. Para archivos más grandes, usa la pestaña **Pegar enlace** con una URL HTTPS directa.

La función verifica el ID token de Firebase y compara el correo verificado con `ADMIN_EMAIL` antes de usar el token privado de GitHub. El token de GitHub nunca se envía al navegador.

Conserva tus reglas de Firestore actuales: la web necesita lectura pública de `config/descarga`, y solo el administrador debe poder escribirlo. No reemplaces todas las reglas sin revisar las demás colecciones que utiliza la web.
