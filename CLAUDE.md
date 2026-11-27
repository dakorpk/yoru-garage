# Portfolio
Pokazowa strona usługowa wymyślonej firmy (projekt do portfolio, wyraźnie oznaczony jako pokazowy).

## Obsidian
- Skarbiec: `~/ObsidianVaults/Portfolio`
- Na starcie przeczytaj 00-Start.md; stosuj skill obsidian-brain.

## Komendy
- Podgląd: `python -m http.server 4317 --bind 127.0.0.1` (port 5173 zajęty przez inny proces); w aplikacji: serwer `static` z `.claude/launch.json`
- Testy: `npm test` (Playwright mobile+desktop, axe); zrzuty: `npm run shots` → `zrzuty/`
- Czysty HTML/CSS/JS bez budowania; każda zmiana zachowania = najpierw test w `tests/`

## Twarde zasady
- Bez zmyślonych opinii klientów i statystyk.
- Animacje muszą się wyłączać przy `prefers-reduced-motion: reduce`.
- Mobile first; po zmianach weryfikacja w Playwright (telefon + komputer).
