import Link from "next/link";
import { History } from "lucide-react";
import { QrHistoryTable } from "@/components/domain/qr-history-table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadQrHistorySnapshot } from "@/server/actions/qr-ordering-service";

export const dynamic = "force-dynamic";

export default async function TablesHistoryPage() {
  const snapshot = await loadQrHistorySnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 5B · Historial QR</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Historial por mesa</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Link href="/tables" className={buttonVariants({ variant: "secondary" })}>Mesas</Link>
          </div>
        </header>
        <section className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Sesiones</CardTitle><History className="size-4 text-primary" /></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.rows.length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Aceptados/pagados</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.rows.filter((row) => row.status === "ACEPTADO" || row.status === "PAGADO").length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Servidos</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.rows.filter((row) => row.status === "SERVIDO").length}</CardContent></Card>
        </section>
        <QrHistoryTable snapshot={snapshot} />
      </div>
    </main>
  );
}
