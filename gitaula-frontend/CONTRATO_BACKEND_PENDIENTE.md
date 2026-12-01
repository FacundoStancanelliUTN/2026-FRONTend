# Contrato vigente del backend

La autenticación e integración GitHub usan el prefijo `/api`; las rutas de negocio no lo usan. El cliente separa ambos orígenes y envía siempre la cookie de sesión.

| Área | Rutas disponibles | Observaciones para el frontend |
| --- | --- | --- |
| Autenticación | `/api/auth/*` | La sesión actual devuelve `userId`, necesario en las rutas de negocio. |
| Comisiones | `GET /commissions?userId={id}`, `GET /commissions/{id}`, `POST /commissions` | El alta requiere `creatorUserId`; los términos son `FIRST_TERM`, `SECOND_TERM` o `ANNUAL`. |
| Participantes | `GET /commissions/{id}/participants`, `PATCH /commissions/{id}/participants/{userId}`, `POST /commissions/{id}/enrollments` | Un miembro activo puede listarlos; sólo un docente puede inscribir, cambiar rol o desactivar. El body de actualización incluye `role` y `status`. |
| Proyectos | `GET` y `POST /commissions/{id}/projects`, `GET /projects/{id}` | El alta usa `projectName`, `description`, `teamFormationMode` y, si corresponde, `teamFormationDeadline`. |

La sesión está representada por una cookie HttpOnly. El backend verifica que el `userId` consultado coincida con esa sesión y que el usuario tenga una inscripción activa antes de devolver datos de una comisión o sus TPs.

## Ciclo académico

- `PATCH /projects/{id}`: edición de TP, incluyendo `dueDate`, `type` (`GROUP`/`INDIVIDUAL`) y `allowLate`.
- `GET /teams/{id}`: miembros con GitHub login, `canLeave`, `canConfirm`, `canReassign` y otros equipos del TP.
- `POST /projects/{id}/teams`: acepta `memberUserIds` o `memberGithubLogins`; los integrantes deben participar activamente.
- `PUT/DELETE /teams/{id}/members/me`: pertenencia propia antes de confirmarse y dentro del plazo.
- `PATCH /teams/{id}/members/{userId}` con `{teamId}`: reasignación docente.
- `POST /teams/{id}/repository`: aprovisionamiento/reintento y sincronización del roster.
- `GET /deliveries/{id}`: detalle, actividad, métricas, rúbrica, evaluación, `allowedActions` y `allowedResolutions`.
- `PATCH /deliveries/{id}` con `{status}`: acciones autorizadas según actor y estado.
- `GET/PUT /projects/{id}/rubric`, `PUT /deliveries/{id}/evaluation`: rúbricas y evaluación formal.
- `GET /api/dashboard`, `GET /api/notifications`, `PATCH /api/notifications/{id}/read`.

Las notificaciones se entregan dentro de la aplicación. Fechas de entrega y
formación se muestran en UTC; son campos diferentes. Los webhooks de GitHub
actualizan actividad/estados y sólo son consultables para repos autorizados.

## Decisiones de la migración MUI (2026-11-25)

- La normalización de `/me.userId` y del `AuthUser.id` documentado está en
  `src/shared/api/contracts.ts`. No se aceptan IDs vacíos, fraccionarios, negativos
  ni fuera del rango seguro de JavaScript. `githubLogin` es obligatorio.
- El dashboard devuelve roles/estados persistidos (`DOCENTE`, `ALUMNO`,
  `EN_REVISION`, etc.); se normalizan antes de llegar a la presentación.
- `PATCH /projects/{id}` no renombra ni elimina fechas con `null` (significa
  conservar valor): el formulario comparte campos con creación, conserva el
  título y explica que una fecha existente sólo se puede reemplazar.
- Las fechas de calendario se formatean en UTC sin corrimiento de día. Actividad,
  evaluaciones y notificaciones se muestran en zona `America/Argentina/Buenos_Aires`.
- `COMPLETO` confirma que el servidor procesó repositorio e invitaciones; no
  demuestra que cada invitación haya sido aceptada por el usuario de GitHub.
- Notificaciones y comisiones exponen búsqueda y paginación en servidor, con
  totales reales y orden estable. No se agregó Data Grid.
- El backend no devuelve versiones ni ETags para escritura condicional de TP,
  rúbrica o evaluación. La interfaz detecta cambios recibidos durante la edición,
  conserva el borrador y exige revisar la versión nueva; una escritura concurrente
  que todavía no se recibió requiere control de concurrencia backend para ser
  impedida de forma atómica.


## Actualización: búsqueda paginada (2026-11-25)

- `GET /commissions?userId={id}&page=0&size=10&q=...`: busca por materia,
  comisión o año, sólo en participaciones activas del usuario autenticado.
- `GET /api/notifications?page=0&size=10&q=...&status=ALL`: busca en todo el
  historial propio. `status` admite `ALL`, `UNREAD` y `READ`.
