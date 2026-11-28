# Portfolio
Pokazowa strona usługowa wymyślonej firmy (projekt do portfolio, wyraźnie oznaczony jako pokazowy).

## Obsidian
- Skarbiec: `~/ObsidianVaults/Portfolio`
- Na starcie przeczytaj 00-Start.md; stosuj skill obsidian-brain.

## Komendy
- Podgląd: `python tests/serve.py 4317` (nie `-m http.server`: za krótka kolejka połączeń psuje równoległe testy; port 5173 zajęty); w aplikacji: serwer `static` z `.claude/launch.json`
- Testy: `npm test` (Playwright mobile+desktop, axe); zrzuty: `npm run shots` → `zrzuty/`
- Czysty HTML/CSS/JS bez budowania; każda zmiana zachowania = najpierw test w `tests/`

## Twarde zasady
- Bez zmyślonych opinii klientów i statystyk.
- Animacje muszą się wyłączać przy `prefers-reduced-motion: reduce`.
- Mobile first; po zmianach weryfikacja w Playwright (telefon + komputer).
