// Poprawki po drugim niezależnym przeglądzie (2026-11-28). Każdy test odtwarza jedną uwagę recenzenta.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { nextWeekday, nextSaturday, nextSunday } = require('./helpers');

const ROOT = path.join(__dirname, '..');

/** validateStep(3) z ustaloną chwilą „teraz” (lokalnie: data RRRR-MM-DD + godzina). */
async function validateAt(page, date, hh, mm, slot) {
  const base = { services: ['Detailing'], make: 'Mazda MX-5', year: '', notes: '', name: 'Jan', contact: 'jan@example.com' };
  return page.evaluate(async ([d, h, m, s, b]) => {
    const { validateStep } = await import(new URL('js/booking.js', document.baseURI).href);
    const [y, mo, da] = d.split('-').map(Number);
    return validateStep(3, { ...b, date: d, slot: s }, new Date(y, mo - 1, da, h, m));
  }, [date, hh, mm, slot, base]);
}

async function toStep3(page) {
  await page.goto('./#wizyta');
  await page.getByLabel('Mechanika').check();
  await page.locator('fieldset[data-step="1"] [data-next]').click();
  await page.getByLabel('Marka i model').fill('Toyota Supra');
  await page.locator('fieldset[data-step="2"] [data-next]').click();
}

test.describe('drugi przegląd: ważne', () => {
  test('kafelek usługi: tytuł w jednej linii, bez łamania słowa (320–1920 px)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'szerokości ustawiane ręcznie');
    for (const width of [320, 390, 720, 860, 960, 1100, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('./#wizyta');
      const titles = await page.locator('.tile__title').evaluateAll((els) => els.map((el) => ({
        h: el.getBoundingClientRect().height,
        lh: parseFloat(getComputedStyle(el).lineHeight),
        over: el.scrollWidth > el.clientWidth + 1,
      })));
      for (const t of titles) {
        expect(t.h, `szerokość ${width}`).toBeLessThanOrEqual(t.lh * 1.2);
        expect(t.over, `szerokość ${width}`).toBe(false);
      }
    }
  });

  test('rezerwacja na dziś: pora dnia, która już minęła, jest odrzucona', async ({ page }) => {
    await page.goto('./');
    const sat = nextSaturday();
    const wd = nextWeekday();
    // Po zamknięciu cały dzień jest niedostępny: błąd daty („Dziś już nie przyjmujemy”).
    expect(Object.keys(await validateAt(page, sat, 17, 30, 'popołudnie'))).toContain('date');
    expect(Object.keys(await validateAt(page, sat, 13, 30, 'rano'))).toContain('slot');
    expect(await validateAt(page, sat, 12, 0, 'rano')).toEqual({});
    expect(await validateAt(page, sat, 15, 0, 'popołudnie')).toEqual({});
    expect(Object.keys(await validateAt(page, wd, 17, 30, 'popołudnie'))).toContain('slot');
    expect(Object.keys(await validateAt(page, wd, 22, 10, 'wieczór'))).toContain('date');
    expect(await validateAt(page, wd, 16, 0, 'popołudnie')).toEqual({});
    expect(await validateAt(page, wd, 21, 0, 'wieczór')).toEqual({});
  });

  test('nagłówek hero jest wyraźnie większy niż nagłówki sekcji (320–1920 px)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'szerokości ustawiane ręcznie');
    for (const width of [320, 390, 768, 960, 1100, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('./');
      const { h1, h2 } = await page.evaluate(() => ({
        h1: parseFloat(getComputedStyle(document.querySelector('.hero__title')).fontSize),
        h2: Math.max(...[...document.querySelectorAll('.section__title')].map((el) => parseFloat(getComputedStyle(el).fontSize))),
      }));
      expect(h1, `szerokość ${width}: H1 ${h1} px, H2 ${h2} px`).toBeGreaterThanOrEqual(h2 * 1.15);
    }
  });

  for (const [name, width, height] of [['telefon poziomo', 844, 390], ['powiększenie 200%', 720, 450], ['powiększenie 200% (mały ekran)', 640, 360]]) {
    test(`${name} (${width}×${height}): nagłówek i „Umów wizytę” na pierwszym ekranie`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./');
      const h1 = await page.locator('.hero__title').boundingBox();
      const cta = await page.locator('.hero__actions .cta').boundingBox();
      expect(h1.y).toBeGreaterThanOrEqual(0);
      expect(cta.y + cta.height).toBeLessThanOrEqual(height);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw).toBeLessThanOrEqual(width);
      const [h1px, h2px] = await page.evaluate(() => [
        parseFloat(getComputedStyle(document.querySelector('.hero__title')).fontSize),
        Math.max(...[...document.querySelectorAll('.section__title')].map((el) => parseFloat(getComputedStyle(el).fontSize))),
      ]);
      expect(h1px).toBeGreaterThanOrEqual(h2px * 1.15);
    });
  }
});

