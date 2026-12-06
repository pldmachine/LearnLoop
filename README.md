# LearnLoop

Lokalny zestaw do nauki technologii na Windows:

- **learning-dashboard/** – aplikacja Next.js (http://localhost:3210): projekty nauki, rozdziały i tematy, iteracje z harmonogramem powtórek, tryb nauki z generowaniem treści i pytaniami do agenta (Claude Code CLI), ikona w zasobniku. Szczegóły w `learning-dashboard/README.md`.
- **pomodoro/** – timer Pomodoro w zasobniku (PowerShell + WinForms), publikuje czas nauki do aplikacji. Ustawienia: skopiuj `settings.example.json` do `settings.json` (bez niego działają wartości domyślne).
- **install-shortcuts.ps1** – skróty w menu Start, na pulpicie i w Autostarcie dla obu aplikacji.

Bazy wiedzy (foldery per technologia) i dane (`learning-dashboard/data/`) zostają lokalnie i nie trafiają do repozytorium.

## Start

```powershell
cd learning-dashboard
npm install
npm run build
npm start
```
