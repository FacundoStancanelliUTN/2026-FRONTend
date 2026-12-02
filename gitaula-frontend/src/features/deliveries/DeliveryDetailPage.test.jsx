import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { DeliveryDetailPage } from './DeliveryDetailPage.jsx';
import { deliveriesApi } from './api.js';
vi.mock('./api.js', () => ({
  deliveriesApi: { get: vi.fn(), update: vi.fn(), evaluate: vi.fn() },
}));
const data = {
  id: 5,
  teamId: 2,
  projectId: 3,
  projectTitle: 'TP',
  status: 'IN_PROGRESS',
  currentRole: 'STUDENT',
  allowedActions: ['SUBMITTED'],
  allowedResolutions: [],
  activity: [],
  rubric: { name: 'Quality', criteria: [{ name: 'Design', maxScore: 10 }] },
  metrics: {},
};
function show(value = data, path = '/entregas/5') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(['delivery', '5'], value);
  deliveriesApi.get.mockResolvedValue(value);
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/entregas/:deliveryId" element={<DeliveryDetailPage />} />
          <Route path="/equipos/:teamId/entregas/:deliveryId" element={<DeliveryDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
beforeEach(() => vi.clearAllMocks());
it('permite entregar al alumno sin mostrar acciones de evaluación', async () => {
  deliveriesApi.update.mockResolvedValue({});
  show();
  expect(screen.queryByRole('button', { name: 'Guardar evaluación' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Marcar lista para revisión' }));
  await waitFor(() =>
    expect(deliveriesApi.update).toHaveBeenCalledWith('5', {
      status: 'SUBMITTED',
      submissionUrl: null,
      submissionNote: null,
    }),
  );
});
it('permite evaluar con la rúbrica y envía puntajes numéricos', async () => {
  deliveriesApi.evaluate.mockImplementation(async (_id, body) => ({
    ...body,
    rubric: data.rubric,
  }));
  show({
    ...data,
    currentRole: 'TEACHER',
    status: 'REVIEWING',
    allowedActions: [],
    allowedResolutions: ['APPROVED', 'CHANGES_REQUESTED'],
  });
  await userEvent.type(screen.getByLabelText(/Design \(máximo 10\)/), '8');
  fireEvent.change(screen.getByLabelText(/Devolución general/), {
    target: { value: 'Buen diseño' },
  });
  await userEvent.click(screen.getByRole('radio', { name: 'Aprobar entrega' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar evaluación y aprobar' }));
  await waitFor(() =>
    expect(deliveriesApi.evaluate).toHaveBeenCalledWith('5', {
      feedback: 'Buen diseño',
      resolution: 'APPROVED',
      scores: [{ criterion: 'Design', score: 8 }],
    }),
  );
});
it('muestra el conflicto devuelto por el backend', async () => {
  deliveriesApi.update.mockRejectedValue(new Error('El plazo venció'));
  show();
  await userEvent.click(screen.getByRole('button', { name: 'Marcar lista para revisión' }));
  expect(await screen.findByText('El plazo venció')).toBeInTheDocument();
});

it.each(['APPROVED', 'CHANGES_REQUESTED'])(
  'deja la evaluación en lectura al guardar %s, incluso con permisos desactualizados',
  (status) => {
    show({
      ...data,
      status,
      currentRole: 'TEACHER',
      allowedActions: [],
      allowedResolutions: ['APPROVED', 'CHANGES_REQUESTED'],
      evaluation: {
        total: 8,
        feedback: 'Evaluación guardada',
        resolution: status,
        rubric: data.rubric,
        scores: [{ criterion: 'Design', score: 8 }],
      },
    });
    expect(screen.getByText('Evaluación guardada')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Devolución general/)).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(deliveriesApi.evaluate).not.toHaveBeenCalled();
  },
);

it('rechaza una ruta que combina una entrega con otro equipo', () => {
  show(data, '/equipos/99/entregas/5');
  expect(screen.getByText('La entrega no pertenece a este equipo.')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'TP' })).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Enlace de la presentación')).not.toBeInTheDocument();
});
it('muestra el vencimiento y la política de presentaciones tardías de la consigna', () => {
  show({ ...data, dueDate: '2026-12-10', allowLate: false });
  expect(screen.getByText(/No admite presentaciones tardías/)).toBeInTheDocument();
});
it('indica al alumno fuera de término si todavía puede presentar', () => {
  show({ ...data, status: 'LATE', dueDate: '2026-11-01', allowLate: true });
  expect(screen.getByText(/todavía podés enviarla/)).toBeInTheDocument();
  expect(screen.getByText(/· Admite presentaciones tardías/)).toBeInTheDocument();
});
