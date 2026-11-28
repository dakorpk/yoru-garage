// Poprawki po trzecim niezależnym przeglądzie (2026-11-28). Każdy test odtwarza jedną uwagę recenzenta.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { nextWeekday, nextSaturday, isoDay } = require('./helpers');

const ROOT = path.join(__dirname, '..');

async function toStep3(page) {
  await page.goto('./#wizyta');
  await page.getByLabel('Mechanika').check();
  await page.locator('fieldset[data-step="1"] [data-next]').click();
  await page.getByLabel('Marka i model').fill('Toyota Supra');
  await page.locator('fieldset[data-step="2"] [data-next]').click();
}

const sizes = (sel) => `Math.max(...[...document.querySelectorAll('${sel}')].map((el) => parseFloat(getComputedStyle(el).fontSize)))`;

test.describe('trzeci przegląd: ważne', () => {
  test('dziś po zamknięciu: jasny komunikat i najbliższy dzień otwarcia jako minimum', async ({ page }) => {
    const sat = nextSaturday();
    const [y, m, d] = sat.split('-').map(Number);
    await page.clock.setFixedTime(new Date(y, m - 1, d, 19, 47));
    await toStep3(page);
    const monday = isoDay(new Date(y, m - 1, d + 2));
    await expect(page.getByLabel('Preferowany dzień')).toHaveAttribute('min', monday);
    await page.getByLabel('Preferowany dzień').fill(sat);
    await expect(page.locator('#err-date')).toContainText('Dziś już nie przyjmujemy');
    const errors = await page.evaluate(async ([s]) => {
      const { validateStep } = await import(new URL('js/booking.js', document.baseURI).href);
      return validateStep(3, { date: s, slot: 'popołudnie', name: 'Jan', contact: 'jan@example.com' }, new Date());
    }, [sat]);
    expect(errors.date).toContain('Dziś już nie przyjmujemy');
  });

  test('błąd pory dnia: fokus na pierwszej dostępnej porze', async ({ page }) => {
    await toStep3(page);
    await page.getByLabel('Preferowany dzień').fill(nextWeekday());
    await page.getByLabel('Imię').fill('Ewa');
    await page.getByLabel('Telefon lub e-mail').fill('ewa@example.com');
    await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      return { name: el.name, disabled: el.disabled, value: el.value };
    });
    expect(focused).toEqual({ name: 'slot', disabled: false, value: 'popołudnie' });
  });

  test('karta zlecenia: brak perforacji wystającej poza zaokrąglone rogi', async ({ page }) => {
    await page.goto('./');
    const content = await page.locator('#ticket').evaluate((el) => [getComputedStyle(el, '::before').content, getComputedStyle(el, '::after').content]);
    expect(content).toEqual(['none', 'none']);
  });

  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 800], [1440, 900], [1920, 1080], [844, 390], [720, 450]]) {
    test(`hierarchia H1 > H2 > H3 usług (${w}×${h})`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'rozmiary ustawiane ręcznie');
      await page.setViewportSize({ width: w, height: h });
      await page.goto('./');
      const [h1, h2, h3] = await page.evaluate(`[${sizes('.hero__title')}, ${sizes('.section__title')}, ${sizes('.service h3')}]`);
      expect(h3, `H2 ${h2}, H3 ${h3}`).toBeLessThanOrEqual(h2 * 0.9);
      expect(h1, `H1 ${h1}, H2 ${h2}`).toBeGreaterThanOrEqual(h2 * 1.15);
    });
  }
});

