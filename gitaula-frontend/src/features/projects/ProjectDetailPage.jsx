import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsApi } from './api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { DeleteResourceButton } from '../../shared/ui/DeleteResourceButton.jsx';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useProject, useUpdateProject } from './hooks.js';
import { ProjectForm } from './ProjectForm.jsx';
import { useCommission } from '../commissions/hooks.js';
import { AssignmentsPanel } from './AssignmentsPanel.jsx';
import { TeamsTable } from '../teams/TeamsTable.jsx';
import { CreateTeamDialog } from '../teams/CreateTeamDialog.jsx';
import { FormDialog } from '../../shared/ui/FormDialog.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { PageErrorState } from '../../shared/ui/PageErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { useCurrentUser } from '../auth/useCurrentUser.js';
import { SectionTabs } from '../../shared/ui/SectionTabs.jsx';
import { NavigationCard } from '../../shared/ui/NavigationCard.jsx';
import { useSectionNavigation } from '../../shared/lib/useSectionNavigation.js';
import { calendarDate, label } from '../../shared/lib/domain';
export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const project = useProject(projectId);
  const [editing, setEditing] = useState(false);
  const commission = useCommission(editing ? project.data?.commissionId : null);
  const [dirty, setDirty] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useSectionNavigation(['resumen', 'equipos', 'entregas', 'rubrica']);
  const update = useUpdateProject(projectId, () => {
    setDirty(false);
    setEditing(false);
  });
  if (project.isPending) return <LoadingState />;
  if (project.isError && (!project.data || [403, 404].includes(project.error.status)))
    return <PageErrorState error={project.error} retry={project.refetch} />;
  const data = project.data;
  const isTeacher = data.currentRole === 'TEACHER';
  const ownTeam = data.teams.find((team) => team.memberUserIds.includes(user?.userId));
  const open =
    data.teamFormationMode === 'SELF_ORGANIZED_STUDENTS' &&
    (!data.teamFormationDeadline ||
      data.teamFormationDeadline >= new Date().toISOString().slice(0, 10));
  const canCreate = isTeacher || (!ownTeam && open);
  const visibleTeams = isTeacher ? data.teams : ownTeam ? [ownTeam] : [];
  return (
    <Stack spacing={3}>
      <QueryWarning query={project} />
      <PageHeader
        eyebrow="TRABAJO PRÁCTICO"
        title={data.projectName}
        actions={
          isTeacher && (
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={() => {
                  update.reset();
                  setDirty(false);
                  setEditing(true);
                }}
              >
                Editar TP
              </Button>
              <DeleteResourceButton
                label="Eliminar TP"
                title={`¿Eliminar ${data.projectName}?`}
                remove={() => projectsApi.remove(projectId)}
                invalidate={invalidations.project}
                onSuccess={() => navigate(`/comisiones/${data.commissionId}`)}
              >
                Se eliminarán el trabajo práctico, sus equipos, entregas, rúbricas y evaluaciones.
                Esta acción no se puede deshacer. Los repositorios de GitHub se conservarán.
              </DeleteResourceButton>
            </Stack>
          )
        }
      >
        {data.description ?? 'Sin descripción'}
      </PageHeader>
      <SectionTabs
        label="Secciones del TP"
        id="project"
        value={tab}
        onChange={setTab}
        sections={[
          { key: 'resumen', title: 'Resumen', description: 'Consigna, fechas y configuración' },
          { key: 'equipos', title: 'Equipos', description: 'Integrantes y repositorios' },
          { key: 'entregas', title: 'Entregas', description: 'Revisión, puntajes y devoluciones' },
          { key: 'rubrica', title: 'Rúbricas', description: 'Criterios de cada entrega' },
        ]}
      />
      <section
        role="tabpanel"
        id="project-panel-resumen"
        aria-labelledby="project-tab-resumen"
        hidden={tab !== 'resumen'}
      >
        <Stack spacing={3}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: 2,
            }}
          >
            <NavigationCard
              title={isTeacher ? 'Equipos e integrantes' : 'Mi equipo'}
              to={`/tps/${projectId}?seccion=equipos`}
              action="Ir a equipos"
            >
              {isTeacher
                ? 'Administrá integrantes, confirmá equipos y consultá sus repositorios.'
                : 'Buscá tu equipo, sus integrantes y el repositorio para trabajar.'}
            </NavigationCard>
            <NavigationCard
              title="Entregas y evaluaciones"
              to={`/tps/${projectId}?seccion=entregas`}
              action="Ir a entregas"
            >
              {isTeacher
                ? 'Publicá nuevas entregas y evaluá las presentaciones de los equipos.'
                : 'Presentá cada entrega y consultá su devolución y puntajes.'}
            </NavigationCard>
            <NavigationCard
              title="Rúbricas de las entregas"
              to={`/tps/${projectId}?seccion=rubrica`}
              action="Ver rúbricas"
            >
              Cada entrega tiene sus criterios y puntajes máximos de evaluación.
            </NavigationCard>
          </Box>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h2">Fechas y modalidad</Typography>
              <Typography>
                Las fechas y las políticas de presentación se configuran en cada entrega.
              </Typography>
              <Typography>
                Límite de equipos: {calendarDate(data.teamFormationDeadline)} (UTC)
              </Typography>
              <Typography>
                {label(data.type)} · {label(data.teamFormationMode)}
              </Typography>
              <Typography variant="h2">Configuración de GitHub</Typography>
              <Typography>Organización: {data.targetOrg ?? 'Sin configurar'}</Typography>
              <Typography>
                Template:{' '}
                {data.templateOwner && data.templateRepo
                  ? `${data.templateOwner}/${data.templateRepo}`
                  : 'Sin configurar'}
              </Typography>
              {(!data.targetOrg || !data.templateOwner || !data.templateRepo) && (
                <Alert severity="warning">
                  Falta configuración para crear los repositorios. Un docente puede completarla
                  desde Editar TP.
                </Alert>
              )}
            </Stack>
          </Paper>
        </Stack>
      </section>
      <section
        role="tabpanel"
        id="project-panel-equipos"
        aria-labelledby="project-tab-equipos"
        hidden={tab !== 'equipos'}
      >
        <Stack spacing={2}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h2">{isTeacher ? 'Equipos' : 'Tu equipo'}</Typography>
            {canCreate && (
              <Button variant="contained" onClick={() => setCreating(true)}>
                {isTeacher ? 'Crear equipo' : 'Crear mi equipo'}
              </Button>
            )}
          </Stack>
          <TeamsTable teams={visibleTeams} isTeacher={isTeacher} projectId={projectId} />
          {!isTeacher &&
            !ownTeam &&
            open &&
            (data.type !== 'INDIVIDUAL' ||
              data.teams.some(
                (team) => team.teamStatus === 'FORMING' && team.memberUserIds.length === 0,
              )) && (
              <>
                <Typography variant="h2">Equipos disponibles</Typography>
                <TeamsTable
                  teams={data.teams.filter(
                    (team) =>
                      team.teamStatus === 'FORMING' &&
                      (data.type !== 'INDIVIDUAL' || team.memberUserIds.length === 0),
                  )}
                  canJoin
                  projectId={projectId}
                />
              </>
            )}
          {!isTeacher && !ownTeam && !open && (
            <Alert severity="info">
              La formación de equipos está cerrada o requiere asignación docente.
            </Alert>
          )}
        </Stack>
      </section>
      <section
        role="tabpanel"
        id="project-panel-entregas"
        aria-labelledby="project-tab-entregas"
        hidden={tab !== 'entregas'}
      >
        <AssignmentsPanel
          projectId={projectId}
          isTeacher={isTeacher}
          teamFormationDeadline={data.teamFormationDeadline}
        />
      </section>
      <section
        role="tabpanel"
        id="project-panel-rubrica"
        aria-labelledby="project-tab-rubrica"
        hidden={tab !== 'rubrica'}
      >
        <AssignmentsPanel
          projectId={projectId}
          isTeacher={isTeacher}
          teamFormationDeadline={data.teamFormationDeadline}
          rubricsOnly
        />
      </section>
      <FormDialog
        open={editing && isTeacher}
        title="Editar trabajo práctico"
        dirty={dirty}
        busy={update.isPending}
        onClose={() => setEditing(false)}
      >
        {editing &&
          isTeacher &&
          (commission.isPending && data.commissionId ? (
            <LoadingState />
          ) : commission.isError ? (
            <ErrorState error={commission.error} retry={commission.refetch} />
          ) : (
            <ProjectForm
              value={data}
              mutation={update}
              onDirtyChange={setDirty}
              githubOrganization={commission.data?.githubOrganization}
            />
          ))}
      </FormDialog>
      {creating && canCreate && (
        <CreateTeamDialog project={data} open onClose={() => setCreating(false)} />
      )}
    </Stack>
  );
}
