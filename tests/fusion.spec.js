// Kierunek „Fuzja”: neon (światło) + chrom i pinstriping (nagłówki) + malowanie wyścigowe (usługi, proces).
const { test, expect } = require('@playwright/test');

test.describe('fuzja — układ i detale', () => {
  test('na niskim telefonie (375×667) przycisk „Umów wizytę” mieści się w pierwszym ekranie', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const box = await page.locator('#start a.cta').boundingBox();
    expect(box).not.toBeNull();
    expect(box.y + box.height).toBeLessThanOrEqual(667);
  });

  test('nagłówki sekcji bez etykiet nad nimi i bez wersalików', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.section__head .eyebrow')).toHaveCount(0);
    for (const title of await page.locator('.section__title').all()) {
      expect(await title.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none');
    }
  });

  test('pod nagłówkami sekcji jest ornament pinstripingu, ukryty przed czytnikami', async ({ page }) => {
    await page.goto('./');
    const stripes = page.locator('.section__head .pinstripe');
    expect(await stripes.count()).toBeGreaterThanOrEqual(4);
    for (const s of await stripes.all()) await expect(s).toHaveAttribute('aria-hidden', 'true');
  });

  test('komputer: usługi to naprzemienne rzędy z dużym zdjęciem', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const rows = await page.locator('.service').all();
    expect(rows).toHaveLength(3);
    const sides = [];
    for (const row of rows) {
      const r = await row.boundingBox();
      const m = await row.locator('.service__media').boundingBox();
      const b = await row.locator('.service__body').boundingBox();
      expect(m.width).toBeGreaterThanOrEqual(r.width * 0.55);
      sides.push(m.x < b.x ? 'lewo' : 'prawo');
    }
    expect(sides).toEqual(['lewo', 'prawo', 'lewo']);
  });

  test('zdjęcia usług mają pas wyścigowy', async ({ page }) => {
    await page.goto('./');
    for (const media of await page.locator('.service__media').all()) {
      const content = await media.evaluate((el) => getComputedStyle(el, '::after').content);
      expect(content).not.toBe('none');
    }
  });

  test('proces: numery startowe 1–4 i szachownica przy odbiorze', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.step__no')).toHaveText(['1', '2', '3', '4']);
    for (const no of await page.locator('.step__no').all()) await expect(no).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.step').last().locator('.step__flag')).toHaveCount(1);
    await expect(page.locator('.step__flag')).toHaveCount(1);
  });

  test('zasady to tablica, nie karty', async ({ page }) => {
    await page.goto('./');
    for (const p of await page.locator('.principle').all()) {
      const style = await p.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { radius: cs.borderTopLeftRadius, bg: cs.backgroundColor };
      });
      expect(style.radius).toBe('0px');
      expect(style.bg).toBe('rgba(0, 0, 0, 0)');
    }
  });

  test('przyciski CTA bez strzałek, pasek demo bez środkowej kropki', async ({ page }) => {
    await page.goto('./');
    for (const cta of await page.locator('a.cta, .sticky-cta, .nav-menu__cta').all()) {
      expect(await cta.textContent()).not.toContain('→');
    }
    expect(await page.locator('[data-demo-bar]').textContent()).not.toContain('·');
  });
});
