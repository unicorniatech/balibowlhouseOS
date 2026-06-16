$ErrorActionPreference = "Stop"

param(
  [string]$BackupFile
)

function Load-EnvFile($Path) {
  Get-Content $Path | ForEach-Object {
    if ($_ -match "^\s*#" -or $_ -notmatch "=") { return }
    $key, $value = $_ -split "=", 2
    [Environment]::SetEnvironmentVariable($key.Trim(), $value.Trim().Trim('"'), "Process")
  }
}

function Stop-LocalAppIfRunning($Root) {
  $escapedRoot = [Regex]::Escape($Root.Path)
  $processes = Get-CimInstance Win32_Process |
    Where-Object { $_.CommandLine -match $escapedRoot -and $_.CommandLine -match "next" -and $_.ProcessId -ne $PID }
  if (-not $processes) { return }

  Write-Host "Se detectaron procesos Next.js del proyecto:" -ForegroundColor Yellow
  $processes | ForEach-Object { Write-Host "PID $($_.ProcessId): $($_.CommandLine)" }
  $answer = Read-Host "Detener estos procesos antes de restaurar? Escribe SI para confirmar"
  if ($answer -eq "SI") {
    $processes | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  }
}

$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Root

$EnvFile = Join-Path $Root ".env.production.local"
if (-not (Test-Path $EnvFile)) { throw "No existe .env.production.local. Corre primero scripts/windows/install-local.ps1" }
Load-EnvFile $EnvFile

$LogDir = Join-Path $Root "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$RestoreLog = Join-Path $LogDir "restore.log"

if (-not $BackupFile) { $BackupFile = Read-Host "Ruta completa del backup .dump o .sql" }
if (-not (Test-Path $BackupFile)) { throw "No existe el archivo de backup: $BackupFile" }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Docker no esta disponible." }
Add-Content -Path $RestoreLog -Value "[$(Get-Date -Format "yyyy-MM-dd HH:mm:ss")] Restore solicitado desde $BackupFile"

$Container = "balibowlhouse-postgres-production"
$DbUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "balibowlhouse" }
$DbName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "balibowlhouse_os_local" }
$Extension = [IO.Path]::GetExtension($BackupFile).ToLowerInvariant()

Write-Host "ADVERTENCIA: esto reemplazara la base local '$DbName' con:" -ForegroundColor Yellow
Write-Host $BackupFile
$confirm = Read-Host "Escribe RESTAURAR para continuar"
if ($confirm -ne "RESTAURAR") { throw "Restauracion cancelada." }

Stop-LocalAppIfRunning $Root

docker compose --env-file .env.production.local -f docker-compose.production.yml up -d

$ContainerFile = "/tmp/restore-$Stamp$Extension"
docker cp $BackupFile "${Container}:$ContainerFile"

if ($Extension -eq ".sql") {
  docker exec $Container psql -U $DbUser -d $DbName -v ON_ERROR_STOP=1 -f $ContainerFile *>&1 | Tee-Object -FilePath $RestoreLog
} else {
  docker exec $Container pg_restore -U $DbUser -d $DbName --clean --if-exists --no-owner $ContainerFile *>&1 | Tee-Object -FilePath $RestoreLog
}

docker exec $Container rm -f $ContainerFile | Out-Null

Write-Host "Validando conteos basicos..." -ForegroundColor Cyan
docker exec $Container psql -U $DbUser -d $DbName -t -c "select 'branches=' || count(*) from \"Branch\"; select 'tables=' || count(*) from \"DiningTable\"; select 'products=' || count(*) from \"Product\";" *>&1 | Tee-Object -FilePath $RestoreLog -Append

Write-Host "Restore completado. Revisa /health al arrancar la app." -ForegroundColor Green
Write-Host "Log: $RestoreLog"
