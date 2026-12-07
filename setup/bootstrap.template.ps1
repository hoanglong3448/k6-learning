<#
  K6 Learning - bootstrap (snapshot __SNAPSHOT_DATE__)
  Installs the tools and recreates the K6-Learning repo on a new machine.

  Run in PowerShell:
    Set-ExecutionPolicy -Scope Process Bypass
    .\bootstrap.ps1

  Options:
    -Path <folder>    where to create the repo (default: C:\K6-Learning)
    -SkipInstall      don't install the tools
    -SkipRepo         don't create the repo (use this after a git clone)

  This file uses plain ASCII so every PowerShell version reads it correctly.
#>
param(
  [string]$Path = 'C:\K6-Learning',
  [switch]$SkipInstall,
  [switch]$SkipRepo
)
$ErrorActionPreference = 'Stop'

function Update-SessionPath {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
              [Environment]::GetEnvironmentVariable('Path', 'User')
}

$packages = @(
  @{ Id = 'Git.Git';                    Name = 'Git' },
  @{ Id = 'Microsoft.VisualStudioCode'; Name = 'VS Code' },
  @{ Id = 'GrafanaLabs.k6';             Name = 'k6' },
  @{ Id = 'GrafanaLabs.k6Studio';       Name = 'k6 Studio' }
)

# ---------- 1. Install the tools ----------
if (-not $SkipInstall) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw 'winget not found. Install "App Installer" from the Microsoft Store, then run this again.'
  }
  foreach ($p in $packages) {
    winget list --id $p.Id --exact --accept-source-agreements *> $null
    if ($LASTEXITCODE -eq 0) {
      Write-Host "[FOUND]      $($p.Name)" -ForegroundColor Green
      continue
    }
    Write-Host "[INSTALLING] $($p.Name)" -ForegroundColor Cyan
    winget install --id $p.Id --exact --silent --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) {
      Write-Host "[ERROR]      Could not install $($p.Name). Please install it by hand." -ForegroundColor Yellow
    }
  }
  Update-SessionPath
}

# ---------- 2. Recreate the repo ----------
if (-not $SkipRepo) {
  if ((Test-Path $Path) -and (Get-ChildItem $Path -Force | Select-Object -First 1)) {
    throw "Folder $Path is not empty. Use -Path to pick another folder."
  }
  $b64 = @'
__REPO_ZIP_BASE64__
'@
  $zip = Join-Path $env:TEMP ('k6-learning-' + [guid]::NewGuid().ToString() + '.zip')
  [IO.File]::WriteAllBytes($zip, [Convert]::FromBase64String(($b64 -replace '\s', '')))
  Expand-Archive -Path $zip -DestinationPath $Path
  Remove-Item $zip
  Write-Host "[OK] Created the repo at $Path" -ForegroundColor Green

  if (Get-Command git -ErrorAction SilentlyContinue) {
    Push-Location $Path
    git init -q
    git add -A
    $email = git config --get user.email
    if ($email) {
      git commit -q -m 'Create repo from bootstrap (snapshot __SNAPSHOT_DATE__)'
      Write-Host '[OK] Created the first commit' -ForegroundColor Green
    } else {
      Write-Host '[TODO] git user is not set. Run git config --global user.name and user.email, then commit.' -ForegroundColor Yellow
    }
    Pop-Location
  } else {
    Write-Host '[TODO] git is not on PATH yet. Reopen PowerShell, then run git init in the repo.' -ForegroundColor Yellow
  }
}

# ---------- 3. What is left ----------
Write-Host ''
Write-Host 'What is left (by hand):' -ForegroundColor Cyan
Write-Host '  1. Close and reopen PowerShell / VS Code, then run "k6 version".'
Write-Host '  2. (Optional) Install the k6 extension for VS Code: search "k6" in the Extensions tab.'
Write-Host '  3. (For the Cloud lesson) Sign up for Grafana Cloud, then run "k6 cloud login".'
Write-Host '  4. Open GUIDE.md and start from Lesson 1.'
Write-Host '  5. (Exam 01 only) nopCommerce needs WSL + Docker Desktop: see nopcommerce\README.md.'
Write-Host ''
$check = Join-Path $Path 'setup\check-tools.ps1'
$ErrorActionPreference = 'Continue'
if (Test-Path $check) { & $check }