test.describe('drugi przegląd: drobne', () => {
  test('animacje w pętli można zatrzymać przyciskiem (WCAG 2.2.2)', async ({ page }) => {
    await page.goto('./');
    const btn = page.getByRole('button', { name: 'Zatrzymaj animacje' });
    await expect(btn).toBeVisible();
    await btn.click();
    await expect(page.getByRole('button', { name: 'Wznów animacje' })).toBeVisible();
    const states = await page.evaluate(() => ['.hero__grid', '.car__lines', '.marquee__track']
      .map((s) => getComputedStyle(document.querySelector(s)).animationPlayState));
    expect(states).toEqual(['paused', 'paused', 'paused']);
    await page.getByRole('button', { name: 'Wznów animacje' }).click();
    await expect(btn).toBeVisible();
  });

  test('przy „ogranicz ruch” przycisk zatrzymania jest ukryty (nic się nie rusza)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Zatrzymaj animacje' })).toBeHidden();
  });

  test('pory dnia niedostępne w wybranym dniu są wyłączone, a nieaktualny błąd znika', async ({ page }) => {
    await toStep3(page);
    const chip = (n) => page.locator(`#booking input[name="slot"][value="${n}"]`);
    await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
    await expect(page.locator('#err-date')).not.toBeEmpty();

    await page.getByLabel('Preferowany dzień').fill(nextWeekday());
    await expect(page.locator('#err-date')).toBeEmpty();
    await expect(chip('rano')).toBeDisabled();
    await expect(chip('popołudnie')).toBeEnabled();
    await expect(chip('wieczór')).toBeEnabled();

    await page.getByLabel('Wieczór').check();
    await page.getByLabel('Preferowany dzień').fill(nextSaturday());
    await expect(chip('wieczór')).toBeDisabled();
    await expect(chip('wieczór')).not.toBeChecked();
    await expect(chip('rano')).toBeEnabled();

    await page.getByLabel('Preferowany dzień').fill(nextSunday());
    await expect(page.locator('#err-date')).toContainText('niedziel');
    for (const n of ['rano', 'popołudnie', 'wieczór']) await expect(chip(n)).toBeDisabled();
  });

  test('dziś: pory dnia, które już minęły, są wyłączone', async ({ page }) => {
    const sat = nextSaturday();
    const [y, m, d] = sat.split('-').map(Number);
    await page.clock.setFixedTime(new Date(y, m - 1, d, 14, 0));
    await toStep3(page);
    await page.getByLabel('Preferowany dzień').fill(sat);
    await expect(page.locator('#booking input[name="slot"][value="rano"]')).toBeDisabled();
    await expect(page.locator('#booking input[name="slot"][value="popołudnie"]')).toBeEnabled();
  });

  test('--nav-h odpowiada rzeczywistej wysokości nawigacji', async ({ page }) => {
    await page.goto('./');
    const { navH, real } = await page.evaluate(() => ({
      navH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')),
      real: document.querySelector('.site-nav').getBoundingClientRect().height,
    }));
    expect(Math.abs(navH - real)).toBeLessThanOrEqual(1);
  });

  test('README opisuje obecny kierunek „Fuzja”', async () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('Fuzja');
    expect(readme).not.toContain('Neon Tokio');
  });

  test('szkice w kierunki/ nie ładują fontów z Google', async () => {
    const html = fs.readFileSync(path.join(ROOT, 'kierunki', 'index.html'), 'utf8');
    expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });

  test('klasa .js jest ustawiona, zanim moduł się załaduje (bez mignięcia treści)', async ({ page }) => {
    await page.route('**/js/main.js', async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.goto('./', { waitUntil: 'commit' });
    await page.waitForSelector('footer', { state: 'attached' });
    expect(await page.evaluate(() => document.documentElement.classList.contains('js'))).toBe(true);
  });

  test('gdy skrypt się nie załaduje, treść i tak jest widoczna', async ({ page }) => {
    await page.route('**/js/main.js', (route) => route.abort());
    await page.goto('./');
    await page.waitForFunction(() => !document.documentElement.classList.contains('js'), null, { timeout: 6000 });
    await expect(page.locator('.section__head.reveal').first()).toHaveCSS('opacity', '1');
  });

  test('grupa kafelków ma nazwę, a błędy pól nie są ogłaszane podwójnie', async ({ page }) => {
    await page.goto('./#wizyta');
    await expect(page.getByRole('group', { name: 'Usługi' })).toBeVisible();
    await expect(page.locator('.field-error[aria-live]')).toHaveCount(0);
  });

  test('błąd daty wybranej bez „Dalej” trafia do komunikatu na żywo', async ({ page }) => {
    await toStep3(page);
    await page.getByLabel('Preferowany dzień').fill(nextSunday());
    await expect(page.locator('#booking-status')).toContainText('niedziel');
  });
});
