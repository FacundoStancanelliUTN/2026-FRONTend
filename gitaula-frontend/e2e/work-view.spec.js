import { test, expect } from '@playwright/test';
import { installApi } from './fixtures.js';

test('sesión docente: el rol es fijo, sin selector, y los listados piden sólo ese rol', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Hola, docente-test', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Vista' })).toHaveCount(0);
  await expect(page.getByLabel('Sesión como docente')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Crear comisión', exact: true })).toBeVisible();
  await expect
    .poll(() => state.calls.filter((c) => c.path === '/api/dashboard').at(-1)?.query.role)
    .toBe('TEACHER');
  await page.getByRole('link', { name: 'Mis comisiones', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mis comisiones' })).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/commissions').at(-1).query.role).toBe('TEACHER');
  await page.getByRole('button', { name: 'Abrir menú de cuenta' }).click();
  await expect(page.getByText(/Ingresaste como docente\. Para usar otro rol/)).toBeVisible();
});

test('sesión alumno: no ve acciones docentes ni puede abrir la creación de comisiones', async ({
  context,
  page,
}) => {
  const state = await installApi(context, { role: 'STUDENT' });
  await page.goto('/');
  await expect(page.getByLabel('Sesión como alumno')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Crear comisión', exact: true })).toHaveCount(0);
  await expect
    .poll(() => state.calls.filter((c) => c.path === '/api/dashboard').at(-1)?.query.role)
    .toBe('STUDENT');
  await page.goto('/comisiones/nueva');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  expect(state.calls.some((c) => c.path === '/commissions' && c.method === 'POST')).toBe(false);
});

test('login: se elige el rol y el primer ingreso con ese rol pide completar el registro', async ({
  context,
  page,
}) => {
  const state = await installApi(context, {
    authenticated: false,
    registered: false,
    role: 'STUDENT',
  });
  await page.goto('/entregas/5');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: '¿Cómo querés ingresar?' })).toBeVisible();
  await page.getByRole('button', { name: 'Ingresar como docente' }).click();
  expect(state.loginRole).toBe('TEACHER');
  await expect(page).toHaveURL(/\/registro$/);
  await expect(page.getByRole('heading', { name: 'Completá tu registro' })).toBeVisible();
  await expect(page.getByText('Registro como docente')).toBeVisible();
  await page.getByLabel(/Nombre y apellido/).fill('');
  await page.getByRole('button', { name: 'Registrarme como docente' }).click();
  await expect(page.getByText('Ingresá tu nombre y apellido')).toBeVisible();
  await page.getByLabel(/Nombre y apellido/).fill('Ada Lovelace');
  await page.getByLabel('Email (opcional)').fill('ada@example.com');
  await page.getByRole('button', { name: 'Registrarme como docente' }).click();
  await expect(page).toHaveURL(/\/entregas\/5$/);
  await expect(page.getByRole('heading', { name: 'TP Arquitectura' })).toBeVisible();
  expect(state.registration).toEqual({ name: 'Ada Lovelace', email: 'ada@example.com' });
});

test('una sesión sin registrar no entra a la aplicación y puede cancelar para usar otro rol', async ({
  context,
  page,
}) => {
  const state = await installApi(context, { registered: false });
  await page.goto('/comisiones');
  await expect(page).toHaveURL(/\/registro$/);
  expect(state.calls.some((c) => c.path === '/commissions')).toBe(false);
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(state.authenticated).toBe(false);
});

test('cabecera con el rol de la sesión sin desbordes en móvil', async ({ context, page }) => {
  await installApi(context, { role: 'STUDENT' });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.getByLabel('Sesión como alumno')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.screenshot({
    path: 'verification/screenshots/mobile-vista-alumno.png',
    fullPage: true,
    animations: 'disabled',
  });
});
