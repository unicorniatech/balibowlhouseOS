import fs from "node:fs";
import path from "node:path";
import { Archive, HardDrive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLocalRuntimeConfig } from "@/lib/local-runtime";

export const dynamic = "force-dynamic";

function getBackupSnapshot(backupPath: string) {
  if (!fs.existsSync(backupPath)) {
    return { exists: false, latest: null as null | { name: string; size: number; modifiedAt: Date }, count: 0 };
  }
  const files = fs.readdirSync(backupPath)
    .filter((name) => name.endsWith(".dump") || name.endsWith(".sql"))
    .map((name) => {
      const fullPath = path.join(backupPath, name);
      const stat = fs.statSync(fullPath);
      return { name, size: stat.size, modifiedAt: stat.mtime };
    })
    .sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
  return { exists: true, latest: files[0] ?? null, count: files.length };
}

export default function OpsBackupPage() {
  const config = getLocalRuntimeConfig();
  const snapshot = getBackupSnapshot(config.backupPath);
  const latestDate = snapshot.latest
    ? new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: config.storeTimezone }).format(snapshot.latest.modifiedAt)
    : null;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-5xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Operacion piloto local</p>
            <h1 className="flex items-center gap-2 text-2xl font-semibold md:text-3xl">
              <Archive className="size-6 text-primary" />
              Backup local
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.exists ? "default" : "destructive"}>{snapshot.exists ? "Ruta disponible" : "Ruta no existe"}</Badge>
            <Badge variant="outline">{snapshot.count} backups</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><HardDrive className="size-4" /> Estado</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p><span className="text-muted-foreground">BACKUP_PATH:</span> {config.backupPath}</p>
              <p><span className="text-muted-foreground">Carpeta:</span> {snapshot.exists ? "existente" : "no encontrada"}</p>
              <p><span className="text-muted-foreground">Ultimo backup:</span> {snapshot.latest ? snapshot.latest.name : "sin backups detectados"}</p>
              {snapshot.latest ? <p><span className="text-muted-foreground">Fecha:</span> {latestDate} · {(snapshot.latest.size / 1024 / 1024).toFixed(2)} MB</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Comandos operativos</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <div className="rounded-md border border-border p-3">
                <p className="font-medium">Crear backup</p>
                <p className="mt-1 break-all font-mono text-xs text-muted-foreground">powershell -ExecutionPolicy Bypass -File scripts/windows/backup-local.ps1</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <p className="font-medium">Restaurar backup</p>
                <p className="mt-1 break-all font-mono text-xs text-muted-foreground">powershell -ExecutionPolicy Bypass -File scripts/windows/restore-local.ps1</p>
              </div>
              <p className="text-muted-foreground">La restauracion pide confirmacion escribiendo RESTAURAR antes de reemplazar la base local.</p>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
