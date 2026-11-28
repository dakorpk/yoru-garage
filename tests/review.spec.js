// Poprawki po niezależnym przeglądzie (2026-11-28). Każdy test odtwarza jedną uwagę recenzenta.
const { test, expect } = require('@playwright/test');
const { nextWeekday, nextSaturday, nextSunday, isoDay } = require('./helpers');

async function toStep(page, n) {
  await page.goto('./#wizyta');
  if (n < 2) return;
  await page.getByLabel('Mechanika').check();
  await page.locator('fieldset[data-step="1"] [data-next]').click();
  if (n < 3) return;
  await page.getByLabel('Marka i model').fill('Toyota Supra');
  await page.locator('fieldset[data-step="2"] [data-next]').click();
}

async function fillStep3AndSubmit(page) {
  await page.getByLabel('Preferowany dzień').fill(nextWeekday());
  await page.getByLabel('Popołudnie').check();
  await page.getByLabel('Imię').fill('Ewa');
  await page.getByLabel('Telefon lub e-mail').fill('ewa@example.com');
  await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
}

async function validate(page, step, patch) {
  const base = { services: ['Detailing'], make: 'Mazda MX-5', year: '', notes: '', date: nextWeekday(), slot: 'wieczór', name: 'Jan', contact: 'jan@example.com' };
  return page.evaluate(async ([s, d]) => (await import(new URL('js/booking.js', document.baseURI).href)).validateStep(s, d, new Date()), [step, { ...base, ...patch }]);
}

