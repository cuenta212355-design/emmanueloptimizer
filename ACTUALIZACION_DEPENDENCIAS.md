# Actualización de dependencias y avisos de Vercel

Cambios incluidos:
- Node.js fijado a la rama 22.x, requerida por Firebase Admin SDK 14.x.
- Firebase Admin actualizado a 14.5.1.
- Aprobación explícita de los scripts de instalación de @firebase/util@1.15.3 y protobufjs@7.6.6, que aparecieron en el registro de npm.
- `vercel.json` limpia las variables de caché incompatibles antes de ejecutar npm install, para evitar el aviso `Unknown env config "cache-dir"` cuando Vercel permite sobrescribir el comando de instalación.

Notas:
- El ZIP no incluye `node_modules` ni `package-lock.json`; Vercel resolverá e instalará las dependencias al desplegar.
- No se pudo ejecutar una instalación real ni confirmar el árbol final de dependencias porque el registro npm no estuvo accesible desde el entorno de preparación.
- Si el aviso `domexception` permanece tras el despliegue, comparte el nuevo log completo: será necesario identificar qué dependencia transitiva todavía lo solicita antes de forzar una sustitución.
- El aviso `cache-dir` puede seguir apareciendo si Vercel no aplica el `installCommand` del `vercel.json` o si el entorno vuelve a inyectar esa variable fuera del comando.
