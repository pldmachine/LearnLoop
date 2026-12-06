# Pomodoro – ikona w zasobniku Windows + małe okienko "zawsze na wierzchu".
# Uruchamiaj przez start-pomodoro.vbs (bez okna konsoli).
param([string]$SettingsPath = (Join-Path $PSScriptRoot 'settings.json'))

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class PomoNative {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool ReleaseCapture();
    [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);
}
'@
[void][PomoNative]::SetProcessDPIAware()
[System.Windows.Forms.Application]::EnableVisualStyles()

$ErrorActionPreference = 'Continue'

# Jedna instancja naraz
$created = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\PomodoroTrayApp', [ref]$created)
# Drugie uruchomienie (np. ze skrótu w menu Start) tylko pokazuje okienko działającej instancji.
$showEvent = New-Object System.Threading.EventWaitHandle($false, [System.Threading.EventResetMode]::AutoReset, 'Global\PomodoroTrayAppShow')
if (-not $created) { [void]$showEvent.Set(); exit }

# ---------- Ustawienia ----------
$defaults = [ordered]@{
    workMinutes        = 25
    shortBreakMinutes  = 5
    longBreakMinutes   = 15
    longBreakEvery     = 4
    autoStartNext      = $false
    sound              = $true
    soundFile          = "$env:WINDIR\Media\Alarm01.wav"
    x                  = $null
    y                  = $null
    statsDate          = ''
    statsCount         = 0
    naukaUrl           = 'http://localhost:3210'
}
$script:cfg = [ordered]@{}
foreach ($k in $defaults.Keys) { $script:cfg[$k] = $defaults[$k] }
if (Test-Path $SettingsPath) {
    try {
        $loaded = Get-Content $SettingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
        foreach ($p in $loaded.PSObject.Properties) { if ($script:cfg.Contains($p.Name)) { $script:cfg[$p.Name] = $p.Value } }
    } catch { }
}
function Save-Settings {
    try { ($script:cfg | ConvertTo-Json) | Set-Content -Path $SettingsPath -Encoding UTF8 } catch { }
}
$today = (Get-Date).ToString('yyyy-MM-dd')
if ($script:cfg.statsDate -ne $today) { $script:cfg.statsDate = $today; $script:cfg.statsCount = 0 }

# ---------- Stan timera ----------
$Phases = @{
    work  = @{ Name = 'Praca';         Color = [System.Drawing.Color]::FromArgb(229, 80, 57) }
    short = @{ Name = 'Krótka przerwa'; Color = [System.Drawing.Color]::FromArgb(67, 160, 71) }
    long  = @{ Name = 'Długa przerwa';  Color = [System.Drawing.Color]::FromArgb(66, 133, 244) }
}
$IdleColor = [System.Drawing.Color]::FromArgb(130, 130, 140)

function Get-PhaseDuration([string]$ph) {
    $m = switch ($ph) { 'work' { $script:cfg.workMinutes } 'short' { $script:cfg.shortBreakMinutes } 'long' { $script:cfg.longBreakMinutes } }
    return [TimeSpan]::FromMinutes([double]$m)
}

$script:phase     = 'work'
$script:workIndex = 1
$script:running   = $false
$script:remaining = Get-PhaseDuration 'work'
$script:endTime   = [DateTime]::Now
$script:workAccum = 0.0   # sekundy pracy z zakończonych/pominiętych odcinków od ostatniej publikacji

function Get-Remaining {
    if ($script:running) { $r = $script:endTime - [DateTime]::Now; if ($r -lt [TimeSpan]::Zero) { return [TimeSpan]::Zero }; return $r }
    return $script:remaining
}

