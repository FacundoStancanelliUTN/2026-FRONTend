# 2026-1c-FRONTend-mn-grupo-12

La aplicacion React esta en [`gitaula-frontend`](gitaula-frontend).

## Despliegue en Vercel desde la raiz

El proyecto `cdv9/2026-frontend-dsi` tiene **Root Directory** configurado como
`gitaula-frontend`. Vercel ejecuta dentro de esa carpeta `npm ci` y
`npm run build`, y publica su `dist`. No agregar otro prefijo
`gitaula-frontend` a esos comandos.

El [`vercel.json`](vercel.json) de la raiz y el de la subcarpeta mantienen la
misma configuracion para el despliegue mediante CLI desde este repositorio.
Reenvian las rutas API a Render y resuelven las rutas de React Router mediante
`index.html`. Mantener **Root Directory** como `gitaula-frontend`.

La ruta `/auth/callback` debe abrir la aplicacion al entrar directamente.
Publicar solo los archivos del build sin las reglas de rutas causa un 404.
Ver [configuracion de URLs y autenticacion](gitaula-frontend/README.md#deploy-en-vercel).
