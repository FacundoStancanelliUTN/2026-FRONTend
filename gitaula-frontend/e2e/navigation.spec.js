import { test, expect } from '@playwright/test';
import { installApi, delivery } from './fixtures.js';

function confirmed(state) {
  Object.assign(state.project.teams[0], {
    teamStatus: 'CONFIRMED',
    deliveryId: 5,
    deliveryStatus: 'REVIEWING',
    repoProvisioningStatus: 'COMPLETO',
    repoUrl: delivery.repositoryUrl,
  });
}

test('campana: leer todas al entrar, fallos recuperables y nuevos avisos después de la visita', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  state.notifications = Array.from({ length: 125 }, (_, i) => ({
    id: i + 1,
    message: `Aviso ${i + 1}`,
    link: '/comisiones',
    isRead: false,
    createdAt: '2026-11-25T12:00:00',
  }));
  state.failReadAllNotifications = true;
  await page.clock.install();
  await page.goto('/comisiones');
  const bell = page.getByRole('banner').getByRole('link', { name: 'Notificaciones', exact: true });
  await expect(bell).toHaveAccessibleDescription('125 notificaciones sin leer.');
  await bell.click();
  await expect(page.getByText('No se pudieron marcar todas como leídas.')).toBeVisible();
  await expect(page.getByText('1–10 de 125')).toBeVisible();
  await expect(bell.getByTestId('unread-notification-dot')).toBeVisible();
  state.failReadAllNotifications = false;
  await page.getByRole('button', { name: 'Reintentar marcar todas como leídas' }).click();
  await expect(bell.getByTestId('unread-notification-dot')).toHaveCount(0);
  expect(state.notifications.every((notice) => notice.isRead)).toBe(true);
  await page.getByLabel('Buscar notificaciones').fill('Aviso 125');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Aviso 125', exact: true })).toBeVisible();
  expect(state.calls.filter((c) => c.path === '/api/notifications/read-all')).toHaveLength(2);
  state.notifications.push({
    id: 126,
    message: 'Aviso nuevo',
    isRead: false,
    link: '/comisiones',
    createdAt: '2026-11-27T12:00:00',
  });
  await page.clock.fastForward(31_000);
  await expect(bell.getByTestId('unread-notification-dot')).toBeVisible();
  await page.goto('/comisiones');
  await bell.click();
  await expect(bell.getByTestId('unread-notification-dot')).toHaveCount(0);
  expect(state.calls.filter((c) => c.path === '/api/notifications/read-all')).toHaveLength(3);
});

