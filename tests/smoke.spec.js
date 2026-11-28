const { test, expect } = require('@playwright/test');
const { collectConsoleErrors, hasHorizontalOverflow } = require('./helpers');

test.describe('strona się ładuje', () => {
  test('tytuł, pasek demo, brak błędów i poziomego przewijania', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('./');
    await expect(page).toHaveTitle(/Yoru Garage/);
    const bar = page.locator('[data-demo-bar]');
    await expect(bar).toBeVisible();
    await expect(bar).toHaveText('Projekt pokazowy. Firma fikcyjna.');
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });

  test('pasek demo zostaje widoczny po przewinięciu', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('[data-demo-bar]')).toBeInViewport();
  });

  test('brak poziomego przewijania przy 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });
});
