# Sportowy rok Poznania

Praca w wyzwaniu Klubu Języka Danych × Badam (listopad 2026): „Jak zaciekawić mieszkańców danymi miejskimi?”.

**Teza:** Poznań ćwiczy cały rok – zmienia tylko dyscyplinę. Rowery od maja do września, baseny w wakacje, pływalnie od jesieni do wiosny, łyżwy zimą.

- Strona: https://janoz94.github.io/sportowy-rok-poznania/ – historia na danych, dostępna dla czytników ekranu (WCAG 2.1 AA)
- Materiały na Facebooka (10 slajdów 1080×1350, PDF, teksty alternatywne, treść posta): [materials/facebook/](materials/facebook/)
- Metoda i weryfikacja liczb: [docs/metodyka.md](docs/metodyka.md)

## Jak to działa

Treść jest zdefiniowana w jednym miejscu (`site/js/content.js`), a liczby pochodzą z `site/data/sport_year.json`. Z tej samej treści powstają dwa wyjścia:

1. **Strona** (`templates/page.html` → statyczny `site/index.html`): artykuł z nagłówkami, tekstem, wykresami SVG z opisami, wartościami po najechaniu na słupek i tabelami danych pod każdym wykresem. Działa bez JavaScriptu, ma tryb ciemny i układ na telefon.
2. **Materiały na Facebooka** (`templates/slides.html` → `materials/facebook/`, w repozytorium, poza stroną): obrazy PNG 1080×1350, tagowany PDF z prawdziwym tekstem, teksty alternatywne i treść posta.

```
xlsx Badam → potok analizy (lokalnie) → sport_year.json → content.js → page.html  → site/index.html
                                                                      → slides.html → PNG, PDF, post
```

**Ta wersja repozytorium publikuje prezentację wyników.** Kod analizy (potok przeliczający xlsx Badam do `sport_year.json` oraz niezależny skrypt kontrolny, który liczy wszystkie liczby od zera) zostanie opublikowany w kolejnej wersji. Metoda, decyzje i wyniki kontroli są opisane w [docs/metodyka.md](docs/metodyka.md).

## Aktualizacja co miesiąc

Aktualizacja nie dzieje się sama: Badam publikuje nowy miesiąc danych, a nowy `sport_year.json` trzeba wygenerować i przebudować stronę oraz materiały. Po stronie przeglądarki aktualizuje się tylko podświetlenie bieżącego miesiąca w kalendarzu sportów (według daty czytelnika).

Wymagania: [uv](https://docs.astral.sh/uv/), Google Chrome.

1. Nowy miesiąc danych Badam → potok analizy (lokalnie) generuje nowy `site/data/sport_year.json`.
2. Render slajdów, PDF, posta i strony:
   ```
   uv sync
   uv run python -I tools/build.py
   ```
   Render kończy się błędem, jeśli coś wystaje poza slajd albo przeglądarka zgłosi błąd. Teksty, rekordy i „aktywność miesiąca” przeliczają się same z danych – jednocześnie na stronie i na slajdach.
   Kontrola dostępności strony (audyt axe-core WCAG 2.1 AA, tryb jasny i ciemny, komputer i telefon):
   ```
   uv run python -I tools/check_page.py
   ```
3. Przejrzyj stronę i `materials/facebook/`, a potem zrób `git commit` + `git push` – GitHub Pages podmieni stronę pod tym samym adresem.

## Źródła

Dane i zdjęcia: [Badam – Baza Danych Miasta Poznania](https://badam.poznan.pl), udostępnione na potrzeby wyzwania. Identyfikacja wizualna i logo: Badam.
