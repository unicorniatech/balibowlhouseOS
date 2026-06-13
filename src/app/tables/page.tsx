import Link from "next/link";
import { Armchair, QrCode } from "lucide-react";
import { TableAdminActions } from "@/components/domain/tables-admin-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadTablesSnapshot, type TableStatus } from "@/server/actions/qr-ordering-service";

export const dynamic = "force-dynamic";

function statusLabel(status: TableStatus) {
  const labels: Record<TableStatus, string> = {
    LIBRE: "Libre",
    ORDENANDO: "Ordenando",
    PENDIENTE_CAJA: "Pendiente caja",
    EN_PREPARACION: "En preparación",
    LISTO: "Listo",
    SERVIDO: "Servido",
  };
  return labels[status];
}

function statusVariant(status: TableStatus) {
  if (status === "LIBRE") return "outline";
  if (status === "LISTO") return "default";
  if (status === "SERVIDO") return "secondary";
  return "secondary";
}

function money(value: number | null) {
  return value === null ? "-" : new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function TablesPage() {
  const snapshot = await loadTablesSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 5 · QR Ordering</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Mesas y QRs</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.tables.length} mesas</Badge>
            <Link href="/tables/history" className={buttonVariants({ variant: "secondary" })}>Historial QR</Link>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Libres</CardTitle><Armchair className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.tables.filter((table) => table.status === "LIBRE").length}</CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Ordenando</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.tables.filter((table) => table.status === "ORDENANDO").length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Pendiente caja</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.tables.filter((table) => table.status === "PENDIENTE_CAJA").length}</CardContent></Card>
          <Card><CardHeader><CardTitle>Listos</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{snapshot.tables.filter((table) => table.status === "LISTO").length}</CardContent></Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {snapshot.tables.map((table) => (
            <Card key={table.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{table.name}</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">{table.seats} lugares · {money(table.activeOrderTotal)}</p>
                    {table.activeSessionStatus ? <p className="mt-1 text-xs text-muted-foreground">Sesión {table.activeSessionId?.slice(-6)} · {table.activeSessionStatus}</p> : null}
                    {table.customerName ? <p className="mt-1 text-xs text-muted-foreground">{table.customerName} · {table.customerPhone ?? "sin teléfono"}</p> : null}
                  </div>
                  <Badge variant={statusVariant(table.status)}>{statusLabel(table.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <TableAdminActions url={table.url} tableName={table.name} sessionId={table.activeSessionId} orderId={table.activeOrderId} />
                <Link href={table.url} className={buttonVariants({ variant: "outline", className: "w-full" })}>
                  <QrCode className="size-4" />
                  Abrir menú
                </Link>
                {table.activeOrderId ? <p className="font-mono text-xs text-muted-foreground">Orden #{table.activeOrderId.slice(-8)}</p> : null}
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </main>
  );
}
