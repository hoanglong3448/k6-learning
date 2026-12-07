# Rebuild bootstrap.ps1 from the current state of the repo (tracked files only).
# Run: powershell -ExecutionPolicy Bypass -File setup\make-bootstrap.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Push-Location $root
try {
  $files = git ls-files | Where-Object { $_ -ne 'bootstrap.ps1' }
  $tmp = Join-Path $env:TEMP ('k6-snap-' + [guid]::NewGuid().ToString())
  New-Item -ItemType Directory $tmp | Out-Null
  foreach ($f in $files) {
    $dest = Join-Path $tmp $f
    New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
    Copy-Item -LiteralPath $f -Destination $dest
  }
  $zip = "$tmp.zip"
  Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $zip
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($zip))
  $lines = for ($i = 0; $i -lt $b64.Length; $i += 100) { $b64.Substring($i, [Math]::Min(100, $b64.Length - $i)) }
  $template = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'bootstrap.template.ps1'))
  $out = $template.Replace('__REPO_ZIP_BASE64__', ($lines -join "`r`n")).Replace('__SNAPSHOT_DATE__', (Get-Date -Format 'yyyy-MM-dd'))
  $target = Join-Path $root 'bootstrap.ps1'
  [IO.File]::WriteAllText($target, $out, [Text.Encoding]::ASCII)
  Remove-Item $tmp -Recurse -Force
  Remove-Item $zip
  Write-Host ("Created bootstrap.ps1 ({0} files, {1:N0} characters)" -f $files.Count, $out.Length)
  Write-Host ("SHA256: {0}" -f (Get-FileHash $target).Hash)
} finally { Pop-Location }
