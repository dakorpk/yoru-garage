const { test, expect } = require('@playwright/test');

async function inFirstScreen(page, locator) {
  const box = await locator.boundingBox();
  const vh = page.viewportSize().height;
  return box && box.y >= 0 && box.y + box.height <= vh;
}

test.describe('hero', () => {
  test('nagłówek mieści się w pierwszym ekranie', async ({ page }) => {
    await page.goto('./');
    const h1 = page.locator('h1');
    await expect(h1).toHaveText('Naprawa. Customizacja. Blask.');
    expect(await inFirstScreen(page, h1)).toBe(true);
  });

  test('CTA „Umów wizytę” w pierwszym ekranie i prowadzi do #wizyta', async ({ page }) => {
    await page.goto('./');
    const cta = page.locator('#start a.cta');
    await expect(cta).toHaveText(/Umów wizytę/);
    await expect(cta).toHaveAttribute('href', '#wizyta');
    expect(await inFirstScreen(page, cta)).toBe(true);
  });

  test('od razu widać, co firma robi', async ({ page }) => {
    await page.goto('./');
    const lead = (await page.locator('#start .hero__lead').innerText()).toLowerCase();
    for (const word of ['mechanika', 'customizacja', 'detailing']) expect(lead).toContain(word);
  });

  test('nawigacja ma linki do sekcji', async ({ page }) => {
    await page.goto('./');
    for (const id of ['#uslugi', '#proces', '#wizyta']) {
      await expect(page.locator(`.site-nav a[href="${id}"]`).first()).toHaveCount(1);
    }
  });

  test('auto jest narysowane do końca po animacji', async ({ page }) => {
    await page.goto('./');
    await page.waitForTimeout(4200);
    const offset = await page.locator('[data-car] .car-body').evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
    expect(offset).toBeCloseTo(0, 2);
  });

  test('„ogranicz ruch”: auto narysowane od razu, bez animacji', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const res = await page.evaluate(() => {
      const car = document.querySelector('[data-car]');
      const body = car.querySelector('.car-body');
      const anims = [...car.querySelectorAll('*'), car].flatMap((el) => el.getAnimations());
      return { offset: parseFloat(getComputedStyle(body).strokeDashoffset), anims: anims.length };
    });
    expect(res.offset).toBeCloseTo(0, 2);
    expect(res.anims).toBe(0);
  });
});

test('każde słowo nagłówka mieści się w kolumnie hero (320–1920 px)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'szerokości ustawiane ręcznie');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const w of [320, 375, 390, 768, 960, 1100, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => {
      const right = document.querySelector('.hero__content').getBoundingClientRect().right;
      return Math.max(...[...document.querySelectorAll('.hero__title span')].map((s) => s.getBoundingClientRect().right - right));
    });
    expect(over, `${w}px`).toBeLessThanOrEqual(0);
  }
});