# Czas pracy, który upłynął od ostatniej publikacji (zakończone odcinki + bieżący odcinek pracy)
function Get-SegmentElapsed {
    if ($script:phase -ne 'work') { return 0.0 }
    return [Math]::Max(0.0, (Get-PhaseDuration 'work').TotalSeconds - (Get-Remaining).TotalSeconds)
}
function Get-WorkElapsed { return $script:workAccum + (Get-SegmentElapsed) }
function Format-Secs([double]$sec) {
    $t = [int][Math]::Floor($sec)
    $h = [Math]::Floor($t / 3600); $m = [Math]::Floor(($t % 3600) / 60); $s2 = $t % 60
    if ($h -gt 0) { return '{0}:{1:00}:{2:00}' -f $h, $m, $s2 }
    return '{0:00}:{1:00}' -f $m, $s2
}

# ---------- Połączenie z aplikacją Nauka ----------
function Invoke-Nauka([string]$method, [string]$path, $body) {
    # Zwraca @{ ok; data; error }. Nie rzuca wyjątków.
    try {
        $req = [System.Net.HttpWebRequest]::Create(($script:cfg.naukaUrl.TrimEnd('/')) + $path)
        $req.Method = $method
        $req.Timeout = 3000
        $req.ReadWriteTimeout = 3000
        $req.Proxy = $null
        if ($null -ne $body) {
            $bytes = [System.Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress))
            $req.ContentType = 'application/json; charset=utf-8'
            $req.ContentLength = $bytes.Length
            $st = $req.GetRequestStream(); $st.Write($bytes, 0, $bytes.Length); $st.Close()
        }
        $resp = $req.GetResponse()
    } catch [System.Net.WebException] {
        $resp = $_.Exception.Response
        if (-not $resp) { return @{ ok = $false; offline = $true; error = 'Aplikacja Nauka nie działa (' + $script:cfg.naukaUrl + ').' } }
    } catch {
        return @{ ok = $false; offline = $true; error = 'Aplikacja Nauka nie działa (' + $script:cfg.naukaUrl + ').' }
    }
    try {
        $reader = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $text = $reader.ReadToEnd(); $reader.Close()
        $code = [int]$resp.StatusCode; $resp.Close()
        $data = if ($text) { $text | ConvertFrom-Json } else { $null }
        if ($code -ge 200 -and $code -lt 300) { return @{ ok = $true; data = $data } }
        $msg = if ($data -and $data.error) { [string]$data.error } else { "Błąd HTTP $code" }
        return @{ ok = $false; error = $msg; data = $data }
    } catch {
        return @{ ok = $false; error = 'Niepoprawna odpowiedź aplikacji Nauka.' }
    }
}

# ---------- Okienko ----------
$primary = [System.Windows.Forms.Screen]::PrimaryScreen
$gfx = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
$S = $gfx.DpiX / 96.0
$gfx.Dispose()
function Get-Px([double]$v) { return [int][Math]::Round($v * $S) }

$bg   = [System.Drawing.Color]::FromArgb(32, 33, 40)
$bg2  = [System.Drawing.Color]::FromArgb(48, 50, 60)
$fg   = [System.Drawing.Color]::FromArgb(236, 236, 240)
$fgDim= [System.Drawing.Color]::FromArgb(160, 162, 175)

$form = New-Object System.Windows.Forms.Form
$form.FormBorderStyle = 'None'
$form.TopMost = $true
$form.ShowInTaskbar = $false
$form.StartPosition = 'Manual'
$form.BackColor = $bg
$form.AutoScaleMode = 'None'
$form.ClientSize = New-Object System.Drawing.Size((Get-Px 220), (Get-Px 140))
$form.Text = 'Pomodoro'

# Zaokrąglone rogi
$r = Get-Px 12; $w = $form.ClientSize.Width; $h = $form.ClientSize.Height
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc(0, 0, $r * 2, $r * 2, 180, 90)
$path.AddArc($w - $r * 2, 0, $r * 2, $r * 2, 270, 90)
$path.AddArc($w - $r * 2, $h - $r * 2, $r * 2, $r * 2, 0, 90)
$path.AddArc(0, $h - $r * 2, $r * 2, $r * 2, 90, 90)
$path.CloseFigure()
$form.Region = New-Object System.Drawing.Region($path)

