$ErrorActionPreference = "Stop"

param(
  [switch]$Rebuild
)

function Load-EnvFile($Path) {
  Get-Content $Path | ForEach-Object {
    if ($_ -match "^\s*#" -or $_ -notmatch "=") { return }
    $key, $value = $_ -split "=", 2
    [Environment]::SetEnvironmentVariable($key.Trim(), $value.Trim().Trim('"'), "Process")
  }
}

function Write-Log($Message) {
  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  Write-Host $Message
  Add-Content -Path $script:AppLog -Value $line
}

function Wait-ForDatabase($Container, $DbUser, $DbName) {
  for ($attempt = 1; $attempt -le 30; $attempt += 1) {
    docker exec $Container pg_isready -U $DbUser -d $DbName *> $null
    if ($LASTEXITCODE -eq 0) { return }
    Start-Sleep -Seconds 2
  }
  throw "PostgreSQL no respondio a tiempo. Revisa logs/db-*.log"
}

$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Root

$EnvFile = Join-Path $Root ".env.production.local"
if (-not (Test-Path $EnvFile)) { throw "No existe .env.production.local. Corre primero scripts/windows/install-local.ps1" }
Load-EnvFile $EnvFile

$LogDir = Join-Path $Root "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$script:AppLog = Join-Path $LogDir "app.log"
$DbLog = Join-Path $LogDir "db.log"

$Container = "balibowlhouse-postgres-production"
$DbUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "balibowlhouse" }
$DbName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "balibowlhouse_os_local" }

Write-Log "BaliBowlHouse OS production-local start"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Docker no esta disponible." }

Write-Log "Levantando PostgreSQL production-local..."
docker compose --env-file .env.production.local -f docker-compose.production.yml up -d
Add-Content -Path $DbLog -Value "[$(Get-Date -Format "yyyy-MM-dd HH:mm:ss")] Snapshot logs PostgreSQL"
docker compose --env-file .env.production.local -f docker-compose.production.yml logs --no-color postgres-production | Out-File -Encoding utf8 -Append $DbLog

Write-Log "Validando DB..."
Wait-ForDatabase $Container $DbUser $DbName
Write-Log "DB OK"

if ($Rebuild -or -not (Test-Path (Join-Path $Root ".next"))) {
  Write-Log "Build no encontrado o rebuild solicitado. Ejecutando npm run build..."
  npm run build *>&1 | Tee-Object -FilePath $script:AppLog -Append
  if ($LASTEXITCODE -ne 0) { throw "npm run build fallo. Revisa $script:AppLog" }
}

Write-Host ""
Write-Host "URLs BaliBowlHouse OS" -ForegroundColor Green
Write-Host "POS:              http://$($env:LAN_HOST):3000/pos"
Write-Host "KDS:              http://$($env:LAN_HOST):3000/kds"
Write-Host "Barra:            http://$($env:LAN_HOST):3000/beverages"
Write-Host "Customer Display: http://$($env:LAN_HOST):3000/customer-display"
Write-Host "Mesas:            http://$($env:LAN_HOST):3000/tables"
Write-Host "Order PWA:        http://$($env:LAN_HOST):3000/order?table=1"
Write-Host "Health:           http://$($env:LAN_HOST):3000/health"
Write-Host ""
Write-Log "Arrancando Next.js production en 0.0.0.0:3000. Log: $script:AppLog"
npm run start -- -H 0.0.0.0 *>&1 | Tee-Object -FilePath $script:AppLog -Append
