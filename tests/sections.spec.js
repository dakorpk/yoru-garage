const { test, expect } = require('@playwright/test');
const { hasHorizontalOverflow, scrollThrough } = require('./helpers');

test.describe('sekcje treści', () => {
  test('trzy usługi z nagłówkami', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.service h3')).toHaveText(['Mechanika', 'Customizacja', 'Detailing']);
    for (const s of await page.locator('.service').all()) {
      expect(await s.locator('li').count()).toBeGreaterThanOrEqual(4);
    }
  });

  test('cztery kroki procesu', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.step')).toHaveCount(4);
  });

  test('zasady zamiast opinii', async ({ page }) => {
    await page.goto('./');
    expect(await page.locator('.principle').count()).toBeGreaterThanOrEqual(3);
  });

  test('zdjęcia mają alt, lazy loading i wymiary', async ({ page }) => {
    await page.goto('./');
    const imgs = await page.locator('main img').evaluateAll((els) =>
      els.map((i) => ({ alt: i.getAttribute('alt'), loading: i.getAttribute('loading'), w: i.getAttribute('width'), h: i.getAttribute('height') }))
    );
    expect(imgs.length).toBeGreaterThanOrEqual(2);
    for (const i of imgs) {
      expect(i.alt && i.alt.trim().length).toBeTruthy();
      expect(i.loading).toBe('lazy');
      expect(i.w).toBeTruthy();
      expect(i.h).toBeTruthy();
    }
  });

  test('karty pojawiają się po przewinięciu', async ({ page }) => {
    await page.goto('./');
    const first = page.locator('#uslugi .reveal').first();
    await first.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    await expect(first).toHaveClass(/is-visible/);
    expect(await first.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('„ogranicz ruch”: wszystkie .reveal widoczne od razu', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const ops = await page.locator('.reveal').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(ops.length).toBeGreaterThan(5);
    expect(ops.every((o) => o === '1')).toBe(true);
  });

  test('bez JS (main.js się nie wczytał) treść jest widoczna', async ({ page }) => {
    await page.route(/\/js\/main\.js$/, (r) => r.abort());
    await page.goto('./');
    await page.waitForTimeout(300);
    const ops = await page.locator('.reveal').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(ops.every((o) => o === '1')).toBe(true);
  });

  test('brak zmyślonych liczb, statystyk i opinii', async ({ page }) => {
    await page.goto('./');
    await scrollThrough(page);
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toMatch(/\d+\s*(%|\+|lat\b|klient|zadowolon|aut\b)/i);
    expect(text).not.toMatch(/(opinie|recenzj|★)/i);
  });

  test('bez zdjęć (zablokowany CDN) układ się trzyma', async ({ page }) => {
    await page.route(/images\.unsplash\.com/, (r) => r.abort());
    await page.goto('./');
    await scrollThrough(page);
    expect(await hasHorizontalOverflow(page)).toBe(false);
    for (const card of await page.locator('.service').all()) {
      const box = await card.boundingBox();
      expect(box.height).toBeGreaterThan(200);
    }
  });
});

test.describe('autor i pisownia', () => {
  test('stopka podpisuje autora linkiem do profilu GitHub', async ({ page }) => {
    await page.goto('./');
    const author = page.locator('.footer a[href="https://github.com/dakorpk"]');
    await expect(author).toHaveText('Oskar Piwowar');
    await expect(page.locator('.footer')).not.toContainText('[Twoje imię');
  });

  test('strona używa pisowni „customizacja”', async ({ page }) => {
    await page.goto('./');
    const text = (await page.title()) + (await page.locator('meta[name="description"]').getAttribute('content')) + (await page.content());
    expect(text.toLowerCase()).not.toContain('kustomiz');
  });
});

test('szkice kierunków też używają pisowni „customizacja”', async ({ page }) => {
  await page.goto('./kierunki/');
  expect((await page.content()).toLowerCase()).not.toContain('kustomiz');
});
