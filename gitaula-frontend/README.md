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

La cabecera permite elegir vista Docente o Alumno. Inicio y Mis comisiones
consultan datos filtrados por ese rol en el servidor; la selección se mantiene
al navegar. Al cargar se elige Docente si tiene comisiones docentes activas y
Alumno en los demás casos. El selector no cambia los permisos por comisión.
Las notificaciones son generales de la cuenta. El código está en
`src/features/work-view/`.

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
