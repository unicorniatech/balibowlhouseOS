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
if (-not (Test-Path $EnvFile)) { throw "No existe .env.production.local. Corre primero install-local.ps1" }
Load-EnvFile $EnvFile

if (-not $env:BACKUP_PATH) { throw "BACKUP_PATH no esta configurado." }
if (-not (Test-Path $env:BACKUP_PATH)) {
  throw "BACKUP_PATH no existe: $($env:BACKUP_PATH). Conecta el USB/SSD o crea la carpeta."
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Docker no esta disponible." }

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$fileName = "balibowlhouse-postgres-$timestamp.dump"
$target = Join-Path $env:BACKUP_PATH $fileName
$container = "balibowlhouse-postgres-production"
$dbUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "balibowlhouse" }
$dbName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "balibowlhouse_os_local" }

Write-Host "Creando backup PostgreSQL..." -ForegroundColor Cyan
$containerFile = "/tmp/$fileName"
docker exec $container pg_dump -U $dbUser -d $dbName -Fc -f $containerFile
docker cp "${container}:$containerFile" $target
docker exec $container rm -f $containerFile | Out-Null

if (-not (Test-Path $target)) { throw "No se pudo crear el backup." }
Write-Host "Backup creado:" -ForegroundColor Green
Write-Host $target
