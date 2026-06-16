# BaliBowlHouse OS - Instalacion local Windows

Esta guia prepara el piloto local en la computadora principal del restaurante. No conecta pagos reales, WhatsApp real, delivery real ni impresoras ESC/POS reales.

## 1. Requisitos

- Windows 10/11.
- Docker Desktop instalado y abierto.
- Node.js LTS instalado.
- Git for Windows instalado.
- La computadora debe estar conectada a la misma red WiFi que tablets, KDS y pantallas.

## 2. Clonar repositorio

```powershell
cd $HOME\Documents
git clone https://github.com/unicorniatech/balibowlhouseOS.git BaliBowlHouse
cd BaliBowlHouse
```

## 3. Configurar entorno

```powershell
copy .env.production.local.example .env.production.local
notepad .env.production.local
```

Revisar especialmente:

- `APP_BASE_URL=http://localhost:3000`
- `LAN_HOST=IP_DE_LA_COMPUTADORA`
- `DATABASE_URL`
- `BACKUP_PATH`
- `STORE_NAME`
- `STORE_TIMEZONE`

Para ver la IP local:

```powershell
ipconfig
```

Usa la IPv4 de la red WiFi, por ejemplo `192.168.1.45`.

## 4. Instalar piloto local

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/install-local.ps1
```

El script:

- verifica Node, npm, Docker, Docker Compose y Git.
- crea `.env.production.local` si no existe.
- levanta PostgreSQL local con Docker.
- corre `npm install`.
- corre `npm run db:push`.
- corre `npm run db:seed:production`.
- muestra URLs locales.

## 5. Arrancar sistema

Modo operativo recomendado para piloto:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/start-production-local.ps1
```

Este modo:

- levanta PostgreSQL production-local.
- valida que la DB responda antes de arrancar la app.
- corre `npm run build` si falta `.next` o si usas `-Rebuild`.
- arranca `npm run start` en `0.0.0.0:3000`.
- guarda logs locales en `/logs`.
- muestra URLs LAN para tablets y pantallas.

Para forzar rebuild:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/start-production-local.ps1 -Rebuild
```

Modo dev/soporte:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/start-local.ps1
```

URLs principales:

- POS: `http://localhost:3000/pos`
- KDS: `http://localhost:3000/kds`
- Barra: `http://localhost:3000/beverages`
- Customer Display: `http://localhost:3000/customer-display`
- Mesas: `http://localhost:3000/tables`
- QRs imprimibles: `http://localhost:3000/tables/print`
- Health: `http://localhost:3000/health`
- Checklist: `http://localhost:3000/ops/checklist`
- Estado LAN: `http://localhost:3000/ops/lan`
- Backup UI: `http://localhost:3000/ops/backup`

## 5.1 Logs locales

Los scripts crean la carpeta `logs` automaticamente. Esta carpeta no se sube a Git.

Archivos esperados:

- `logs/app.log`
- `logs/db.log`
- `logs/backup.log`
- `logs/restore.log`

Si el sistema no arranca, revisar primero:

```powershell
Get-ChildItem logs | Sort-Object LastWriteTime -Descending | Select-Object -First 5
Get-Content logs\app.log -Tail 80
Get-Content logs\db.log -Tail 80
```

## 6. Abrir desde tablets o pantallas

Todos los dispositivos deben estar en la misma red WiFi.

Usa la IP local configurada en `LAN_HOST`:

- POS tablet: `http://IP_LOCAL:3000/pos`
- KDS tablet: `http://IP_LOCAL:3000/kds`
- Barra tablet: `http://IP_LOCAL:3000/beverages`
- Pantalla cliente: `http://IP_LOCAL:3000/customer-display`
- Menú Mesa 1: `http://IP_LOCAL:3000/order?table=1`

Abrir tambien:

```text
http://localhost:3000/ops/lan
```

La pantalla muestra la IP local detectada, URLs copiables y checklist de conectividad. Si una tablet no abre:

- confirmar que esta en la misma red WiFi.
- probar `http://IP_LOCAL:3000/health`.
- permitir Node.js en el firewall de Windows para red privada.
- evitar redes de invitados que aislan dispositivos.

## 7. Imprimir QRs de mesa

Abrir:

```text
http://localhost:3000/tables/print
```

Imprimir desde navegador y cortar los cuatro QRs visuales.

## 8. Backup local

Conecta el USB/SSD o confirma que exista `BACKUP_PATH`.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/backup-local.ps1
```

El backup genera un archivo tipo:

```text
balibowlhouse-postgres-YYYYMMDD-HHMMSS.dump
```

Tambien puedes abrir:

```text
http://localhost:3000/ops/backup
```

La pantalla muestra si `BACKUP_PATH` existe y cual fue el ultimo `.dump` o `.sql` detectado.

## 8.1 Restaurar backup

Usar solo con autorizacion del responsable, porque reemplaza la base local.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/restore-local.ps1
```

El script:

- pide la ruta completa del archivo `.dump` o `.sql`.
- solicita confirmacion escribiendo `RESTAURAR`.
- intenta detener procesos Next.js del proyecto si estan corriendo.
- restaura PostgreSQL con `pg_restore` o `psql`.
- valida conteos basicos al terminar.

Tambien acepta archivo directo:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/restore-local.ps1 -BackupFile "E:\Backups\balibowlhouse-postgres-20260616-090000.dump"
```

Despues de restaurar, arrancar de nuevo y abrir:

```text
http://localhost:3000/health
```

## 8.2 Checklist diario

Abrir:

```text
http://localhost:3000/ops/checklist
```

Usarlo al abrir y cerrar operacion. El avance queda guardado localmente por dia en el navegador de la computadora.

## 9. Detener sistema

Cerrar la terminal donde corre Next.js con `Ctrl+C`.

Para detener PostgreSQL:

```powershell
docker compose --env-file .env.production.local -f docker-compose.production.yml down
```

## 10. Reiniciar sistema

```powershell
cd C:\Ruta\A\BaliBowlHouse
powershell -ExecutionPolicy Bypass -File scripts/windows/start-production-local.ps1
```

Para apagar completo:

```powershell
Ctrl+C
docker compose --env-file .env.production.local -f docker-compose.production.yml down
```

## 11. Validacion rapida

Abrir:

- `/health`
- `/ops/checklist`
- `/ops/lan`
- `/ops/backup`
- `/settings/local`
- `/tables/print`
- `/pos`
- `/order?table=1`

Debe aparecer `DB conectada` en las pantallas operativas.
