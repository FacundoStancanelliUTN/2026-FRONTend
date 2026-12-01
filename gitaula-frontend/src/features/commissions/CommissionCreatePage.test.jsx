import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommissionCreatePage } from './CommissionCreatePage.jsx';
import { commissionsApi } from './api.js';
import { ApiError } from '../../shared/api/http.js';
vi.mock('./api.js', () => ({ commissionsApi: { create: vi.fn() } }));

vi.mock('../auth/useCurrentUser.js', () => ({ useCurrentUser: () => ({ userId: 1 }) }));
const view = vi.hoisted(() => ({ role: 'TEACHER' }));
vi.mock('../work-view/WorkViewProvider', () => ({ useWorkView: () => view }));

beforeEach(() => {
  vi.mocked(commissionsApi.create).mockReset();
  view.role = 'TEACHER';
});

it('una sesión de alumno no puede abrir el formulario de creación', () => {
  view.role = 'STUDENT';
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CommissionCreatePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Nombre de la materia')).not.toBeInTheDocument();
});

describe('CommissionCreatePage', () => {
  it('validates mandatory fields and never renders creatorUserId', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CommissionCreatePage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.queryByLabelText(/creator/i)).not.toBeInTheDocument();
    expect(screen.getByText('Instalación de GitAula obligatoria')).toBeInTheDocument();
    expect(screen.getByText(/Iniciar sesión con GitHub no instala la app/)).toBeInTheDocument();
    const installation = screen.getByRole('link', { name: 'Instalar GitAula en GitHub' });
    expect(installation).toHaveAttribute(
      'href',
      'https://github.com/apps/gitaula-grupo-12-dev/installations/select_target',
    );
    expect(installation).toHaveAttribute('target', '_blank');
    expect(installation).toHaveAttribute('rel', 'noopener noreferrer');
    await user.click(screen.getByRole('button', { name: /crear comisión/i }));
    expect(await screen.findByText('Ingresá el nombre de la materia.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá el código.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá la organización de GitHub.')).toBeInTheDocument();
  });
});

async function fillCommission(organization) {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CommissionCreatePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await user.type(screen.getByLabelText('Nombre de la materia'), 'Sistemas');
  await user.type(screen.getByLabelText('Código de materia'), 'DSI');
  await user.type(screen.getByLabelText('Comisión', { exact: true }), 'Comisión 12');
  await user.type(screen.getByLabelText('Organización de GitHub'), organization);
  await user.click(screen.getByRole('button', { name: 'Crear comisión' }));
}

it('envía el nombre de organización con la identidad de sesión sin pedir IDs de GitHub', async () => {
  vi.mocked(commissionsApi.create).mockResolvedValue({ id: 1 });
  await fillCommission('mi-universidad');
  await waitFor(() => expect(commissionsApi.create).toHaveBeenCalledOnce());
  expect(commissionsApi.create).toHaveBeenCalledWith(
    expect.objectContaining({
      githubOrganization: 'mi-universidad',
      creatorUserId: 1,
    }),
  );
  expect(screen.queryByLabelText(/installation/i)).not.toBeInTheDocument();
});

it('rechaza una URL de GitHub y conserva el formulario sin enviar la petición', async () => {
  await fillCommission('https://github.com/mi-universidad');
  expect(
    await screen.findByText('Ingresá sólo el nombre de la organización, sin URL.'),
  ).toBeInTheDocument();
  expect(commissionsApi.create).not.toHaveBeenCalled();
});

it('ofrece instalar la app correcta sin perder datos y permite reintentar', async () => {
  const installationUrl = 'https://github.com/apps/gitaula-actual/installations/new';
  commissionsApi.create
    .mockRejectedValueOnce(
      new ApiError(400, 'Instalá GitAula en la organización.', {
        code: 'GITHUB_APP_NOT_INSTALLED',
        organization: 'mi-universidad',
        installationUrl,
      }),
    )
    .mockResolvedValueOnce({ id: 1 });
  await fillCommission('mi-universidad');
  const link = await screen.findByRole('link', { name: 'Instalar GitAula en GitHub' });
  expect(link).toHaveAttribute('href', installationUrl);
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByLabelText('Nombre de la materia')).toHaveValue('Sistemas');
  expect(screen.getByLabelText('Organización de GitHub')).toHaveValue('mi-universidad');
  expect(screen.getByRole('button', { name: 'Crear comisión' })).toBeEnabled();
  await userEvent.click(screen.getByRole('button', { name: 'Crear comisión' }));
  await waitFor(() => expect(commissionsApi.create).toHaveBeenCalledTimes(2));
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Instalar GitAula en GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/apps/gitaula-grupo-12-dev/installations/select_target',
    ),
  );
});

it.each([
  {
    status: 400,
    code: 'GITHUB_APP_NOT_INSTALLED',
    installationUrl: 'https://external.example/install',
  },
  {
    status: 403,
    code: 'FORBIDDEN',
    installationUrl: 'https://github.com/apps/gitaula/installations/new',
  },
])(
  'conserva el enlace de instalación conocido ante errores con enlaces inválidos o ajenos: %j',
  async (details) => {
    commissionsApi.create.mockRejectedValue(
      new ApiError(details.status, 'No se pudo crear la comisión.', details),
    );
    await fillCommission('mi-universidad');
    expect(await screen.findByText('No se pudo crear la comisión.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Instalar GitAula en GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/apps/gitaula-grupo-12-dev/installations/select_target',
    );
  },
);
