import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import { TeamsTable } from './TeamsTable.jsx';

const team = {
  teamId: 9,
  teamName: 'Equipo confirmado',
  teamStatus: 'CONFIRMED',
  memberUserIds: [7, 8],
  repoProvisioningStatus: 'COMPLETO',
  repoUrl: 'https://github.com/org/repo',
};
function show(isTeacher) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <TeamsTable teams={[team]} isTeacher={isTeacher} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return within(screen.getAllByRole('row')[1]).getAllByRole('cell')[3];
}
it('muestra editar, eliminar y accesos en Acciones aunque el repositorio esté completo', () => {
  const actions = within(show(true));
  expect(actions.getByRole('button', { name: 'Editar equipo' })).toBeInTheDocument();
  expect(actions.getByRole('button', { name: 'Eliminar equipo' })).toBeInTheDocument();
  expect(actions.getByRole('link', { name: 'Ver equipo e integrantes' })).toHaveAttribute(
    'href',
    '/equipos/9',
  );
  expect(actions.getByRole('link', { name: 'Ver entregas' })).toHaveAttribute(
    'href',
    '/equipos/9/entregas',
  );
});
it('conserva los accesos de consulta para alumnos y oculta las acciones docentes', () => {
  const actions = within(show(false));
  expect(actions.getByRole('link', { name: 'Ver equipo e integrantes' })).toBeInTheDocument();
  expect(actions.queryByRole('button', { name: 'Editar equipo' })).not.toBeInTheDocument();
  expect(actions.queryByRole('button', { name: 'Eliminar equipo' })).not.toBeInTheDocument();
});
