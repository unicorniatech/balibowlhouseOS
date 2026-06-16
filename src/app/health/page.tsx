import fs from "node:fs";
import { Activity, Archive, CheckCircle2, Database, Printer, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrisma } from "@/lib/prisma/client";
import { getLocalRuntimeConfig } from "@/lib/local-runtime";

export const dynamic = "force-dynamic";

async function loadHealth() {
  const config = getLocalRuntimeConfig();
  const backupPathExists = fs.existsSync(config.backupPath);
  try {
    const prisma = getPrisma();
    const [branches, tables, products, orders, printJobs, inventoryMovements] = await Promise.all([
      prisma.branch.count(),
      prisma.diningTable.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.printJob.count(),
      prisma.inventoryMovement.count(),
    ]);
    return { connected: true, config, backupPathExists, counts: { branches, tables, products, orders, printJobs, inventoryMovements }, error: null as string | null };
  } catch (error) {
    return {
      connected: false,
      config,
      backupPathExists,
      counts: { branches: 0, tables: 0, products: 0, orders: 0, printJobs: 0, inventoryMovements: 0 },
      error: error instanceof Error ? error.message : "DB no disponible",
    };
  }
}

function formatUptime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${hours}h ${minutes}m ${remainingSeconds}s`;
}

export default async function HealthPage() {
  const snapshot = await loadHealth();
  const localTime = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: snapshot.config.storeTimezone,
  }).format(new Date());
  const uptime = formatUptime(process.uptime());

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-5xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Production-local readiness</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Health Check</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>App OK</Badge>
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Error DB"}</Badge>
            <Badge variant={snapshot.backupPathExists ? "default" : "destructive"}>{snapshot.backupPathExists ? "Backup path OK" : "Backup path falta"}</Badge>
            <Badge variant="outline">{snapshot.config.appMode}</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Sucursales</CardTitle><Server className="size-4 text-primary" /></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.branches}</CardContent></Card>
          <Card><CardHeader><CardTitle>Mesas</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.tables}</CardContent></Card>
          <Card><CardHeader><CardTitle>Productos</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.products}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Pedidos</CardTitle><Database className="size-4 text-primary" /></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.orders}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>PrintJobs</CardTitle><Printer className="size-4 text-primary" /></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.printJobs}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Movimientos</CardTitle><Activity className="size-4 text-primary" /></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.inventoryMovements}</CardContent></Card>
        </section>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" /> Runtime</CardTitle></CardHeader>
          <CardContent className="grid gap-3 text-sm md:grid-cols-2">
            <p><span className="text-muted-foreground">Store:</span> {snapshot.config.storeName}</p>
            <p><span className="text-muted-foreground">Timezone:</span> {snapshot.config.storeTimezone}</p>
            <p><span className="text-muted-foreground">Hora local:</span> {localTime}</p>
            <p><span className="text-muted-foreground">Version:</span> {snapshot.config.version}</p>
            <p><span className="text-muted-foreground">Commit:</span> {snapshot.config.commit}</p>
            <p><span className="text-muted-foreground">APP_BASE_URL:</span> {snapshot.config.appBaseUrl}</p>
            <p><span className="text-muted-foreground">Uptime aprox:</span> {uptime}</p>
            <p className="md:col-span-2"><span className="text-muted-foreground">BACKUP_PATH:</span> {snapshot.config.backupPath}</p>
            {snapshot.error ? <p className="md:col-span-2 text-destructive">{snapshot.error}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Archive className="size-4 text-primary" /> Operacion local</CardTitle></CardHeader>
          <CardContent className="grid gap-3 text-sm md:grid-cols-3">
            <p><span className="text-muted-foreground">DB:</span> {snapshot.connected ? "OK" : "Error"}</p>
            <p><span className="text-muted-foreground">Backup path:</span> {snapshot.backupPathExists ? "configurado y existente" : "no existe en disco"}</p>
            <p><span className="text-muted-foreground">Modo:</span> {snapshot.config.appMode}</p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
