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

## 6. Abrir desde tablets o pantallas

Todos los dispositivos deben estar en la misma red WiFi.

Usa la IP local configurada en `LAN_HOST`:

- POS tablet: `http://IP_LOCAL:3000/pos`
- KDS tablet: `http://IP_LOCAL:3000/kds`
- Barra tablet: `http://IP_LOCAL:3000/beverages`
- Pantalla cliente: `http://IP_LOCAL:3000/customer-display`
- Menú Mesa 1: `http://IP_LOCAL:3000/order?table=1`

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

## 9. Detener sistema

Cerrar la terminal donde corre Next.js con `Ctrl+C`.

Para detener PostgreSQL:

```powershell
docker compose --env-file .env.production.local -f docker-compose.production.yml down
```

## 10. Reiniciar sistema

```powershell
cd C:\Ruta\A\BaliBowlHouse
powershell -ExecutionPolicy Bypass -File scripts/windows/start-local.ps1
```

## 11. Validacion rapida

Abrir:

- `/health`
- `/settings/local`
- `/tables/print`
- `/pos`
- `/order?table=1`

Debe aparecer `DB conectada` en las pantallas operativas.
