import { useState } from 'react';
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { commissionsApi } from './api.js';
import { invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';
import { fieldProps } from '../../shared/lib/form.js';
import { FormDialog } from '../../shared/ui/FormDialog.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

const schema = z.object({
  commissionName: z
    .string()
    .trim()
    .min(1, 'Ingresá el nombre de la comisión.')
    .max(128, 'El nombre admite hasta 128 caracteres.'),
  year: z.coerce
    .number()
    .int()
    .min(2020, 'Ingresá un año entre 2020 y 2100.')
    .max(2100, 'Ingresá un año entre 2020 y 2100.'),
  term: z.enum(['FIRST_TERM', 'SECOND_TERM', 'ANNUAL']),
});
const valuesOf = (commission) => ({
  commissionName: commission.commissionName,
  year: commission.year,
  term: commission.term,
});

export function EditCommissionDialog({ commission, onClose }) {
  const [snapshot, setSnapshot] = useState(() => JSON.stringify(valuesOf(commission)));
  const form = useForm({ resolver: zodResolver(schema), defaultValues: valuesOf(commission) });
  const save = useDomainMutation(
    (body) => commissionsApi.update(commission.commissionId, body),
    invalidations.commission,
    'Comisión actualizada.',
    () => {
      form.reset(form.getValues());
      onClose();
    },
  );
  const clearDirty = useUnsavedChanges(form.formState.isDirty && !save.isSuccess);
  const remoteChanged = snapshot !== JSON.stringify(valuesOf(commission));
  return (
    <FormDialog
      open
      title="Editar comisión"
      dirty={form.formState.isDirty}
      busy={save.isPending}
      onClose={onClose}
    >
      <Stack
        component="form"
        spacing={2.5}
        sx={{ pt: 1 }}
        noValidate
        onSubmit={form.handleSubmit((values) => {
          if (!remoteChanged && !save.isPending && !save.isUncertain)
            save.mutate(values, { onSuccess: clearDirty });
        })}
      >
        {remoteChanged && (
          <Alert
            severity="warning"
            action={
              <Button
                onClick={() => {
                  form.reset(valuesOf(commission));
                  setSnapshot(JSON.stringify(valuesOf(commission)));
                }}
              >
                Cargar versión actual
              </Button>
            }
          >
            La comisión cambió en el servidor. Revisá la versión actual antes de guardar.
          </Alert>
        )}
        <TextField label="Comisión" {...fieldProps(form, 'commissionName')} autoFocus />
        <TextField label="Año" type="number" {...fieldProps(form, 'year')} />
        <TextField
          select
          label="Período"
          defaultValue={commission.term}
          {...fieldProps(form, 'term')}
        >
          <MenuItem value="FIRST_TERM">Primer cuatrimestre</MenuItem>
          <MenuItem value="SECOND_TERM">Segundo cuatrimestre</MenuItem>
          <MenuItem value="ANNUAL">Anual</MenuItem>
        </TextField>
        <MutationError mutation={save} />
        <Button
          type="submit"
          variant="contained"
          disabled={save.isPending || save.isUncertain || remoteChanged}
        >
          {save.isPending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </Stack>
    </FormDialog>
  );
}
