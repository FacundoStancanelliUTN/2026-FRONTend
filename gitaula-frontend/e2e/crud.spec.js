import { test, expect } from '@playwright/test';
import { installApi, project, forming } from './fixtures.js';

async function setup(context, options = {}) {
  const state = await installApi(context, options);
  await context.route('**/*', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    const body = request.postDataJSON();
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: status === 204 ? '' : JSON.stringify(data),
      });
    if (path === '/commissions/1' && method === 'PATCH') {
      Object.assign(state.commission, body);
      return reply(state.commission);
    }
    if (path === '/projects/3' && method === 'DELETE') {
      state.deletedProject = true;
      state.commissionProjects = [];
      state.dashboardProjects = [];
      return reply(null, 204);
    }
    if (path === '/projects/3' && state.deletedProject)
      return reply({ message: 'TP eliminado' }, 404);
    if (path === '/teams/2' && method === 'PATCH') Object.assign(state.project.teams[0], body);
    if (path === '/teams/2' && method === 'DELETE') {
      state.project.teams = [];
      return reply(null, 204);
    }
    if (/^\/teams\/2\/members\/\d+$/.test(path) && method === 'DELETE') {
      const id = Number(path.split('/').at(-1));
      state.project.teams[0].memberUserIds = state.project.teams[0].memberUserIds.filter(
        (member) => member !== id,
      );
      return reply(null, 204);
    }
    if (/^\/assignments\/\d+\/rubric$/.test(path)) {
      const assignment = state.assignments.find((a) => a.id === Number(path.split('/')[2]));
      assignment.rubric = method === 'DELETE' ? null : body;
      return reply(assignment.rubric, method === 'DELETE' ? 204 : 200);
    }
    if (/^\/assignments\/\d+$/.test(path) && method === 'DELETE') {
      state.assignments = state.assignments.filter((a) => a.id !== Number(path.split('/')[2]));
      return reply(null, 204);
    }
    if (path === '/deliveries/5' && method === 'DELETE') {
      state.deletedDelivery = true;
      state.project.teams[0].deliveryId = null;
      return reply(null, 204);
    }
    if (path === '/deliveries/5' && state.deletedDelivery)
      return reply({ message: 'Presentación eliminada' }, 404);
    if (path === '/teams/2/deliveries' && method === 'POST') {
      state.deletedDelivery = false;
      state.project.teams[0].deliveryId = 5;
      state.delivery.status = 'CREATED';
      state.delivery.evaluation = null;
      state.delivery.allowedResolutions = [];
      return reply(state.delivery, 201);
    }
    if (path === '/deliveries/5/submission' && method === 'PUT') {
      Object.assign(state.delivery, body);
      return reply(state.delivery);
    }
    return route.fallback();
  });
  return state;
}

