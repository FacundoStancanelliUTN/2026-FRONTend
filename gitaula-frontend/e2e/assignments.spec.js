import { test, expect } from '@playwright/test';
import { installApi, project, forming } from './fixtures.js';

test('entregas progresivas: borrador, publicación, presentación y evaluación independiente', async ({
  context,
  page,
}) => {
  const state = await installApi(context, {
    project: {
      ...structuredClone(project),
      teams: [{ ...forming, teamStatus: 'CONFIRMED', deliveryId: 5, deliveryStatus: 'APPROVED' }],
    },
  });
  await page.goto('/tps/3?seccion=entregas');
  await page.getByRole('button', { name: 'Nueva entrega', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('textbox', { name: 'Nombre de la entrega', exact: true })
    .fill('Entrega 2: Implementación');
  await dialog
    .getByRole('textbox', { name: 'Consigna', exact: true })
    .fill('Implementar el diseño y agregar pruebas.');
  await dialog.getByLabel('Fecha límite de entrega (UTC)').fill('2026-12-30');
  await dialog.getByLabel('Nombre de la rúbrica').fill('Implementación');
  await dialog.getByRole('textbox', { name: 'Rúbrica 1', exact: true }).fill('Pruebas');
  await dialog.getByLabel('Puntaje máximo de la rúbrica 1', { exact: true }).fill('20');
  await dialog.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(dialog).toBeHidden();
  expect(state.assignments[1].published).toBe(false);
  expect(state.extraDeliveries).toHaveLength(0);
  await page.screenshot({
    path: 'verification/screenshots/entregas-borrador-desktop.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Publicar Entrega 2: Implementación', exact: true })
    .click();
  await expect(
    page.getByRole('link', {
      name: 'Abrir Entrega 2: Implementación de Equipo de prueba',
      exact: true,
    }),
  ).toBeVisible();
  expect(state.extraDeliveries).toHaveLength(1);

  state.role = 'STUDENT';
  state.commission.role = 'STUDENT';
  state.project.currentRole = 'STUDENT';
  await page.reload();
  await expect(page.getByRole('button', { name: 'Nueva entrega', exact: true })).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Abrir Entrega 2: Implementación de Equipo de prueba', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Entrega 2: Implementación', exact: true }),
  ).toBeVisible();
  await page
    .getByLabel('Enlace de la presentación')
    .fill('https://github.com/test-org/repo/pull/2');
  await page.getByLabel('Comentario para el docente').fill('Implementación y pruebas listas.');
  await page.getByRole('button', { name: 'Marcar lista para revisión', exact: true }).click();
  await expect(page.getByText('La entrega está esperando una revisión docente.')).toBeVisible();
  expect(state.extraDeliveries[0].submissionNote).toBe('Implementación y pruebas listas.');
  expect(state.delivery.status).toBe('REVIEWING');

  state.role = 'TEACHER';
  state.commission.role = 'TEACHER';
  state.project.currentRole = 'TEACHER';
  await page.reload();
  await page.getByLabel('Pruebas (máximo 20)').fill('18');
  await page.getByLabel('Devolución general').fill('Pruebas completas y buen avance.');
  await page.getByRole('radio', { name: 'Aprobar entrega', exact: true }).check();
  await page.getByRole('button', { name: 'Guardar evaluación y aprobar' }).click();
  await expect(page.getByText('Puntaje: 18 / 20')).toBeVisible();
  expect(state.delivery.evaluation).toBeNull();
  await page.screenshot({
    path: 'verification/screenshots/entrega-etapa-evaluada-desktop.png',
    fullPage: true,
  });
});

test('entregas en móvil: configurar criterios y conservar el borrador al cancelar la salida', async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installApi(context);
  await page.goto('/tps/3?seccion=entregas');
  await page.getByRole('button', { name: 'Nueva entrega', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Nueva entrega', exact: true });
  await dialog.getByRole('textbox', { name: 'Nombre de la entrega', exact: true }).fill('Diseño');
  await dialog
    .getByRole('textbox', { name: 'Consigna', exact: true })
    .fill('Diseñar la arquitectura.');
  await page.screenshot({
    path: 'verification/screenshots/entrega-nueva-mobile.png',
    fullPage: true,
  });
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page
    .getByRole('dialog', { name: '¿Descartar los cambios?' })
    .getByRole('button', { name: 'Cancelar', exact: true })
    .click();
  await expect(
    dialog.getByRole('textbox', { name: 'Nombre de la entrega', exact: true }),
  ).toHaveValue('Diseño');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
