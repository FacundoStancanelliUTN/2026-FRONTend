import { test, expect } from '@playwright/test';
import { installApi, project, forming, delivery } from './fixtures.js';

async function directory(context, role = 'TEACHER') {
  const state = await installApi(context, {
    role,
    project: {
      ...structuredClone(project),
      teams: [
        { ...forming, teamStatus: 'CONFIRMED', deliveryId: 5 },
        {
          ...forming,
          teamId: 9,
          teamName: 'Otro equipo',
          memberUserIds: [9],
          teamStatus: 'CONFIRMED',
          deliveryId: 15,
        },
      ],
    },
  });
  state.delivery.assignmentTitle = 'Entrega 1: Análisis';
  state.assignments[0].title = 'Entrega 1: Análisis';
  const rubric = { name: 'Desarrollo FE', criteria: [{ name: 'Interfaz', maxScore: 20 }] };
  state.assignments.push({
    ...state.assignments[0],
    id: 2,
    title: 'Entrega 2: Frontend',
    description: 'Implementar las pantallas.',
    rubric,
  });
  state.extraDeliveries.push(
    {
      ...structuredClone(delivery),
      id: 6,
      teamId: 2,
      teamName: forming.teamName,
      assignmentId: 2,
      assignmentTitle: 'Entrega 2: Frontend',
      description: 'Implementar las pantallas.',
      rubric,
      status: 'SUBMITTED',
    },
    {
      ...structuredClone(delivery),
      id: 7,
      teamId: 9,
      teamName: 'Otro equipo',
      assignmentId: 2,
      assignmentTitle: 'Entrega 2: Frontend',
      rubric,
      status: 'SUBMITTED',
    },
  );
  return state;
}

for (const role of ['TEACHER', 'STUDENT']) {
  test(`${role}: directorio del equipo, entregas separadas y navegación con su nombre`, async ({
    context,
    page,
  }) => {
    const state = await directory(context, role);
    await page.goto('/equipos/2');
    await page.getByRole('link', { name: 'Ver entregas', exact: true }).click();
    await expect(page).toHaveURL('/equipos/2/entregas');
    await expect(
      page.getByRole('heading', { name: 'Entregas de Equipo de prueba', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.getByText('Otro equipo', { exact: true })).toHaveCount(0);
    const open = role === 'TEACHER' ? 'Evaluar entrega' : 'Abrir entrega';
    await page.getByRole('link', { name: `${open}: Entrega 2: Frontend`, exact: true }).click();
    await expect(page).toHaveURL('/equipos/2/entregas/6');
    const location = page.getByRole('navigation', { name: 'Ubicación' });
    await expect(location.getByText('Entrega 2: Frontend', { exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(location.getByRole('link', { name: 'Entregas', exact: true })).toHaveAttribute(
      'href',
      '/equipos/2/entregas',
    );
    await expect(page.getByText('Rúbrica: Desarrollo FE', { exact: true })).toBeVisible();
    if (role === 'TEACHER') {
      await page.getByLabel('Interfaz (máximo 20)').fill('18');
      await page.getByLabel('Devolución general').fill('Buen desarrollo de esta entrega.');
      await page.getByRole('radio', { name: 'Aprobar entrega', exact: true }).check();
      await page.getByRole('button', { name: 'Guardar evaluación y aprobar', exact: true }).click();
      await expect(page.getByText('Puntaje: 18 / 20')).toBeVisible();
      expect(state.delivery.evaluation).toBeNull();
      expect(state.extraDeliveries[1].evaluation).toBeNull();
    } else {
      await expect(page.getByLabel('Devolución general')).toHaveCount(0);
    }
    await page.getByRole('link', { name: 'Volver a las entregas del equipo', exact: true }).click();
    await expect(page).toHaveURL('/equipos/2/entregas');
    await page.reload();
    await expect(page.getByRole('article')).toHaveCount(2);
    await page.screenshot({
      path: `verification/screenshots/directorio-equipo-${role.toLowerCase()}.png`,
      fullPage: true,
    });
  });
}

test('directorio: no acepta una entrega asociada a otro equipo ni expone un equipo ajeno al alumno', async ({
  context,
  page,
}) => {
  const state = await directory(context);
  await page.goto('/equipos/9/entregas/6');
  await expect(page.getByText('La entrega no pertenece a este equipo.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Entrega 2: Frontend', exact: true })).toHaveCount(
    0,
  );
  state.role = 'STUDENT';
  state.commission.role = 'STUDENT';
  state.project.currentRole = 'STUDENT';
  await page.goto('/equipos/9/entregas');
  await expect(page.getByText('Sólo podés acceder a tu equipo y entrega.')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});

test('directorio en móvil: conserva la jerarquía sin desbordar', async ({ context, page }) => {
  await directory(context, 'STUDENT');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/equipos/2/entregas');
  await page.getByRole('link', { name: 'Abrir entrega: Entrega 2: Frontend', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Entrega 2: Frontend', exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: 'verification/screenshots/directorio-entrega-mobile.png',
    fullPage: true,
  });
});