function New-Label($text, $x, $y, $wd, $ht, $font, $color, $align) {
    $l = New-Object System.Windows.Forms.Label
    $l.Text = $text; $l.Font = $font; $l.ForeColor = $color; $l.BackColor = [System.Drawing.Color]::Transparent
    $l.Location = New-Object System.Drawing.Point((Get-Px $x), (Get-Px $y)); $l.Size = New-Object System.Drawing.Size((Get-Px $wd), (Get-Px $ht))
    $l.TextAlign = $align
    $form.Controls.Add($l)
    return $l
}
$lblPhase = New-Label 'Praca 1/4' 12 6 120 18 (New-Object System.Drawing.Font('Segoe UI', 9, [System.Drawing.FontStyle]::Bold)) $Phases.work.Color 'MiddleLeft'
$lblCount = New-Label '' 120 6 72 18 (New-Object System.Drawing.Font('Segoe UI', 8)) $fgDim 'MiddleRight'
$lblTime  = New-Label '25:00' 6 20 208 44 (New-Object System.Drawing.Font('Segoe UI Semibold', 26)) $fg 'MiddleCenter'
$lblElapsed = New-Label '' 6 64 208 16 (New-Object System.Drawing.Font('Segoe UI', 8)) $fgDim 'MiddleCenter'
$lblTopic = New-Label '' 10 81 200 16 (New-Object System.Drawing.Font('Segoe UI', 8)) $fgDim 'MiddleCenter'
$lblTopic.AutoEllipsis = $true

function New-FlatButton($text, $x, $y, $wd, $ht, $tip) {
    $b = New-Object System.Windows.Forms.Button
    $b.Text = $text
    $b.FlatStyle = 'Flat'; $b.FlatAppearance.BorderSize = 0
    $b.FlatAppearance.MouseOverBackColor = [System.Drawing.Color]::FromArgb(70, 72, 85)
    $b.FlatAppearance.MouseDownBackColor = [System.Drawing.Color]::FromArgb(90, 92, 108)
    $b.BackColor = $bg2; $b.ForeColor = $fg
    $b.Font = New-Object System.Drawing.Font('Segoe UI Symbol', 10)
    $b.Location = New-Object System.Drawing.Point((Get-Px $x), (Get-Px $y)); $b.Size = New-Object System.Drawing.Size((Get-Px $wd), (Get-Px $ht))
    $b.TabStop = $false; $b.Cursor = [System.Windows.Forms.Cursors]::Hand
    $tt.SetToolTip($b, $tip)
    $form.Controls.Add($b)
    return $b
}
$tt = New-Object System.Windows.Forms.ToolTip
$btnStart = New-FlatButton ([string][char]0x25B6) 29 102 36 26 'Start / pauza'
$btnReset = New-FlatButton ([string][char]0x21BA) 71 102 36 26 'Resetuj bieżący odcinek'
$btnSkip  = New-FlatButton ([string][char]0x23ED) 113 102 36 26 'Pomiń do następnej fazy'
$btnPub   = New-FlatButton ([string][char]0x2B06) 155 102 36 26 'Publikuj: zapisz czas nauki w wybranym temacie (aplikacja Nauka) i wyzeruj'
$btnPub.ForeColor = [System.Drawing.Color]::FromArgb(255, 170, 150)
$btnClose = New-FlatButton ([string][char]0x00D7) 194 4 22 20 'Schowaj do zasobnika'
$btnClose.BackColor = $bg; $btnClose.ForeColor = $fgDim; $btnClose.Font = New-Object System.Drawing.Font('Segoe UI', 10)

