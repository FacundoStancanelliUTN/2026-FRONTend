import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import { useTeam } from './hooks.js';
import { useAssignmentPage } from '../projects/assignments.js';
import { RubricSummary } from '../projects/AssignmentsPanel.jsx';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { PageErrorState } from '../../shared/ui/PageErrorState.jsx';
import { EmptyState } from '../../shared/ui/EmptyState.jsx';
import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { calendarDate } from '../../shared/lib/domain';
import { deliveriesApi } from '../deliveries/api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';
import { MutationError } from '../../shared/ui/MutationError.jsx';

export function TeamDeliveriesPage() {
  const { teamId } = useParams();
  const team = useTeam(teamId);
  if (team.isPending) return <LoadingState />;
  if (!team.data || [403, 404].includes(team.error?.status))
    return <PageErrorState error={team.error} retry={team.refetch} />;
  return (
    <Stack spacing={3}>
      <QueryWarning query={team} />
      <PageHeader eyebrow="ENTREGAS DEL EQUIPO" title={`Entregas de ${team.data.teamName}`}>
        Cada entrega tiene su presentación, rúbrica y evaluación independientes.
      </PageHeader>
      <TeamDeliveryList team={team.data} />
    </Stack>
  );
}

function TeamDeliveryList({ team }) {
  const create = useDomainMutation(
    (assignmentId) => deliveriesApi.create(team.teamId, assignmentId),
    invalidations.team,
    'Presentación creada.',
  );
  const search = usePagedSearch();
  const assignments = useAssignmentPage(team.projectId, search, team.teamId);
  useValidPage(assignments.data, search.page, search.setPage);
  if (assignments.isPending) return <LoadingState />;
  if (!assignments.data || [403, 404].includes(assignments.error?.status))
    return <ErrorState error={assignments.error} retry={assignments.refetch} />;
  const published = assignments.data.content;
  const isTeacher = team.currentRole === 'TEACHER';
  return (
    <Stack spacing={3}>
      <QueryWarning query={assignments} />
      <MutationError mutation={create} />
      <SearchForm query={search.q} label="Buscar entrega del equipo" onSearch={search.search} />
      {!published.length && (
        <EmptyState title="Todavía no hay entregas publicadas">
          Las entregas de este equipo aparecerán cuando el docente las publique en el TP.
        </EmptyState>
      )}
      {published.map((assignment) => {
        const delivery = assignment.deliveries.find((delivery) => delivery.teamId === team.teamId);
        const evaluated = delivery && ['APPROVED', 'CHANGES_REQUESTED'].includes(delivery.status);
        const ready = delivery && ['SUBMITTED', 'REVIEWING'].includes(delivery.status);
        const action = evaluated
          ? 'Ver evaluación'
          : isTeacher && ready
            ? 'Evaluar entrega'
            : 'Abrir entrega';
        return (
          <Paper
            component="article"
            key={assignment.id}
            variant="outlined"
            sx={{ p: { xs: 2, sm: 3 } }}
          >
            <Stack spacing={2}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
              >
                <Typography variant="h2">{assignment.title}</Typography>
                {delivery && <StatusBadge value={delivery.status} />}
              </Stack>
              <Typography color="text.secondary">
                {team.teamName} · Vencimiento: {calendarDate(assignment.dueDate)} (UTC)
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {assignment.description}
              </Typography>
              <RubricSummary rubric={assignment.rubric} />
              {delivery ? (
                <>
                  {isTeacher && !ready && !evaluated && (
                    <Typography color="text.secondary">
                      Pendiente de presentación. Podrás evaluar con esta rúbrica cuando el equipo
                      envíe la entrega a revisión.
                    </Typography>
                  )}
                  <Button
                    component={Link}
                    to={`/equipos/${team.teamId}/entregas/${delivery.id}`}
                    variant="contained"
                    sx={{ alignSelf: 'flex-start' }}
                    aria-label={`${action}: ${assignment.title}`}
                  >
                    {action}
                  </Button>
                </>
              ) : isTeacher && team.teamStatus === 'CONFIRMED' ? (
                <Button
                  variant="contained"
                  disabled={create.isPending || create.isUncertain}
                  onClick={() => create.mutate(assignment.id)}
                  aria-label={`Crear presentación: ${assignment.title}`}
                >
                  Crear presentación
                </Button>
              ) : (
                <Alert severity="info">
                  La presentación de esta entrega se habilita al confirmar el equipo.
                </Alert>
              )}
            </Stack>
          </Paper>
        );
      })}
      <PagePagination
        result={assignments.data}
        page={search.page}
        size={search.size}
        onPageChange={search.setPage}
        onSizeChange={search.setSize}
        busy={assignments.isFetching}
        label="Paginación de entregas del equipo"
      />
    </Stack>
  );
}
