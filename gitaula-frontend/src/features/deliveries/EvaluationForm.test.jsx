import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { EvaluationForm } from './EvaluationForm.jsx';
const rubric = { name: 'Calidad', criteria: [{ name: 'Diseño', maxScore: 10 }] };
const value = {
  feedback: 'Guardada',
  scores: [{ criterion: 'Diseño', score: 5 }],
  resolution: 'APPROVED',
  rubric,
  total: 5,
};
function props(extra = {}) {
  return {
    rubric,
    value: null,
    allowedResolutions: ['APPROVED', 'CHANGES_REQUESTED'],
    mutation: { mutateAsync: vi.fn(), isPending: false },
    ...extra,
  };
}
it('incorpora cambios remotos sin advertencias si no hay un borrador', async () => {
  const initial = props();
  const { rerender } = render(<EvaluationForm {...initial} />);
  rerender(<EvaluationForm {...initial} value={value} />);
  await waitFor(() => expect(screen.getByLabelText(/Devolución general/)).toHaveValue('Guardada'));
  expect(screen.getByLabelText(/Diseño \(máximo 10\)/)).toHaveValue(5);
  expect(screen.queryByRole('button', { name: 'Revisar cambios' })).not.toBeInTheDocument();
});
it('ignora metadatos y orden de propiedades al comparar evaluaciones', async () => {
  const initial = props({ value });
  const { rerender } = render(<EvaluationForm {...initial} />);
  fireEvent.change(screen.getByLabelText(/Devolución general/), {
    target: { value: 'Guardada editada' },
  });
  rerender(
    <EvaluationForm
      {...initial}
      rubric={{ criteria: [{ maxScore: 10, name: 'Diseño' }], name: 'Calidad' }}
      value={{ ...value, createdAt: 'otra fecha', teacherId: 9 }}
    />,
  );
  expect(screen.queryByRole('button', { name: 'Revisar cambios' })).not.toBeInTheDocument();
  expect(screen.getByLabelText(/Devolución general/)).toHaveValue('Guardada editada');
});
it('permite conservar el borrador al adoptar la nueva rúbrica', async () => {
  const initial = props({ value });
  const { rerender } = render(<EvaluationForm {...initial} />);
  fireEvent.change(screen.getByLabelText(/Devolución general/), {
    target: { value: 'Mi devolución' },
  });
  rerender(
    <EvaluationForm
      {...initial}
      rubric={{
        name: 'Nueva',
        criteria: [
          { name: 'Diseño', maxScore: 6 },
          { name: 'Pruebas', maxScore: 4 },
        ],
      }}
    />,
  );
  expect(screen.getByRole('button', { name: 'Guardar evaluación y aprobar' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Revisar cambios', exact: true }));
  expect(screen.getByText('Diseño: máximo 6')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Conservar mi borrador' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByLabelText(/Devolución general/)).toHaveValue('Mi devolución');
  expect(screen.getByLabelText(/Diseño \(máximo 6\)/)).toHaveValue(5);
  expect(screen.getByLabelText(/Pruebas \(máximo 4\)/)).toHaveValue(null);
  expect(screen.getByRole('radio', { name: 'Aprobar entrega' })).toBeChecked();
});
it('reemplaza el borrador sólo al elegir usar los datos guardados', async () => {
  const initial = props({ value });
  const { rerender } = render(<EvaluationForm {...initial} />);
  fireEvent.change(screen.getByLabelText(/Devolución general/), {
    target: { value: 'Guardada editada' },
  });
  rerender(
    <EvaluationForm {...initial} value={{ ...value, feedback: 'Actualizada por otra persona' }} />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Revisar cambios', exact: true }));
  await userEvent.click(screen.getByRole('button', { name: 'Volver', exact: true }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByLabelText(/Devolución general/)).toHaveValue('Guardada editada');
  await userEvent.click(screen.getByRole('button', { name: 'Revisar cambios', exact: true }));
  await userEvent.click(screen.getByRole('button', { name: 'Usar datos guardados' }));
  expect(screen.getByLabelText(/Devolución general/)).toHaveValue('Actualizada por otra persona');
});
it('reconoce su propio guardado aunque la query tarde en mostrar la respuesta', async () => {
  const initial = props();
  const saved = {
    ...value,
    feedback: 'Mi evaluación',
    scores: [{ criterion: 'Diseño', score: 8 }],
    total: 8,
  };
  initial.mutation.mutateAsync.mockResolvedValue(saved);
  const { rerender } = render(<EvaluationForm {...initial} />);
  fireEvent.change(screen.getByLabelText(/Diseño \(máximo 10\)/), { target: { value: '8' } });
  fireEvent.change(screen.getByLabelText(/Devolución general/), {
    target: { value: saved.feedback },
  });
  await userEvent.click(screen.getByRole('radio', { name: 'Aprobar entrega' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar evaluación y aprobar' }));
  await waitFor(() => expect(initial.mutation.mutateAsync).toHaveBeenCalledOnce());
  expect(screen.queryByLabelText(/Devolución general/)).not.toBeInTheDocument();
  expect(
    screen.getByText('La evaluación ya está guardada y no se puede modificar.'),
  ).toBeInTheDocument();
  rerender(<EvaluationForm {...initial} value={saved} allowedResolutions={[]} />);
  expect(
    screen.queryByRole('button', { name: 'Guardar evaluación y aprobar' }),
  ).not.toBeInTheDocument();
  expect(initial.mutation.mutateAsync).toHaveBeenCalledOnce();
});
