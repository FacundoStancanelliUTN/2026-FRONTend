import { test, expect as baseExpect } from '@playwright/test';
import { installApi, delivery, forming } from './fixtures.js';

const expect = baseExpect.configure({ timeout: 15_000 });

async function stages(context, role = 'TEACHER') {
  const state = await installApi(context, { role });
  state.project.teams[0] = { ...forming, teamStatus: 'CONFIRMED', deliveryId: 5 };
  state.assignments = Array.from({ length: 25 }, (_, i) => ({
    ...state.assignments[0],
    id: i + 1,
    title: `Entrega ${String(i + 1).padStart(2, '0')}`,
    description: 'Consigna de la etapa',
    published: i !== 24,
  }));
  state.extraDeliveries = state.assignments
    .slice(1)
    .filter((a) => a.published)
    .map((a) => ({
      ...delivery,
      id: 100 + a.id,
      teamId: 2,
      teamName: forming.teamName,
      assignmentId: a.id,
      assignmentTitle: a.title,
    }));
  return state;
}

test('TP: la pestaña Entregas pagina desde el servidor y conserva página, búsqueda y tamaño', async ({
  context,
  page,
}) => {
  const state = await stages(context);
  await page.goto('/tps/3?seccion=entregas');
  const pagination = page.getByRole('navigation', {
    name: 'Paginación de entregas del TP',
    exact: true,
  });
  await expect(pagination.getByText('1–10 de 25')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(10);
  await pagination.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(pagination.getByText('11–20 de 25')).toBeVisible();
  await page.reload();
  await expect(pagination.getByText('11–20 de 25')).toBeVisible();
  await page.getByLabel('Buscar entrega del TP', { exact: true }).fill('Entrega 01');
  await page
    .getByRole('search')
    .filter({ has: page.getByLabel('Buscar entrega del TP', { exact: true }) })
    .getByRole('button', { name: 'Buscar', exact: true })
    .click();
  await expect(pagination.getByText('1–1 de 1')).toBeVisible();
  await expect(page.getByRole('article', { name: 'Entrega 01', exact: true })).toBeVisible();
  expect(
    state.calls.filter((c) => c.path === '/projects/3/assignments/search').at(-1).query,
  ).toMatchObject({ page: '0', q: 'Entrega 01', size: '10' });
  await page.goBack();
  await expect(pagination.getByText('11–20 de 25')).toBeVisible();
  await pagination.getByRole('combobox', { name: 'Por página' }).click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  await expect(pagination.getByText('1–20 de 25')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(20);
  await page.screenshot({
    path: 'verification/screenshots/tp-entregas-paginadas-desktop.png',
    fullPage: true,
  });
  await page.getByRole('tab', { name: 'Rúbricas', exact: true }).click();
  await expect(
    page
      .getByRole('navigation', { name: 'Paginación de rúbricas del TP', exact: true })
      .getByText('1–10 de 25'),
  ).toBeVisible();
});

test('TP: las presentaciones de cada entrega tienen páginas y búsqueda independientes', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.project.teams = Array.from({ length: 25 }, (_, i) => ({
    ...forming,
    teamId: i + 2,
    teamName: `Equipo ${String(i + 1).padStart(2, '0')}`,
    teamStatus: 'CONFIRMED',
    deliveryId: i + 100,
    memberUserIds: [i + 8],
  }));
  await page.goto('/tps/3?seccion=entregas');
  const section = page.getByRole('region', {
    name: 'Presentaciones de Entrega inicial',
    exact: true,
  });
  const pagination = section.getByRole('navigation', {
    name: 'Paginación de presentaciones de Entrega inicial',
    exact: true,
  });
  await expect(pagination.getByText('1–10 de 25')).toBeVisible();
  await expect(section.getByRole('link', { name: /^Abrir Entrega inicial de/ })).toHaveCount(10);
  await pagination.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(pagination.getByText('11–20 de 25')).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Paginación de entregas del TP', exact: true })
      .getByText('1–1 de 1'),
  ).toBeVisible();
  await section.getByLabel('Buscar equipo en Entrega inicial', { exact: true }).fill('Equipo 25');
  await section.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(pagination.getByText('1–1 de 1')).toBeVisible();
  await expect(
    section.getByRole('link', { name: 'Abrir Entrega inicial de Equipo 25', exact: true }),
  ).toBeVisible();
  expect(
    state.calls.filter((c) => c.path === '/assignments/1/deliveries/search').at(-1).query,
  ).toMatchObject({ page: '0', q: 'Equipo 25' });
});

test('TP: crear desde una búsqueda muestra la nueva entrega sin advertir cambios pendientes', async ({
  context,
  page,
}) => {
  await stages(context);
  await page.goto('/tps/3?seccion=entregas&entregas.q=Entrega%2001');
  const pagination = page.getByRole('navigation', {
    name: 'Paginación de entregas del TP',
    exact: true,
  });
  await expect(pagination.getByText('1–1 de 1')).toBeVisible();
  await page.getByRole('button', { name: 'Nueva entrega', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Nueva entrega', exact: true });
  await dialog
    .getByRole('textbox', { name: 'Nombre de la entrega', exact: true })
    .fill('Entrega nueva');
  await dialog
    .getByRole('textbox', { name: 'Consigna', exact: true })
    .fill('Desplegar la aplicación.');
  await dialog.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('article', { name: 'Entrega nueva', exact: true })).toBeVisible();
  await expect(pagination.getByText('1–10 de 26')).toBeVisible();
  await expect(page.getByLabel('Buscar entrega del TP', { exact: true })).toHaveValue('');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('alumno: pagina entregas del equipo sin mostrar borradores docentes', async ({
  context,
  page,
}) => {
  const state = await stages(context, 'STUDENT');
  await page.goto('/equipos/2/entregas');
  const pagination = page.getByRole('navigation', {
    name: 'Paginación de entregas del equipo',
    exact: true,
  });
  await expect(pagination.getByText('1–10 de 24')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Entrega 25', exact: true })).toHaveCount(0);
  await pagination.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(pagination.getByText('11–20 de 24')).toBeVisible();
  await pagination.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(pagination.getByText('21–24 de 24')).toBeVisible();
  await page.getByLabel('Buscar entrega del equipo', { exact: true }).fill('Entrega 01');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(pagination.getByText('1–1 de 1')).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/teams/2/assignments/search').at(-1).query.q).toBe(
    'Entrega 01',
  );
});

test('TP en móvil: el control de paginación de entregas no desborda', async ({ context, page }) => {
  await stages(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tps/3?seccion=entregas');
  const pagination = page.getByRole('navigation', {
    name: 'Paginación de entregas del TP',
    exact: true,
  });
  await expect(pagination.getByText('1–10 de 25')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await pagination.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'verification/screenshots/tp-entregas-paginadas-mobile.png' });
});
