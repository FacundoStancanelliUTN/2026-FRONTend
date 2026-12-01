import { test, expect } from '@playwright/test';
test('proxy real de Vite: /me 401, logout anónimo 204 y ruta privada recuperable', async ({
  page,
  request,
}) => {
  // No cookies or credentials, no fixture, no external GitHub operation.
  const me = await request.get('/api/auth/me');
  expect(me.status()).toBe(401);
  const privateResource = await request.get('/commissions?userId=7');
  expect(privateResource.status()).toBe(401);
  const assignments = await request.get('/projects/3/assignments');
  expect(assignments.status()).toBe(401);
  const editAssignment = await request.put('/assignments/1', { data: {} });
  expect(editAssignment.status()).toBe(401);
  const publishAssignment = await request.post('/assignments/1/publication');
  expect(publishAssignment.status()).toBe(401);
  for (const path of [
    '/api/projects',
    '/api/deliveries',
    '/commissions/1/projects/search',
    '/commissions/1/participants/search',
  ]) {
    expect((await request.get(path)).status()).toBe(401);
  }
  expect((await request.patch('/api/notifications/read-all')).status()).toBe(401);
  const logout = await request.post('/api/auth/logout');
  expect(logout.status()).toBe(204);
  await page.goto('/entregas/5');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Ingresar como docente' })).toBeVisible();
  await expect(
    page.getByText('Iniciá sesión para continuar en la página que solicitaste.'),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Evaluación formal' })).toHaveCount(0);
});
