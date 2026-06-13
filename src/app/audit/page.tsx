import { Activity } from "lucide-react";
import { AuditLogTable } from "@/components/domain/audit-log-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadAuditSnapshot } from "@/server/actions/audit-service";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const snapshot = await loadAuditSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4B · Auditoría operativa</p>
            <h1 className="text-2xl font-semibold md:text-3xl">AuditLog</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.logs.length} eventos</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Eventos</CardTitle><Activity className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.logs.length}</CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Módulos</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.modules.length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Usuarios</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.users.length}</CardContent></Card>
        </section>

        <AuditLogTable snapshot={snapshot} />
      </div>
    </main>
  );
}
