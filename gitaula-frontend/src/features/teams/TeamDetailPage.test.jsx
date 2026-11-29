import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeamDetailPage } from './TeamDetailPage.jsx';
import { teamsApi } from './api.js';
import { projectsApi } from '../projects/api.js';
import { commissionsApi } from '../commissions/api.js';

vi.mock('./api.js', () => ({ teamsApi: { get: vi.fn(), addMember: vi.fn() } }));
vi.mock('../projects/api.js', () => ({ projectsApi: { get: vi.fn() } }));
vi.mock('../commissions/api.js', () => ({ commissionsApi: { participants: vi.fn() } }));

const team = {
  teamId: 9,
  teamName: 'Equipo confirmado',
  teamStatus: 'CONFIRMED',
  projectId: 3,
  commissionId: 1,
  currentRole: 'TEACHER',
  canAddMember: true,
  canConfirm: false,
  canReassign: false,
  canLeave: false,
  members: [{ userId: 7, githubLogin: 'actual' }],
  memberUserIds: [7],
  repoProvisioningStatus: 'COMPLETO',
  repoUrl: 'https://github.com/org/repo',
  otherTeams: [],
};
function renderTeam(overrides = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  teamsApi.get.mockResolvedValue({ ...team, ...overrides });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/equipos/9']}>
        <Routes>
          <Route path="/equipos/:teamId" element={<TeamDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  projectsApi.get.mockResolvedValue({ teams: [{ memberUserIds: [7] }, { memberUserIds: [8] }] });
  commissionsApi.participants.mockResolvedValue([
    { userId: 7, githubLogin: 'actual', status: 'ACTIVE' },
    { userId: 8, githubLogin: 'otro-equipo', status: 'ACTIVE' },
    { userId: 10, githubLogin: 'retirado', status: 'WITHDRAWN' },
    { userId: 11, githubLogin: 'disponible', status: 'ACTIVE' },
  ]);
});

describe('Agregar integrantes a un equipo confirmado', () => {
  it('ofrece participantes activos sin equipo, agrega el elegido y refresca integrantes', async () => {
    const user = userEvent.setup();
    teamsApi.addMember.mockImplementation(async () => {
      teamsApi.get.mockResolvedValue({
        ...team,
        members: [...team.members, { userId: 11, githubLogin: 'disponible' }],
        memberUserIds: [7, 11],
      });
      return {};
    });
    renderTeam();
    await user.click(await screen.findByRole('button', { name: 'Agregar integrante' }));
    const dialog = await screen.findByRole('dialog', { name: 'Agregar integrante' });
    await user.click(await within(dialog).findByRole('combobox', { name: 'Integrante' }));
    expect(
      await screen.findByRole('option', { name: 'disponible (@disponible)' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: /actual|otro-equipo|retirado/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'disponible (@disponible)' }));
    await user.click(within(dialog).getByRole('button', { name: 'Agregar integrante' }));
    await waitFor(() => expect(teamsApi.addMember).toHaveBeenCalledWith(9, 11));
    expect(await screen.findByText('@disponible')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('conserva la selección cuando el servidor rechaza el alta', async () => {
    teamsApi.addMember.mockRejectedValue(new Error('El participante ya tiene equipo.'));
    const user = userEvent.setup();
    renderTeam();
    await user.click(await screen.findByRole('button', { name: 'Agregar integrante' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(await within(dialog).findByRole('combobox', { name: 'Integrante' }));
    await user.click(await screen.findByRole('option', { name: 'disponible (@disponible)' }));
    await user.click(within(dialog).getByRole('button', { name: 'Agregar integrante' }));
    expect(await screen.findByText('El participante ya tiene equipo.')).toBeInTheDocument();
    expect(within(dialog).getByRole('combobox')).toHaveValue('disponible (@disponible)');
  });

  it.each([
    { currentRole: 'STUDENT', canAddMember: false },
    { currentRole: 'TEACHER', canAddMember: false },
  ])('oculta el alta cuando el servidor no la permite: %j', async (overrides) => {
    renderTeam(overrides);
    await screen.findByText('Equipo confirmado');
    expect(screen.queryByRole('button', { name: 'Agregar integrante' })).not.toBeInTheDocument();
  });
});
