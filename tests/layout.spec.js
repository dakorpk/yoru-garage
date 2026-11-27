const { test, expect } = require('@playwright/test');

const tomorrow = (() => {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

async function fillToTicket(page) {
  await page.goto('/#wizyta');
  await page.getByLabel('Mechanika').check();
  await page.locator('fieldset[data-step="1"] [data-next]').click();
  await page.getByLabel('Marka i model').fill('Toyota Supra');
  await page.locator('fieldset[data-step="2"] [data-next]').click();
  await page.getByLabel('Preferowany dzień').fill(tomorrow);
  await page.getByLabel('Rano').check();
  await page.getByLabel('Imię').fill('Ewa');
  await page.getByLabel('Telefon lub e-mail').fill('ewa@example.com');
  await page.locator('fieldset[data-step="3"] button[type="submit"]').click();
}

test('karta zlecenia nie chowa się pod przyklejoną nawigacją', async ({ page }) => {
  await fillToTicket(page);
  await page.waitForTimeout(900);
  const navBottom = await page.locator('.site-nav').evaluate((el) => el.getBoundingClientRect().bottom);
  const ticketTop = await page.locator('#ticket').evaluate((el) => el.getBoundingClientRect().top);
  expect(ticketTop).toBeGreaterThanOrEqual(navBottom);
});

test('etykiety karty zlecenia mieszczą się w kolumnie', async ({ page }) => {
  await fillToTicket(page);
  const overflow = await page.locator('#ticket dt').evaluateAll((els) => els.some((el) => el.scrollWidth > el.clientWidth + 1));
  expect(overflow).toBe(false);
});

test('„Pora dnia” ma odstęp od pola daty', async ({ page }) => {
  await page.goto('/#wizyta');
  const mt = await page.locator('fieldset.slots').evaluate((el) => parseFloat(getComputedStyle(el).marginTop));
  expect(mt).toBeGreaterThanOrEqual(12);
});

test('komputer: konfigurator stoi obok nagłówka sekcji', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  const head = await page.locator('#wizyta .section__head').boundingBox();
  const form = await page.locator('#wizyta .booking').boundingBox();
  expect(form.x).toBeGreaterThan(head.x + head.width - 1);
});
