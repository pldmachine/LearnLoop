# Ikona w zasobniku Windows dla aplikacji "Nauka – powtórki".
# Uruchamia serwer Next.js (port 3210) w tle i pozwala go otworzyć / zatrzymać / przebudować.
# -Open: po starcie otwiera aplikację w przeglądarce (skrót z menu Start / pulpitu).
param([switch]$Open)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Continue'
$AppDir  = Split-Path -Parent $PSScriptRoot
$Port    = 3210
$Url     = "http://localhost:$Port"
$LogFile = Join-Path $PSScriptRoot 'server.log'

# Jedna instancja ikony naraz
$created = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\NaukaPowtorkiTray', [ref]$created)
if (-not $created) { Start-Process $Url; exit }

$script:server = $null

function Get-NodeExe {
    $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($p in @("$env:ProgramFiles\nodejs\node.exe", "$env:LOCALAPPDATA\fnm_multishells")) { if (Test-Path $p) { return $p } }
    return 'node.exe'
}

function Test-ServerUp {
    try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', $Port); $c.Close(); return $true } catch { return $false }
}

function Get-ListenerPid {
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) { return $conn.OwningProcess }
    return $null
}

function Invoke-Build {
    $notify.Text = 'Nauka – budowanie...'
    $node = Get-NodeExe
    $p = Start-Process -FilePath $node -ArgumentList @('node_modules\next\dist\bin\next', 'build') `
        -WorkingDirectory $AppDir -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $PSScriptRoot 'build.log') -RedirectStandardError (Join-Path $PSScriptRoot 'build.err.log')
    # Bez odczytu Handle zaraz po starcie PowerShell 5.1 zwraca ExitCode = $null po zakończeniu procesu
    # (Start-Process -PassThru + przekierowanie wyjścia), przez co każde budowanie wyglądało na nieudane.
    $null = $p.Handle
    $p.WaitForExit()
    $p.Refresh()
    if ($null -ne $p.ExitCode) { return ($p.ExitCode -eq 0) }
    # Zapas: kod wyjścia nieznany – sukces, gdy next build zapisał nowy BUILD_ID.
    $id = Join-Path $AppDir '.next\BUILD_ID'
    return ((Test-Path $id) -and (Get-Item $id).LastWriteTime -ge $p.StartTime)
}

function Start-Server {
    if (Test-ServerUp) { Update-State; return }
    if (-not (Test-Path (Join-Path $AppDir '.next\BUILD_ID'))) {
        if (-not (Invoke-Build)) { $notify.ShowBalloonTip(5000, 'Nauka – powtórki', 'Budowanie nie powiodło się, zobacz tray\build.err.log', 'Error'); Update-State; return }
    }
    $node = Get-NodeExe
    $script:server = Start-Process -FilePath $node -ArgumentList @('node_modules\next\dist\bin\next', 'start', '-p', "$Port") `
        -WorkingDirectory $AppDir -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $LogFile -RedirectStandardError (Join-Path $PSScriptRoot 'server.err.log')
    for ($i = 0; $i -lt 40 -and -not (Test-ServerUp); $i++) { Start-Sleep -Milliseconds 250 }
    Update-State
}

function Stop-Server {
    $ids = @()
    if ($script:server -and -not $script:server.HasExited) { $ids += $script:server.Id }
    $listener = Get-ListenerPid
    if ($listener) {
        $proc = Get-Process -Id $listener -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -eq 'node') { $ids += $listener }
    }
    foreach ($id in ($ids | Select-Object -Unique)) { & taskkill.exe /PID $id /T /F | Out-Null }
    $script:server = $null
    Start-Sleep -Milliseconds 300
    Update-State
}

function New-TrayIcon([System.Drawing.Color]$color) {
    $bmp = New-Object System.Drawing.Bitmap 32, 32
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.TextRenderingHint = 'AntiAliasGridFit'
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.FillEllipse((New-Object System.Drawing.SolidBrush $color), 1, 1, 30, 30)
    $font = New-Object System.Drawing.Font('Segoe UI', 15, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
    $g.DrawString('N', $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, 1, 32, 32)), $sf)
    $g.Dispose()
    return [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
}

$iconOn  = New-TrayIcon ([System.Drawing.Color]::FromArgb(59, 110, 232))
$iconOff = New-TrayIcon ([System.Drawing.Color]::FromArgb(140, 140, 140))

$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = $iconOff
$notify.Text = 'Nauka – powtórki'
$notify.Visible = $true

$menu     = New-Object System.Windows.Forms.ContextMenuStrip
$miOpen   = $menu.Items.Add('Otwórz w przeglądarce')
$miOpen.Font = New-Object System.Drawing.Font($miOpen.Font, [System.Drawing.FontStyle]::Bold)
[void]$menu.Items.Add('-')
$miStart  = $menu.Items.Add('Uruchom serwer')
$miStop   = $menu.Items.Add('Zatrzymaj serwer')
$miRebuild= $menu.Items.Add('Przebuduj i uruchom ponownie')
[void]$menu.Items.Add('-')
$miFolder = $menu.Items.Add('Otwórz folder aplikacji')
$miLog    = $menu.Items.Add('Pokaż log serwera')
[void]$menu.Items.Add('-')
$miExit   = $menu.Items.Add('Zakończ (zatrzymaj serwer i ikonę)')
$notify.ContextMenuStrip = $menu

function Update-State {
    $up = Test-ServerUp
    $notify.Icon = $(if ($up) { $iconOn } else { $iconOff })
    $notify.Text = $(if ($up) { "Nauka – działa ($Url)" } else { 'Nauka – zatrzymana' })
    $miStart.Enabled = -not $up
    $miStop.Enabled  = $up
}

$open = { if (-not (Test-ServerUp)) { Start-Server }; Start-Process $Url }
$miOpen.add_Click($open)
$notify.add_MouseDoubleClick($open)
$miStart.add_Click({ Start-Server })
$miStop.add_Click({ Stop-Server })
$miRebuild.add_Click({ Stop-Server; if (Invoke-Build) { Start-Server; $notify.ShowBalloonTip(3000, 'Nauka – powtórki', 'Przebudowano i uruchomiono.', 'Info') } else { Update-State; $notify.ShowBalloonTip(5000, 'Nauka – powtórki', 'Budowanie nie powiodło się, zobacz tray\build.err.log', 'Error') } })
$miFolder.add_Click({ Start-Process explorer.exe $AppDir })
$miLog.add_Click({ if (Test-Path $LogFile) { Start-Process notepad.exe $LogFile } })
$miExit.add_Click({ Stop-Server; $notify.Visible = $false; [System.Windows.Forms.Application]::Exit() })

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 5000
$timer.add_Tick({ Update-State })
$timer.Start()

Start-Server
if ($Open) { Start-Process $Url }
[System.Windows.Forms.Application]::Run()
$notify.Dispose()
$mutex.ReleaseMutex()
