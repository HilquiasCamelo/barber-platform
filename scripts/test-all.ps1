$ErrorActionPreference = 'Stop'
$platformRoot = Split-Path -Parent $PSScriptRoot
$workspaceRoot = Split-Path -Parent $platformRoot
$repositories = Get-ChildItem -LiteralPath $workspaceRoot -Directory |
  Where-Object { Test-Path (Join-Path $_.FullName 'pom.xml') } |
  Sort-Object Name

$failures = @()
foreach ($repository in $repositories) {
  Write-Host "Testing $($repository.Name)"
  Push-Location $repository.FullName
  try {
    & .\mvnw.cmd verify
    if ($LASTEXITCODE -ne 0) { $failures += $repository.Name }
  } finally {
    Pop-Location
  }
}

$frontend = Join-Path $workspaceRoot 'barber-app'
if (Test-Path (Join-Path $frontend 'package.json')) {
  Push-Location $frontend
  try {
    & npm.cmd run lint
    if ($LASTEXITCODE -ne 0) { $failures += 'barber-app:lint' }
    & npx.cmd tsc --noEmit
    if ($LASTEXITCODE -ne 0) { $failures += 'barber-app:typescript' }
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { $failures += 'barber-app:test' }
  } finally {
    Pop-Location
  }
}

if ($failures.Count -gt 0) {
  Write-Error "Failures: $($failures -join ', ')"
  exit 1
}
Write-Host 'All configured test suites passed.'
