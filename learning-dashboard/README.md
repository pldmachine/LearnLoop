# Nauka – powtórki

Lokalna aplikacja (Next.js 16 + React 19) z listą projektów nauki ze skilla **nauka-technologii**, ich rozdziałami i tematami oraz licznikiem powtórek przy każdym temacie.

- Adres: http://localhost:3210
- Baza: `data/reviews.jsonl` (lowdb 8, wbudowana baza NoSQL w pliku JSONL):
  - `iterations`: `"<slug projektu>/<id tematu>"` → lista iteracji nauki `{ id, date, seconds }`,
  - `activeTopic`: temat, do którego Pomodoro publikuje czas (jeden na całą aplikację).
- Przy temacie: liczba iteracji (`+` dodaje iterację „teraz” z czasem 0, `−` usuwa ostatnią), czas łączny, średni czas na iterację, ostatnia iteracja i termin następnej.
- Kliknięcie nazwy tematu albo ▸ rozwija podtabelę iteracji: dodawanie, edycja (data + czas) i usuwanie pojedynczych iteracji. Czas wpisujesz jako minuty (`25`), `mm:ss` albo `g:mm:ss`.
- **Harmonogram (spaced repetition):** termin następnej iteracji = ostatnia + odstęp zależny od liczby iteracji (`intervalsDays` w `config/projects.json`, domyślnie 1, 3, 7, 14, 30, 90 dni). Strona główna: sekcja „Na dziś wg harmonogramu”.

## Pomodoro → czas nauki

1. W aplikacji zaznacz kółko 🍅 przy temacie (jeden temat naraz, w dowolnym projekcie). Wybrany temat widać w nagłówku strony i w okienku Pomodoro.
2. Ucz się z Pomodoro. Okienko pokazuje odliczanie, „minęło X z 25:00” i – gdy uzbierało się kilka pomodoro – „do publikacji”.
3. Kliknij ⬆ (Publikuj) w Pomodoro: czas pracy od ostatniej publikacji zapisuje się jako nowa iteracja tematu, a timer się zeruje. Gdy nie wybrano tematu albo aplikacja nie działa, Pomodoro pokazuje komunikat i nie zeruje timera.

API: `GET/PUT /api/active`, `POST /api/active/publish { seconds }`, `GET/POST/PATCH/DELETE /api/iterations`. Adres aplikacji dla Pomodoro: `naukaUrl` w `pomodoro\settings.json`.

## Tryb nauki i generowanie treści