# Pasek postępu (rysowany na dole okna)
$form.add_Paint({
    param($sender, $e)
    $total = (Get-PhaseDuration $script:phase).TotalSeconds
    $frac = if ($total -gt 0) { 1 - ((Get-Remaining).TotalSeconds / $total) } else { 0 }
    $frac = [Math]::Max(0, [Math]::Min(1, $frac))
    $barH = Get-Px 4
    $y = $form.ClientSize.Height - $barH
    $e.Graphics.FillRectangle((New-Object System.Drawing.SolidBrush $bg2), 0, $y, $form.ClientSize.Width, $barH)
    $col = if ($script:running) { $Phases[$script:phase].Color } else { $IdleColor }
    $e.Graphics.FillRectangle((New-Object System.Drawing.SolidBrush $col), 0, $y, [int]($form.ClientSize.Width * $frac), $barH)
})

# ---------- Pozycja ----------
function Test-OnScreen([int]$x, [int]$y) {
    $rect = New-Object System.Drawing.Rectangle($x, $y, $form.Width, $form.Height)
    foreach ($scr in [System.Windows.Forms.Screen]::AllScreens) {
        $wa = $scr.WorkingArea
        $inter = [System.Drawing.Rectangle]::Intersect($wa, $rect)
        if ($inter.Width -ge (Get-Px 60) -and $inter.Height -ge (Get-Px 40)) { return $true }
    }
    return $false
}
function Set-CornerPosition {
    $wa = $primary.WorkingArea
    $form.Location = New-Object System.Drawing.Point(($wa.Right - $form.Width - (Get-Px 16)), ($wa.Bottom - $form.Height - (Get-Px 16)))
}
function Save-Position {
    $script:cfg.x = $form.Location.X; $script:cfg.y = $form.Location.Y
    Save-Settings
}
if ($null -ne $script:cfg.x -and $null -ne $script:cfg.y -and (Test-OnScreen ([int]$script:cfg.x) ([int]$script:cfg.y))) {
    $form.Location = New-Object System.Drawing.Point([int]$script:cfg.x, [int]$script:cfg.y)
} else { Set-CornerPosition }

# Przeciąganie za dowolne miejsce okna (poza przyciskami)
$dragHandler = {
    param($sender, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
        [void][PomoNative]::ReleaseCapture()
        [void][PomoNative]::SendMessage($form.Handle, 0xA1, 2, 0)   # WM_NCLBUTTONDOWN, HTCAPTION – wraca po puszczeniu myszy
        Save-Position
    }
}
foreach ($c in @($form, $lblPhase, $lblCount, $lblTime, $lblElapsed, $lblTopic)) { $c.add_MouseDown($dragHandler) }

# ---------- Ikona w zasobniku ----------
$script:iconCache = @{}
function Get-TrayIcon([string]$key, [System.Drawing.Color]$color, [double]$frac) {
    if ($script:iconCache.ContainsKey($key)) { return $script:iconCache[$key] }
    $bmp = New-Object System.Drawing.Bitmap 32, 32
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(70, $color))), 1, 1, 30, 30)
    $sweep = [float](360 * (1 - $frac))
    if ($sweep -gt 0.5) { $g.FillPie((New-Object System.Drawing.SolidBrush $color), 1, 1, 30, 30, -90, $sweep) }
    $g.DrawEllipse((New-Object System.Drawing.Pen($color, 2)), 1, 1, 30, 30)
    $g.Dispose()
    $ico = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
    $script:iconCache[$key] = $ico
    return $ico
}

