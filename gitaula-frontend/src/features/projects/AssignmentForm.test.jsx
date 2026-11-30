import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AssignmentForm } from './AssignmentsPanel.jsx';

const formation = '2026-12-31';
function show(value = {}) {
  const save = { mutate: vi.fn() };
  const assignment = { title: 'Entrega', description: 'Consigna', ...value };
  render(
    <AssignmentForm
      value={assignment}
      current={assignment}
      save={save}
      onDirty={vi.fn()}
      teamFormationDeadline={formation}
    />,
  );
  const date = screen.getByLabelText(/Fecha límite de entrega/);
  return { save, date, form: date.closest('form') };
}

it.each(['2026-12-30', '2026-12-31'])(
  'rechaza la fecha %s aunque se permitan tardías',
  (dateValue) => {
    const { save, date, form } = show({ id: 1, dueDate: '2027-01-02', allowLate: true });
    fireEvent.change(date, { target: { value: dateValue } });
    expect(date).toHaveAttribute('min', '2027-01-01');
    expect(
      screen.getByText(
        'La fecha de entrega debe ser posterior al límite de conformación de equipos.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar borrador' })).toBeDisabled();
    fireEvent.submit(form);
    expect(save.mutate).not.toHaveBeenCalled();
  },
);

it('permite el día siguiente al cierre de equipos, incluso al cambiar de año', () => {
  const { save, date, form } = show();
  fireEvent.change(date, { target: { value: '2027-01-01' } });
  fireEvent.submit(form);
  expect(save.mutate).toHaveBeenCalledWith(
    expect.objectContaining({
      body: expect.objectContaining({ dueDate: '2027-01-01' }),
    }),
  );
});

it('conserva los borradores sin fecha de entrega', () => {
  const { save, form } = show();
  fireEvent.submit(form);
  expect(save.mutate).toHaveBeenCalledWith(
    expect.objectContaining({
      body: expect.objectContaining({ dueDate: null }),
    }),
  );
});
