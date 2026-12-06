# Tworzy skróty do aplikacji Nauka i Pomodoro:
#  - menu Start → folder "Nauka" (oba skróty; prawy klik → Przypnij do paska zadań / do menu Start),
#  - pulpit,
#  - Autostart (start po zalogowaniu do Windows).
# Można uruchamiać wielokrotnie – skróty są nadpisywane.
Add-Type -AssemblyName System.Drawing
$root = $PSScriptRoot
$nauka = Join-Path $root 'learning-dashboard\tray'
$pomo  = Join-Path $root 'pomodoro'

function New-AppIcon([string]$path, [System.Drawing.Color]$color, [string]$letter) {
    $bmp = New-Object System.Drawing.Bitmap 64, 64
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.FillEllipse((New-Object System.Drawing.SolidBrush $color), 2, 2, 60, 60)
    $font = New-Object System.Drawing.Font('Segoe UI', 32, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = New-Object System.Drawing.StringFormat; $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
    $g.DrawString($letter, $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, 2, 64, 64)), $sf)
    $g.Dispose()
    # Zapis jako .ico z PNG w środku (obsługiwane przez Windows Vista+)
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $png = $ms.ToArray()
    $fs = [System.IO.File]::Create($path)
    $bw = New-Object System.IO.BinaryWriter($fs)
    $bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]1)          # nagłówek ICO, 1 obraz
    $bw.Write([byte]64); $bw.Write([byte]64); $bw.Write([byte]0); $bw.Write([byte]0)
    $bw.Write([uint16]1); $bw.Write([uint16]32); $bw.Write([uint32]$png.Length); $bw.Write([uint32]22)
    $bw.Write($png); $bw.Close()
}

$naukaIco = Join-Path $nauka 'nauka.ico'
$pomoIco  = Join-Path $pomo 'pomodoro.ico'
New-AppIcon $naukaIco ([System.Drawing.Color]::FromArgb(59, 110, 232)) 'N'
New-AppIcon $pomoIco  ([System.Drawing.Color]::FromArgb(229, 80, 57)) 'P'

$sh = New-Object -ComObject WScript.Shell
function New-Shortcut([string]$lnkPath, [string]$vbs, [string]$icon, [string]$desc) {
    $lnk = $sh.CreateShortcut($lnkPath)
    $lnk.TargetPath = "$env:WINDIR\System32\wscript.exe"
    $lnk.Arguments = '"' + $vbs + '"'
    $lnk.WorkingDirectory = Split-Path $vbs
    $lnk.IconLocation = "$icon,0"
    $lnk.Description = $desc
    $lnk.Save()
    Write-Host "  $lnkPath"
}

$startMenu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Nauka'
New-Item -ItemType Directory -Force $startMenu | Out-Null
$desktop = [Environment]::GetFolderPath('Desktop')
$startup = [Environment]::GetFolderPath('Startup')

$naukaOpen = Join-Path $nauka 'open-nauka.vbs'
$naukaTray = Join-Path $nauka 'start-tray.vbs'
$pomoVbs   = Join-Path $pomo 'start-pomodoro.vbs'

Write-Host 'Menu Start:'
New-Shortcut (Join-Path $startMenu 'Nauka - iteracje.lnk') $naukaOpen $naukaIco 'Nauka: uruchamia serwer (jeśli trzeba) i otwiera aplikację w przeglądarce'
New-Shortcut (Join-Path $startMenu 'Pomodoro.lnk') $pomoVbs $pomoIco 'Pomodoro: uruchamia timer albo pokazuje jego okienko'
Write-Host 'Pulpit:'
New-Shortcut (Join-Path $desktop 'Nauka - iteracje.lnk') $naukaOpen $naukaIco 'Nauka: otwiera aplikację w przeglądarce'
New-Shortcut (Join-Path $desktop 'Pomodoro.lnk') $pomoVbs $pomoIco 'Pomodoro'
Write-Host 'Autostart:'
New-Shortcut (Join-Path $startup 'Nauka - powtorki.lnk') $naukaTray $naukaIco 'Nauka (ikona w zasobniku + serwer)'
New-Shortcut (Join-Path $startup 'Pomodoro.lnk') $pomoVbs $pomoIco 'Pomodoro (ikona w zasobniku)'
