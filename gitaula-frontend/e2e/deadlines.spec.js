import { test, expect } from '@playwright/test';
import { installApi } from './fixtures.js';

test('entregas: exige fecha posterior a la conformación de equipos al crear y editar', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  await page.goto('/tps/3?seccion=entregas');
  await page.getByRole('button', { name: 'Nueva entrega', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Nueva entrega' });
  await dialog
    .getByRole('textbox', { name: 'Nombre de la entrega', exact: true })
    .fill('Entrega posterior');
  await dialog.getByRole('textbox', { name: 'Consigna', exact: true }).fill('Consigna de pruebas');
  const date = dialog.getByLabel('Fecha límite de entrega (UTC)');
  await expect(date).toHaveAttribute('min', '2026-12-11');
  for (const invalid of ['2026-12-09', '2026-12-10']) {
    await date.fill(invalid);
    await expect(
      dialog.getByText(
        'La fecha de entrega debe ser posterior al límite de conformación de equipos.',
      ),
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Guardar borrador' })).toBeDisabled();
  }
  expect(
    state.calls.filter((call) => call.method === 'POST' && call.path === '/projects/3/assignments'),
  ).toHaveLength(0);
  await date.fill('2026-12-11');
  await dialog.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(dialog).toBeHidden();
  const assignment = page.getByRole('article', { name: 'Entrega posterior', exact: true });
  await assignment
    .getByRole('button', { name: 'Configurar Entrega posterior', exact: true })
    .click();
  const edit = page.getByRole('dialog', { name: 'Configurar entrega' });
  await edit.getByLabel('Fecha límite de entrega (UTC)').fill('2026-12-10');
  await expect(edit.getByRole('button', { name: 'Guardar borrador' })).toBeDisabled();
  expect(state.assignments.find((a) => a.title === 'Entrega posterior').dueDate).toBe('2026-12-11');
  await edit.getByLabel('Fecha límite de entrega (UTC)').fill('2026-12-12');
  await edit.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(edit).toBeHidden();
  expect(state.assignments.find((a) => a.title === 'Entrega posterior').dueDate).toBe('2026-12-12');
});

test('TP: no permite extender el plazo de equipos hasta el vencimiento de una entrega', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  await page.goto('/tps/3');
  await page.getByRole('button', { name: 'Editar TP', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar trabajo práctico' });
  const date = dialog.getByLabel('Fecha límite de equipos (UTC)');
  await expect(date).toHaveAttribute('max', '2026-12-19');
  await date.fill('2026-12-20');
  await dialog.getByRole('button', { name: 'Guardar TP' }).click();
  await expect(
    dialog.getByText(
      'El límite de conformación de equipos debe ser anterior a todas las entregas.',
    ),
  ).toBeVisible();
  expect(
    state.calls.filter((call) => call.method === 'PATCH' && call.path === '/projects/3'),
  ).toHaveLength(0);
  await date.fill('2026-12-19');
  await dialog.getByRole('button', { name: 'Guardar TP' }).click();
  await expect(dialog).toBeHidden();
  expect(state.project.teamFormationDeadline).toBe('2026-12-19');
});
