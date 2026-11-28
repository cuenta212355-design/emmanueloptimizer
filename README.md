# Emmanuel Optimizer — Vercel

Proyecto estático listo para desplegar en Vercel. El botón de descarga apunta directamente a `EmmanuelOptimizer_Setup.exe` en la raíz del repositorio.

## Publicar
1. Sube el contenido de esta carpeta a la raíz de un repositorio de GitHub.
2. En Vercel, importa ese repositorio y despliega con Framework Preset `Other`, sin Build Command y Output Directory `.`.
3. Cada vez que tengas una nueva versión, reemplaza `EmmanuelOptimizer_Setup.exe` por el nuevo instalador conservando exactamente ese nombre y súbelo al mismo repositorio (commit/push). Vercel desplegará automáticamente la nueva versión si el proyecto está conectado al repositorio.

No hay panel de administración ni publicación desde Firebase. No cambies el nombre del EXE: el botón usa una ruta fija.
