// Yoru Garage — ruch i nawigacja. Projekt pokazowy.
import { initBooking } from './booking.js';

// Klasa .js ukrywa elementy .reveal do czasu animacji. Ustawia ją już skrypt w <head>; data-ready mówi mu, że moduł działa.
document.documentElement.classList.add('js');
document.documentElement.setAttribute('data-ready', '');

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Menu na telefonie: przycisk otwiera/zamyka, klik w link lub Esc zamyka. */
export function initNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.getElementById('menu');
  if (!toggle || !menu) return;
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
}

/** Dodaje .is-visible elementom .reveal, gdy wjadą na ekran (raz). Przy „ogranicz ruch” od razu wszystkim. */
export function initReveal(root = document) {
  const items = [...root.querySelectorAll('.reveal')];
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  items.forEach((el) => io.observe(el));
}

/** Przyklejony „Umów wizytę” na telefonie: widoczny, gdy hero zniknął z ekranu, a konfigurator jeszcze nie jest widoczny. */
export function initStickyCta() {
  const cta = document.querySelector('.sticky-cta');
  const hero = document.getElementById('start');
  const booking = document.getElementById('wizyta');
  const footer = document.getElementById('kontakt');
  if (!cta || !hero || !booking || !('IntersectionObserver' in window)) return;
  const state = new Map([[hero, true], [booking, false], [footer, false]]);
  const update = () => {
    const show = !state.get(hero) && !state.get(booking) && !state.get(footer);
    cta.classList.toggle('is-shown', show);
    cta.setAttribute('aria-hidden', String(!show));
    cta.tabIndex = show ? 0 : -1;
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => state.set(e.target, e.isIntersecting));
    update();
  });
  state.forEach((_, el) => el && io.observe(el));
}

/** Przycisk „Zatrzymaj animacje”: pauzuje pętle (siatka, migotanie auta, pasek). Wybór zapamiętany w przeglądarce. */
export function initMotionToggle() {
  const btn = document.querySelector('[data-motion-toggle]');
  if (!btn) return;
  const KEY = 'yoru-motion';
  const label = btn.querySelector('[data-motion-label]');
  let paused = false;
  // Napis mówi, co przycisk zrobi (zamiast aria-pressed przy stałej nazwie).
  const set = (value) => {
    paused = value;
    document.documentElement.classList.toggle('motion-paused', paused);
    if (label) label.textContent = paused ? 'Wznów animacje' : 'Zatrzymaj animacje';
    try { paused ? localStorage.setItem(KEY, 'paused') : localStorage.removeItem(KEY); } catch { /* tryb prywatny */ }
  };
  let saved = false;
  try { saved = localStorage.getItem(KEY) === 'paused'; } catch { /* tryb prywatny */ }
  set(saved);
  btn.addEventListener('click', () => set(!paused));
}

function init() {
  initNav();
  initMotionToggle();
  initReveal();
  initBooking(document.getElementById('booking'));
  initStickyCta();
}

init();
