# Keep Defense: launch.ps1
# Started by "Play Keep Defense.cmd". Checks GitHub for a newer version of the game, installs it,
# then opens the game in its own window (Microsoft Edge app mode, no tabs or address bar).
#  - Offline or GitHub slow? It skips the check and just starts the game.
#  - Saves and settings live in the game window's own browser profile, so an update never touches them.
#  - A folder that is a Git project (the developer's copy) is never updated.

param([switch]$NoStart) # -NoStart: update only, don't open the game (for testing)
$ErrorActionPreference = 'Stop'
$Repo = 'Farathim89/keep-defense'
$Game = Split-Path -Parent $PSScriptRoot

function Get-GameVersion([string]$coreJs) {
  if ($coreJs -match "const VERSION = '([0-9.]+)'") { return [version]$Matches[1] }
  return $null
}

if (-not (Test-Path (Join-Path $Game '.git'))) {
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $local = Get-GameVersion (Get-Content -Raw (Join-Path $Game 'js\core.js'))
    $remote = Get-GameVersion (Invoke-RestMethod -Uri "https://raw.githubusercontent.com/$Repo/main/js/core.js" -TimeoutSec 4)
    if ($remote -and $local -and $remote -gt $local) {
      Write-Host "Keep Defense: updating from v$local to v$remote ..."
      $tmp = Join-Path $env:TEMP ('keepdef-update-' + [guid]::NewGuid())
      New-Item -ItemType Directory $tmp | Out-Null
      $zip = Join-Path $tmp 'game.zip'
      Invoke-WebRequest -Uri "https://github.com/$Repo/archive/refs/heads/main.zip" -OutFile $zip -UseBasicParsing -TimeoutSec 60
      Expand-Archive $zip -DestinationPath $tmp
      $src = Get-ChildItem $tmp -Directory | Select-Object -First 1
      # copy the new game over the old one; the .cmd that is running right now is left alone
      Get-ChildItem $src.FullName -Force |
        Where-Object { $_.Name -ne 'Play Keep Defense.cmd' } |
        ForEach-Object { Copy-Item $_.FullName -Destination $Game -Recurse -Force }
      Remove-Item $tmp -Recurse -Force
      Write-Host 'Keep Defense: updated.'
    }
  } catch {
    Write-Host 'Keep Defense: no update check this time (offline?). Starting the game.'
  }
}

if ($NoStart) { return }
$url = 'file:///' + ((Join-Path $Game 'index.html') -replace '\\', '/' -replace ' ', '%20') + '#app'
Start-Process msedge -ArgumentList @(
  "--app=$url",
  "--user-data-dir=$env:LOCALAPPDATA\KeepDefense",
  '--window-size=1296,768',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-features=Translate'
)
