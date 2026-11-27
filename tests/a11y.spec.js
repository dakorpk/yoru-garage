const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const tomorrow = (() => {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

async function axe(page) {
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return res.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('przyklejony CTA', () => {
  test('telefon: ukryty na górze, widoczny w treści, ukryty przy konfiguratorze', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('/');
    const cta = page.locator('.sticky-cta');
    await expect(cta).not.toHaveClass(/is-shown/);
    await page.locator('#uslugi .service').nth(1).scrollIntoViewIfNeeded();
    await expect(cta).toHaveClass(/is-shown/);
    await page.locator('#booking').scrollIntoViewIfNeeded();
    await expect(cta).not.toHaveClass(/is-shown/);
  });

  test('komputer: niewidoczny', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    await page.goto('/');
    await page.locator('#proces').scrollIntoViewIfNeeded();
    await expect(page.locator('.sticky-cta')).toBeHidden();
  });
});

test.describe('stopka', () => {
  test('dane kontaktowe oznaczone jako fikcyjne i informacja o portfolio', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer#kontakt');
    await expect(footer).toContainText('fikcyjny');
    await expect(footer).toContainText('Projekt portfolio');
    await expect(footer.locator('a[href*="unsplash.com"]')).toHaveCount(3);
  });
});

test.describe('dostępność (axe, WCAG 2 AA)', () => {
  test('strona bez naruszeń', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(await axe(page)).toEqual([]);
  });

  test('karta zlecenia bez naruszeń', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#wizyta');
    await page.getByLabel('Detailing').check();
    await page.locator('fieldset[data-step="1"] [data-next]').click();
    await page.getByLabel('Marka i model').fill('Nissan Silvia');
    await page.locator('fieldset[data-step="2"] [data-next]').click();
    await page.getByLabel('Preferowany dzień').fill(tomorrow);
    await page.getByLabel('Rano').check();
    await page.getByLabel('Imię').fill('Kuba');
    await page.getByLabel('Telefon lub e-mail').fill('600100200');
    await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
    await expect(page.locator('#ticket')).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });

  test('menu telefonu otwiera się i zamyka klawiszem Esc', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.goto('/');
    const toggle = page.locator('[data-nav-toggle]');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu a[href="#uslugi"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });
});

test('budżet: HTML + CSS + JS ≤ 150 KB', () => {
  const root = path.join(__dirname, '..');
  const files = ['index.html', 'css/style.css', ...fs.readdirSync(path.join(root, 'js')).map((f) => `js/${f}`)];
  const total = files.reduce((sum, f) => sum + fs.statSync(path.join(root, f)).size, 0);
  expect(total).toBeLessThanOrEqual(150 * 1024);
});