/** Kontrast WCAG między dwoma kolorami rgb(). */
function contrast(a, b) {
  const lum = (c) => {
    const [r, g, bl] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test.describe('konfigurator po przeglądzie', () => {
  test('wąski telefon 320 px: krok 3 nie przewija strony w bok', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.setViewportSize({ width: 320, height: 640 });
    await toStep(page, 3);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sw).toBeLessThanOrEqual(320);
  });

  test('Enter w polu kroku 2 działa jak „Dalej”, a nie wysyła całego formularza', async ({ page }) => {
    await toStep(page, 2);
    await page.getByLabel('Marka i model').press('Enter');
    await expect(page.locator('fieldset[data-step="2"]')).toBeVisible();
    await expect(page.locator('#err-make')).not.toBeEmpty();
    await page.getByLabel('Marka i model').fill('Toyota Supra');
    await page.getByLabel('Marka i model').press('Enter');
    await expect(page.locator('fieldset[data-step="3"]')).toBeVisible();
    await expect(page.locator('fieldset[data-step="3"] .field-error:not(:empty)')).toHaveCount(0);
  });

  test('niski telefon 375×667: karta zlecenia zaczyna się pod nawigacją', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await toStep(page, 3);
    await fillStep3AndSubmit(page);
    await expect(page.locator('#ticket')).toBeVisible();
    await page.waitForTimeout(400);
    const navBottom = await page.locator('.site-nav').evaluate((el) => el.getBoundingClientRect().bottom);
    const top = await page.locator('#ticket').evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(navBottom);
  });

  test('godziny otwarcia: niedziela, rano w tygodniu i wieczór w sobotę odrzucone', async ({ page }) => {
    await page.goto('./');
    expect(Object.keys(await validate(page, 3, { date: nextSunday() }))).toContain('date');
    expect(Object.keys(await validate(page, 3, { date: nextWeekday(), slot: 'rano' }))).toContain('slot');
    expect(Object.keys(await validate(page, 3, { date: nextSaturday(), slot: 'wieczór' }))).toContain('slot');
    expect(await validate(page, 3, { date: nextSaturday(), slot: 'rano' })).toEqual({});
    expect(await validate(page, 3, { date: nextWeekday(), slot: 'wieczór' })).toEqual({});
  });

  test('data najwyżej 3 miesiące naprzód; pole daty ma min i max', async ({ page }) => {
    await page.goto('./#wizyta');
    const far = new Date(); far.setDate(far.getDate() + 120);
    expect(Object.keys(await validate(page, 3, { date: isoDay(far) }))).toContain('date');
    expect(Object.keys(await validate(page, 3, { date: '9999-12-31' }))).toContain('date');
    const max = await page.locator('#f-date').getAttribute('max');
    expect(max).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('pole „Pora dnia” podpowiada godziny otwarcia', async ({ page }) => {
    await page.goto('./#wizyta');
    await expect(page.locator('#slot-hint')).toContainText('pn–pt');
    await expect(page.locator('fieldset.slots')).toHaveAttribute('aria-describedby', /slot-hint/);
    await expect(page.locator('fieldset.slots')).toHaveAttribute('aria-describedby', /err-slot/);
  });

  test('karta zlecenia to region z nazwą', async ({ page }) => {
    await toStep(page, 3);
    await fillStep3AndSubmit(page);
    await expect(page.getByRole('region', { name: 'Karta zlecenia' })).toBeVisible();
  });
});

test.describe('wygląd i dostępność po przeglądzie', () => {
  test('obramowania pól i chipów mają kontrast co najmniej 3:1', async ({ page }) => {
    await toStep(page, 3);
    const bg = await page.locator('.booking').evaluate((el) => getComputedStyle(el).backgroundColor);
    for (const sel of ['#f-date', '#f-name', '.chip span']) {
      const border = await page.locator(sel).first().evaluate((el) => getComputedStyle(el).borderTopColor);
      expect(contrast(border, bg), sel).toBeGreaterThanOrEqual(3);
    }
  });

  test('nazwy usług mieszczą się w kafelkach przy 720–1240 px', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    for (const w of [720, 960, 1100, 1140, 1180, 1240]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('./#wizyta');
      const over = await page.evaluate(() => [...document.querySelectorAll('.tile__box')].map((bx) => {
        const r = document.createRange(); r.selectNodeContents(bx.querySelector('.tile__title'));
        const pad = parseFloat(getComputedStyle(bx).paddingRight);
        return r.getBoundingClientRect().right - (bx.getBoundingClientRect().right - pad);
      }));
      for (const o of over) expect(o, `${w}px`).toBeLessThanOrEqual(0.5);
    }
  });

  test('duże ekrany: logo, hero, sekcje i stopka zaczynają się w jednej linii', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    for (const w of [1440, 1920]) {
      await page.setViewportSize({ width: w, height: 1000 });
      await page.goto('./');
      const xs = await page.evaluate(() => ['.site-nav .logo', '.hero__content', '#uslugi .section__title', '.footer__inner'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().left)));
      for (const x of xs) expect(Math.abs(x - xs[0]), `${w}px: ${xs}`).toBeLessThanOrEqual(1);
    }
  });

  test('tryb wysokiego kontrastu: ikona menu, pasek postępu i wybrana pora dnia są widoczne', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'tylko telefon');
    await page.emulateMedia({ forcedColors: 'active' });
    await toStep(page, 3);
    const adj = (sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).forcedColorAdjust);
    expect(await adj('.nav-toggle__bars')).toBe('none');
    expect(await adj('.progress__bar')).toBe('none');
    await page.getByLabel('Popołudnie').check();
    const checked = await page.locator('.chip input:checked + span').evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth));
    expect(checked).toBeGreaterThanOrEqual(2);
  });

  test('logo w stopce ma czytelną nazwę', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.footer .logo')).toHaveAttribute('aria-label', /Yoru Garage/);
  });

  test('„(adres fikcyjny)” nie łamie się w środku', async ({ page }) => {
    await page.goto('./');
    expect(await page.locator('.fake').first().evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('nowrap');
  });

  test('poprawki językowe: „złamie”, „Kroje pisma”', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#zasady')).toContainText('złamie przepisy');
    await expect(page.locator('.footer__meta')).toContainText('Kroje pisma');
    await expect(page.locator('.footer__meta')).not.toContainText('Fonty');
  });

  test('komputer: zdjęcia usług nie są pobierane większe niż potrzeba', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'tylko komputer');
    await page.goto('./');
    const img = page.locator('.service__media img').first();
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => el.currentSrc)).toContain('w=800');
  });
});

test.describe('bez JavaScriptu', () => {
  test.use({ javaScriptEnabled: false });

  test('menu jest dostępne, a konfigurator wyjaśnia, że potrzebuje JS', async ({ page }) => {
    await page.goto('./');
    for (const name of ['Usługi', 'Jak pracujemy', 'Zasady', 'Kontakt']) {
      await expect(page.locator('#menu').getByRole('link', { name })).toBeVisible();
    }
    await expect(page.locator('[data-nav-toggle]')).toBeHidden();
    await expect(page.locator('#wizyta .noscript-note')).toBeVisible();
    await expect(page.locator('#booking')).toBeHidden();
  });
});
