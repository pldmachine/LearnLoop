# Usuwa skrót Pomodoro z folderu Autostart.
$lnkPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'Pomodoro.lnk'
if (Test-Path $lnkPath) { Remove-Item $lnkPath; Write-Host "Usunięto: $lnkPath" } else { Write-Host 'Autostart nie był ustawiony.' }
