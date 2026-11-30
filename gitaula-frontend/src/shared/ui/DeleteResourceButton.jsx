import { useState } from 'react';
import { Button } from '@mui/material';
import { useDomainMutation } from '../api/useDomainMutation';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { MutationError } from './MutationError.jsx';

export function DeleteResourceButton({ label, title, children, remove, invalidate, onSuccess }) {
  const [open, setOpen] = useState(false);
  const mutation = useDomainMutation(remove, invalidate, 'Eliminación completada.', () => {
    setOpen(false);
    onSuccess?.();
  });
  return (
    <>
      <Button
        color="error"
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        title={title}
        confirmLabel="Eliminar"
        busy={mutation.isPending || mutation.isUncertain}
        onCancel={() => setOpen(false)}
        onConfirm={() => mutation.mutate()}
        error={<MutationError mutation={mutation} />}
      >
        {children}
      </ConfirmDialog>
    </>
  );
}
