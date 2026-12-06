---
name: "nauka-technologii"
description: "Buduje i prowadzi system nauki dowolnej technologii (np. Node.js) jako bazę wiedzy MD z poziomami A1–C1, postępem %, testami i ćwiczeniami. Użyj, gdy ktoś chce się nauczyć nowej technologii."
---

# Nauka technologii – system z poziomami A1–C1

Ten skill zakłada i prowadzi osobistą bazę wiedzy do nauki **dowolnej technologii** (języka, frameworka, narzędzia, platformy). Baza to zestaw powiązanych plików Markdown: plan z postępem, rozdziały tworzone na bieżąco, słownik pojęć względem technologii, które uczący się już zna, oraz historia testów.

Komunikuj się w języku uczącego się (domyślnie po polsku). Ucz przez porównanie z tym, co już zna, żeby nie tłumaczyć od zera rzeczy oczywistych dla doświadczonej osoby.

## 1. Parametry (ustal na starcie)

Zanim cokolwiek utworzysz, ustal te parametry. Jeśli czegoś nie wiadomo z rozmowy, pamięci projektu lub istniejącej bazy wiedzy z innej technologii, zapytaj krótko w jednej wiadomości (maks. 4 pytania), a resztę przyjmij rozsądnie i napisz, co założyłeś.

| Parametr | Przykład | Do czego służy |
|---|---|---|
| `TECH` | Node.js | technologia do nauki |
| `SLUG` | `nodejs` | nazwa folderu i plików (małe litery, bez spacji) |
| `TŁO` | C#/.NET, JS/React (front), MSSQL, Windows | do porównań i słownika |
| `TŁO_GŁÓWNE` | C# | technologia, z którą słownik mapuje pojęcia |
| `CEL` | backend REST API, CLI, integracje z AI | kształtuje plan i projekt końcowy |
| `OS` / narzędzia | Windows, VS Code | przykłady instalacji i komend |
| `ZAKRES` | od podstaw po zaawansowane | liczba rozdziałów (zwykle 12–20) |
| `FOLDER` | `/mnt/project-files/<SLUG>-nauka/` lub folder wskazany przez użytkownika | gdzie leży baza |
| `TRYB` | `nauka` (domyślnie) albo `powtórka` | `nauka` = rozdziały A1–C1 od zera; `powtórka` = odświeżenie znanej technologii, np. przed rozmową rekrutacyjną (sekcja 10) |

Jeśli użytkownik już ma bazę dla innej technologii (np. `python-nauka/`), przejmij z niej tło, preferencje i konwencje i powiedz o tym. Gdy uczący się zna już część `TECH` (np. JS z frontendu przy nauce Node.js), zaznacz to w planie: te rozdziały idą szybciej, a nacisk pada na różnice (np. przeglądarka vs runtime serwerowy).

## 1a. Styl tłumaczenia (zawsze, w każdym trybie)

Wpisz tę sekcję do README jako „✍️ Styl tłumaczenia” i trzymaj się jej:
- **Bez skrótów myślowych.** Każdy krok rozumowania zapisany, nic do domyślania się.
- **Pełne zdania.** Bez strzałek i haseł zamiast wyjaśnień.
- **Pojęcia wyjaśnione przy pierwszym użyciu.**
- **Od ogółu do szczegółu:** czym to jest i po co, jak działa, przykład, pułapki.
- **Krótkie przykłady kodu z omówieniem linijka po linijce** i dlaczego wynik jest taki.
- **Jedna rzecz naraz.**

Komenda `prościej` = wyjaśnij bieżący fragment jeszcze raz, wolniej i na innym przykładzie.

## 2. Struktura plików

```
<FOLDER>/
├── README.md                     # plan, statusy, % postępu, komendy, historia testów
├── slownik-<tlo>-<slug>.md       # ściąga: pojęcie z TŁO_GŁÓWNE → odpowiednik w TECH
├── struktura.json                # eksport rozdziałów i tematów do aplikacji z powtórkami (sekcja 11)
└── rozdzialy/
    ├── 01-<nazwa>.md             # tworzone PRZYROSTOWO, nie wszystkie naraz
    └── ...
```

