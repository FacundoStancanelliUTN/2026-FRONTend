import { useState } from 'react';
import { Alert, Autocomplete, Button, Stack, TextField } from '@mui/material';
import { useParticipants } from '../commissions/hooks.js';
import { useProject } from '../projects/hooks.js';
import { useAddTeamMember } from './hooks.js';
import { FormDialog } from '../../shared/ui/FormDialog.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

export function AddTeamMemberDialog({ team, onClose }) {
  const [member, setMember] = useState(null);
  const participants = useParticipants(team.commissionId);
  const project = useProject(team.projectId);
  const add = useAddTeamMember(team.teamId, onClose);
  useUnsavedChanges(Boolean(member));
  const assigned = new Set(project.data?.teams.flatMap((item) => item.memberUserIds));
  const options =
    participants.data?.filter(
      (participant) =>
        participant.status === 'ACTIVE' &&
        participant.role === 'STUDENT' &&
        !assigned.has(participant.userId),
    ) ?? [];
  const errorQuery = [participants, project].find((query) => query.isError);
  const ready = participants.isSuccess && project.isSuccess && !errorQuery;
  return (
    <FormDialog
      open
      title="Agregar integrante"
      dirty={Boolean(member)}
      busy={add.isPending}
      onClose={onClose}
    >
      <Stack
        component="form"
        spacing={3}
        sx={{ pt: 1 }}
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && member && !add.isPending && !add.isUncertain) add.mutate(member.userId);
        }}
      >
        {errorQuery ? (
          <ErrorState error={errorQuery.error} retry={errorQuery.refetch} />
        ) : !ready ? (
          <LoadingState />
        ) : (
          <Autocomplete
            options={options}
            value={member}
            onChange={(_, value) => setMember(value)}
            disabled={add.isPending || add.isUncertain}
            getOptionLabel={(participant) =>
              `${participant.name ?? participant.githubLogin} (@${participant.githubLogin})`
            }
            isOptionEqualToValue={(a, b) => a.userId === b.userId}
            noOptionsText="No hay alumnos activos disponibles"
            renderInput={(params) => (
              <TextField
                {...params}
                label="Integrante"
                helperText="Alumnos activos de esta comisión sin equipo en el TP."
              />
            )}
          />
        )}
        {team.teamStatus === 'CONFIRMED' && (
          <Alert severity="info">
            El equipo seguirá confirmado. Se intentará dar acceso al repositorio al nuevo
            integrante.
          </Alert>
        )}
        <MutationError mutation={add} />
        <Button
          type="submit"
          variant="contained"
          disabled={!ready || !member || add.isPending || add.isUncertain}
        >
          {add.isPending ? 'Agregando…' : 'Agregar integrante'}
        </Button>
      </Stack>
    </FormDialog>
  );
}