test('edita comisión y no ofrece eliminarla', async ({ context, page }) => {
  const state = await setup(context);
  await page.goto('/comisiones/1');
  await expect(page.getByRole('button', { name: 'Eliminar comisión' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Editar comisión' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar comisión' });
  await dialog.getByLabel('Comisión', { exact: true }).fill('Comisión renovada');
  await dialog.getByLabel('Año', { exact: true }).fill('2027');
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Comisión renovada', exact: true })).toBeVisible();
  expect(state.commission.year).toBe(2027);
  expect(state.commission.githubOrganization).toBe('test-org');
});

test('edita y elimina equipo con confirmación y navegación al TP', async ({ context, page }) => {
  const state = await setup(context);
  await page.goto('/equipos/2');
  await page.getByRole('button', { name: 'Editar equipo', exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Editar equipo' });
  await edit.getByLabel('Nombre del equipo').fill('Equipo renovado');
  await edit.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(edit).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Equipo renovado', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar equipo', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  expect(state.project.teams).toHaveLength(1);
  await page.getByRole('button', { name: 'Eliminar equipo', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL('/tps/3?seccion=equipos');
  expect(state.project.teams).toHaveLength(0);
});

test('edita título del TP y lo elimina desde su detalle', async ({ context, page }) => {
  const state = await setup(context);
  await page.goto('/tps/3');
  await page.getByRole('button', { name: 'Editar TP', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar trabajo práctico' });
  await dialog.getByLabel('Título', { exact: true }).fill('TP renovado');
  await dialog.getByRole('button', { name: 'Guardar TP' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'TP renovado', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar TP', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL('/comisiones/1');
  expect(state.deletedProject).toBe(true);
});

test('crea, edita y elimina rúbrica de borrador y elimina la entrega', async ({
  context,
  page,
}) => {
  const state = await setup(context);
  state.assignments = [{ ...state.assignments[0], published: false, rubric: null }];
  await page.goto('/tps/3?seccion=rubrica');
  await page.getByRole('button', { name: 'Crear rúbrica de Entrega inicial', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Crear rúbrica', exact: true });
  await dialog.getByLabel('Nombre de la rúbrica').fill('Calidad nueva');
  await dialog.getByRole('textbox', { name: 'Rúbrica 1', exact: true }).fill('Diseño');
  await dialog.getByLabel('Puntaje máximo de la rúbrica 1', { exact: true }).fill('10');
  await dialog.getByRole('button', { name: 'Guardar rúbrica', exact: true }).click();
  await expect(dialog).toBeHidden();
  await page
    .getByRole('button', { name: 'Editar rúbrica de Entrega inicial', exact: true })
    .click();
  const edit = page.getByRole('dialog', { name: 'Editar rúbrica', exact: true });
  await edit.getByLabel('Nombre de la rúbrica').fill('Calidad revisada');
  await edit.getByRole('button', { name: 'Guardar rúbrica', exact: true }).click();
  await expect(edit).toBeHidden();
  expect(state.assignments[0].rubric.name).toBe('Calidad revisada');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '/tmp/gitaula-crud-rubricas-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Eliminar rúbrica', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(state.assignments[0].rubric).toBeNull();
  await page.getByRole('tab', { name: 'Entregas' }).click();
  await page.getByRole('button', { name: 'Eliminar entrega', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(state.assignments).toHaveLength(0);
});

test('elimina y vuelve a crear presentación para un equipo confirmado', async ({
  context,
  page,
}) => {
  const state = await setup(context, {
    project: {
      ...structuredClone(project),
      teams: [{ ...forming, teamStatus: 'CONFIRMED', deliveryId: 5 }],
    },
  });
  await page.goto('/equipos/2/entregas/5');
  await page.getByRole('button', { name: 'Eliminar presentación', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL('/equipos/2/entregas');
  await page
    .getByRole('button', { name: 'Crear presentación: Entrega inicial', exact: true })
    .click();
  await expect(
    page.getByRole('link', { name: 'Abrir entrega: Entrega inicial', exact: true }),
  ).toBeVisible();
  expect(state.deletedDelivery).toBe(false);
});

test('alumno guarda borrador sin enviar a revisión y no ve bajas docentes', async ({
  context,
  page,
}) => {
  const state = await setup(context, { role: 'STUDENT' });
  await page.goto('/entregas/5');
  await expect(page.getByRole('button', { name: 'Eliminar presentación' })).toHaveCount(0);
  await page
    .getByLabel('Enlace de la presentación')
    .fill('https://github.com/test-org/repo/pull/9');
  await page.getByLabel('Comentario para el docente').fill('Avance guardado');
  await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
  await expect(page.getByText('Borrador de presentación guardado.', { exact: true })).toBeVisible();
  expect(state.delivery.status).toBe('IN_PROGRESS');
  expect(state.delivery.submissionNote).toBe('Avance guardado');
  await page.reload();
  await expect(page.getByLabel('Comentario para el docente')).toHaveValue('Avance guardado');
});

test('equipo confirmado con repositorio listo muestra Acciones y permite quitar integrantes', async ({
  context,
  page,
}) => {
  const state = await setup(context, {
    project: {
      ...structuredClone(project),
      teams: [
        {
          ...forming,
          teamStatus: 'CONFIRMED',
          deliveryId: 5,
          repoProvisioningStatus: 'COMPLETO',
          repoUrl: 'https://github.com/test-org/repo',
        },
      ],
    },
  });
  await page.goto('/tps/3?seccion=equipos');
  const row = page.getByRole('row').filter({ hasText: 'Equipo de prueba' });
  const actions = row.getByRole('cell').nth(3);
  await expect(actions.getByRole('button', { name: 'Editar equipo', exact: true })).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Eliminar equipo', exact: true })).toBeVisible();
  await page.screenshot({ path: '/tmp/gitaula-equipo-acciones.png', fullPage: true });
  await actions.getByRole('link', { name: 'Ver equipo e integrantes' }).click();
  await page.getByRole('button', { name: 'Quitar a @alumno-test del equipo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  expect(state.project.teams[0].memberUserIds).toEqual([8]);
  await page.getByRole('button', { name: 'Quitar a @alumno-test del equipo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Quitar integrante' }).click();
  await expect(page.getByText('El equipo todavía no tiene integrantes.')).toBeVisible();
  expect(state.project.teams[0].teamStatus).toBe('CONFIRMED');
  expect(state.project.teams[0].deliveryId).toBe(5);
});
