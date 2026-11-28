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

/** Data lokalna RRRR-MM-DD. */
function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Najbliższy dzień spełniający warunek, zaczynając od dziś + minOffset dni. */
function nextDay(test, minOffset = 1) {
  const d = new Date();
  d.setDate(d.getDate() + minOffset);
  while (!test(d.getDay())) d.setDate(d.getDate() + 1);
  return isoDay(d);
}
/** Dzień roboczy pn–pt (warsztat otwarty 12–22). */
const nextWeekday = (minOffset = 1) => nextDay((wd) => wd >= 1 && wd <= 5, minOffset);
const nextSaturday = () => nextDay((wd) => wd === 6);
const nextSunday = () => nextDay((wd) => wd === 0);

module.exports.isoDay = isoDay;
module.exports.nextWeekday = nextWeekday;
module.exports.nextSaturday = nextSaturday;
module.exports.nextSunday = nextSunday;
