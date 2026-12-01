# GitAula frontend

SPA CSR con React 19, Vite, Material UI 9, React Router, TanStack Query, React Hook
Form y Zod. Mantiene las rutas españolas de navegación y los endpoints ingleses
existentes. La identidad sólo vive en memoria; la cookie HttpOnly la administra
el backend. No hay refresh token ni renovación automática de la sesión.

```bash
npm ci
npm run dev
npm test
npm run lint
npm run typecheck
npm run format:check
npm run build
```

Abrir `http://localhost:5173`. Vite envía `/api`, `/commissions`, `/projects`,
`/teams`, `/deliveries`, `/assignments` y `/users` a `http://localhost:8080`. Para otro puerto,
copiar `.env.example` a `.env` y ajustar `VITE_BACKEND_URL`. La configuración y
los contratos vigentes están en [CONTRATO_BACKEND_PENDIENTE.md](./CONTRATO_BACKEND_PENDIENTE.md).

El callback OAuth es `http://localhost:5173/auth/callback`. En Docker,
`BACKEND_PUBLIC_URL` y `FRONTEND_AUTH_CALLBACK_URL` deben ser alcanzables por el
navegador y GitHub. No usar el hostname interno del servicio Docker. La ruta de
retorno temporal se valida como interna, se guarda sin credenciales en
sessionStorage y se elimina al completar el acceso. localStorage sólo conserva
la preferencia visual `gitaula-theme`.

## Deploy en Vercel

Configurar el proyecto con **Root Directory** `gitaula-frontend`, **Framework
Preset** `Vite`, **Build Command** `npm run build` y **Output Directory** `dist`.
Vercel ejecuta los comandos dentro de **Root Directory**: la instalacion es
`npm ci`, sin agregar nuevamente `--prefix gitaula-frontend`.
El `vercel.json` de la raiz mantiene la misma configuracion que el de esta
subcarpeta para el despliegue mediante CLI desde la raiz del repositorio.
El archivo `vercel.json` fija el build, reenvía las rutas del backend a
`https://dsi-proyecto-backend.onrender.com` y permite abrir directamente las
rutas de React Router, incluido `/auth/callback`. Las reglas de `/api`,
`/commissions`, `/projects`, `/teams`, `/deliveries`, `/assignments` y `/users`
se evalúan antes del fallback de la SPA.

Las rutas base tienen reglas exactas ademas de sus comodines. Por ejemplo,
`/commissions` se reenvia a `/commissions`, sin agregar una barra final:
Spring distingue esa ruta de `/commissions/`. Las consultas (`userId`,
`page`, `size`, `q`) se conservan en el proxy.

Para usar este proxy, mantener las llamadas del frontend en el mismo origen:

```env
VITE_API_BASE_URL=/api
VITE_BUSINESS_API_BASE_URL=
```

Estos son también los valores por defecto si no se definen esas variables.
`VITE_BACKEND_URL` sólo configura el proxy local de Vite. Las variables `VITE_*`
se incorporan al build; después de cambiarlas o actualizar `vercel.json`,
crear un nuevo deployment.

Ambos archivos fijan `cleanUrls=false` para que el fallback a `/index.html`
funcione al entrar directamente a `/auth/callback` o cualquier otra ruta SPA.
El deployment debe incluir los archivos de configuracion actualizados.

En Render, configurar:

```env
BACKEND_PUBLIC_URL=https://dsi-proyecto-backend.onrender.com
FRONTEND_AUTH_CALLBACK_URL=https://2026-1c-frontend-dsi.vercel.app/auth/callback
CORS_ALLOWED_ORIGINS=https://2026-1c-frontend-dsi.vercel.app
AUTH_COOKIE_SECURE=true
AUTH_COOKIE_SAME_SITE=Lax
AUTH_COOKIE_DOMAIN=
```

Usar el dominio publico de **Production** para el callback. El alias
`2026-frontend-dsi-cdv9.vercel.app` tiene proteccion de autenticacion de Vercel;
no es el dominio publico usado en este despliegue.

La cookie de sesión se emite al canjear el `loginCode` a través del proxy.
Dejar `AUTH_COOKIE_DOMAIN` vacío permite que el navegador la asocie al dominio
del frontend que recibió la respuesta. El callback de GitHub App debe ser
`https://dsi-proyecto-backend.onrender.com/api/auth/github/callback`.

Tras desplegar, `/api/auth/me` debe responder JSON `401` sin una sesión o
`200` con una sesión válida. Un `404` de Vercel indica que no se aplicaron
las reglas del proxy; HTML de la SPA en esa ruta indica que cayó en el fallback.

Si el navegador pide `/src/main.jsx` en producción, se está publicando el HTML
fuente: revisar la carpeta raíz, el comando de build y la salida `dist`, y crear
un nuevo deployment.

## Organización

- `src/theme`: tema claro/oscuro, tipografía, densidad y overrides MUI.
- `src/app/router`: rutas anidadas y pantallas de error; páginas cargadas por demanda.
- `src/app/layout`: AppBar, cuenta, Drawer móvil/escritorio y breadcrumbs con nombres.
- `src/features/auth`: proveedor de sesión tipado, guard, login y callback OAuth.
- `src/features/{commissions,projects,teams,deliveries,notifications,github,dashboard}`:
  páginas, formularios, API y hooks de cada dominio.
- `src/shared/api`: HTTP cancelable, contratos Zod/TypeScript, query keys,
  invalidaciones y mutaciones protegidas por generación de sesión.
