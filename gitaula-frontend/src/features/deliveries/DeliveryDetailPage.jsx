import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { deliveriesApi } from './api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { DeleteResourceButton } from '../../shared/ui/DeleteResourceButton.jsx';
import {
  Alert,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useDelivery, useSubmitDelivery, useEvaluateDelivery, useSaveSubmission } from './hooks.js';
import { EvaluationForm } from './EvaluationForm.jsx';
import { PageErrorState } from '../../shared/ui/PageErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { SubmissionForm } from './SubmissionForm.jsx';
import { RubricSummary } from '../projects/AssignmentsPanel.jsx';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { SectionTabs } from '../../shared/ui/SectionTabs.jsx';
import { useSectionNavigation } from '../../shared/lib/useSectionNavigation.js';
import { calendarDate, dateTime, label } from '../../shared/lib/domain';
const actions = {
  SUBMITTED: 'Marcar lista para revisión',
  REVIEWING: 'Tomar revisión',
  CHANGES_REQUESTED: 'Solicitar cambios',
  APPROVED: 'Aprobar entrega',
};
const nextActions = {
  CREATED: 'Trabajá en el repositorio y marcá la entrega cuando esté lista.',
  IN_PROGRESS: 'Cuando termines, marcá la entrega lista para revisión.',
  SUBMITTED: 'La entrega está esperando una revisión docente.',
  REVIEWING: 'La entrega está siendo revisada.',
  CHANGES_REQUESTED: 'Revisá la devolución y enviá las correcciones.',
  APPROVED: 'La entrega está aprobada. Consultá los puntajes y la devolución de la evaluación.',
  LATE: 'Venció el plazo de esta entrega.',
};
const eventTitle = (event) =>
  actions[event.type] ??
  (event.title.startsWith('Estado: ') ? `Estado: ${label(event.title.slice(8))}` : event.title);
