// Konfigurator wizyty — projekt pokazowy. Dane nie są nigdzie wysyłane ani zapisywane.

export const SLOTS = ['rano', 'popołudnie', 'wieczór'];
/** Ile dni naprzód można rezerwować. */
export const MAX_DAYS = 90;
const NAME_RE = /^[\p{L}][\p{L} '\-]*[\p{L}]$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{9,12}$/;

/** Data lokalna w formacie RRRR-MM-DD. */
export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

/** Dzień tygodnia (0 = niedziela) dla daty RRRR-MM-DD, liczony lokalnie. */
function weekday(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/**
 * Godzina końca pory dnia albo null, gdy tego dnia jej nie ma.
 * pn–pt 12:00–22:00: popołudnie do 17, wieczór do 22; sobota 10:00–16:00: rano do 13, popołudnie do 16; niedziela zamknięte.
 */
function slotEnd(day, slot) {
  if (day >= 1 && day <= 5) return { popołudnie: 17, wieczór: 22 }[slot] ?? null;
  if (day === 6) return { rano: 13, popołudnie: 16 }[slot] ?? null;
  return null;
}

/** Czy pora dnia `slot` w dniu `iso` jest jeszcze dostępna względem chwili `now`. */
function slotOpen(iso, slot, now) {
  const end = slotEnd(weekday(iso), slot);
  if (end === null) return false;
  if (iso !== isoDate(now)) return true;
  return now.getHours() + now.getMinutes() / 60 < end;
}

/** Poprawna data w zakresie rezerwacji (bez sprawdzania dnia tygodnia). */
function dateError(date, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < isoDate(today)) return 'Wybierz dzisiejszą lub przyszłą datę.';
  if (date > isoDate(addDays(today, MAX_DAYS))) return 'Wybierz datę w ciągu najbliższych 3 miesięcy.';
  if (weekday(date) === 0) return 'W niedzielę warsztat jest zamknięty. Wybierz inny dzień.';
  if (date === isoDate(today) && !SLOTS.some((s) => slotOpen(date, s, today))) return 'Dziś już nie przyjmujemy. Wybierz inny dzień.';
  return '';
}

/** Najbliższy dzień (od dziś), w którym zostaje choć jedna wolna pora. */
export function firstOpenDay(now) {
  for (let i = 0; i < 8; i++) {
    const iso = isoDate(addDays(now, i));
    if (SLOTS.some((s) => slotOpen(iso, s, now))) return iso;
  }
  return isoDate(now);
}

/** Pory dnia dostępne w dniu `iso` (pusta lista, gdy dzień jest niepoprawny lub zamknięty). */
export function availableSlots(iso, now) {
  if (dateError(iso || '', now)) return [];
  return SLOTS.filter((s) => slotOpen(iso, s, now));
}

/**
 * Sprawdza jeden krok konfiguratora.
 * @returns {Record<string,string>} pusty obiekt = krok poprawny; klucz = nazwa pola, wartość = komunikat.
 */
export function validateStep(step, data, today) {
  const errors = {};
  if (step === 1) {
    if (!data.services || data.services.length === 0) errors.services = 'Wybierz przynajmniej jedną usługę.';
  }
  if (step === 2) {
    const make = (data.make || '').trim();
    if (make.length < 2 || !/\p{L}/u.test(make)) errors.make = 'Podaj markę i model.';
    const year = (data.year || '').trim();
    const maxYear = today.getFullYear() + 1;
    if (year && (!/^\d{4}$/.test(year) || +year < 1950 || +year > maxYear)) {
      errors.year = `Podaj rok między 1950 a ${maxYear}.`;
    }
  }
  if (step === 3) {
    const date = data.date || '';
    const dErr = dateError(date, today);
    if (dErr) errors.date = dErr;
    const day = dErr ? null : weekday(date);
    if (!SLOTS.includes(data.slot)) errors.slot = 'Wybierz porę dnia.';
    else if (day >= 1 && day <= 5 && data.slot === 'rano') errors.slot = 'W tygodniu otwieramy o 12:00. Wybierz popołudnie lub wieczór.';
    else if (day === 6 && data.slot === 'wieczór') errors.slot = 'W sobotę pracujemy do 16:00. Wybierz rano lub popołudnie.';
    else if (day !== null && !slotOpen(date, data.slot, today)) errors.slot = 'Ta pora dnia już minęła. Wybierz późniejszą albo inny dzień.';
    const name = (data.name || '').trim();
    if (name.length < 2 || !NAME_RE.test(name)) errors.name = 'Podaj imię (same litery).';
    const contact = (data.contact || '').trim();
    const phone = contact.replace(/[\s-]/g, '');
    if (!EMAIL_RE.test(contact) && !PHONE_RE.test(phone)) errors.contact = 'Podaj telefon lub e-mail.';
  }
  return errors;
}

/** Numer zlecenia „YG-dddd”: dzień miesiąca + dwie losowe cyfry. */
export function ticketNumber(now, rand = Math.random) {
  const n = now.getDate() * 100 + Math.floor(rand() * 100);
  return `YG-${String(n).padStart(4, '0')}`;
}

function readForm(form) {
  const fd = new FormData(form);
  const get = (k) => String(fd.get(k) ?? '');
  return {
    services: fd.getAll('services').map(String),
    make: get('make'), year: get('year'), notes: get('notes'),
    date: get('date'), slot: get('slot'), name: get('name'), contact: get('contact'),
  };
}

function formatDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Podpina konfigurator do formularza #booking i karty #ticket. */
export function initBooking(form) {
  if (!form) return;
  const steps = [...form.querySelectorAll('fieldset[data-step]')];
  const progress = document.querySelector('[data-progress]');
  const ticket = document.getElementById('ticket');
  const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 1;

  const dateInput = form.elements.namedItem('date');
  const setDateLimits = () => {
    if (!dateInput) return;
    const now = new Date();
    dateInput.min = firstOpenDay(now);
    dateInput.max = isoDate(addDays(now, MAX_DAYS));
  };
  setDateLimits();

  // Wyłącza pory dnia, których w wybranym dniu nie ma (albo które dziś już minęły), i odświeża błąd daty.
  const status = document.getElementById('booking-status');
  const slotInputs = [...form.querySelectorAll('input[name="slot"]')];
  function syncSlots({ announce = false } = {}) {
    const date = dateInput?.value || '';
    const now = new Date();
    const open = date ? availableSlots(date, now) : SLOTS;
    slotInputs.forEach((el) => {
      el.disabled = !open.includes(el.value);
      if (el.disabled) el.checked = false;
    });
    const errDate = form.querySelector('#err-date');
    const msg = date ? dateError(date, now) : '';
    if (errDate) errDate.textContent = msg;
    if (msg) dateInput.setAttribute('aria-invalid', 'true'); else dateInput?.removeAttribute('aria-invalid');
    const errSlot = form.querySelector('#err-slot');
    if (errSlot?.textContent) {
      errSlot.textContent = '';
      slotInputs.forEach((el) => el.removeAttribute('aria-invalid'));
    }
    if (announce && status) status.textContent = msg;
  }
  dateInput?.addEventListener('change', () => syncSlots({ announce: true }));
  dateInput?.addEventListener('input', () => syncSlots({ announce: true }));

  // Dla grupy radio: pierwsza dostępna opcja (wyłączona nie przyjmie fokusu); gdy żadnej nie ma, pole daty.
  const fieldFor = (name) => {
    const el = form.elements.namedItem(name);
    if (!(el instanceof RadioNodeList)) return el;
    return [...el].find((r) => !r.disabled) ?? (name === 'slot' ? dateInput : el[0]);
  };

  function clearErrors(fs) {
    fs.querySelectorAll('.field-error').forEach((p) => { p.textContent = ''; });
    fs.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  }

  function showErrors(fs, errors) {
    clearErrors(fs);
    let first = null;
    for (const [name, msg] of Object.entries(errors)) {
      const out = fs.querySelector(`#err-${name}`);
      if (out) out.textContent = msg;
      const field = fieldFor(name);
      if (field) {
        const group = form.elements.namedItem(name);
        (group instanceof RadioNodeList ? [...group] : [field]).forEach((el) => el.setAttribute('aria-invalid', 'true'));
        first ??= field;
      }
    }
    first?.focus();
  }

  function goTo(n, dir = 1) {
    const prev = steps[current - 1];
    const next = steps[n - 1];
    prev.hidden = true;
    next.hidden = false;
    if (motion) {
      next.classList.remove('enter-left', 'enter-right');
      void next.offsetWidth;
      next.classList.add(dir > 0 ? 'enter-right' : 'enter-left');
    }
    current = n;
    progress?.setAttribute('aria-valuenow', String(n));
    progress?.setAttribute('aria-valuetext', `Krok ${n} z ${steps.length}`);
    progress?.style.setProperty('--step', String(n));
    if (progress) progress.dataset.step = String(n);
    next.querySelector('legend')?.focus({ preventScroll: false });
  }

  /** „Dalej”: sprawdza bieżący krok i przechodzi do następnego. */
  function advance() {
    const errors = validateStep(current, readForm(form), new Date());
    if (Object.keys(errors).length) return showErrors(steps[current - 1], errors);
    clearErrors(steps[current - 1]);
    goTo(current + 1, 1);
  }

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) {
      advance();
    } else if (e.target.closest('[data-prev]')) {
      goTo(current - 1, -1);
    }
  });

  form.addEventListener('input', (e) => {
    const name = e.target.name;
    if (name === 'date') return; // datę obsługuje syncSlots
    if (!name || !e.target.hasAttribute('aria-invalid') && name !== 'services' && name !== 'slot') return;
    const out = form.querySelector(`#err-${name}`);
    if (out && out.textContent) {
      out.textContent = '';
      const group = form.elements.namedItem(name);
      (group instanceof RadioNodeList ? [...group] : [group]).forEach((el) => el.removeAttribute('aria-invalid'));
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // Enter w polu wcześniejszego kroku (niejawne wysłanie) działa jak „Dalej”.
    if (current < steps.length) return advance();
    const data = readForm(form);
    for (let s = 1; s <= steps.length; s++) {
      const errors = validateStep(s, data, new Date());
      if (Object.keys(errors).length) {
        if (s !== current) goTo(s, -1);
        return showErrors(steps[s - 1], errors);
      }
    }
    renderTicket(data);
  });

  function renderTicket(data) {
    const set = (key, text) => { const el = ticket.querySelector(`[data-ticket-${key}]`); if (el) el.textContent = text; };
    set('number', ticketNumber(new Date()));
    set('issued', new Date().toLocaleDateString('pl-PL'));
    set('services', data.services.join(' + '));
    set('car', data.make.trim() + (data.year.trim() ? ` (${data.year.trim()})` : ''));
    set('notes', data.notes.trim() || '—');
    set('when', `${formatDay(data.date)}, ${data.slot}`);
    set('who', `${data.name.trim()} · ${data.contact.trim()}`);
    form.hidden = true;
    progress?.closest('.progress')?.setAttribute('hidden', '');
    ticket.hidden = false;
    ticket.classList.toggle('is-printing', motion);
    ticket.focus({ preventScroll: true });
    // Początek karty pod przyklejoną nawigacją (scroll-padding-top uwzględnia pasek demo i menu).
    ticket.scrollIntoView({ block: 'start', behavior: motion ? 'smooth' : 'auto' });
  }

  ticket?.querySelector('[data-restart]')?.addEventListener('click', () => {
    form.reset();
    setDateLimits();
    syncSlots();
    steps.forEach((fs) => clearErrors(fs));
    ticket.hidden = true;
    form.hidden = false;
    progress?.closest('.progress')?.removeAttribute('hidden');
    steps.forEach((fs) => { fs.hidden = true; });
    current = 1;
    goTo(1, -1);
  });
}
