# Kiem tra cac cong cu can de hoc k6 da cai chua.
$tools = @(
  @{ Name = 'Git';     Cmd = 'git' },
  @{ Name = 'VS Code'; Cmd = 'code' },
  @{ Name = 'k6';      Cmd = 'k6' }
)
foreach ($t in $tools) {
  if (Get-Command $t.Cmd -ErrorAction SilentlyContinue) {
    Write-Host ("[OK]      {0}" -f $t.Name) -ForegroundColor Green
  } else {
    Write-Host ("[CHUA CO] {0}" -f $t.Name) -ForegroundColor Yellow
  }
}
Write-Host 'k6 Studio la app co giao dien, hay tu kiem tra trong Start menu.'
