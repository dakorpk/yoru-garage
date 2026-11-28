// Zrzuty do przeglądu wizualnego: npm run shots → folder zrzuty/
const path = require('path');
const { test, expect } = require('@playwright/test');
const { scrollThrough } = require('./helpers');

const out = (info, name) => path.join(__dirname, '..', 'zrzuty', `${info.project.name}-${name}.png`);
const tomorrow = (() => {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

test.describe('zrzuty @shots', () => {
  test('hero po animacji @shots', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForTimeout(3800);
    await page.screenshot({ path: out(info, '01-hero') });
  });

  test('cała strona @shots', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await scrollThrough(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: out(info, '02-cala-strona'), fullPage: true });
  });

  test('sekcje w kadrze @shots', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    for (const [id, name] of [['#uslugi', '03-uslugi'], ['#proces', '04-proces'], ['#zasady', '05-zasady'], ['#kontakt', '06-stopka']]) {
      await page.locator(id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(1300);
      await page.screenshot({ path: out(info, name) });
    }
  });

  test('konfigurator z błędem i karta zlecenia @shots', async ({ page }, info) => {
    await page.goto('/');
    await page.locator('#wizyta').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(1000);
    await page.locator('fieldset[data-step="1"] [data-next]').click();
    await page.waitForTimeout(300);
    await page.locator('.booking').screenshot({ path: out(info, '07-krok1-blad') });
    await page.getByLabel('Mechanika').check();
    await page.getByLabel('Customizacja').check();
    await page.locator('fieldset[data-step="1"] [data-next]').click();
    await page.getByLabel('Marka i model').fill('Mazda MX-5 NA');
    await page.getByLabel(/Rok produkcji/).fill('1994');
    await page.locator('fieldset[data-step="2"] [data-next]').click();
    await page.waitForTimeout(500);
    await page.locator('.booking').screenshot({ path: out(info, '08-krok3') });
    await page.getByLabel('Preferowany dzień').fill(tomorrow);
    await page.getByLabel('Wieczór').check();
    await page.getByLabel('Imię').fill('Łucja');
    await page.getByLabel('Telefon lub e-mail').fill('600 100 200');
    await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
    await page.waitForTimeout(900);
    await expect(page.locator('#ticket')).toBeVisible();
    await page.locator('.booking').screenshot({ path: out(info, '09-karta-zlecenia') });
  });

  test('menu telefonu @shots', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.goto('/');
    await page.locator('[data-nav-toggle]').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: out(info, '10-menu') });
  });

  test('przyklejony CTA @shots', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.goto('/');
    await page.locator('#proces').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: out(info, '11-sticky-cta') });
  });

  test('ogranicz ruch — hero @shots', async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(info, '12-reduced-motion') });
  });

  test('320 px — hero @shots', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.waitForTimeout(3800);
    await page.screenshot({ path: out(info, '13-320px') });
  });
});