$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Text = 'Pomodoro'
$notify.Visible = $true

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$miShow    = $menu.Items.Add('Pokaż / ukryj okienko')
$miShow.Font = New-Object System.Drawing.Font($miShow.Font, [System.Drawing.FontStyle]::Bold)
[void]$menu.Items.Add('-')
$miStart   = $menu.Items.Add('Start')
$miReset   = $menu.Items.Add('Resetuj bieżący odcinek')
$miSkip    = $menu.Items.Add('Pomiń do następnej fazy')
$miCycle   = $menu.Items.Add('Zacznij cykl od nowa')
$miPub     = $menu.Items.Add('Publikuj czas do tematu (Nauka)')
[void]$menu.Items.Add('-')
$miAuto    = New-Object System.Windows.Forms.ToolStripMenuItem 'Automatycznie startuj następną fazę'
$miSound   = New-Object System.Windows.Forms.ToolStripMenuItem 'Dźwięk na koniec'
$miBoot    = New-Object System.Windows.Forms.ToolStripMenuItem 'Uruchamiaj razem z Windows'
[void]$menu.Items.Add($miAuto); [void]$menu.Items.Add($miSound); [void]$menu.Items.Add($miBoot)
$miCorner  = $menu.Items.Add('Przenieś okienko do rogu ekranu')
$miSettings= $menu.Items.Add('Edytuj czasy (settings.json)…')
[void]$menu.Items.Add('-')
$miExit    = $menu.Items.Add('Zakończ')
$notify.ContextMenuStrip = $menu
$form.ContextMenuStrip = $menu

$StartupLnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'Pomodoro.lnk'

# ---------- Logika ----------
$script:lastShown = ''
function Update-UI([switch]$Force) {
    $rem = Get-Remaining
    $secs = [int][Math]::Ceiling($rem.TotalSeconds)
    $txt = '{0:00}:{1:00}' -f [Math]::Floor($secs / 60), ($secs % 60)
    $phaseInfo = $Phases[$script:phase]
    $phaseText = if ($script:phase -eq 'work') { "Praca $($script:workIndex)/$($script:cfg.longBreakEvery)" } else { $phaseInfo.Name }
    $el = Get-WorkElapsed
    $segTxt = Format-Secs (Get-SegmentElapsed)
    $phaseTotal = Format-Secs (Get-PhaseDuration $script:phase).TotalSeconds
    $elapsedTxt = if ($script:phase -eq 'work') { "minęło $segTxt z $phaseTotal" } else { 'przerwa' }
    if ($script:workAccum -gt 0) { $elapsedTxt += " " + [char]0x00B7 + " do publikacji $(Format-Secs $el)" }
    $key = "$txt|$($script:phase)|$($script:running)|$($script:workIndex)|$elapsedTxt"
    if (-not $Force -and $key -eq $script:lastShown) { $form.Invalidate(); return }
    $script:lastShown = $key

    $lblTime.Text = $txt
    $lblElapsed.Text = $elapsedTxt
    $lblTime.ForeColor = if ($script:running) { $fg } else { $fgDim }
    $lblPhase.Text = $phaseText
    $lblPhase.ForeColor = $phaseInfo.Color
    $lblCount.Text = "dziś: $($script:cfg.statsCount) " + [char]0x2713
    $btnStart.Text = if ($script:running) { [string][char]0x23F8 } else { [string][char]0x25B6 }
    $miStart.Text  = if ($script:running) { 'Pauza' } else { 'Start' }

    $total = (Get-PhaseDuration $script:phase).TotalSeconds
    $frac = if ($total -gt 0) { [Math]::Max(0, [Math]::Min(1, 1 - $rem.TotalSeconds / $total)) } else { 0 }
    $step = [int][Math]::Floor($frac * 16)
    $col = if ($script:running) { $phaseInfo.Color } else { $IdleColor }
    $notify.Icon = Get-TrayIcon "$($script:phase)-$($script:running)-$step" $col ($step / 16.0)
    $state = if ($script:running) { '' } else { ' (pauza)' }
    $tip = "Pomodoro – $phaseText – $txt$state"
    if ($tip.Length -gt 63) { $tip = $tip.Substring(0, 63) }
    $notify.Text = $tip
    $form.Invalidate()
}

