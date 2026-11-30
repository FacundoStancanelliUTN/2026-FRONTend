import { test, expect } from '@playwright/test';
import { installApi } from './fixtures.js';

for (const role of ['TEACHER', 'STUDENT']) {
  test(`${role}: muestra organización y comisión en los listados académicos`, async ({
    context,
    page,
  }) => {
    await installApi(context, { role });
    await page.goto('/comisiones');
    await expect(page.getByText('Organización: test-org', { exact: true })).toBeVisible();
    await page.goto('/tps');
    await expect(
      page.getByText('Comisión: Comisión 12 · Organización: test-org', { exact: true }),
    ).toBeVisible();
    await page.goto('/entregas');
    await expect(
      page.getByText('Comisión: Comisión 12 · Organización: test-org', { exact: true }),
    ).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: `/tmp/gitaula-organizacion-${role.toLowerCase()}.png`,
      fullPage: true,
    });
  });
}
