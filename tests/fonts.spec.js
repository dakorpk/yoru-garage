// Kroje pisma z własnego serwera: bez Google Fonts, podzbiór z polskimi znakami, licencja OFL obok plików.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const FONTS_DIR = path.join(__dirname, '..', 'fonts');

test.describe('kroje pisma z własnego serwera', () => {
  test('strona nie łączy się z Google Fonts i wczytuje trzy lokalne pliki woff2 (z jednoznakowym 夜)', async ({ page }) => {
    const google = [];
    const local = [];
    page.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) google.push(r.url()); });
    page.on('response', (r) => { if (/\/fonts\/[^/]+\.woff2$/.test(r.url())) local.push(r.status()); });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(google).toEqual([]);
    expect(local).toEqual([200, 200, 200]);
  });

  test('Unbounded i Inter są wczytane, także z polskimi literami', async ({ page }) => {
    await page.goto('./');
    const ok = await page.evaluate(async () => {
      await document.fonts.ready;
      const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
      return {
        loaded,
        unbounded: document.fonts.check('800 40px Unbounded', 'Żółć ąę ŁŚŹ'),
        inter: document.fonts.check('400 16px Inter', 'Zażółć gęślą jaźń'),
      };
    });
    expect(ok.loaded).toEqual(expect.arrayContaining(['Unbounded', 'Inter']));
    expect(ok.unbounded).toBe(true);
    expect(ok.inter).toBe(true);
  });

  test('fonty są zmienne: grubości 500 i 800 Unbounded różnią się szerokością', async ({ page }) => {
    await page.goto('./');
    const [w500, w800] = await page.evaluate(async () => {
      await document.fonts.ready;
      const c = document.createElement('canvas').getContext('2d');
      return [500, 800].map((w) => { c.font = `${w} 40px Unbounded`; return c.measureText('NAPRAWA').width; });
    });
    expect(Math.abs(w800 - w500)).toBeGreaterThan(5);
  });

  test('krój nagłówka jest wczytywany z wyprzedzeniem (preload)', async ({ page }) => {
    await page.goto('./');
    const preload = page.locator('link[rel="preload"][as="font"][href$="unbounded-pl.woff2"]');
    await expect(preload).toHaveCount(1);
    await expect(preload).toHaveAttribute('crossorigin', /.*/);
    await expect(preload).toHaveAttribute('type', 'font/woff2');
  });

  test('pliki fontów ważą razem najwyżej 120 KB i mają licencję OFL', async () => {
    const files = fs.readdirSync(FONTS_DIR);
    const woff2 = files.filter((f) => f.endsWith('.woff2'));
    expect(woff2.sort()).toEqual(['inter-pl.woff2', 'noto-sans-jp-yoru.woff2', 'unbounded-pl.woff2']);
    const total = woff2.reduce((s, f) => s + fs.statSync(path.join(FONTS_DIR, f)).size, 0);
    expect(total).toBeLessThanOrEqual(120 * 1024);
    for (const lic of ['OFL-Inter.txt', 'OFL-NotoSansJP.txt', 'OFL-Unbounded.txt']) {
      expect(files).toContain(lic);
      expect(fs.readFileSync(path.join(FONTS_DIR, lic), 'utf-8')).toContain('SIL OPEN FONT LICENSE');
    }
  });
});
