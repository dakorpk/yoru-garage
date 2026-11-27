// Konfigurator wizyty — projekt pokazowy. Dane nie są nigdzie wysyłane ani zapisywane.

export const SLOTS = ['rano', 'popołudnie', 'wieczór'];
const NAME_RE = /^[\p{L}][\p{L} '\-]*[\p{L}]$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{9,12}$/;

/** Data lokalna w formacie RRRR-MM-DD. */
export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
    if ((data.make || '').trim().length < 2) errors.make = 'Podaj markę i model.';
    const year = (data.year || '').trim();
    const maxYear = today.getFullYear() + 1;
    if (year && (!/^\d{4}$/.test(year) || +year < 1950 || +year > maxYear)) {
      errors.year = `Podaj rok między 1950 a ${maxYear}.`;
    }
  }
  if (step === 3) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') || data.date < isoDate(today)) {
      errors.date = 'Wybierz dzisiejszą lub przyszłą datę.';
    }
    if (!SLOTS.includes(data.slot)) errors.slot = 'Wybierz porę dnia.';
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
  if (dateInput) dateInput.min = isoDate(new Date());

  const fieldFor = (name) => {
    const el = form.elements.namedItem(name);
    return el instanceof RadioNodeList ? el[0] : el;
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
    next.querySelector('legend')?.focus({ preventScroll: false });
  }

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) {
      const errors = validateStep(current, readForm(form), new Date());
      if (Object.keys(errors).length) return showErrors(steps[current - 1], errors);
      clearErrors(steps[current - 1]);
      goTo(current + 1, 1);
    } else if (e.target.closest('[data-prev]')) {
      goTo(current - 1, -1);
    }
  });

  form.addEventListener('input', (e) => {
    const name = e.target.name;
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
    ticket.focus();
  }

  ticket?.querySelector('[data-restart]')?.addEventListener('click', () => {
    form.reset();
    steps.forEach((fs) => clearErrors(fs));
    ticket.hidden = true;
    form.hidden = false;
    progress?.closest('.progress')?.removeAttribute('hidden');
    steps.forEach((fs) => { fs.hidden = true; });
    current = 1;
    goTo(1, -1);
  });
}
