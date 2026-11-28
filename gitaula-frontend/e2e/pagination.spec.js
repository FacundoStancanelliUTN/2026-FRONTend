import { test, expect } from '@playwright/test';
import { installApi, commission, project, delivery } from './fixtures.js';

test('comisiones: página remota, búsqueda global, tamaño y navegación atrás', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.commissions = Array.from({ length: 25 }, (_, i) => ({
    ...commission,
    commissionId: i + 1,
    commissionName: `Comisión ${String(i + 1).padStart(2, '0')}`,
  }));
  await page.goto('/comisiones');
  await expect(page.getByText('1–10 de 25')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver comisión', exact: true })).toHaveCount(10);
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByText('11–20 de 25')).toBeVisible();
  await expect(page).toHaveURL(/page=1/);
  expect(state.calls.filter((c) => c.path === '/commissions').at(-1).query.page).toBe('1');
  await page.getByLabel('Buscar por materia, comisión o año').fill('Comisión 25');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('1–1 de 1')).toBeVisible();
  await expect(page.getByText(/Comisión 25 ·/)).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/commissions').at(-1).query).toMatchObject({
    q: 'Comisión 25',
    page: '0',
  });
  await page.goBack();
  await expect(page.getByText('11–20 de 25')).toBeVisible();
  await expect(page.getByLabel('Buscar por materia, comisión o año')).toHaveValue('');
  await page.getByRole('combobox', { name: 'Por página' }).click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  await expect(page.getByText('1–20 de 25')).toBeVisible();
});

test('notificaciones: busca anteriores a 100 y filtra sobre todos los resultados', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.notifications = Array.from({ length: 125 }, (_, i) => ({
    id: i + 1,
    message: `Aviso ${String(i).padStart(3, '0')}`,
    link: '/comisiones',
    isRead: i % 2 === 0,
    createdAt: '2026-11-25T12:00:00',
  }));
  await page.goto('/notificaciones');
  await expect(page.getByText('1–10 de 125')).toBeVisible();
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByText('11–20 de 125')).toBeVisible();
  await page.getByLabel('Buscar notificaciones').fill('Aviso 000');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Aviso 000', exact: true })).toBeVisible();
  await expect(page.getByText('1–1 de 1')).toBeVisible();
  await page.getByRole('tab', { name: 'Nuevas', exact: true }).click();
  await expect(page.getByText('0–0 de 0')).toBeVisible();
  await page.getByRole('tab', { name: 'Leídas', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Aviso 000', exact: true })).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/api/notifications').at(-1).query).toMatchObject({
    q: 'Aviso 000',
    status: 'READ',
    page: '0',
  });
});

test('al entrar con una página de avisos nuevos marca todo leído y corrige la página', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.notifications = Array.from({ length: 11 }, (_, i) => ({
    id: i + 1,
    message: `Aviso ${i}`,
    link: '/comisiones',
    isRead: false,
    createdAt: '2026-11-25T12:00:00',
  }));
  await page.goto('/notificaciones?status=UNREAD&page=1');
  await expect(page.getByText('0–0 de 0')).toBeVisible();
  await expect(page).not.toHaveURL(/page=1/);
  expect(state.notifications.every((notice) => notice.isRead)).toBe(true);
  await page.getByRole('tab', { name: 'Leídas', exact: true }).click();
  await expect(page.getByText('1–10 de 11')).toBeVisible();
});