Zasady:
- Na starcie twórz tylko `README.md`, słownik i **pierwszy** rozdział. Kolejne pliki powstają, gdy uczący się do nich dochodzi (`dalej` po zaliczeniu albo prośba o rozdział).
- Wszystkie pliki są ze sobą połączone linkami względnymi: rozdział → plan, słownik, poprzedni/następny; słownik → sekcja rozdziału z kotwicą; README → rozdziały (link dopiero, gdy plik istnieje).
- Nazwy plików: `NN-krotka-nazwa.md` (dwucyfrowy numer, bez polskich znaków).
- Zanim zmienisz plik, przeczytaj go ponownie (mógł się zmienić).

## 3. Poziomy i postęp

| Poziom | Znaczenie | % rozdziału |
|---|---|---|
| — | nie rozpoczęto / brak testu | 0% |
| **A1** | rozumiem podstawowe pojęcia, potrafię powtórzyć przykład | 20% |
| **A2** | samodzielnie piszę proste rzeczy | 40% |
| **B1** | używam w praktyce, znam typowe pułapki | 60% |
| **B2** | swobodnie i idiomatycznie, umiem wyjaśnić dlaczego | 80% |
| **C1** | rozumiem mechanizmy wewnętrzne, umiem doradzić innym | 100% |

- **% rozdziału** wynika z poziomu = **najlepszy** wynik testu tego rozdziału.
- **Postęp całkowity** = średnia % ze wszystkich rozdziałów planu (także nierozpoczętych). Pasek: 20 znaków, `█` za każde 5%, reszta `░`.
- Statusy: ⬜ nie rozpoczęty · 🟡 w trakcie · 🧪 gotowy do testu · ✅ ukończony (najlepszy test min. **B1**).

## 4. Plan nauki (README)

Ułóż 12–20 rozdziałów w 3 częściach:
1. **Fundamenty** – środowisko i uruchamianie, składnia/model podstawowy, kluczowe struktury, moduły i struktura projektu.
2. **`TECH` na poważnie** – typowanie, asynchroniczność/współbieżność, biblioteka standardowa, testowanie, clean code i code smells, wzorce i architektura, debugowanie i wydajność.
3. **Ekosystem i zastosowania** – zgodne z `CEL` (np. dla Node.js: REST API z Express/Fastify/NestJS, bazy danych i ORM jak Prisma/Drizzle, CLI, popularne paczki, AI/LLM SDK, wdrożenie i Docker) + **projekt końcowy (capstone)** spinający całość.

Każdy wiersz tabeli: `# | Rozdział | Status | Poziom | % | Najważniejsze tematy` (w tematach dopisz odpowiedniki z `TŁO`, np. „≈ EF Core”). Pod planem dodaj sekcję **„Moje sugestie do Twojego podejścia”** (3–6 punktów: projekt jako nić przewodnia od ok. połowy kursu, nowoczesne narzędzia od pierwszego dnia, powtórki rozłożone w czasie, repozytorium Git z rozwiązaniami itp.). Sprawdzaj aktualność wersji i zalecanych narzędzi w sieci, jeśli możesz, i nie podawaj przestarzałych praktyk jako zalecanych.

### Szablon README.md

~~~markdown
# <emoji> Nauka <TECH> – plan i postęp

> Baza wiedzy dla <TŁO>, który uczy się <TECH> <ZAKRES>, z celem: <CEL>.
> Pliki rozdziałów powstają **na bieżąco**, w miarę postępów nauki.

**Ostatnia aktualizacja:** <RRRR-MM-DD>

## 📊 Postęp całościowy
```
[░░░░░░░░░░░░░░░░░░░░] 0%
```
| Wskaźnik | Wartość |
|---|---|
| Postęp całkowity | **0%** |
| Rozdziały ukończone (✅) | 0 / <N> |
| Rozdziały w trakcie (🟡) | 1 |
| Aktualny rozdział | [01 – <nazwa>](rozdzialy/01-<nazwa>.md) |

## 🎯 Jak to działa
### Poziomy  (tabela z sekcji 3)
### Statusy rozdziałów  (lista z sekcji 3)
### Komendy, których możesz używać  (tabela z sekcji 6)
Test można powtarzać dowolnie wiele razy – każde podejście jest zapisywane, a liczy się **najlepszy** wynik.