- „Ucz się →” przy temacie otwiera tryb nauki (`/p/<projekt>/t/<id tematu>`): po lewej zwijany panel ☰ z rozdziałami i tematami (● treść w `tematy/`, ◐ sekcja w pliku rozdziału), u góry ← powrót do listy.
- Treść tematu: `<projekt>\tematy\<id>.md`, a jeśli go nie ma – sekcja tematu z `rozdzialy\` / `czesci\` (nagłówek `## <numer> …`). Markdown renderuje TanStack Markdown + highlight.js.
- **Generuj** uruchamia w tle `claude -p` (Claude Code CLI, Twoje konto) w folderze projektu. Dostaje: skill `nauka-temat` (`%USERPROFILE%\.claude\skills\nauka-temat\SKILL.md`, edycja w ⚙ Ustawienia aplikacji), intencję projektu (`<projekt>\intencja.md`, edycja w „⚙ Ustawienia nauki” projektu), plan wszystkich tematów i uwagi do tej wersji. Uprawnienia: odczyt projektu, zapis tylko w `tematy\`, wyszukiwanie w sieci, bez poleceń systemowych. Jedno generowanie naraz, limit 20 min, można przerwać.
- Pasek nad treścią: **Wersja** (historia wygenerowanych wersji z datą, długością i uwagami; starszą można przeczytać i „Ustawić jako aktualną”), **Długość** (Krótki = prosto i podstawy, Średni = praktyka, Długi = dokładnie i zaawansowanie), przycisk 🗑 (usuwa wybraną wersję; gdy to aktualna, jej miejsce zajmuje poprzednia) i „Generuj”. Otwarcie tematu ustawia go jako aktywny dla Pomodoro (nagłówek i zasobnik). Historia wersji: `<projekt>\tematy\historia\<id>\<data>_<długość>.md` + wpis w bazie (`versions`).
- **Pytania do agenta**: w trybie nauki przycisk „💬 Zadaj pytanie” (prawy dolny róg) otwiera formularz. Claude Code (`claude -p`, tylko odczyt + sieć) dostaje treść tematu, intencję, ostatnie pytania i pytanie; odpowiedź pojawia się na liście pytań w prawej kolumnie (klik rozwija, 🗑 usuwa). Zapis w bazie (`questions`), `lib/ask.js`, `/api/questions`.
- **🎬 Generuj film**: pod paskiem tematu. Najpierw **scenariusz** – Claude Code (`claude -p`, tylko odczyt) przerabia temat na scenariusz dydaktyczny: `# tytuł` + `## Scena N` z celem, narracją lektora (bez kodu i symboli – kod tylko na slajdzie; aplikacja ostrzega, gdy narracja zawiera kod), treścią slajdu i wizualizacją. Scenariusz można edytować. Potem jeden z dwóch silników:
  - **Lokalnie · za darmo** (domyślny, `lib/localVideo.js`): film składany zdanie po zdaniu. Każde zdanie narracji to osobne nagranie lektora Edge TTS (`msedge-tts`, pl-PL Marek / Zofia, odsłuch ▶; nagrania zapamiętywane w `%TEMP%\learnloop-tts`) i osobny zrzut slajdu (Edge/Chrome przez `playwright-core`, 1920×1080, Segoe UI / Cascadia Code), z płynnymi przejściami (ffmpeg `xfade`, `ffmpeg-static`). Znaczniki w narracji sterują slajdem i nie są czytane: `[[3-5]]` podświetla linie kodu, `[[0]]` wyłącza podświetlenie, `[[+]]` pokazuje kolejny węzeł diagramu albo punkt listy, `[[>]]` przechodzi do następnej wersji kodu (kolejny blok kodu). Diagramy: blok ```mermaid (flowchart) w „Na ekranie”, rysowany przez `mermaid`. Fragmenty w języku obcym oznaczone w narracji `[en]…[/en]` (dowolny kod języka: `[en-GB]`, `[de]`, `[es]`…) czyta natywny głos Edge TTS tego języka (płeć jak u lektora). Slajd ma nagłówek jak pasek strony (temat i tytuł, oddzielone linią), bez napisów i numeru slajdu; napisy powstają tylko jako osobny plik `.srt`. Film 4 min powstaje w ok. 3–6 min.
  - **X Pilot · płatny** (`lib/video.js`): scenariusz → plan scen (`require_outline_confirmation`, kilkanaście kredytów) → „Zatwierdź” → film (ok. 170–200 kredytów za 2–3 min) → „Zapisz jako MP4” (bez dodatkowych kredytów). Lektor: natywne głosy pl-PL (v2) albo polskie głosy społeczności; brand kit „LearnLoop – nauka” prosi o fonty z polskimi znakami. Uwaga: X Pilot potrafi zwrócić błąd `upstream_rejected` mimo przyjęcia zatwierdzenia – aplikacja wtedy czeka, nie ponawia. Klucz: `XPILOT_API_KEY` w `learning-dashboard\.env.local` (poza gitem) albo w zmiennej środowiskowej.
  Wynik: `<projekt>ilmy\<id tematu>.mp4` (poza gitem), odtwarzany w aplikacji. Stan w bazie (`videos`), `/api/video`, `/api/video/file`, `/api/video/voice`.
- **Stoper w nagłówku** (zamiast Pomodoro): ⏱ liczy czas nad tematem, ▶/⏸, ↺ zeruje bez zapisu, ⬆ zapisuje czas jako iterację bieżącego tematu i zeruje. Stan w przeglądarce (localStorage `nauka:timer`).
- Konfiguracja w `config\projects.json` → `generator`: `claudePath`, `model`, `allowWeb`.

## Skąd biorą się projekty

0. **✨ Nowy projekt z AI** (strona główna → `/nowy`) – formularz: technologia, nazwa folderu (id projektu) i ustawienia nauki (tryb, cel, tło, poziom, styl, długość, uwagi; tło i styl podpowiadane z istniejących projektów). Aplikacja uruchamia w tle `claude -p` ze skillem **nauka-technologii** (szuka `SKILL.md` w `%USERPROFILE%\.claude\skills` i `plugins`, zapas: [config/nauka-technologii.SKILL.md](config/nauka-technologii.SKILL.md)). Claude pracuje w ukrytym folderze `<scanRoot>\.nowy-<slug>` (zapis tylko tam, odczyt innych projektów dla konwencji, sieć, bez poleceń systemowych) i tworzy: tryb nauki – `README.md`, słownik, `rozdzialy/01-*.md` i `struktura.json`; tryb powtórki (tryb „rekrutacja” albo „przypominam sobie”) – `README.md` i `struktura.json`. `intencja.md` zapisuje aplikacja z formularza. Panel pokazuje etapy (pliki, które już powstały), pasek, czas i ostatnie kroki Claude; po sprawdzeniu `struktura.json` folder dostaje nazwę `<scanRoot>\<slug>` i projekt jest od razu na liście. Jedno tworzenie naraz, limit 30 min, „Przerwij” i „Odrzuć” (usuwa folder roboczy). `lib/newProject.js`, `/api/new-project`.
1. **`struktura.json` (zalecane)** – plik generowany przez skill w bazie wiedzy. Import: przycisk „Importuj projekt” na stronie głównej. Plik trafia do `C:\Workfolder\TechSelfLearning\<slug>\struktura.json`. Ponowny import tego samego `slug` aktualizuje strukturę, a historia powtórek zostaje (przypięta do stabilnego `id` tematu). Można też po prostu skopiować plik do tego folderu.
2. **Pliki MD** (zapas) – folder z `README.md` (plan w tabelach) i `rozdzialy/NN-*.md`; tematy to nagłówki `## ` (bez spisu treści, ćwiczeń i testu).

