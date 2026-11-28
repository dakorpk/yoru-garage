# Yoru Garage
Pokazowa strona usługowa wymyślonej firmy (projekt do portfolio, wyraźnie oznaczony jako pokazowy). Osobne repozytorium (github.com/dakorpk/yoru-garage, GitHub Pages z `main`); lokalnie w folderze `Portfolio/yoru-garage/` obok innych projektów.

## Obsidian
- Skarbiec: `~/ObsidianVaults/Portfolio`
- Na starcie przeczytaj 00-Start.md; stosuj skill obsidian-brain.

## Komendy
- Podgląd: `python serve.py 4318` → http://localhost:4318/ (nie `-m http.server`: za krótka kolejka połączeń psuje równoległe testy; port 5173 zajęty); w aplikacji: serwer `static` z `.claude/launch.json`
- Testy (z tego folderu): `npm test` (Playwright mobile+desktop, axe); zrzuty: `npm run shots` → `zrzuty/`; na żywo: `LIVE_URL=https://dakorpk.github.io/yoru-garage/ npm run test:live`
- Czysty HTML/CSS/JS bez budowania; każda zmiana zachowania = najpierw test w `tests/`

## Twarde zasady
- Bez zmyślonych opinii klientów i statystyk.
- Animacje muszą się wyłączać przy `prefers-reduced-motion: reduce`.
- Mobile first; po zmianach weryfikacja w Playwright (telefon + komputer).
