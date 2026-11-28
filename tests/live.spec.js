// @ts-check
// Sprawdzenie opublikowanej strony (GitHub Pages). Uruchamiane tylko z LIVE_URL:
//   LIVE_URL=https://dakorpk.github.io/yoru-garage/ npm run test:live
const { test, expect } = require('@playwright/test');
const { collectConsoleErrors, hasHorizontalOverflow, scrollThrough } = require('./helpers');

const LIVE_URL = process.env.LIVE_URL;

test.describe('@live strona opublikowana', () => {
  test.skip(!LIVE_URL, 'ustaw LIVE_URL, żeby sprawdzić stronę na żywo');

  test('ładuje się bez błędów, z CSS, JS i zdjęciami', async ({ page }, testInfo) => {
    const errors = collectConsoleErrors(page);
    const failed = [];
    page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });

    await page.goto(/** @type {string} */ (LIVE_URL));
    await expect(page.locator('h1')).toContainText('Naprawa');
    await expect(page.locator('[data-demo-bar]')).toContainText('Projekt pokazowy');

    // CSS wczytany: tło strony z palety
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(7, 6, 13)');
    // JS wczytany: main.js dodaje klasę .js
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);

    await scrollThrough(page);
    const images = page.locator('.service img');
    await expect(images).toHaveCount(3);
    for (const img of await images.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => /** @type {HTMLImageElement} */ (el).naturalWidth)).toBeGreaterThan(0);
    }

    expect(await hasHorizontalOverflow(page)).toBe(false);
    expect(failed).toEqual([]);
    expect(errors).toEqual([]);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    // Zrzut do katalogu wyników testu, nie do śledzonych plików w zrzuty/.
    await page.screenshot({ path: testInfo.outputPath(`live-${testInfo.project.name}.png`) });
  });

  test('przycisk „Umów wizytę” prowadzi do konfiguratora', async ({ page }) => {
    await page.goto(/** @type {string} */ (LIVE_URL));
    await page.locator('.hero a.cta').click();
    await expect(page).toHaveURL(/#wizyta$/);
    await expect(page.locator('#booking fieldset[data-step="1"]')).toBeVisible();
  });
});
