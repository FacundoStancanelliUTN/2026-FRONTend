import { test, expect } from '@playwright/test';
import { installApi } from './fixtures.js';

test('comisión: informa instalación obligatoria y permite instalar sin perder el formulario', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  let installed = false;
  const installationUrl = 'https://github.com/apps/gitaula-actual/installations/new';
  await context.route('**/commissions', async (route) => {
    if (route.request().method() !== 'POST' || installed) return route.fallback();
    return route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 'GITHUB_APP_NOT_INSTALLED',
        organization: 'mi-universidad',
        installationUrl,
        message: 'No se encontró la instalación de GitAula en mi-universidad.',
      }),
    });
  });
  await page.goto('/comisiones/nueva');
  await expect(
    page.getByRole('alert').filter({ hasText: 'Instalación de GitAula obligatoria' }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Instalar GitAula en GitHub' })).toHaveCount(0);
  await page.getByLabel('Nombre de la materia').fill('Sistemas');
  await page.getByLabel('Código de materia').fill('DSI');
  await page.getByLabel('Comisión', { exact: true }).fill('Comisión nueva');
  await page.getByLabel('Organización de GitHub').fill('mi-universidad');
  await page.getByRole('button', { name: 'Crear comisión', exact: true }).click();
  const link = page.getByRole('link', { name: 'Instalar GitAula en GitHub' });
  await expect(link).toHaveAttribute('href', installationUrl);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(page.getByLabel('Nombre de la materia')).toHaveValue('Sistemas');
  await expect(page.getByLabel('Organización de GitHub')).toHaveValue('mi-universidad');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '/tmp/gitaula-instalar-app-mobile.png', fullPage: true });
  installed = true;
  await page.getByRole('button', { name: 'Crear comisión', exact: true }).click();
  await expect(page).toHaveURL('/comisiones');
  expect(
    state.calls.find((call) => call.path === '/commissions' && call.method === 'POST').body
      .githubOrganization,
  ).toBe('mi-universidad');
});
