/** Zbiera błędy konsoli i nieobsłużone wyjątki strony. Wywołaj przed page.goto. */
function collectConsoleErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

/** true, gdy dokument jest szerszy niż okno (poziome przewijanie). */
async function hasHorizontalOverflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
}

/** Przewija całą stronę krokami, żeby uruchomić animacje pojawiania się. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    }
  });
}

module.exports = { collectConsoleErrors, hasHorizontalOverflow, scrollThrough };
