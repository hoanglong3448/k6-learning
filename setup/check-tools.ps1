# Check that the tools needed for the k6 course are installed.
$tools = @(
  @{ Name = 'Git';     Cmd = 'git' },
  @{ Name = 'VS Code'; Cmd = 'code' },
  @{ Name = 'k6';      Cmd = 'k6' }
)
foreach ($t in $tools) {
  if (Get-Command $t.Cmd -ErrorAction SilentlyContinue) {
    Write-Host ("[OK]      {0}" -f $t.Name) -ForegroundColor Green
  } else {
    Write-Host ("[MISSING] {0}" -f $t.Name) -ForegroundColor Yellow
  }
}
Write-Host 'k6 Studio is a desktop app, so check for it in the Start menu yourself.'
