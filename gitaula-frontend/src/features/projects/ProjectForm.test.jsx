import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

it('impide mover el cierre de equipos al primer vencimiento de entrega o después', async () => {
  const mutation = { mutate: vi.fn() };
  render(
    <ProjectForm
      mutation={mutation}
      githubOrganization="mi-universidad"
      value={{
        projectName: 'TP',
        description: 'Consigna',
        templateRepo: 'template',
        teams: [],
        teamFormationDeadline: '2026-12-30',
        earliestAssignmentDueDate: '2027-01-01',
      }}
    />,
  );
  const date = screen.getByLabelText('Fecha límite de equipos (UTC)');
  expect(date).toHaveAttribute('max', '2026-12-31');
  for (const invalid of ['2027-01-01', '2027-01-02']) {
    fireEvent.change(date, { target: { value: invalid } });
    fireEvent.submit(date.closest('form'));
    expect(
      await screen.findByText(
        'El límite de conformación de equipos debe ser anterior a todas las entregas.',
      ),
    ).toBeInTheDocument();
    expect(mutation.mutate).not.toHaveBeenCalled();
  }
  fireEvent.change(date, { target: { value: '2026-12-31' } });
  fireEvent.submit(date.closest('form'));
  await waitFor(() => expect(mutation.mutate).toHaveBeenCalledOnce());
  expect(mutation.mutate.mock.calls[0][0].teamFormationDeadline).toBe('2026-12-31');
});

it('muestra la organización de la comisión sin pedir owner ni destino al crear un TP', async () => {
  const mutation = { mutate: vi.fn() };
  const user = userEvent.setup();
  render(<ProjectForm mutation={mutation} githubOrganization="mi-universidad" />);
  expect(screen.queryByLabelText('Organización destino')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Owner del template')).not.toBeInTheDocument();
  expect(screen.getByText(/Organización de la comisión: mi-universidad/)).toBeInTheDocument();
  await user.type(screen.getByLabelText('Título'), 'TP nuevo');
  await user.type(screen.getByLabelText('Descripción'), 'Descripción del TP');
  await user.type(screen.getByLabelText('Repositorio template'), 'template');
  await user.click(screen.getByRole('button', { name: 'Guardar TP' }));
  await waitFor(() => expect(mutation.mutate).toHaveBeenCalledOnce());
  expect(mutation.mutate.mock.calls[0][0]).toMatchObject({ templateRepo: 'template' });
  expect(mutation.mutate.mock.calls[0][0]).not.toHaveProperty('targetOrg');
  expect(mutation.mutate.mock.calls[0][0]).not.toHaveProperty('templateOwner');
});

it('conserva la herencia de la comisión al editar el repositorio template', async () => {
  const mutation = { mutate: vi.fn() };
  const user = userEvent.setup();
  render(
    <ProjectForm
      mutation={mutation}
      githubOrganization="mi-universidad"
      value={{
        projectName: 'TP existente',
        description: 'Descripción del TP',
        templateOwner: 'mi-universidad',
        templateRepo: 'template',
        targetOrg: 'mi-universidad',
        teams: [],
      }}
    />,
  );
  expect(screen.queryByLabelText('Owner del template')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Organización destino')).not.toBeInTheDocument();
  await user.clear(screen.getByLabelText('Repositorio template'));
  await user.type(screen.getByLabelText('Repositorio template'), 'nuevo-template');
  await user.click(screen.getByRole('button', { name: 'Guardar TP' }));
  await waitFor(() => expect(mutation.mutate).toHaveBeenCalledOnce());
  expect(mutation.mutate.mock.calls[0][0]).toMatchObject({ templateRepo: 'nuevo-template' });
  expect(mutation.mutate.mock.calls[0][0]).not.toHaveProperty('targetOrg');
  expect(mutation.mutate.mock.calls[0][0]).not.toHaveProperty('templateOwner');
});
