# StandBy Player launcher.
# Opens straight away in the saved mode. This window stays open:
# press 1 / 2 / 3 at any time to switch mode, Q to close this window.
# Modes: tv = TV fullscreen, window = normal window, chrome = your usual Chrome profile.
Add-Type -AssemblyName System.Windows.Forms

# Start minimized to the taskbar: click its icon when you want the options
Add-Type -Namespace Win32 -Name ConsoleWindow -MemberDefinition @"
[System.Runtime.InteropServices.DllImport("kernel32.dll")]
public static extern System.IntPtr GetConsoleWindow();
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool ShowWindow(System.IntPtr hWnd, int nCmdShow);
"@
[Win32.ConsoleWindow]::ShowWindow([Win32.ConsoleWindow]::GetConsoleWindow(), 6) | Out-Null

$folder = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $folder
$configFile = Join-Path $folder "player-mode.txt"
$url = "http://127.0.0.1:8000/player_web_tv.html"

$chromeExe = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
if (-not (Test-Path $chromeExe)) { $chromeExe = "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe" }

function Get-PlayerProcesses {
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like "*player_web_tv.html*" -or $_.CommandLine -like "*chrome-standby*" }
}

function Stop-Player {
  $running = Get-PlayerProcesses
  if ($running) {
    $running | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 1
  }
}

function Start-LocalServer {
  $listening = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
  if (-not $listening) {
    Start-Process python -ArgumentList "-m http.server 8000 --bind 127.0.0.1" -WindowStyle Minimized
    Start-Sleep -Seconds 1
  }
}

function Start-Player([string]$mode) {
  Start-LocalServer
  # Cache-busting query so Chrome rereads the page after every change
  $pageUrl = $url + "?v=" + [DateTimeOffset]::Now.ToUnixTimeSeconds()
  switch ($mode) {
    "tv" {
      # Top monitor = TV, fullscreen as always, dedicated profile
      $screens = [System.Windows.Forms.Screen]::AllScreens | Sort-Object { $_.Bounds.Y }
      $tv = $screens[0]
      Start-Process $chromeExe -ArgumentList @(
        "--app=$pageUrl",
        "--window-position=$($tv.Bounds.X),$($tv.Bounds.Y)",
        "--window-size=$($tv.Bounds.Width),$($tv.Bounds.Height)",
        "--start-fullscreen",
        "--user-data-dir=`"$folder\chrome-standby`""
      )
    }
    "window" {
      # Normal resizable window, dedicated profile
      Start-Process $chromeExe -ArgumentList @(
        "--app=$pageUrl",
        "--window-size=1280,800",
        "--user-data-dir=`"$folder\chrome-standby`""
      )
    }
    "chrome" {
      # Your usual Chrome profile, normal tab, no dedicated profile
      Start-Process $chromeExe -ArgumentList @($pageUrl)
    }
  }
}

function Show-Menu([string]$mode) {
  $label = switch ($mode) { "tv" { "TV fullscreen" } "window" { "Normal window" } "chrome" { "Your usual Chrome" } }
  Clear-Host
  Write-Host ""
  Write-Host "  StandBy Player" -ForegroundColor Cyan
  Write-Host "  Now: $label" -ForegroundColor Green
  Write-Host ""
  Write-Host "  1  TV fullscreen"
  Write-Host "  2  Normal window"
  Write-Host "  3  Your usual Chrome"
  Write-Host "  Q  Close this window (player keeps running)"
  Write-Host ""
  Write-Host "  Press a key to switch..." -NoNewline
}

# Saved mode, or TV fullscreen the first time
$mode = "tv"
if (Test-Path $configFile) {
  $saved = (Get-Content $configFile -Raw).Trim()
  if ($saved -in @("tv", "window", "chrome")) { $mode = $saved }
}

# Open straight away, no questions. If already open, keep it and just show the menu.
if (-not (Get-PlayerProcesses)) { Start-Player $mode }

# This window stays open: one key press switches mode, no Enter needed.
while ($true) {
  Show-Menu $mode
  $key = [Console]::ReadKey($true).KeyChar
  if ($key -eq 'q' -or $key -eq 'Q') { break }
  $newMode = switch ($key) { '1' { "tv" } '2' { "window" } '3' { "chrome" } default { $null } }
  if ($newMode) {
    $mode = $newMode
    Set-Content -Path $configFile -Value $mode -NoNewline
    Stop-Player
    Start-Player $mode
  }
}