test('paginación y búsqueda en móvil sin desbordar la página', async ({ context, page }) => {
  await installApi(context);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/comisiones', '/notificaciones', '/tps', '/entregas']) {
    await page.goto(path);
    await expect(page.getByRole('button', { name: 'Buscar', exact: true })).toBeVisible();
    await expect(page.getByText('1–1 de 1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});

test('TPs y entregas: páginas remotas, búsqueda global y filtros reinician la página', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.dashboardProjects = Array.from({ length: 25 }, (_, i) => ({
    ...project,
    projectId: i + 10,
    projectName: `TP ${String(i + 1).padStart(2, '0')}`,
    commissionName: commission.commissionName,
    role: 'TEACHER',
  }));
  state.dashboardDeliveries = Array.from({ length: 25 }, (_, i) => ({
    ...delivery,
    id: i + 100,
    projectTitle: 'TP por etapas',
    assignmentTitle: `Entrega ${String(i + 1).padStart(2, '0')}`,
    teamName: 'Equipo 1',
    role: 'TEACHER',
    status: i < 12 ? 'APPROVED' : 'REVIEWING',
  }));
  await page.goto('/tps');
  await expect(page.getByText('1–10 de 25')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir trabajo práctico', exact: true })).toHaveCount(
    10,
  );
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByText('11–20 de 25')).toBeVisible();
  await page.getByLabel('Buscar TP o comisión').fill('TP 25');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('1–1 de 1')).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/api/projects').at(-1).query).toMatchObject({
    page: '0',
    q: 'TP 25',
    role: 'TEACHER',
  });
  await page.goBack();
  await expect(page.getByText('11–20 de 25')).toBeVisible();
  await page.getByRole('combobox', { name: 'Por página' }).click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  await expect(page.getByText('1–20 de 25')).toBeVisible();
  await page.goto('/entregas?page=1');
  await expect(page.getByText('11–20 de 25')).toBeVisible();
  await page.getByRole('tab', { name: 'Aprobadas', exact: true }).click();
  await expect(page.getByText('1–10 de 12')).toBeVisible();
  await expect(page).not.toHaveURL(/page=1/);
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.getByText('11–12 de 12')).toBeVisible();
  await page.getByLabel('Buscar entrega por TP, nombre o equipo').fill('Entrega 12');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('1–1 de 1')).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/api/deliveries').at(-1).query).toMatchObject({
    page: '0',
    status: 'APPROVED',
    q: 'Entrega 12',
  });
});

test('comisión: participantes y TPs tienen paginación independiente y el docente no puede degradarse', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.commissionProjects = Array.from({ length: 25 }, (_, i) => ({
    ...project,
    projectId: i + 20,
    projectName: `TP comisión ${String(i + 1).padStart(2, '0')}`,
  }));
  state.participants = [
    state.participants[0],
    ...Array.from({ length: 24 }, (_, i) => ({
      userId: i + 20,
      githubLogin: `persona-${String(i + 1).padStart(2, '0')}`,
      name: `Persona ${i + 1}`,
      role: i === 0 ? 'TEACHER' : 'STUDENT',
      status: 'ACTIVE',
    })),
  ];
  await page.goto('/comisiones/1');
  const projects = page.getByRole('tabpanel', { name: 'Trabajos prácticos', exact: true });
  await expect(projects.getByText('1–10 de 25')).toBeVisible();
  await projects.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(projects.getByText('11–20 de 25')).toBeVisible();
  await page.getByRole('tab', { name: 'Participantes', exact: true }).click();
  const participants = page.getByRole('tabpanel', { name: 'Participantes', exact: true });
  await expect(participants.getByText('1–10 de 25')).toBeVisible();
  const me = participants.getByRole('row').filter({ hasText: '@docente-test' });
  await expect(me.getByRole('button', { name: 'Cambiar a alumno' })).toBeDisabled();
  const anotherTeacher = participants.getByRole('row').filter({ hasText: '@persona-01' });
  await expect(anotherTeacher.getByRole('button', { name: 'Cambiar a alumno' })).toBeEnabled();
  await participants.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(participants.getByText('11–20 de 25')).toBeVisible();
  await participants.getByLabel('Buscar participante').fill('Persona 24');
  await participants.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(participants.getByText('1–1 de 1')).toBeVisible();
  await page.getByRole('tab', { name: 'Trabajos prácticos', exact: true }).click();
  await expect(projects.getByText('11–20 de 25')).toBeVisible();
  await projects.getByLabel('Buscar TP de la comisión').fill('TP comisión 25');
  await projects.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(projects.getByText('1–1 de 1')).toBeVisible();
  expect(
    state.calls.filter((c) => c.path === '/commissions/1/participants/search').at(-1).query.q,
  ).toBe('Persona 24');
  expect(
    state.calls.filter((c) => c.path === '/commissions/1/projects/search').at(-1).query.q,
  ).toBe('TP comisión 25');
});