- `src/shared/ui`: estados, confirmaciones, avisos de cambios sin guardar,
  feedback y barrera de errores. Se retiró el CSS global anterior.
- `src/shared/lib`: IDs/fechas, etiquetas, mensajes de dominio y bindings de formularios.

Notificaciones, Mis comisiones, los TPs, las entregas y los participantes usan
búsqueda y paginación del servidor. La URL
conserva `q`, `page`, `size` y, para notificaciones, `status`. Buscar, cambiar de
filtro o tamaño vuelve a la primera página. El inicio muestra seis comisiones
con acceso al listado completo. La migración backend V7 añade índices para las
consultas paginadas; las respuestas de las dos listas cambiaron a un objeto con
contenido y totales, por lo que ambos proyectos deben actualizarse juntos.

Al ingresar se elige el rol: **alumno** o **docente** (`/login`). El primer
ingreso con un rol pasa por `/registro` (nombre y email opcional); hasta
completarlo no se puede entrar a la aplicación. Una cuenta puede registrarse con
ambos roles (por ejemplo, un ayudante de cátedra), pero cada sesión queda fija en
uno: la cabecera lo muestra y no se puede cambiar sin cerrar sesión. El backend
sólo autoriza comisiones donde la cuenta participa con el rol de la sesión. Las
notificaciones son generales de la cuenta. El código está en
`src/features/auth/` y `src/features/work-view/`.

El servidor decide permisos. El cliente consume `currentRole`, `allowedActions`
y los flags del equipo, y restringe visualmente las acciones. Un 403 muestra
acceso denegado sin cerrar sesión. Una falla de red conserva la identidad y el
borrador; un logout fallido permite reintentar sin anunciar éxito. BroadcastChannel
sincroniza la salida entre pestañas sin transmitir identidad ni credenciales.

## Entregas por equipo

Desde el TP se puede abrir el directorio de cada equipo en
`/equipos/:teamId/entregas`. Lista exclusivamente sus presentaciones, con la
consigna, vencimiento y rúbrica de cada entrega. Cada entrada abre
`/equipos/:teamId/entregas/:deliveryId`, con evaluación, actividad y métricas
independientes. La navegación muestra TP → Equipo → Entregas → nombre de la
entrega y permite regresar a ese equipo. Los enlaces históricos
`/entregas/:deliveryId` siguen funcionando con la misma jerarquía.

El docente evalúa cada presentación con la rúbrica de esa entrega cuando el
equipo la envía a revisión. El alumno accede al mismo directorio de su equipo.
Una ruta que combina una entrega con otro equipo muestra un error; el servidor
conserva los permisos por comisión y equipo. Las evaluaciones guardadas quedan
sólo para consulta hasta una nueva presentación de correcciones solicitadas.

## Verificación

```bash
npm run test:e2e
npm run test:live
```

Playwright usa Chrome instalado (`channel: chrome`) y arranca Vite si hace falta.
En otra máquina se puede instalar Chrome con `npx playwright install chrome`.
`test:e2e` intercepta la API únicamente dentro de tests y bloquea servicios
externos. Verifica recorridos docentes/alumnos y genera capturas en
`verification/screenshots`. `test:live` requiere el backend local en 8080: no
usa dobles y sólo verifica sesión anónima, logout anónimo y proxy/rutas protegidas.
No crea datos académicos, repositorios ni invitaciones en servicios reales.

La validación autenticada con OAuth y GitHub real requiere una cuenta, la App
instalada, template accesible, permisos de organización y webhook público. Es
una comprobación externa pendiente; no se considera cubierta por los dobles.

El detalle por etapa, decisiones y límites está al final de
[PLAN_REFACTOR_FRONTEND_MUI.md](./PLAN_REFACTOR_FRONTEND_MUI.md).


Los listados generales de TPs y entregas usan `GET /api/projects` y
`GET /api/deliveries`, con `page`, `size`, `q`, `role` y, para entregas,
`status=ALL|REVIEW|CHANGES_REQUESTED|APPROVED`. Dentro de cada comisión se usan
`GET /commissions/{id}/projects/search` y
`GET /commissions/{id}/participants/search`; la URL mantiene los filtros de
cada sección por separado con los prefijos `tps.` y `participantes.`.

Al entrar en Notificaciones se ejecuta una única lectura masiva por visita
(`PATCH /api/notifications/read-all`). Abarca toda la cuenta, independientemente
de la búsqueda o la página visible. Los avisos que llegan después permanecen
nuevos hasta la próxima visita o su lectura individual. Un fallo conserva el
estado real, muestra el error y permite reintentar. Los GET siguen siendo de
sólo lectura. La campana y las filas se actualizan al confirmar el servidor.

En Participantes, la acción para cambiar al docente conectado a Alumno está
deshabilitada. La API también rechaza ese cambio, incluso si hay otro docente
activo en la comisión. Se conserva la protección del último docente activo.


La pestaña Entregas de cada TP también pagina en el servidor mediante
`GET /projects/{id}/assignments/search`. Incluye búsqueda y tamaño de página
10/20/50; las nuevas entregas se muestran primero y crear una vuelve a la
primera página. La pestaña Rúbricas mantiene sus filtros independientes.
Cada entrega pagina sus presentaciones mediante
`GET /assignments/{id}/deliveries/search`, con búsqueda por equipo. La URL
conserva `entregas.page`, `rubricas.page` y
`presentaciones-{id}.page` por separado. El directorio del equipo utiliza
`GET /teams/{id}/assignments/search`, que excluye borradores y sólo devuelve
las presentaciones de ese equipo. Los permisos se verifican en la API.
