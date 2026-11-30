import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { CreateTeamDialog } from './CreateTeamDialog.jsx';
import { commissionsApi } from '../commissions/api.js';
import { teamsApi } from './api.js';

vi.mock('../auth/useCurrentUser.js', () => ({ useCurrentUser: () => ({ userId: 1 }) }));
vi.mock('../commissions/api.js', () => ({ commissionsApi: { participants: vi.fn() } }));
vi.mock('./api.js', () => ({ teamsApi: { create: vi.fn() } }));

it('ofrece sólo alumnos activos sin equipo y envía el alumno seleccionado', async () => {
  commissionsApi.participants.mockResolvedValue([
    { userId: 1, githubLogin: 'docente', role: 'TEACHER', status: 'ACTIVE' },
    { userId: 2, githubLogin: 'asignado', role: 'STUDENT', status: 'ACTIVE' },
    { userId: 3, githubLogin: 'retirado', role: 'STUDENT', status: 'WITHDRAWN' },
    { userId: 4, githubLogin: 'alumno-libre', role: 'STUDENT', status: 'ACTIVE' },
  ]);
  teamsApi.create.mockResolvedValue({});
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <CreateTeamDialog
          open
          onClose={vi.fn()}
          project={{
            projectId: 3,
            commissionId: 1,
            currentRole: 'TEACHER',
            teams: [{ memberUserIds: [2] }],
            type: 'GROUP',
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByRole('textbox', { name: /Nombre del equipo/ }), 'Equipo nuevo');
  await user.click(await screen.findByRole('combobox', { name: 'Integrantes' }));
  expect(await screen.findByRole('option', { name: /alumno-libre/ })).toBeInTheDocument();
  expect(
    screen.queryByRole('option', { name: /docente|asignado|retirado/ }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('option', { name: /alumno-libre/ }));
  await user.click(screen.getByRole('button', { name: 'Crear equipo' }));
  await waitFor(() =>
    expect(teamsApi.create).toHaveBeenCalledWith(3, {
      teamName: 'Equipo nuevo',
      memberUserIds: [4],
    }),
  );
});
