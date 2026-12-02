import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import {
  useTeam,
  useLeaveTeam,
  useConfirmTeam,
  useReassignMember,
  useProvisionRepository,
  useRemoveTeamMember,
} from './hooks.js';
import { RepositoryStatus } from './RepositoryStatus.jsx';
import { AddTeamMemberDialog } from './AddTeamMemberDialog.jsx';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { PageErrorState } from '../../shared/ui/PageErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { StatusBadge } from '../../shared/ui/StatusBadge.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { calendarDate } from '../../shared/lib/domain';
import { teamsApi } from './api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { DeleteResourceButton } from '../../shared/ui/DeleteResourceButton.jsx';
import { EditTeamDialog } from './EditTeamDialog.jsx';
export function TeamDetailPage() {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [addingMember, setAddingMember] = useState(false);
  const [editing, setEditing] = useState(false);
  const team = useTeam(teamId);
  const leave = useLeaveTeam(teamId, () => navigate(`/tps/${team.data.projectId}?seccion=equipos`));
  const confirm = useConfirmTeam(() => setAction(null));
  const move = useReassignMember(teamId, () => setAction(null));
  const removeMember = useRemoveTeamMember(teamId, () => setAction(null));
  const provision = useProvisionRepository();
  if (team.isPending) return <LoadingState />;
  if (team.isError && (!team.data || [403, 404].includes(team.error.status)))
    return <PageErrorState error={team.error} retry={team.refetch} />;
  const data = team.data;
  const activeMutation =
    action?.type === 'leave'
      ? leave
      : action?.type === 'move'
        ? move
        : action?.type === 'remove'
          ? removeMember
          : confirm;
  function confirmAction() {
    if (action.type === 'leave') leave.mutate();
    else if (action.type === 'move')
      move.mutate({ userId: action.userId, destination: action.destination });
    else if (action.type === 'remove') removeMember.mutate(action.userId);
    else confirm.mutate(data.teamId);
  }
  return (
    <Stack spacing={3}>
      <QueryWarning query={team} />
      <PageHeader
        eyebrow="EQUIPO"
        title={data.teamName}
        actions={
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusBadge value={data.teamStatus} />
            {data.currentRole === 'TEACHER' && (
              <>
                <Button variant="outlined" onClick={() => setEditing(true)}>
                  Editar equipo
                </Button>
                <DeleteResourceButton
                  label="Eliminar equipo"
                  title={`¿Eliminar ${data.teamName}?`}
                  remove={() => teamsApi.remove(teamId)}
                  invalidate={invalidations.team}
                  onSuccess={() => navigate(`/tps/${data.projectId}?seccion=equipos`)}
                >
                  Se eliminarán el equipo, sus integrantes, entregas y evaluaciones. Esta acción no
                  se puede deshacer. El repositorio de GitHub y sus permisos se conservarán.
                </DeleteResourceButton>
              </>
            )}
          </Stack>
        }
      >
        Límite de equipos: {calendarDate(data.deadline)} (UTC)
      </PageHeader>
      {editing && data.currentRole === 'TEACHER' && (
        <EditTeamDialog team={data} onClose={() => setEditing(false)} />
      )}
      {(data.canConfirm || data.teamStatus === 'CONFIRMED') && (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Typography variant="h2">
              {data.canConfirm
                ? 'Próximo paso: confirmar el equipo'
                : 'Entregas y evaluaciones del equipo'}
            </Typography>
            <Typography color="text.secondary">
              {data.canConfirm
                ? 'La confirmación crea la entrega e inicia la creación del repositorio para trabajar.'
                : 'Desde la entrega podés consultar el estado, los puntajes, la devolución y la actividad.'}
            </Typography>
            {data.canConfirm && (
              <Button
                variant="contained"
                onClick={() => {
                  confirm.reset();
                  setAction({ type: 'confirm' });
                }}
              >
                Confirmar equipo
              </Button>
            )}
            {data.teamStatus === 'CONFIRMED' && (
              <Button variant="contained" component={Link} to={`/equipos/${data.teamId}/entregas`}>
                Ver entregas
              </Button>
            )}
          </Stack>
        </Paper>
      )}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h2">Integrantes</Typography>
        {data.canAddMember && (
          <Button variant="outlined" onClick={() => setAddingMember(true)}>
            Agregar integrante
          </Button>
        )}
      </Stack>
      {data.canAddMember && addingMember && (
        <AddTeamMemberDialog team={data} onClose={() => setAddingMember(false)} />
      )}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          {!data.members.length && (
            <Typography color="text.secondary">El equipo todavía no tiene integrantes.</Typography>
          )}
          {data.members.map((member) => (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              key={member.userId}
              sx={{ alignItems: { sm: 'center' } }}
            >
              <Typography sx={{ flex: 1 }}>@{member.githubLogin}</Typography>
              {data.canReassign && data.otherTeams.length > 0 && (
                <TextField
                  select
                  label={`Mover a ${member.githubLogin}`}
                  value=""
                  sx={{ maxWidth: 300 }}
                  onChange={(event) => {
                    move.reset();
                    setAction({
                      type: 'move',
                      userId: member.userId,
                      login: member.githubLogin,
                      destination: event.target.value,
                    });
                  }}
                >
                  <MenuItem value="" disabled>
                    Elegí un equipo destino
                  </MenuItem>
                  {data.otherTeams.map((t) => (
                    <MenuItem key={t.teamId} value={t.teamId}>
                      {t.teamName}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              {data.currentRole === 'TEACHER' && (
                <Button
                  color="error"
                  aria-label={`Quitar a @${member.githubLogin} del equipo`}
                  onClick={() => {
                    removeMember.reset();
                    setAction({ type: 'remove', userId: member.userId, login: member.githubLogin });
                  }}
                >
                  Quitar integrante
                </Button>
              )}
            </Stack>
          ))}
        </Stack>
      </Paper>
      <Typography variant="h2">Repositorio y sincronización de accesos</Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <RepositoryStatus
          team={data}
          action={
            data.currentRole === 'TEACHER' &&
            data.teamStatus === 'CONFIRMED' &&
            data.repoProvisioningStatus !== 'COMPLETO' && (
              <Button
                disabled={provision.isPending || provision.isUncertain}
                onClick={() => provision.mutate(data.teamId)}
              >
                {provision.isPending
                  ? 'Procesando repositorio…'
                  : data.repoProvisioningStatus
                    ? 'Reintentar repositorio y accesos'
                    : 'Crear repositorio'}
              </Button>
            )
          }
        />
        <MutationError mutation={provision} />
      </Paper>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {data.canLeave && (
          <Button
            variant="outlined"
            color="error"
            onClick={() => {
              leave.reset();
              setAction({ type: 'leave' });
            }}
          >
            Salir del equipo
          </Button>
        )}
      </Stack>
      <ConfirmDialog
        open={Boolean(action)}
        title={
          action?.type === 'leave'
            ? '¿Salir del equipo?'
            : action?.type === 'move'
              ? `¿Reasignar a @${action.login}?`
              : action?.type === 'remove'
                ? `¿Quitar a @${action.login} del equipo?`
                : '¿Confirmar equipo?'
        }
        busy={activeMutation.isPending || activeMutation.isUncertain}
        confirmLabel={action?.type === 'remove' ? 'Quitar integrante' : 'Confirmar'}
        onCancel={() => setAction(null)}
        onConfirm={confirmAction}
        error={<MutationError mutation={activeMutation} />}
      >
        {action?.type === 'leave'
          ? 'Tu lugar quedará disponible mientras el equipo se está formando.'
          : action?.type === 'move'
            ? 'El integrante pasará al equipo seleccionado. El servidor intentará actualizar su acceso a los repositorios involucrados; revisá los estados de ambos equipos.'
            : action?.type === 'remove'
              ? 'El participante seguirá en la comisión. Se conservarán el equipo, sus entregas y evaluaciones. Se intentará quitar su acceso directo al repositorio de GitHub; revisá el estado de sincronización.'
              : 'Se creará la entrega y se intentará generar el repositorio desde el template configurado.'}
      </ConfirmDialog>
    </Stack>
  );
}
