$ErrorActionPreference = "Stop"

function Require-Command($Name, $InstallHint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "No se encontro '$Name'. $InstallHint"
  }
  Write-Host "[OK] $Name" -ForegroundColor Green
}

function Load-EnvFile($Path) {
  Get-Content $Path | ForEach-Object {
    if ($_ -match "^\s*#" -or $_ -notmatch "=") { return }
    $key, $value = $_ -split "=", 2
    $clean = $value.Trim().Trim('"')
    [Environment]::SetEnvironmentVariable($key.Trim(), $clean, "Process")
  }
}

$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Root

Write-Host "BaliBowlHouse OS - instalacion production-local" -ForegroundColor Cyan
Require-Command "node" "Instala Node.js LTS desde https://nodejs.org/"
Require-Command "npm" "Instala Node.js LTS, incluye npm."
Require-Command "docker" "Instala Docker Desktop y abre la app al menos una vez."
Require-Command "git" "Instala Git para Windows desde https://git-scm.com/download/win"

$composeVersion = docker compose version
if (-not $composeVersion) { throw "Docker Compose no esta disponible. Actualiza Docker Desktop." }
Write-Host "[OK] docker compose" -ForegroundColor Green

$EnvExample = Join-Path $Root ".env.production.local.example"
$EnvFile = Join-Path $Root ".env.production.local"
if (-not (Test-Path $EnvFile)) {
  Copy-Item $EnvExample $EnvFile
  Write-Host "Creado .env.production.local desde el ejemplo. Revisa password/IP antes de piloto real." -ForegroundColor Yellow
}

Load-EnvFile $EnvFile

Write-Host "Instalando dependencias npm..." -ForegroundColor Cyan
npm install

Write-Host "Levantando PostgreSQL production-local..." -ForegroundColor Cyan
docker compose --env-file .env.production.local -f docker-compose.production.yml up -d

Write-Host "Sincronizando Prisma..." -ForegroundColor Cyan
npm run db:push

Write-Host "Cargando seed production-local limpio..." -ForegroundColor Cyan
npm run db:seed:production

Write-Host ""
Write-Host "Instalacion local lista." -ForegroundColor Green
Write-Host "POS:              $($env:APP_BASE_URL)/pos"
Write-Host "KDS:              $($env:APP_BASE_URL)/kds"
Write-Host "Barra:            $($env:APP_BASE_URL)/beverages"
Write-Host "Customer Display: $($env:APP_BASE_URL)/customer-display"
Write-Host "Mesas:            $($env:APP_BASE_URL)/tables"
Write-Host "Order PWA LAN:    http://$($env:LAN_HOST):3000/order?table=1"
Write-Host ""
Write-Host "Para arrancar el sistema: npm run local:start"
