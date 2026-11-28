import { useState } from 'react';
import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

export function SubmissionForm({ delivery, mutation }) {
  const [url, setUrl] = useState(delivery.submissionUrl ?? '');
  const [note, setNote] = useState(delivery.submissionNote ?? '');
  const [dirty, setDirty] = useState(false);
  const clearDirty = useUnsavedChanges(dirty && !mutation.isSuccess);
  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Stack
        component="form"
        spacing={2}
        onChange={() => setDirty(true)}
        onSubmit={(event) => {
          event.preventDefault();
          if (!mutation.isPending && !mutation.isUncertain)
            mutation.mutate(
              {
                status: 'SUBMITTED',
                submissionUrl: url.trim() || null,
                submissionNote: note.trim() || null,
              },
              { onSuccess: clearDirty },
            );
        }}
      >
        <Typography variant="h3">Enviar a revisión docente</Typography>
        <Typography color="text.secondary">
          Presentá el avance de esta entrega. Si te solicitan cambios, enviá las correcciones desde
          acá.
        </Typography>
        <TextField
          label="Enlace de la presentación"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/…"
          helperText="Podés indicar un Pull Request, un commit o un documento. Si lo dejás vacío, se usará el repositorio del equipo."
          slotProps={{ htmlInput: { pattern: 'https://.*', maxLength: 2048 } }}
        />
        <TextField
          label="Comentario para el docente"
          multiline
          minRows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 10000 } }}
        />
        <MutationError mutation={mutation} />
        <Button
          type="submit"
          variant="contained"
          sx={{ alignSelf: 'flex-start' }}
          disabled={mutation.isPending || mutation.isUncertain}
        >
          {mutation.isPending
            ? 'Enviando…'
            : delivery.status === 'CHANGES_REQUESTED'
              ? 'Enviar correcciones'
              : 'Marcar lista para revisión'}
        </Button>
      </Stack>
    </Paper>
  );
}
