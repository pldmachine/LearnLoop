# Tworzy skrót "Pomodoro" w menu Start (można go przypiąć do paska zadań).
$lnkPath = Join-Path ([Environment]::GetFolderPath('Programs')) 'Pomodoro.lnk'
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($lnkPath)
$lnk.TargetPath = "$env:WINDIR\System32\wscript.exe"
$lnk.Arguments = '"' + (Join-Path $PSScriptRoot 'start-pomodoro.vbs') + '"'
$lnk.WorkingDirectory = $PSScriptRoot
$lnk.IconLocation = "$env:WINDIR\System32\imageres.dll,96"
$lnk.Description = 'Pomodoro'
$lnk.Save()
Write-Host "Skrót w menu Start: $lnkPath"
