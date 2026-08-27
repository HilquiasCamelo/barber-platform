$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$services = @(
  'analytics-service', 'customer-service', 'file-service', 'config-service',
  'service-catalog-service', 'appointment-service', 'notification-service',
  'financial-service', 'inventory-service', 'loyalty-service', 'professional-service'
)

foreach ($service in $services) {
  Write-Output "Compiling $service"
  $wrapper = Join-Path $workspace "$service\mvnw.cmd"
  $pom = Join-Path $workspace "$service\pom.xml"
  & $wrapper -q -f $pom -DskipTests package
  if ($LASTEXITCODE -ne 0) { throw "Maven failed for $service" }
}

Set-Content -LiteralPath (Join-Path $env:TEMP 'barberflow-maven.done') -Value 'OK'
