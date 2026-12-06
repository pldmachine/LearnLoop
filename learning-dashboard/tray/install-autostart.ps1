# Dodaje skrót do folderu Autostart, żeby ikona (i serwer) startowały po zalogowaniu.
$startup = [Environment]::GetFolderPath('Startup')
$lnkPath = Join-Path $startup 'Nauka - powtorki.lnk'
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($lnkPath)
$lnk.TargetPath = "$env:WINDIR\System32\wscript.exe"
$lnk.Arguments = '"' + (Join-Path $PSScriptRoot 'start-tray.vbs') + '"'
$lnk.WorkingDirectory = $PSScriptRoot
$lnk.Description = 'Nauka – powtórki (ikona w zasobniku)'
$lnk.Save()
Write-Host "Autostart dodany: $lnkPath"
