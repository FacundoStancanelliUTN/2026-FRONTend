import { useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';
import { teamsApi } from './api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';
import { FormDialog } from '../../shared/ui/FormDialog.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

export function EditTeamDialog({ team, onClose }) {
  const [name, setName] = useState(team.teamName);
  const dirty = name !== team.teamName;
  const save = useDomainMutation(
    (body) => teamsApi.update(team.teamId, body),
    invalidations.team,
    'Equipo actualizado.',
    onClose,
  );
  const clearDirty = useUnsavedChanges(dirty && !save.isSuccess);
  return (
    <FormDialog open title="Editar equipo" dirty={dirty} busy={save.isPending} onClose={onClose}>
      <Stack
        component="form"
        spacing={2}
        sx={{ pt: 1 }}
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && !save.isPending && !save.isUncertain)
            save.mutate({ teamName: name.trim() }, { onSuccess: clearDirty });
        }}
      >
        <TextField
          label="Nombre del equipo"
          value={name}
          required
          autoFocus
          onChange={(event) => setName(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 128 } }}
        />
        <MutationError mutation={save} />
        <Button
          type="submit"
          variant="contained"
          disabled={!name.trim() || save.isPending || save.isUncertain}
        >
          {save.isPending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </Stack>
    </FormDialog>
  );
}