function Start-Timer { if (-not $script:running) { $script:endTime = [DateTime]::Now + $script:remaining; $script:running = $true }; Update-UI -Force }
function Pause-Timer { if ($script:running) { $script:remaining = Get-Remaining; $script:running = $false }; Update-UI -Force }
function Toggle-Timer { if ($script:running) { Pause-Timer } else { Start-Timer } }
function Reset-Current { $script:running = $false; $script:remaining = Get-PhaseDuration $script:phase; Update-UI -Force }
function Reset-Cycle { $script:phase = 'work'; $script:workIndex = 1; $script:workAccum = 0.0; Reset-Current }

function Show-Window { $form.Show(); $form.TopMost = $true; $form.Activate() }

function Invoke-Alert([string]$title, [string]$text) {
    if ($script:cfg.sound) {
        try {
            if ($script:cfg.soundFile -and (Test-Path $script:cfg.soundFile)) {
                $script:player = New-Object System.Media.SoundPlayer $script:cfg.soundFile
                $script:player.Play()
            } else { [System.Media.SystemSounds]::Exclamation.Play() }
        } catch { [System.Media.SystemSounds]::Exclamation.Play() }
    }
    $notify.ShowBalloonTip(6000, $title, $text, 'Info')
    Show-Window
}

function Advance-Phase([bool]$completed) {
    $wasWork = $script:phase -eq 'work'
    if ($wasWork) {
        $script:workAccum += $(if ($completed) { (Get-PhaseDuration 'work').TotalSeconds } else { Get-SegmentElapsed })
        if ($completed) {
            $t = (Get-Date).ToString('yyyy-MM-dd')
            if ($script:cfg.statsDate -ne $t) { $script:cfg.statsDate = $t; $script:cfg.statsCount = 0 }
            $script:cfg.statsCount = [int]$script:cfg.statsCount + 1
            Save-Settings
        }
        $script:phase = if ($script:workIndex -ge [int]$script:cfg.longBreakEvery) { 'long' } else { 'short' }
    } else {
        $script:workIndex = if ($script:phase -eq 'long') { 1 } else { $script:workIndex + 1 }
        $script:phase = 'work'
    }
    $script:remaining = Get-PhaseDuration $script:phase
    $script:running = $false
    if ($completed -and $script:cfg.autoStartNext) { Start-Timer } else { Update-UI -Force }

    if ($completed) {
        $mins = [int](Get-PhaseDuration $script:phase).TotalMinutes
        if ($wasWork) {
            Invoke-Alert 'Koniec pomodoro 🍅' "Czas na $($Phases[$script:phase].Name.ToLower()) ($mins min)."
        } else {
            Invoke-Alert 'Koniec przerwy' "Wracamy do pracy: pomodoro $($script:workIndex)/$($script:cfg.longBreakEvery) ($mins min)."
        }
    }
}

function Update-MenuChecks {
    $miAuto.Checked = [bool]$script:cfg.autoStartNext
    $miSound.Checked = [bool]$script:cfg.sound
    $miBoot.Checked = Test-Path $StartupLnk
}

$script:topicKey = $null
function Set-TopicLabel([string]$text, [System.Drawing.Color]$color) {
    $lblTopic.Text = $text; $lblTopic.ForeColor = $color
    $tt.SetToolTip($lblTopic, $text)
}
$warnColor = [System.Drawing.Color]::FromArgb(255, 170, 120)
function Update-Topic {
    $r = Invoke-Nauka 'GET' '/api/active' $null
    if (-not $r.ok) { $script:topicKey = $null; Set-TopicLabel $r.error $warnColor; return }
    $a = $r.data.active
    if (-not $a) { $script:topicKey = $null; Set-TopicLabel 'Temat: nie wybrano (zaznacz w Nauce)' $warnColor; return }
    $script:topicKey = $a.key
    Set-TopicLabel ("Temat: " + $a.title) $fgDim
}