export function DeliveryDetailPage() {
  const navigate = useNavigate();
  const { deliveryId, teamId: routeTeamId } = useParams();
  const delivery = useDelivery(deliveryId);
  const change = useSubmitDelivery(deliveryId);
  const draft = useSaveSubmission(deliveryId);
  const evaluate = useEvaluateDelivery(deliveryId);
  const [tab, setTab] = useSectionNavigation(['evaluacion', 'actividad', 'metricas']);
  if (delivery.isPending) return <LoadingState />;
  if (delivery.isError && (!delivery.data || [403, 404].includes(delivery.error.status)))
    return <PageErrorState error={delivery.error} retry={delivery.refetch} />;
  const data = delivery.data;
  if (routeTeamId && Number(routeTeamId) !== data.teamId)
    return (
      <PageErrorState error={{ status: 404, message: 'La entrega no pertenece a este equipo.' }} />
    );
  const evaluation = data.evaluation;
  return (
    <Stack spacing={3}>
      <QueryWarning query={delivery} />
      <PageHeader
        eyebrow="ENTREGA"
        title={data.assignmentTitle ?? data.projectTitle}
        actions={
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <StatusBadge value={data.status} />
            {data.currentRole === 'TEACHER' && (
              <DeleteResourceButton
                label="Eliminar presentación"
                title="¿Eliminar la presentación del equipo?"
                remove={() => deliveriesApi.remove(deliveryId)}
                invalidate={invalidations.delivery}
                onSuccess={() => navigate(`/equipos/${data.teamId}/entregas`)}
              >
                Se eliminarán la presentación, su actividad y su evaluación. La consigna y el
                repositorio se conservarán. Podrás crear una nueva presentación desde las entregas
                del equipo.
              </DeleteResourceButton>
            )}
          </Stack>
        }
      >
        {data.assignmentTitle && `${data.projectTitle} · `}Entrega: {calendarDate(data.dueDate)}{' '}
        (UTC) · Última actividad: {dateTime(data.lastActivityAt)}
      </PageHeader>
      <Alert severity="info">
        {data.currentRole === 'TEACHER' && ['CREATED', 'IN_PROGRESS', 'LATE'].includes(data.status)
          ? 'Esta entrega del equipo está pendiente de presentación. Podrás evaluarla con su rúbrica cuando la envíen a revisión.'
          : (nextActions[data.status] ?? 'Consultá las acciones disponibles para esta entrega.')}
        {data.status === 'LATE' &&
          data.currentRole !== 'TEACHER' &&
          (data.allowLate
            ? ' Esta entrega admite presentaciones tardías: todavía podés enviarla.'
            : ' Esta entrega no admite presentaciones tardías.')}
      </Alert>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={1.5}>
          <Typography variant="h3">Recursos de la entrega</Typography>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Button variant="outlined" component={Link} to={`/equipos/${data.teamId}`}>
              Ver equipo
            </Button>
            {data.repositoryUrl && (
              <Button
                variant="outlined"
                endIcon={<OpenInNewIcon />}
                component="a"
                href={data.repositoryUrl}
                target="_blank"
                rel="noreferrer"
              >
                Abrir repositorio
              </Button>
            )}
            {data.pullRequestUrl && (
              <Button
                variant="outlined"
                endIcon={<OpenInNewIcon />}
                component="a"
                href={data.pullRequestUrl}
                target="_blank"
                rel="noreferrer"
              >
                Abrir Pull Request
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>
      {data.repoError && <Alert severity="warning">{data.repoError}</Alert>}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Typography variant="h3">Consigna y criterios de esta entrega</Typography>
          <Typography color="text.secondary">
            Vencimiento: {calendarDate(data.dueDate)} (UTC) ·{' '}
            {data.allowLate ? 'Admite presentaciones tardías' : 'No admite presentaciones tardías'}
          </Typography>
          {data.description && (
            <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {data.description}
            </Typography>
          )}
          <RubricSummary rubric={data.rubric} />
        </Stack>
      </Paper>
      {(data.submissionUrl || data.submissionNote) && (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Typography variant="h3">Presentación del equipo</Typography>
            {data.submissionUrl && (
              <Button
                component="a"
                href={data.submissionUrl}
                target="_blank"
                rel="noreferrer"
                sx={{ alignSelf: 'flex-start' }}
                endIcon={<OpenInNewIcon />}
              >
                Abrir presentación
              </Button>
            )}
            {data.submissionNote && (
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {data.submissionNote}
              </Typography>
            )}
          </Stack>
        </Paper>
      )}
      {(data.allowedActions.includes('SUBMITTED') || data.canEditSubmission) && (
        <SubmissionForm key={data.id} delivery={data} mutation={change} draftMutation={draft} />
      )}
      <SectionTabs
        label="Secciones de la entrega"
        id="delivery"
        value={tab}
        onChange={setTab}
        sections={[
          {
            key: 'evaluacion',
            title: 'Evaluación y resultado',
            description: 'Puntajes y devolución docente',
          },
          { key: 'actividad', title: 'Actividad', description: 'Envíos, cambios y reviews' },
          { key: 'metricas', title: 'Métricas', description: 'Indicadores de la revisión' },
        ]}
      />
      <section
        role="tabpanel"
        id="delivery-panel-evaluacion"
        aria-labelledby="delivery-tab-evaluacion"
        hidden={tab !== 'evaluacion'}
      >
        <Stack spacing={3}>
          <Typography variant="h2">Evaluación y resultado</Typography>
          {evaluation ? (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack spacing={2}>
                {evaluation.resolution ? (
                  <StatusBadge value={evaluation.resolution} />
                ) : (
                  <Alert severity="info">
                    Esta evaluación anterior no tiene un resultado registrado.
                  </Alert>
                )}
                <Typography variant="h3">
                  Puntaje: {evaluation.total} /{' '}
                  {evaluation.rubric.criteria.reduce((total, c) => total + c.maxScore, 0)}
                </Typography>
                <Typography>{evaluation.feedback}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Evaluada: {dateTime(evaluation.createdAt)} · Rúbrica: {evaluation.rubric.name}
                </Typography>
                {evaluation.scores.map((score) => (
                  <Typography key={score.criterion}>
                    {score.criterion}: {score.score} /{' '}
                    {evaluation.rubric.criteria.find((c) => c.name === score.criterion)?.maxScore ??
                      'Sin máximo registrado'}
                  </Typography>
                ))}
              </Stack>
            </Paper>
          ) : (
            <Typography color="text.secondary">Todavía no hay evaluación formal.</Typography>
          )}
          {data.currentRole === 'TEACHER' &&
            evaluation &&
            ['APPROVED', 'CHANGES_REQUESTED'].includes(data.status) && (
              <Alert severity="info">
                La evaluación ya está guardada y no se puede modificar.
                {data.status === 'CHANGES_REQUESTED' &&
                  ' Podrás evaluar nuevamente cuando el equipo presente las correcciones.'}
              </Alert>
            )}
          {data.currentRole === 'TEACHER' &&
            ['SUBMITTED', 'REVIEWING'].includes(data.status) &&
            data.rubric &&
            data.allowedResolutions.length > 0 && (
              <EvaluationForm
                rubric={data.rubric}
                value={evaluation}
                allowedResolutions={data.allowedResolutions}
                mutation={evaluate}
              />
            )}
          {!data.rubric && (
            <Alert
              severity="info"
              action={
                data.currentRole === 'TEACHER' && (
                  <Button component={Link} to={`/tps/${data.projectId}?seccion=entregas`}>
                    Configurar rúbrica
                  </Button>
                )
              }
            >
              El docente debe configurar la rúbrica de esta entrega desde el TP para poder evaluar.
            </Alert>
          )}
        </Stack>
      </section>
      <section
        role="tabpanel"
        id="delivery-panel-metricas"
        aria-labelledby="delivery-tab-metricas"
        hidden={tab !== 'metricas'}
      >
        <Stack spacing={2}>
          <Typography variant="h2">Métricas de revisión</Typography>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={1}>
              <Typography>
                Reviews recibidas: {data.metrics.reviewIterations ?? 'Sin datos'}
              </Typography>
              <Typography>
                Pedidos de cambios: {data.metrics.changesRequested ?? 'Sin datos'}
              </Typography>
              <Typography>
                Primera respuesta:{' '}
                {data.metrics.firstResponseSeconds == null
                  ? 'Pendiente'
                  : data.metrics.firstResponseSeconds < 0
                    ? 'Sin respuesta válida registrada'
                    : `${Math.round(data.metrics.firstResponseSeconds / 60)} minutos`}
              </Typography>
            </Stack>
          </Paper>
        </Stack>
      </section>
      <section
        role="tabpanel"
        id="delivery-panel-actividad"
        aria-labelledby="delivery-tab-actividad"
        hidden={tab !== 'actividad'}
      >
        <Stack spacing={2}>
          <Typography variant="h2">Actividad</Typography>
          <Paper variant="outlined">
            <List>
              {data.activity.length ? (
                data.activity.map((event) => (
                  <ListItem key={event.id} divider>
                    <ListItemText
                      primary={eventTitle(event)}
                      secondary={`${event.author ?? 'Sin autor registrado'} · ${dateTime(event.createdAt)}`}
                    />
                  </ListItem>
                ))
              ) : (
                <ListItem>
                  <ListItemText primary="Todavía no hay actividad registrada." />
                </ListItem>
              )}
            </List>
          </Paper>
        </Stack>
      </section>
    </Stack>
  );
}
