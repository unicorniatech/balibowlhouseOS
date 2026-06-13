$ErrorActionPreference = "Stop"

function Load-EnvFile($Path) {
  Get-Content $Path | ForEach-Object {
    if ($_ -match "^\s*#" -or $_ -notmatch "=") { return }
    $key, $value = $_ -split "=", 2
    [Environment]::SetEnvironmentVariable($key.Trim(), $value.Trim().Trim('"'), "Process")
  }
}

$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Root
$EnvFile = Join-Path $Root ".env.production.local"
if (-not (Test-Path $EnvFile)) { throw "No existe .env.production.local. Corre primero scripts/windows/install-local.ps1" }
Load-EnvFile $EnvFile

if (Get-Command docker -ErrorAction SilentlyContinue) {
  Write-Host "Levantando contenedores production-local..." -ForegroundColor Cyan
  docker compose --env-file .env.production.local -f docker-compose.production.yml up -d
} else {
  Write-Host "Docker no encontrado. PostgreSQL debe estar corriendo manualmente." -ForegroundColor Yellow
}

$Mode = $env:APP_RUN_MODE
if (-not $Mode) { $Mode = "dev" }

Write-Host ""
Write-Host "URLs BaliBowlHouse OS" -ForegroundColor Green
Write-Host "POS:              $($env:APP_BASE_URL)/pos"
Write-Host "KDS:              $($env:APP_BASE_URL)/kds"
Write-Host "Barra:            $($env:APP_BASE_URL)/beverages"
Write-Host "Customer Display: $($env:APP_BASE_URL)/customer-display"
Write-Host "Tables:           $($env:APP_BASE_URL)/tables"
Write-Host "Order PWA:        http://$($env:LAN_HOST):3000/order?table=1"
Write-Host ""

if ($Mode -eq "start") {
  Write-Host "Arrancando Next.js en modo start..." -ForegroundColor Cyan
  npm run start -- -H 0.0.0.0
} else {
  Write-Host "Arrancando Next.js en modo dev local..." -ForegroundColor Cyan
  npm run dev -- -H 0.0.0.0
}