test('navegación: accesos directos a TPs y entregas, secciones enlazables y regreso al contexto correcto', async ({
  context,
  page,
}) => {
  test.setTimeout(60_000);
  const state = await installApi(context);
  confirmed(state);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Hola, docente-test', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver comisión', exact: true })).toBeVisible();
  await page.screenshot({
    path: 'verification/screenshots/navigation-desktop-inicio.png',
    fullPage: true,
    animations: 'disabled',
  });
  const navigation = page.getByRole('navigation', { name: 'Principal', exact: true });
  await navigation.getByRole('link', { name: 'Trabajos prácticos', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Trabajos prácticos', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Abrir trabajo práctico', exact: true }).click();
  await page.getByRole('tab', { name: 'Entregas', exact: true }).click();
  await expect(page).toHaveURL('/tps/3?seccion=entregas');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Entregas', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.screenshot({
    path: 'verification/screenshots/navigation-desktop-tp.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page
    .getByRole('link', { name: 'Abrir Entrega inicial de Equipo de prueba', exact: true })
    .click();
  await expect(
    page.getByRole('tab', { name: 'Evaluación y resultado', exact: true }),
  ).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('link', { name: 'Volver a las entregas del equipo', exact: true }).click();
  await expect(page).toHaveURL('/equipos/2/entregas');
  await expect(
    page.getByRole('heading', { name: 'Entregas de Equipo de prueba', exact: true }),
  ).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Ver equipo', exact: true }).click();
  await page.getByRole('link', { name: 'Volver a los equipos del TP', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Equipos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await navigation.getByRole('link', { name: 'Entregas y evaluaciones', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Entregas y evaluaciones', exact: true }),
  ).toBeVisible();
  await expect(
    navigation.getByRole('link', { name: 'Entregas y evaluaciones', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await page
    .getByRole('link', { name: 'Revisar entrega de Equipo de prueba', exact: true })
    .click();
  await expect(page).toHaveURL('/entregas/5');
});

test('entrega: cambiar entre evaluación, actividad y métricas conserva borrador; salir sigue protegido', async ({
  context,
  page,
}) => {
  await installApi(context);
  await page.goto('/entregas/5');
  await page.getByLabel('Devolución general').fill('Borrador conservado entre secciones');
  await page.getByRole('tab', { name: 'Actividad', exact: true }).click();
  await expect(page).toHaveURL('/entregas/5?seccion=actividad');
  await expect(page.getByText('Todavía no hay actividad registrada.')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Métricas', exact: true }).click();
  await expect(page.getByText('Reviews recibidas: 0')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('tab', { name: 'Actividad', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('tab', { name: 'Evaluación y resultado', exact: true }).click();
  await expect(page.getByLabel('Devolución general')).toHaveValue(
    'Borrador conservado entre secciones',
  );
  await page
    .getByRole('navigation', { name: 'Principal', exact: true })
    .getByRole('link', { name: 'Trabajos prácticos', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Tenés cambios sin guardar', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page.getByLabel('Devolución general')).toHaveValue(
    'Borrador conservado entre secciones',
  );
});

test('listados directos: respetan el rol, buscan y filtran sin mezclar entregas ajenas', async ({
  context,
  page,
}) => {
  const state = await installApi(context, { role: 'STUDENT' });
  state.dashboardDeliveries = [
    {
      ...delivery,
      projectTitle: 'Entrega propia',
      teamName: 'Mi equipo',
      role: 'STUDENT',
      status: 'CHANGES_REQUESTED',
    },
    {
      ...delivery,
      id: 6,
      projectTitle: 'Entrega docente ajena',
      teamName: 'Otro equipo',
      role: 'TEACHER',
      status: 'APPROVED',
    },
    {
      ...delivery,
      id: 7,
      projectTitle: 'Otra entrega propia',
      teamName: 'Mi equipo',
      role: 'STUDENT',
      status: 'APPROVED',
    },
  ];
  await page.goto('/entregas');
  await expect(page.getByRole('link', { name: 'Entrega docente ajena', exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByRole('link', { name: 'Entrega propia', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Aprobadas', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Otra entrega propia', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrega propia', exact: true })).toHaveCount(0);
  await page.goBack();
  await page.getByLabel('Buscar entrega por TP, nombre o equipo').fill('Otra');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Otra entrega propia', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrega propia', exact: true })).toHaveCount(0);
  expect(
    state.calls
      .filter((c) => c.path === '/api/deliveries')
      .every((c) => c.query.role === 'STUDENT'),
  ).toBe(true);
});

test('móvil: campana visible a 320px, menú completo y secciones sin desbordes', async ({
  context,
  page,
}) => {
  const state = await installApi(context);
  confirmed(state);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/tps/3?seccion=entregas');
    const bell = page
      .getByRole('banner')
      .getByRole('link', { name: 'Notificaciones', exact: true });
    await expect(bell).toBeVisible();
    await expect(bell.getByTestId('unread-notification-dot')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole('button', { name: 'Abrir navegación', exact: true }).click();
    await expect(
      page
        .getByRole('navigation', { name: 'Principal', exact: true })
        .getByRole('link', { name: 'Entregas y evaluaciones', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar navegación', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Abrir navegación', exact: true })).toBeFocused();
  }
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.screenshot({
    path: 'verification/screenshots/navigation-mobile-tp.png',
    fullPage: true,
    animations: 'disabled',
  });
});
