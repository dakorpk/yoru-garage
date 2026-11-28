const { test, expect } = require('@playwright/test');

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOffset = (n) => iso(new Date(Date.now() + n * 86400000));
const { nextWeekday } = require('./helpers');

const base = { services: ['detailing'], make: 'Mazda MX-5', year: '1999', notes: '', date: nextWeekday(), slot: 'wieczór', name: 'Jan', contact: 'jan@example.com' };

async function validate(page, step, patch) {
  return page.evaluate(async ([step, data]) => {
    const m = await import(new URL('js/booking.js', document.baseURI).href);
    return m.validateStep(step, data, new Date());
  }, [step, { ...base, ...patch }]);
}

test.describe('booking.js — funkcje czyste', () => {
  test.beforeEach(async ({ page }) => { await page.goto('./'); });

  test('krok 1 wymaga przynajmniej jednej usługi', async ({ page }) => {
    expect(Object.keys(await validate(page, 1, { services: [] }))).toContain('services');
    expect(await validate(page, 1, { services: ['detailing'] })).toEqual({});
  });

  test('krok 2: marka wymagana, rok opcjonalny w zakresie', async ({ page }) => {
    expect(Object.keys(await validate(page, 2, { make: 'M' }))).toContain('make');
    expect(await validate(page, 2, { year: '' })).toEqual({});
    expect(Object.keys(await validate(page, 2, { year: '1890' }))).toContain('year');
    expect(Object.keys(await validate(page, 2, { year: 'abc' }))).toContain('year');
  });

  test('krok 3: data z przeszłości odrzucona, najbliższy dzień otwarcia przyjęty', async ({ page }) => {
    expect(Object.keys(await validate(page, 3, { date: dayOffset(-1) }))).toContain('date');
    expect(await validate(page, 3, { date: nextWeekday(0) })).toEqual({});
  });

  test('krok 3: kontakt to telefon lub e-mail', async ({ page }) => {
    expect(await validate(page, 3, { contact: '+48 600 100 200' })).toEqual({});
    expect(await validate(page, 3, { contact: '600-100-200' })).toEqual({});
    expect(Object.keys(await validate(page, 3, { contact: 'ala@' }))).toContain('contact');
    expect(Object.keys(await validate(page, 3, { contact: '12' }))).toContain('contact');
  });

  test('krok 3: polskie znaki w imieniu, pora dnia wymagana', async ({ page }) => {
    expect(await validate(page, 3, { name: 'Łucja Żółć-Ńowak' })).toEqual({});
    expect(Object.keys(await validate(page, 3, { name: '' }))).toContain('name');
    expect(Object.keys(await validate(page, 3, { slot: '' }))).toContain('slot');
  });

  test('numer zlecenia ma format YG-dddd', async ({ page }) => {
    const n = await page.evaluate(async () => (await import(new URL('js/booking.js', document.baseURI).href)).ticketNumber(new Date(), () => 0.5));
    expect(n).toMatch(/^YG-\d{4}$/);
  });
});

test.describe('konfigurator — przeglądarka', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./#wizyta');
  });

  const step = (page, n) => page.locator(`#booking fieldset[data-step="${n}"]`);

  test('„Dalej” bez usługi pokazuje błąd i zostaje na kroku 1', async ({ page }) => {
    await step(page, 1).locator('[data-next]').click();
    await expect(step(page, 1)).toBeVisible();
    await expect(step(page, 1).locator('.field-error')).toHaveText(/Wybierz przynajmniej jedną usługę/);
    await expect(page.locator('#booking input[name="services"]').first()).toBeFocused();
  });

  test('pełna ścieżka kończy się kartą zlecenia', async ({ page }) => {
    const posts = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });

    await page.getByLabel('Mechanika').check();
    await page.getByLabel('Detailing').check();
    await step(page, 1).locator('[data-next]').click();

    await expect(step(page, 2)).toBeVisible();
    await page.getByLabel('Marka i model').fill('Mazda MX-5');
    await page.getByLabel(/Rok produkcji/).fill('1999');
    await step(page, 2).locator('[data-next]').click();

    await expect(step(page, 3)).toBeVisible();
    await page.getByLabel('Preferowany dzień').fill(nextWeekday());
    await page.getByLabel('Wieczór').check();
    await page.getByLabel('Imię').fill('Jan');
    await page.getByLabel('Telefon lub e-mail').fill('jan@example.com');
    await step(page, 3).locator('button[type="submit"]').click();

    const ticket = page.locator('#ticket');
    await expect(ticket).toBeVisible();
    await expect(ticket).toContainText('Mechanika');
    await expect(ticket).toContainText('Detailing');
    await expect(ticket).toContainText('Mazda MX-5');
    await expect(ticket.locator('[data-ticket-number]')).toHaveText(/^YG-\d{4}$/);
    await expect(ticket).toContainText('To projekt pokazowy — nic nie zostało wysłane ani zapisane.');
    await expect(page.locator('#booking')).toBeHidden();
    expect(posts).toEqual([]);
  });

  test('„Wstecz” zachowuje wpisane dane', async ({ page }) => {
    await page.locator('#booking').getByLabel('Customizacja').check();
    await step(page, 1).locator('[data-next]').click();
    await page.getByLabel('Marka i model').fill('Honda Civic');
    await step(page, 2).locator('[data-next]').click();
    await step(page, 3).locator('[data-prev]').click();
    await expect(step(page, 2)).toBeVisible();
    await expect(page.getByLabel('Marka i model')).toHaveValue('Honda Civic');
  });

  test('sama klawiatura przechodzi z kroku 1 do 2', async ({ page }) => {
    await page.locator('#booking input[name="services"]').first().focus();
    await page.keyboard.press('Space');
    for (let i = 0; i < 12; i++) {
      const isNext = await page.evaluate(() => document.activeElement?.hasAttribute('data-next'));
      if (isNext) break;
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
    await expect(step(page, 2)).toBeVisible();
  });

  test('pasek postępu pokazuje krok', async ({ page }) => {
    await expect(page.locator('[data-progress]')).toHaveAttribute('aria-valuenow', '1');
    await page.getByLabel('Detailing').check();
    await step(page, 1).locator('[data-next]').click();
    await expect(page.locator('[data-progress]')).toHaveAttribute('aria-valuenow', '2');
  });

  test('„Zacznij od nowa” czyści formularz i wraca do kroku 1', async ({ page }) => {
    await page.getByLabel('Detailing').check();
    await step(page, 1).locator('[data-next]').click();
    await page.getByLabel('Marka i model').fill('Subaru Impreza');
    await step(page, 2).locator('[data-next]').click();
    await page.getByLabel('Preferowany dzień').fill(nextWeekday(2));
    await page.getByLabel('Popołudnie').check();
    await page.getByLabel('Imię').fill('Ola');
    await page.getByLabel('Telefon lub e-mail').fill('600 100 200');
    await step(page, 3).locator('button[type="submit"]').click();
    await page.locator('#ticket [data-restart]').click();
    await expect(step(page, 1)).toBeVisible();
    await expect(page.getByLabel('Detailing')).not.toBeChecked();
    await expect(page.locator('#ticket')).toBeHidden();
  });
});