test.describe('trzeci przegląd: drobne', () => {
  test('H1 bez skoku na progu 960 px, a pasek nie jest większy od H1', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'rozmiary ustawiane ręcznie');
    const h1At = async (w) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('./');
      return page.evaluate(`[${sizes('.hero__title')}, ${sizes('.marquee__track')}]`);
    };
    const [below] = await h1At(959);
    const [above] = await h1At(960);
    expect(below / above, `959: ${below}, 960: ${above}`).toBeLessThanOrEqual(1.25);
    for (const w of [390, 1440, 1920]) {
      const [h1, marquee] = await h1At(w);
      expect(marquee, `szerokość ${w}`).toBeLessThanOrEqual(h1);
    }
  });

  test('przycisk animacji mówi, co zrobi: „Zatrzymaj” / „Wznów”', async ({ page }) => {
    await page.goto('./');
    const btn = page.locator('[data-motion-toggle]');
    await expect(btn).toHaveText('Zatrzymaj animacje');
    await btn.click();
    await expect(btn).toHaveText('Wznów animacje');
    await expect(page.locator('html')).toHaveClass(/motion-paused/);
    await btn.click();
    await expect(btn).toHaveText('Zatrzymaj animacje');
  });

  for (const [w, h] of [[844, 390], [720, 450], [640, 360]]) {
    test(`niski ekran ${w}×${h}: przycisk animacji nie nachodzi na nagłówek`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('./');
      const a = await page.locator('[data-motion-toggle]').boundingBox();
      const b = await page.locator('.hero__title').boundingBox();
      const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      expect(overlap).toBe(false);
    });
  }

  test('podgląd linku (Open Graph), canonical i ikona strony', async ({ page, request }) => {
    await page.goto('./');
    const meta = (p) => page.locator(`meta[property="${p}"]`).getAttribute('content');
    expect(await meta('og:title')).toContain('Yoru Garage');
    expect(await meta('og:description')).toBeTruthy();
    expect(await meta('og:url')).toBe('https://dakorpk.github.io/yoru-garage/');
    const img = await meta('og:image');
    expect(img).toMatch(/^https:\/\/dakorpk\.github\.io\/yoru-garage\/.+\.(png|jpg)$/);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://dakorpk.github.io/yoru-garage/');
    const icon = await page.locator('link[rel="icon"]').getAttribute('href');
    expect((await request.get(icon)).status()).toBe(200);
    expect((await request.get(img.replace('https://dakorpk.github.io/yoru-garage/', './'))).status()).toBe(200);
  });

  test('szkice w kierunki/ nie są indeksowane', async () => {
    const html = fs.readFileSync(path.join(ROOT, 'kierunki', 'index.html'), 'utf8');
    expect(html).toMatch(/<meta name="robots" content="noindex/);
  });

  test('znak 夜 ma własny krój (bez zależności od fontów systemu)', async ({ page }) => {
    await page.goto('./');
    const ok = await page.evaluate(async () => {
      await document.fonts.load('900 190px "Yoru Kanji"', '夜');
      return document.fonts.check('900 190px "Yoru Kanji"', '夜');
    });
    expect(ok).toBe(true);
    const family = await page.locator('.hero__kanji text').evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family.startsWith('"Yoru Kanji"')).toBe(true);
  });

  test('teksty: krok 2, karta zlecenia i oferta', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('label[for="f-notes"]')).not.toContainText('Co chcesz zrobić');
    await expect(page.locator('#ticket dt').last()).toHaveText('Wystawiono');
    expect(await page.locator('body').innerText()).not.toContain('podwozia');
  });

  test('„Marka i model” musi zawierać litery', async ({ page }) => {
    await page.goto('./');
    const errs = await page.evaluate(async () => {
      const { validateStep } = await import(new URL('js/booking.js', document.baseURI).href);
      return [validateStep(2, { make: '1898' }, new Date()), validateStep(2, { make: 'BMW E30' }, new Date())];
    });
    expect(Object.keys(errs[0])).toContain('make');
    expect(errs[1]).toEqual({});
  });

  test('tryb wysokiego kontrastu: neon i kanji w kolorach systemu', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('./');
    const strokes = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.car .car-body')).stroke,
      getComputedStyle(document.querySelector('.hero__kanji text')).stroke,
    ]);
    expect(strokes[0]).not.toBe('rgb(255, 45, 149)');
    expect(strokes[1]).not.toContain('34, 228, 255');
  });
});