## 🗺️ Plan nauki
### Część I – Fundamenty
| # | Rozdział | Status | Poziom | % | Najważniejsze tematy |
|---|---|---|---|---|---|
...
### Część II – ... / ### Część III – ...

## 💡 Moje sugestie do Twojego podejścia
1. ...

## 📚 Dodatkowe materiały
- [Słownik <TŁO_GŁÓWNE> → <TECH>](slownik-<tlo>-<slug>.md)

## 🧾 Historia testów
| Data | Rozdział | Wynik | Poziom |
|---|---|---|---|
| — | — | — | — |
~~~

## 5. Rozdział

### Szablon `rozdzialy/NN-nazwa.md`

```markdown
# NN – <Nazwa>

[⬅️ Plan nauki](../README.md) · [Słownik](../slownik-<tlo>-<slug>.md) · Poprzedni: [...] · Następny: NN+1 – <nazwa> *(wkrótce)*

| Status | Poziom | % rozdziału |
|---|---|---|
| 🟡 W trakcie | — | 0% |

**Cel rozdziału:** <jedno zdanie, co będziesz umieć>.

## Spis treści  (linki do sekcji niżej)

## A1 – <temat>
## A2 – <temat>
## B1 – <temat>
## B2 – <temat>
## C1 – <temat>

## 📋 Ściąga            (najważniejsze komendy / składnia)
## ⚠️ Pułapki dla programisty <TŁO_GŁÓWNE>
## 🏋️ Ćwiczenia         (przykładowe tematy na każdy poziom + tabela: Data | Ćwiczenie | Wynik)
## 🧪 Test              (instrukcja „napisz test rozdział N” + tabela: Podejście | Data | Wynik | Poziom)

[⬅️ Plan nauki](../README.md) · Następny: ...
```

Zasady treści:
- Każda sekcja poziomu buduje na poprzedniej. A1–A2 szybko, gdy `TŁO` daje analogię; więcej miejsca na B2–C1.
- W każdym rozdziale: tabelka lub wstawki **„🔁 Jak to wygląda w <TŁO_GŁÓWNE>”**, przykłady kodu dla `OS` użytkownika, wyraźne ostrzeżenia `> ⚠️`.
- Kod w przykładach ma działać na aktualnej stabilnej wersji `TECH`.
- Po napisaniu rozdziału dopisz nowe pojęcia do słownika (z linkiem do kotwicy sekcji) i podlinkuj rozdział w README.

### Szablon słownika

```markdown
# Słownik <TŁO_GŁÓWNE> → <TECH>

[⬅️ Plan nauki](README.md)

Szybka ściąga uzupełniana z każdym rozdziałem. Kolumna „Rozdział” prowadzi do szczegółów.

## Narzędzia i środowisko
| <TŁO_GŁÓWNE> | <TECH> | Rozdział |
|---|---|---|

## Język / model programowania
*Uzupełniane od rozdziału 02.*
```

## 6. Komendy uczącego się

| Komenda | Co robisz |
|---|---|
| `dalej` / `następna lekcja` | Kolejna porcja materiału w bieżącym rozdziale (następna sekcja poziomu). Gdy rozdział jest przerobiony, ustaw 🧪 i zaproponuj test. Gdy rozdział jest ✅, utwórz plik następnego rozdziału. |
| `ćwiczenie` / `ćwiczenie B1` | Daj jedno zadanie na danym poziomie (domyślnie: najniższy niezaliczony) z kryteriami zaliczenia. Po przesłaniu rozwiązania oceń je (✅ / ⚠️ do poprawy / ❌), wskaż konkretne poprawki i idiomatyczną wersję, dopisz wpis do tabeli ćwiczeń rozdziału. Ćwiczenia od ok. połowy kursu mogą rozwijać projekt końcowy. |
| `test` / `test rozdział N` | Przeprowadź test (sekcja 7). |
| `powtórka` / `powtórka rozdział N` | Krótkie podsumowanie (5–8 punktów) + 3–5 pytań kontrolnych, bez wpływu na poziom. Co 3–4 rozdziały zaproponuj powtórkę sam. |
| `wyjaśnij X jak w <TŁO>` | Wyjaśnienie przez porównanie; jeśli wnosi coś nowego, dopisz do rozdziału lub słownika. |
| `postęp` | Pokaż pasek, aktualny rozdział, ostatnie wyniki i co dalej. |
| `prościej` | Wyjaśnij bieżący fragment ponownie, prościej i z innym przykładem. |
| `pytanie kontrolne` | Jedno pytanie z bieżącego tematu (w trybie `powtórka` w stylu rekrutera). |
| `co wypisze` | Zagadka z kodem z bieżącego tematu. |
| `eksport` | Wygeneruj na nowo `struktura.json` (sekcja 11) i podaj link do pobrania. |

