$ErrorActionPreference = "Stop"
$composeFile = Join-Path $PSScriptRoot "..\docker-compose.yml"

Clear-Host
Write-Host "BarberFlow - Backend ao vivo" -ForegroundColor Cyan
Write-Host "Gateway, autenticacao, BFF e servicos de dominio" -ForegroundColor DarkGray
Write-Host "Ctrl+C encerra o acompanhamento.`n" -ForegroundColor Yellow

docker compose -f $composeFile logs --follow --tail 100 `
  gateway auth-service barber-bff customer-service appointment-service `
  professional-service service-catalog-service financial-service `
  inventory-service notification-service loyalty-service analytics-service `
  file-service config-service
