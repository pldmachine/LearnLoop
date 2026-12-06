# Dodaje skrót "Pomodoro" do folderu Autostart (start po zalogowaniu do Windows).
$startup = [Environment]::GetFolderPath('Startup')
$lnkPath = Join-Path $startup 'Pomodoro.lnk'
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($lnkPath)
$lnk.TargetPath = "$env:WINDIR\System32\wscript.exe"
$lnk.Arguments = '"' + (Join-Path $PSScriptRoot 'start-pomodoro.vbs') + '"'
$lnk.WorkingDirectory = $PSScriptRoot
$lnk.Description = 'Pomodoro (ikona w zasobniku)'
$lnk.Save()
Write-Host "Autostart dodany: $lnkPath"
