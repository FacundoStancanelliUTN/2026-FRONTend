import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommissionCreatePage } from './CommissionCreatePage.jsx';
import { commissionsApi } from './api.js';
vi.mock('./api.js', () => ({ commissionsApi: { create: vi.fn() } }));

vi.mock('../auth/useCurrentUser.js', () => ({ useCurrentUser: () => ({ userId: 1 }) }));

beforeEach(() => vi.mocked(commissionsApi.create).mockReset());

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
