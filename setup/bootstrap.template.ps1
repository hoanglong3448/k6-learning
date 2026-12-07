<#
  K6 Learning - bootstrap (snapshot __SNAPSHOT_DATE__)
  Cai cong cu va tao lai repo K6-Learning tren may moi.

  Chay trong PowerShell:
    Set-ExecutionPolicy -Scope Process Bypass
    .\bootstrap.ps1

  Tuy chon:
    -Path <thu muc>   noi tao repo (mac dinh: C:\K6-Learning)
    -SkipInstall      khong cai cong cu
    -SkipRepo         khong tao repo (dung khi da git clone)

  File nay chi dung chu khong dau de PowerShell nao cung doc dung.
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

# ---------- 1. Cai cong cu ----------
if (-not $SkipInstall) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw 'Khong tim thay winget. Cai "App Installer" tu Microsoft Store roi chay lai.'
  }
  foreach ($p in $packages) {
    winget list --id $p.Id --exact --accept-source-agreements *> $null
    if ($LASTEXITCODE -eq 0) {
      Write-Host "[CO SAN]   $($p.Name)" -ForegroundColor Green
      continue
    }
    Write-Host "[DANG CAI] $($p.Name)" -ForegroundColor Cyan
    winget install --id $p.Id --exact --silent --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) {
      Write-Host "[LOI]      Khong cai duoc $($p.Name), hay cai tay." -ForegroundColor Yellow
    }
  }
  Update-SessionPath
}

# ---------- 2. Tao lai repo ----------
if (-not $SkipRepo) {
  if ((Test-Path $Path) -and (Get-ChildItem $Path -Force | Select-Object -First 1)) {
    throw "Thu muc $Path da co du lieu. Dung -Path de chon thu muc khac."
  }
  $b64 = @'
__REPO_ZIP_BASE64__
'@
  $zip = Join-Path $env:TEMP ('k6-learning-' + [guid]::NewGuid().ToString() + '.zip')
  [IO.File]::WriteAllBytes($zip, [Convert]::FromBase64String(($b64 -replace '\s', '')))
  Expand-Archive -Path $zip -DestinationPath $Path
  Remove-Item $zip
  Write-Host "[OK] Da tao repo tai $Path" -ForegroundColor Green

  if (Get-Command git -ErrorAction SilentlyContinue) {
    Push-Location $Path
    git init -q
    git add -A
    $email = git config --get user.email
    if ($email) {
      git commit -q -m 'Khoi tao repo tu bootstrap (snapshot __SNAPSHOT_DATE__)'
      Write-Host '[OK] Da tao commit dau tien' -ForegroundColor Green
    } else {
      Write-Host '[CAN LAM] Chua cau hinh git user. Chay git config --global user.name va user.email, roi commit.' -ForegroundColor Yellow
    }
    Pop-Location
  } else {
    Write-Host '[CAN LAM] Chua thay git trong PATH. Mo lai PowerShell roi chay git init trong repo.' -ForegroundColor Yellow
  }
}

# ---------- 3. Viec con lai ----------
Write-Host ''
Write-Host 'Viec con lai (lam tay):' -ForegroundColor Cyan
Write-Host '  1. Dong va mo lai PowerShell / VS Code, roi chay "k6 version".'
Write-Host '  2. (Khong bat buoc) Cai extension k6 cho VS Code: tim "k6" trong tab Extensions.'
Write-Host '  3. (Khi hoc bai Cloud) Dang ky Grafana Cloud, roi chay "k6 cloud login".'
Write-Host '  4. Mo GUIDE.md va bat dau tu Bai 1.'
Write-Host '  5. (Chi khi lam Exam 01) Can WSL + Docker Desktop de chay nopCommerce: xem nopcommerce\README.md.'
Write-Host ''
$check = Join-Path $Path 'setup\check-tools.ps1'
$ErrorActionPreference = 'Continue'
if (Test-Path $check) { & $check }
