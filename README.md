# Yoru Garage — pokazowa strona usługowa

Projekt do portfolio. **Yoru Garage to firma fikcyjna**: nocny warsztat, który łączy mechanikę, customizację i detailing aut. Na stronie nie ma zmyślonych opinii ani statystyk. Adres i telefon są oznaczone jako fikcyjne, a konfigurator wizyty niczego nie wysyła ani nie zapisuje.

Kierunek wizualny „Fuzja”: nocny Tokio (neon magenta `#ff2d95` i cyjan `#22e4ff` na czerni) połączony z chromem i ręcznym pinstripingiem amerykańskich chopperów oraz włoskim malowaniem wyścigowym (rosso `#e3242b`, szachownica). Kroje Unbounded i Inter z własnego serwera. Na start auto rysowane neonową linią; animacje w pętli można zatrzymać przyciskiem, a przy „ogranicz ruch” są wyłączone.

## Uruchomienie

Czysty HTML, CSS i JavaScript, bez budowania. Moduły ES wymagają serwera:

```powershell
python serve.py 4318
```

Strona będzie pod adresem http://localhost:4318/. Wersja na żywo: https://dakorpk.github.io/yoru-garage/.

## Testy (Playwright + axe)

```powershell
npm install
npx playwright install chromium
npm test             # testy funkcjonalne, dostępność WCAG 2 AA, budżet rozmiaru
npm run shots        # zrzuty ekranu telefon/komputer do zrzuty/
```

Serwer testowy (`serve.py`, port 4318) Playwright uruchamia sam.

Projekty testowe: `mobile` (390×844, dotyk) i `desktop` (1440×900), dodatkowo kontrola szerokości 320 px.

## Struktura

| Plik | Rola |
|---|---|
| `index.html` | Cała strona: hero, usługi, proces, zasady, konfigurator, stopka |
| `css/style.css` | Style mobile first, animacje, tryb „ogranicz ruch” |
| `js/main.js` | Menu, pojawianie się sekcji, przyklejony przycisk na telefonie |
| `js/booking.js` | Konfigurator wizyty: walidacja (`validateStep`), karta zlecenia |
| `tests/` | Testy Playwright |
| `kierunki/` | Szkice trzech pierwszych kierunków wizualnych z etapu projektowania (bez fontów z Google) |

## Ruch i dostępność

- Animacje używają tylko `transform`, `opacity` i `stroke-dashoffset`. Pasek tekstu i linia procesu są sterowane przewijaniem (`animation-timeline`), a w starszych przeglądarkach mają wersję zapasową.
- `prefers-reduced-motion: reduce` wyłącza wszystkie animacje i treść stoi w stanie końcowym.
- Konfigurator obsługuje samą klawiaturę, komunikaty błędów są przy polach (`aria-describedby`, `aria-invalid`).

## Źródła

- Zdjęcia (licencja Unsplash, ładowane z CDN Unsplash): [Lorenzo Fustaino](https://unsplash.com/photos/WbKt-WmdMf8), [Zoshua Colah](https://unsplash.com/photos/rcjqo9pYMOY), [Zac Nielson](https://unsplash.com/photos/8k_T1EwTySs).
- Kroje pisma: [Unbounded](https://fonts.google.com/specimen/Unbounded), [Inter](https://fonts.google.com/specimen/Inter), licencja SIL Open Font License 1.1 (teksty licencji w `fonts/`). Pliki są na własnym serwerze, okrojone do znaków łacińskich z polskimi literami (`fonts/*-pl.woff2`).
- Sylwetka auta i grafika: rysowane w SVG/CSS, bez nawiązań do konkretnych marek.

Autor: Oskar Piwowar ([github.com/dakorpk](https://github.com/dakorpk))
