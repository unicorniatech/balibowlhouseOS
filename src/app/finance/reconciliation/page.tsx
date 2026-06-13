import { Landmark } from "lucide-react";
import { ReconciliationPanel } from "@/components/domain/reconciliation-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadReconciliationSnapshot } from "@/server/actions/reconciliation-service";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function ReconciliationPage() {
  const snapshot = await loadReconciliationSnapshot();
  const pendingAmount = snapshot.transfers.filter((transfer) => transfer.status === "PENDING" || transfer.status === "MANUAL_REVIEW").reduce((total, transfer) => total + transfer.amount, 0);
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4B · Conciliación</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Conciliación SPEI</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant={snapshot.counts.pending ? "secondary" : "outline"}>{snapshot.counts.pending} pendientes</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card><CardHeader><CardTitle>Pendientes</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.pending}</CardContent></Card>
          <Card><CardHeader><CardTitle>Verificadas</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.verified}</CardContent></Card>
          <Card><CardHeader><CardTitle>Rechazadas</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.counts.rejected}</CardContent></Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Monto pendiente</CardTitle><Landmark className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-2xl font-semibold">{money(pendingAmount)}</CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader><CardTitle>Transferencias SPEI</CardTitle></CardHeader>
          <CardContent>
            <ReconciliationPanel transfers={snapshot.transfers} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