- Ambos retornan `{content,page,size,totalElements,totalPages}`. `page` empieza
  en cero, `size` admite 1 a 100 y `q` tiene un máximo de 200 caracteres. `%`,
  `_` y `!` se buscan literalmente. Una página fuera del rango retorna contenido
  vacío con los totales vigentes; el frontend vuelve a la última página válida.
- Los filtros se aplican en SQL antes de `LIMIT/OFFSET`; el conteo utiliza las
  mismas condiciones. El orden incluye ID para desempatar y evita repeticiones
  de filas con la misma fecha/nombre. La comisión se ordena por año descendente,
  materia, nombre e ID; las notificaciones por fecha e ID descendentes.
- `/api/dashboard` ahora retorna `unreadNotificationCount` con el conteo de
  todas las notificaciones nuevas; ya no descarga un resumen limitado a 100.
- La migración V7 agrega índices por usuario/fecha y usuario/lectura/fecha.
  FE y BE deben actualizarse juntos por el cambio del formato de las listas.


## Selector de vista Docente/Alumno

- `GET /commissions` admite `role=TEACHER|STUDENT` opcional. El filtro se aplica
  antes de contar y paginar. La respuesta agrega `availableRoles`, con los roles
  de todas las participaciones activas del usuario, independientes de `q` y página.
- `GET /api/dashboard` admite el mismo filtro opcional y cada entrega incluye
  `role`. Mantiene los controles de visibilidad de equipos propios para alumnos.
- **Rol de sesión** (V11): `GET /api/auth/github/login?role=TEACHER|STUDENT` es
  obligatorio y el JWT lleva ese rol. `GET /api/auth/me` agrega `role`,
  `registered`, `name` y `email`. `POST /api/auth/register {name, email?}` registra
  el rol en `usuario_roles`. Sin registro, los recursos de negocio responden 403.
  Con sesión, el parámetro `role` de los listados se ignora: manda el de la sesión,
  y una comisión donde se participa con el otro rol responde 403.
- El frontend y backend deben actualizarse juntos por el resumen de roles y el
  campo agregado al dashboard.


## Evaluación y resolución conjunta (2026-11-27)

`PUT /deliveries/{id}/evaluation` recibe:

```json
{
  "feedback": "Devolución para el equipo",
  "resolution": "APPROVED",
  "scores": [{ "criterion": "Nombre de criterio existente", "score": 8 }]
}
```

- `resolution` es obligatorio y admite `APPROVED` o `CHANGES_REQUESTED`.
  Puntajes completos y dentro de la rúbrica, devolución y autorización docente
  se validan antes de modificar la entrega.
- Evaluación, transición, actividad y notificación se guardan en la misma
  transacción, con bloqueo de la entrega. Desde `SUBMITTED` se registra el inicio
  de revisión y su resultado en esa operación; también admite `REVIEWING`.
- En `APPROVED` o `CHANGES_REQUESTED` se pueden editar puntajes y devolución
  conservando el resultado. Para aprobar correcciones el alumno debe volver a
  enviar la entrega. No se reabre una aprobación por editar la devolución.
- `GET /deliveries/{id}` agrega `allowedResolutions`, calculado por el backend:
  ambas opciones durante una revisión docente, sólo el resultado vigente en una
  entrega resuelta y ninguna para alumnos o entregas que aún no se pueden evaluar.
- El `PUT` devuelve la evaluación guardada con `resolution`. La migración V8
  agrega `evaluaciones.resolucion`, nullable para registros anteriores; no se
  inventa la resolución histórica a partir del estado actual de la entrega.
- `PATCH /deliveries/{id}` mantiene envío del alumno e inicio de revisión, pero
  rechaza `APPROVED` y `CHANGES_REQUESTED` por separado con HTTP 409. El frontend
  ofrece el inicio y resolución dentro del formulario conjunto.
- Una review GitHub docente puede pasar de `SUBMITTED` a `REVIEWING` y se registra
  como actividad técnica. No aprueba ni solicita correcciones académicas por sí sola.
- FE y BE deben actualizarse juntos. Esta transacción no sustituye el control de
  versiones pendiente para evitar sobrescrituras entre dos docentes (F04).


## Navegación y campana (2026-11-27)

- Las rutas SPA `/tps` y `/entregas` ofrecen acceso directo a los recursos del
  usuario. Reutilizan `GET /api/dashboard?role=TEACHER|STUDENT`; no agregan
  endpoints ni cambian permisos. La búsqueda y filtros de estos dos resúmenes
  recorren el conjunto completo que devuelve el dashboard vigente.
- Las secciones se enlazan con `?seccion=...`: `trabajos|participantes` en una
  comisión, `resumen|equipos|entregas|rubrica` en un TP y
  `evaluacion|actividad|metricas` en una entrega.
- La campana consulta `GET /api/notifications?page=0&size=1&q=&status=UNREAD` y
  usa `totalElements`. No calcula el indicador desde la página abierta ni
  descarga el historial completo. Comparte la invalidación de notificaciones
  al marcar como leída y al guardar operaciones académicas.
- No se requirieron cambios de backend para esta reorganización.