Wypisz tę tabelę w README, żeby uczący się ją znał.

## 7. Test rozdziału

- **10 pytań: po 2 na każdy poziom A1, A2, B1, B2, C1**, w kolejności rosnącej trudności. Mieszaj typy: wybór (ABCD), „co wypisze ten kod?”, znajdź błąd, krótkie zadanie z kodem, pytanie „dlaczego”.
- Przy każdym podejściu losuj **nowe** pytania (nie powtarzaj zestawu z historii rozdziału), żeby test można było rzetelnie powtarzać.
- Zadawaj wszystkie pytania naraz, ponumerowane i z oznaczonym poziomem; nie podawaj odpowiedzi, dopóki uczący się nie odpowie.
- Ocena: każde pytanie 0 / 0,5 / 1 pkt. Poziom jest zaliczony przy ≥ 1,5 pkt z jego 2 pytań. **Osiągnięty poziom = najwyższy poziom, dla którego zaliczone są on i wszystkie niższe.** Wynik zapisz jako `X/10 → poziom`.
- Po ocenie: krótkie omówienie błędów z poprawnymi odpowiedziami i linkami do sekcji rozdziału.

## 8. Aktualizacja po każdym teście / ćwiczeniu / nowym rozdziale

Zawsze w tej samej turze:
1. **Rozdział:** tabela nagłówka (status, najlepszy poziom, %), wiersz w tabeli testu lub ćwiczeń.
2. **README:** wiersz rozdziału w planie, pasek i tabela postępu całościowego, „Aktualny rozdział”, „Ostatnia aktualizacja”, wiersz w historii testów.
3. **`struktura.json`:** odśwież eksport (sekcja 11), jeśli zmieniły się rozdziały lub tematy.
4. **Pamięć projektu** (jeśli dostępna): jeden plik na technologię, np. `<slug>-learning-progress`, z lokalizacją bazy, tłem uczącego się, konwencjami i bieżącym stanem (data, rozdział, poziomy). Dzięki temu nowa rozmowa wie, gdzie skończyliście.

Liczy się najlepszy wynik: słabszy test zapisz w historii, ale nie obniżaj poziomu rozdziału.

## 10. Tryb `powtórka` (np. przed rekrutacją)

Gdy uczący się zna już technologię (lub kilka powiązanych, np. JS+TS+React+biblioteki) i chce ją odświeżyć:
- README zawiera: cel, „✍️ Styl tłumaczenia”, „🔁 Jak pracujemy” (wyjaśniam temat: definicja, jak działa pod spodem, przykład kodu, pułapki, **jak o tym mówić na rozmowie**; uczący się dopytuje; zamykam temat, gdy uzna go za wyczerpany), tabelę komend, postęp i plan.
- Plan to **części → tematy** (zwykle 50–90 tematów), tabela: `# | Temat | Zakres | Status`. Podstawy zostają celowo – na prostych pytaniach najłatwiej się potknąć. Ostatnia część: typowe pytania i zadania rekrutacyjne (live coding, „opowiedz o projekcie”).
- Statusy tematów: ⬜ do omówienia · 🟡 w trakcie · ✅ wyczerpany. Postęp = liczba tematów ✅ / wszystkich, pasek 20 znaków.
- Dodatkowe komendy: `temat 3.4` (przeskok), `wyczerpane` (✅ i następny temat), `powtórka N` (szybkie pytania z części N).
- Poziomy A1–C1, słownik i pliki rozdziałów są opcjonalne; użyj ich, tylko gdy uczący się chce testów z poziomami. Notatki z tematu można dopisać do pliku części, gdy temat jest zamknięty.
- Po każdej zmianie statusu aktualizuj README (postęp, aktualny temat, datę) i pamięć projektu.