Skanowane są podfoldery z `scanRoots` w [config/projects.json](config/projects.json); projekt spoza nich dopisz w `projects` (`id`, `name`, `path`).

Format `struktura.json`:

```json
{"format":"nauka-technologii/v1","slug":"nodejs","tech":"Node.js","tryb":"nauka","updated":"2026-12-01",
 "chapters":[{"id":"01","title":"Środowisko","topics":[{"id":"01-a1","title":"Instalacja i REPL","level":"A1"}]}]}
```

Opcjonalnie: `progress` (liczba %), w rozdziale `part`, `status`, `level`, `percent`; w temacie `planned: true`. W trybie `powtórka` rozdziały to części, a `level` jest opcjonalny.

## Ikona w zasobniku i autostart

**Skróty:** `C:\Workfolder\TechSelfLearning\install-shortcuts.ps1` tworzy skróty „Nauka - iteracje” i „Pomodoro” w menu Start (folder „Nauka”), na pulpicie i w Autostarcie. „Nauka - iteracje” uruchamia serwer, jeśli nie działa, i otwiera aplikację w przeglądarce (`tray\open-nauka.vbs`).


- `tray\start-tray.vbs` – uruchamia ikonę (bez okna konsoli); ikona startuje serwer.
- Menu ikony: otwórz w przeglądarce (też dwuklik), uruchom / zatrzymaj serwer, przebuduj (po zmianach w kodzie), folder, log, zakończ.
- `tray\install-autostart.ps1` / `tray\uninstall-autostart.ps1` – skrót w folderze Autostart.
- Niebieska ikona = serwer działa, szara = zatrzymany.

## Rozwój

```powershell
npm install
npm run dev      # http://localhost:3210 z hot reload (zatrzymaj najpierw serwer z ikony)
npm run build    # potem „Przebuduj” w menu ikony
```
