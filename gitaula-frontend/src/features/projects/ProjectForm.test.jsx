import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProjectForm } from './ProjectForm.jsx';

describe('Creación de TP sin entrega inicial', () => {
  it('permite guardar sin fecha de entrega y envía sólo la configuración del TP', async () => {
    const mutation = { mutate: vi.fn() };
    const user = userEvent.setup();
    render(<ProjectForm mutation={mutation} />);

    expect(screen.queryByLabelText('Fecha de entrega (UTC)')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Título'), 'TP diseño');
    await user.type(screen.getByLabelText('Descripción'), 'Diseñar el sistema');
    await user.type(screen.getByLabelText('Owner del template'), 'gitaula');
    await user.type(screen.getByLabelText('Repositorio template'), 'template');
    await user.type(screen.getByLabelText('Organización destino'), 'gitaula');
    await user.click(screen.getByRole('button', { name: 'Guardar TP' }));

    await waitFor(() => expect(mutation.mutate).toHaveBeenCalledOnce());
    expect(mutation.mutate.mock.calls[0][0]).toEqual({
      projectName: 'TP diseño',
      description: 'Diseñar el sistema',
      templateOwner: 'gitaula',
      templateRepo: 'template',
      targetOrg: 'gitaula',
      teamFormationMode: 'MANUAL_TEACHER',
      teamFormationDeadline: null,
      type: 'GROUP',
    });
  });
});

it('hereda y bloquea la organización de la comisión al crear un TP', async () => {
  const mutation = { mutate: vi.fn() };
  const user = userEvent.setup();
  render(<ProjectForm mutation={mutation} githubOrganization="mi-universidad" />);
  expect(screen.getByLabelText('Organización destino')).toHaveValue('mi-universidad');
  expect(screen.getByLabelText('Organización destino')).toHaveAttribute('readonly');
  expect(screen.getByLabelText('Owner del template')).toHaveValue('mi-universidad');
  await user.type(screen.getByLabelText('Título'), 'TP nuevo');
  await user.type(screen.getByLabelText('Descripción'), 'Descripción del TP');
  await user.type(screen.getByLabelText('Repositorio template'), 'template');
  await user.click(screen.getByRole('button', { name: 'Guardar TP' }));
  await waitFor(() => expect(mutation.mutate).toHaveBeenCalledOnce());
  expect(mutation.mutate.mock.calls[0][0]).toMatchObject({ targetOrg: 'mi-universidad' });
});