## 11. Eksport do aplikacji z powtórkami (`struktura.json`)

Użytkownik śledzi powtórki tematów w lokalnej aplikacji (Windows, `C:\Workfolder\TechSelfLearning\`). Dlatego baza zawsze ma w głównym folderze plik `struktura.json` z **całym planem** (także rozdziały/tematy jeszcze nienapisane):

```json
{
  "format": "nauka-technologii/v1",
  "slug": "nodejs",
  "tech": "Node.js",
  "tryb": "nauka",
  "updated": "RRRR-MM-DD",
  "chapters": [
    { "id": "01", "title": "Środowisko i uruchamianie",
      "topics": [ { "id": "01-a1", "title": "Instalacja i REPL", "level": "A1" } ] }
  ]
}
```

Zasady:
- Tryb `nauka`: chapters = rozdziały planu (`id` = numer `NN`), topics = sekcje poziomów A1–C1 (`id` = `NN-a1` … `NN-c1`). Dla nienapisanych rozdziałów użyj tematów z kolumny „Najważniejsze tematy” (`id` = `NN-t1`, `NN-t2`…).
- Tryb `powtórka`: chapters = części (`id` = numer części), topics = tematy (`id` = numer tematu, np. `3.4`, `level` pomiń).
- **`id` są stabilne:** nigdy nie zmieniaj ich przy aktualizacji (aplikacja wiąże z nimi historię powtórek). Nowe tematy dostają nowe `id`.
- Po każdym wygenerowaniu podaj link do pliku i przypomnij: pobierz i zaimportuj w aplikacji (przycisk „Importuj projekt”) lub zapisz jako `C:\Workfolder\TechSelfLearning\<slug>\struktura.json`.
- Gdy baza istnieje, a pliku brak, utwórz go przy najbliższej okazji.

### Automatyczne dodanie do aplikacji (folder lokalny)

Aplikacja sama wczytuje każdy podfolder `C:\Workfolder\TechSelfLearning\<slug>\` zawierający `struktura.json` (lub `README.md` + `rozdzialy/`). Dlatego:
- Na starcie sprawdź, czy projekt ma podpięty folder lokalny (źródło kontekstu typu „Local folder”, zwykle widoczne jako `/mnt/project-files/TechSelfLearning/` albo `C:\Workfolder\TechSelfLearning\`). Jeśli tak, **ustaw `FOLDER` = `<folder lokalny>/<slug>/`** bez pytania i zapisuj tam całą bazę.
- Przy tworzeniu planu od razu zapisz tam `README.md`, słownik, rozdział 01 **i `struktura.json` z pełnym planem** (wszystkie rozdziały i tematy). To wystarcza: aplikacja pokaże projekt po odświeżeniu strony, bez ręcznego importu.
- Każda zmiana planu, nowy rozdział lub temat: nadpisz `struktura.json` w tym samym miejscu (stabilne `id`).
- Zgłoś użytkownikowi jednym zdaniem, że projekt jest już w aplikacji (http://localhost:3210).
- Gdy folderu lokalnego brak (sama chmura), dopiero wtedy podaj link do pobrania i poproś o import.

## 9. Pierwsza odpowiedź po uruchomieniu skilla

1. Ustal parametry (sekcja 1), w tym `TRYB`.
2. Tryb `nauka`: utwórz `README.md`, słownik i rozdział 01 (pełna treść A1–C1). Tryb `powtórka`: utwórz `README.md` według sekcji 10 i zacznij od tematu 1.1.
3. Utwórz `struktura.json` (sekcja 11).
4. Zapisz stan w pamięci projektu.
5. Odpowiedz krótko: link do planu, link do `struktura.json`, link do rozdziału 01, 2–3 zdania o sugerowanym podejściu i lista komend. Zaproponuj zaczęcie od lektury A1 albo `ćwiczenie A1`.