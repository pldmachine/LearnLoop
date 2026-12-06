# LearnLoop

Lokalny zestaw do nauki technologii na Windows:

- **learning-dashboard/** – aplikacja Next.js (http://localhost:3210): projekty nauki, rozdziały i tematy, iteracje z harmonogramem powtórek, tryb nauki z generowaniem treści i pytaniami do agenta (Claude Code CLI), ikona w zasobniku. Szczegóły w `learning-dashboard/README.md`.
- **pomodoro/** – timer Pomodoro w zasobniku (PowerShell + WinForms), publikuje czas nauki do aplikacji. Ustawienia: skopiuj `settings.example.json` do `settings.json` (bez niego działają wartości domyślne).
- **install-shortcuts.ps1** – skróty w menu Start, na pulpicie i w Autostarcie dla obu aplikacji.

## Gdzie leżą dane nauki

- **Projekty** = foldery w katalogu głównym (np. `ReactStack/`, `dotnet/`), wykrywane przez `scanRoots` w `learning-dashboard/config/projects.json`.
- W projekcie: `README.md` (plan i postęp), `rozdzialy/` lub `czesci/` (rozdziały z listą tematów), `struktura.json` (import), `intencja.md` (cel nauki dla generatora).
- **Tematy**: `<projekt>/tematy/<id>.md` (aktualna treść) i `<projekt>/tematy/historia/<id>/` (poprzednie wersje).
- **Postępy**: `learning-dashboard/data/reviews.jsonl` (lowdb): iteracje i czasy nauki, aktywny temat, historia wersji, pytania do agenta z odpowiedziami.

## Start

```powershell
cd learning-dashboard
npm install
npm run build
npm start
```