function Publish-Time {
    $sec = [int][Math]::Floor((Get-WorkElapsed))
    if ($sec -lt 1) {
        $notify.ShowBalloonTip(4000, 'Pomodoro', 'Brak czasu do opublikowania – uruchom timer.', 'Info'); return
    }
    $r = Invoke-Nauka 'POST' '/api/active/publish' @{ seconds = $sec }
    if (-not $r.ok) {
        Set-TopicLabel $r.error $warnColor
        $notify.ShowBalloonTip(6000, 'Nie opublikowano', $r.error + ' Timer nie został wyzerowany.', 'Warning')
        Show-Window
        return
    }
    $a = $r.data.active
    $script:workAccum = 0.0
    if ($script:phase -eq 'work') { Reset-Current } else { Update-UI -Force }
    $msg = "Zapisano $(Format-Secs $sec) do: $($a.title). Iteracje: $($a.count), łącznie $(Format-Secs $a.total)."
    Set-TopicLabel ("Temat: " + $a.title) $fgDim
    $notify.ShowBalloonTip(5000, 'Opublikowano ' + [char]0x2713, $msg, 'Info')
}

# ---------- Zdarzenia ----------
$btnStart.add_Click({ Toggle-Timer })
$btnReset.add_Click({ Reset-Current })
$btnSkip.add_Click({ Advance-Phase $false })
$btnPub.add_Click({ Publish-Time })
$miPub.add_Click({ Publish-Time })
$btnClose.add_Click({ $form.Hide() })
$lblTime.add_DoubleClick({ Toggle-Timer })

$notify.add_MouseClick({
    param($s, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { if ($form.Visible) { $form.Hide() } else { Show-Window } }
})
$miShow.add_Click({ if ($form.Visible) { $form.Hide() } else { Show-Window } })
$miStart.add_Click({ Toggle-Timer })
$miReset.add_Click({ Reset-Current })
$miSkip.add_Click({ Advance-Phase $false })
$miCycle.add_Click({ Reset-Cycle })
$miAuto.add_Click({ $script:cfg.autoStartNext = -not [bool]$script:cfg.autoStartNext; Save-Settings; Update-MenuChecks })
$miSound.add_Click({ $script:cfg.sound = -not [bool]$script:cfg.sound; Save-Settings; Update-MenuChecks })
$miBoot.add_Click({
    if (Test-Path $StartupLnk) { Remove-Item $StartupLnk -Force }
    else { & (Join-Path $PSScriptRoot 'install-autostart.ps1') | Out-Null }
    Update-MenuChecks
})
$miCorner.add_Click({ Set-CornerPosition; Save-Position; Show-Window })
$miSettings.add_Click({ Save-Settings; Start-Process notepad.exe $SettingsPath; $notify.ShowBalloonTip(4000, 'Pomodoro', 'Zmienione czasy zadziałają po ponownym uruchomieniu (Zakończ i start).', 'Info') })
$miExit.add_Click({ Save-Position; $notify.Visible = $false; [System.Windows.Forms.Application]::Exit() })
$menu.add_Opening({ Update-MenuChecks })
$form.add_FormClosing({ param($s, $e) if ($e.CloseReason -eq [System.Windows.Forms.CloseReason]::UserClosing) { $e.Cancel = $true; $form.Hide() } })

$ticker = New-Object System.Windows.Forms.Timer
$ticker.Interval = 250
$ticker.add_Tick({
    if ($showEvent.WaitOne(0)) { Show-Window }
    if ($script:running -and (Get-Remaining) -le [TimeSpan]::Zero) { Advance-Phase $true }
    else { Update-UI }
})
$ticker.Start()

$topicTimer = New-Object System.Windows.Forms.Timer
$topicTimer.Interval = 8000
$topicTimer.add_Tick({ if ($form.Visible) { Update-Topic } })
$topicTimer.Start()
$form.add_VisibleChanged({ if ($form.Visible) { Update-Topic } })

Save-Settings
Update-UI -Force
Update-Topic
$form.Show()
[System.Windows.Forms.Application]::Run()
$notify.Dispose()
$mutex.ReleaseMutex()
