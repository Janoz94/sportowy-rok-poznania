# Metodyka – „Sportowy rok Poznania”

Skąd pochodzi każda liczba w karuzeli, jak jest liczona i jakie są jej ograniczenia.
Kod analizy zostanie opublikowany w kolejnej wersji repozytorium; ta wersja zawiera prezentację wyników.

## 1. Źródła danych

Wszystkie dane pochodzą z portalu [Badam – Baza Danych Miasta Poznania](https://badam.poznan.pl), z paczki udostępnionej na potrzeby wyzwania Klubu Języka Danych.

| Źródło | Zakres | Do czego |
|---|---|---|
| Dane miesięczne Badam (2 pliki: 2022–2025 i 2026 do września) | I 2022 – IX 2026 | rowery (stacje pomiaru ruchu rowerowego), pływalnie kryte i letnie, lodowiska (POSiR), korty tenisowe (POSiR, MOS) |
| Plik tematyczny „Sport w Poznaniu w 2025 r.” | dane roczne | Termy Maltańskie, frekwencja przy ul. Bułgarskiej, Poznań Półmaraton, Młodzieżowe Centra Sportu, klasy sportowe, Trener Senioralny |
| Dane roczne „Edukacja” | 2025 | liczba uczniów (mianownik dla klas sportowych) |

## 2. Przygotowanie danych

1. **Ujednolicenie formatu.** Pliki miesięczne mają układ szeroki (wiersz = wskaźnik, kolumna = miesiąc). Zamieniamy je na tabelę długą: jeden wiersz = seria × miesiąc.
2. **Liczby zapisane jako tekst** („4 728”, „1 234,5”) są zamieniane na liczby.
3. **Komórki bez liczby** dostają opis przyczyny zamiast zera, zgodnie z adnotacją w źródle: „licznik nie istniał”, „licznik zdemontowany”, „przerwa”, „obiekt nie istniał”, „brak danych”. Dzięki temu brak danych nie jest mylony z zerem: przerwa lub zamknięcie obiektu to rzeczywiste 0 biletów, a brak raportu pozostaje brakiem i nigdy nie jest liczony jako 0.
4. **Łączenie lat.** Ten sam wskaźnik w pliku 2022–2025 i w pliku 2026 bywa nazwany nieco inaczej (np. prefiks nazwy obiektu w 2026). Nazwy są normalizowane, tak aby jedna seria obejmowała cały okres.
5. **Kontrola wczytania.** Roczne sumy biletów policzone z danych miesięcznych zgadzają się z rocznym zestawieniem POSiR z pliku „Sport w Poznaniu” (jedyna różnica: przesunięcie 382 biletów między Winogradami a Atlantis w 2024 r. w samym źródle; suma się zgadza).
6. **Bez podwójnego liczenia.** Każda seria × miesiąc może pochodzić tylko z jednego pliku. Jeśli dwa pliki obejmują ten sam okres (np. „2026 do września” i „2026 do października”), przetwarzanie zatrzymuje się z błędem zamiast zsumować dane dwa razy.

## 3. Aktywności i obiekty

| Aktywność | Miara | Obiekty |
|---|---|---|
| Rowery | przejazdy zarejestrowane przez liczniki | stacje pomiaru ruchu rowerowego (8 liczników w I 2022, 34 od VI 2022, 38 od II 2025) |
| Pływalnie kryte | sprzedane bilety | Atlantis, Winogrady, Rataje, Chwiałka (kryta), Pływalnia Miejska Grunwald (od V 2026) |
| Baseny letnie | sprzedane bilety | baseny letnie POSiR (Chwiałka, Park Kasprowicza) |
| Lodowiska | sprzedane bilety | Chwiałka, Malta, Hala Sportowa Wilda (od XII 2025; poza rytmem roku – 4.1) |
| Korty tenisowe | udostępnione godziny | Korty Rataje, Korty MOS (sezonowo V–IX) |

Wartość aktywności w miesiącu = suma obiektów. Liczba działających obiektów = obiekty z wartością większą od zera.

## 4. Wskaźniki

### 4.1 Rytm roku – udział miesiąca w rocznym ruchu
- Dla każdego miesiąca kalendarzowego liczymy średnią z lat **2023–2025**, a następnie udział tej średniej w sumie 12 średnich (= udział miesiąca w łącznym ruchu z trzech lat).
- Okres 2023–2025: trzy pełne lata. Rok 2022 pomijamy (w VI 2022 uruchomiono większość liczników), rok 2026 jest niepełny.
- **Stały zestaw obiektów.** Nowy obiekt lub licznik zawyżyłby miesiące, w których go uruchomiono, dlatego:
  - **rowery** liczymy tylko na 31 stałych licznikach – tych, które mają dane w każdym miesiącu od VI 2022 do IX 2026;
  - **pływalnie, baseny letnie, lodowiska i korty** – tylko obiekty z raportem w każdym miesiącu 2023–2025 (przerwa lub zamknięcie to raport z wartością 0). Poza zestawem jest Hala Sportowa Wilda, która w tym okresie ma tylko grudzień 2025; z nią udział grudnia i stycznia w sezonie lodowisk wynosiłby 54% zamiast 51%, a szczyt przesunąłby się ze stycznia na grudzień.
  - Jeśli obiekt z zestawu nie ma raportu w środku okresu, obliczenia zatrzymują się z błędem – średnia nie może po cichu objąć mniejszej liczby lat.
- Udziały przechowujemy z dokładnością do 0,01 pp; zaokrąglamy (do 0,1 pp lub do całości) dopiero przy wyświetlaniu.
- **Typowy miesiąc** (podpowiedzi na wykresach strony i tabele danych): średnia wartość danego miesiąca kalendarzowego z lat 2023–2025, np. typowy lipiec = średnia z lipca 2023, 2024 i 2025. To te same średnie, z których liczone są udziały, więc procent i liczba bezwzględna zawsze się zgadzają. Dla rowerów – na 31 stałych licznikach, dlatego typowy miesiąc jest niższy niż suma wszystkich 38 liczników (np. typowy lipiec ok. 1,08 mln przejazdów).
- Ten wskaźnik opisuje **sezonowość**, nie popularność: mówi, kiedy dana aktywność ma swój szczyt, a nie który sport uprawia więcej osób.

### 4.2 Zmiana rok do roku
- Zawsze ten sam miesiąc rok wcześniej – nigdy miesiąc do miesiąca (silna sezonowość).
- Zmianę pokazujemy tylko wtedy, gdy porównanie dotyczy **tego samego zestawu obiektów** – tych samych obiektów, nie tylko tej samej ich liczby:
  - **pozostałe kryte pływalnie** (bez nowej Pływalni Grunwald): tylko miesiące, w których **wszystkie** cztery pływalnie działały w obu latach – I–V 2026 vs I–V 2025 → **+6,2%**. Od czerwca letnie przerwy wypadają co roku w innych miesiącach, a pływalnia wznawiająca pracę w trakcie miesiąca sprzedaje ułamek zwykłej liczby biletów. Dlatego ani surowa suma I–IX (+5,4%), ani zestawienie par obiekt × miesiąc (−0,2%) nie mierzą zmiany zainteresowania – oba wyniki zależą od terminów przerw.
- **Rowery: bez zmiany r/r w karuzeli.** Na tych samych 38 licznikach maj 2026 dał +18,7% wobec maja 2025, ale maj 2025 był wyjątkowo słaby: na 31 stałych licznikach −21% wobec maja 2024, przy +9% w kwietniu i −3% w czerwcu. Spadek dotyczył niemal wszystkich liczników naraz (mediana −21%), więc nie jest awarią pojedynczego licznika. Wzrost r/r byłby więc głównie odbiciem od niskiej bazy – na stałych licznikach maj 2026 był o 8% niższy niż maj 2024.

### 4.3 Rekordy
- Rekord pokazujemy tylko wtedy, gdy działał ten sam zestaw obiektów co we wcześniejszych miesiącach; inaczej „rekord” mógłby oznaczać jedynie więcej obiektów.
- Sformułowanie: „najwięcej w danych od {rok początku danych}”, a nie „rekord wszech czasów” – dane obejmują tylko lata od 2022 (korty od 2023).
- **Rowery: bez rekordu.** Suma wszystkich liczników jest najwyższa w V 2026, ale na 31 stałych licznikach najwyższy miesiąc to VI 2023 – „rekord” wynikałby z rozbudowy sieci liczników. Podajemy więc tylko, że maj był najlepszym miesiącem od początku roku – w I–IX 2026 działały co miesiąc te same 38 liczników, więc miesiące roku są ze sobą porównywalne.

### 4.4 Kalendarz sportów (slajd 10)
- W każdym miesiącu wskazujemy aktywność (rower, basen letni, pływalnia kryta, lodowisko), która ma wtedy największy udział swojego rocznego ruchu (wskaźnik 4.1).
- Jeśli różnica między dwiema pierwszymi aktywnościami jest mniejsza niż 0,5 pp, pokazujemy obie (remis) – tak jest w czerwcu (baseny letnie 13,34%, rowery 13,27%).

### 4.5 Aktywność miesiąca (osobny obraz do comiesięcznego posta)
1. Bierzemy aktywności w sezonie: udział danego miesiąca w roku ≥ 5%.
2. Wybieramy według priorytetu: rekord (przy tym samym zestawie obiektów) > rekord danego miesiąca kalendarzowego > największa porównywalna zmiana rok do roku.
3. Wrzesień 2026: korty tenisowe – 2 607,5 udostępnionych godzin, +26,5% wobec IX 2025, najlepszy wrzesień w danych od 2023 r. (w każdym porównywanym wrześniu działały te same 2 obiekty).

## 5. Skąd każda liczba na slajdach

| Slajd | Liczba | Definicja / źródło |
|---|---|---|
| 1, 3 | 1 393 542 przejazdy, „najlepszy miesiąc od początku roku” | suma 38 liczników w V 2026; najwyższa miesięczna suma w I–IX 2026 przy tych samych 38 licznikach (4.2, 4.3) |
| 2, 3 | VI 13,3%, I 3,3% → „4 razy” | rytm roku, rowery, 31 stałych liczników (4.1); 13,3 / 3,3 ≈ 4,0 |
| 2, 4 | lipiec + sierpień = 86% | rytm roku, baseny letnie (43,5% + 42,8%) |
| 2, 5 | szczyt w październiku 12,1% | rytm roku, pływalnie kryte |
| 5 | 79 924 bilety (III 2026) | najwyższa miesięczna suma krytych pływalni od I 2022, przy 4 działających obiektach (Grunwald otwarto w V 2026) |
| 6 | Grunwald 25 824 … Chwiałka 442 | bilety w IX 2026 według obiektów; Rataje i Chwiałka wznowiły pracę we wrześniu po letniej przerwie |
| 6 | „o 6% więcej biletów r/r (I–V)” | pozostałe kryte pływalnie, I–V 2026 vs I–V 2025: 338 879 vs 319 147 biletów, +6,2% (4.2) |
| 2, 7 | grudzień + styczeń = 51% | rytm roku, lodowiska Chwiałka i Malta (24,0% + 27,4%; 4.1); w ujęciu sezonu VII–VI (2022/23–2024/25) 54% |
| 8 | 1,52 mln wizyt | arkusz „Termy Maltańskie”: „korzystający, liczba osób w mln” w 2025 r.; najwięcej w zestawieniu 2019–2025. To liczba wizyt, nie różnych osób – 1,52 mln to prawie 3 razy więcej niż mieszkańców Poznania, więc osoba odwiedzająca Termy kilka razy jest liczona kilka razy |
| 8 | 706,7 tys. | widzowie 24 meczów na stadionie przy ul. Bułgarskiej w 2025 r. (arkusz „mecze przy ul. Bułgarskiej”) – suma frekwencji, nie liczba różnych osób |
| 8 | 12 625 | zawodnicy 17. Poznań Półmaratonu (arkusz „imprezy masowe”) |
| 9 | 9 600 | uczestnicy szkoleń w 112 Młodzieżowych Centrach Sportu w 2025 r. (arkusz „Uczestnicy szkoleń MCS”; wartość zaokrąglona w źródle) |
| 9 | 5 862, „ok. 6 na 100 uczniów” | uczniowie klas sportowych i mistrzostwa sportowego, stan na 30.09.2025 (arkusz „Uczniowe w klasasch sportowych”); mianownik: 102 235 uczniów szkół podstawowych i ponadpodstawowych w 2025 r. (bez szkół policealnych, w których nie ma klas sportowych) → 5,7% |
| 9 | 6 026, „ok. 3 razy więcej niż w 2015 r.” | uczestnicy zajęć Trenera Senioralnego w 2025 r. vs 2 000 w 2015 r. (arkusz „Trener Osiedlowy i Senioralny”); wartość z 2015 r. jest szacunkiem, do 2022 r. program prowadził inny realizator |

## 6. Decyzje i ich uzasadnienie

| Decyzja | Uzasadnienie |
|---|---|
| Udziały miesięcy zamiast liczb bezwzględnych w „rytmie roku” | Aktywności mają różne miary (przejazdy, bilety, godziny) i skale (ponad 1 mln vs kilka tysięcy) – udział pozwala je zestawić. |
| Wspólna skala na slajdzie 2 | Uczciwe porównanie: ruch rowerowy rozkłada się na cały rok, baseny letnie skupiają się w dwóch miesiącach. Osobne skale sugerowałyby podobną „szczytowość”. |
| Średnia z trzech lat | Pojedynczy rok (zwłaszcza dla rowerów) mocno zależy od pogody. |
| Porównania tylko na tym samym zestawie obiektów | Liczba liczników i obiektów zmieniała się w czasie; inaczej zmiana mierzyłaby rozbudowę infrastruktury, a nie aktywność mieszkańców. |
| Bez wskaźników „na mieszkańca” w karuzeli | Wymagałyby ustalenia definicji populacji i łatwo o nadinterpretację. |
| Bez wyjaśniania przyczyn | Dane pokazują, *kiedy* i *ile*, ale nie *dlaczego* – nie wiążemy zmian z pogodą, inwestycjami ani przenoszeniem się klientów między obiektami. |

## 7. Ograniczenia

- **Przejazd ≠ osoba.** Licznik rejestruje każde przejechanie; ta sama osoba może zostać policzona wiele razy.
- **Bilet ≠ osoba.** Liczba biletów, frekwencja i „korzystający” z Term Maltańskich to liczba wejść/wizyt, nie różnych osób.
- **Letnie przerwy krytych pływalni.** W lipcu zwykle większość krytych pływalni nie działa (w latach 2023–2025 średnio prawie 3 z 4), w sierpniu około połowy – w danych widać to jako zero biletów, a w 2026 r. jako adnotację „przerwa”. Źródło nie podaje przyczyny przerw. Letni spadek wynika więc głównie z zamknięć; październikowy szczyt utrzymuje się także w przeliczeniu na działającą pływalnię.
- **Korty: udostępnione godziny.** Miara źródła może odzwierciedlać podaż godzin, a nie tylko zainteresowanie. Od V 2026 Korty Rataje mają co miesiąc o 30–45% więcej godzin niż rok wcześniej.
- **Rozrzut między latami.** Wskaźniki rytmu roku to średnie; w pojedynczych latach udziały się różnią (np. udział grudnia i stycznia w sezonie lodowisk: 50–53%; w 2026 r. lipiec i sierpień dały 66% sezonu basenów letnich).
- **Słaby maj 2025 na licznikach rowerowych.** Maj 2025 był o 21% niższy niż maj 2024 na tych samych licznikach – spadek objął niemal wszystkie liczniki naraz, więc najpewniej ma przyczynę zewnętrzną (np. pogoda – tego dane nie pokazują). Obniża typowy maj o ok. 7%; szczyt sezonu w czerwcu i lipcu oraz „4 razy więcej niż w styczniu” się nie zmieniają.
- **Powtórzone wartości w źródle.** Pływalnia Atlantis VI = VII 2026 (14 257) oraz Lodowisko Chwiałka XII 2022 = XII 2023 (8 841) – prawdopodobnie błąd przepisania w źródle; wartości te nie są cytowane na slajdach.
- **Dane roczne wpisane ręcznie.** Liczby ze slajdów 8–9 pochodzą z pliku tematycznego i są aktualizowane raz w roku.

## 8. Kontrola poprawności

Wszystkie liczby z karuzeli zostały policzone **dwukrotnie i niezależnie**: przez potok analizy oraz przez osobny skrypt kontrolny, który wczytuje surowe pliki xlsx inną metodą i nie korzysta z potoku. Kontrola obejmuje 16 twierdzeń (wartości, udziały co do 0,1 pp, rekordy, porównywalność obiektów, definicje i mianowniki z danych rocznych). Wyniki obu metod są zgodne. Skrypt kontrolny zostanie opublikowany razem z kodem analizy.

Liczby można też sprawdzić ręcznie w plikach źródłowych, np.:
- **1 393 542** – suma kolumny „maj 2026” we wszystkich wierszach „Stacje pomiaru ruchu rowerowego” w pliku danych miesięcznych 2026,
- **25 824** – wiersz Pływalni Miejskiej Grunwald, kolumna „wrzesień 2026”, ten sam plik,
- **5 862** – plik „Sport w Poznaniu w 2025 r.”, arkusz „Uczniowe w klasasch sportowych”.
