import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function PurchasesReportPage() {
  const snapshot = await loadFinancialSnapshot();
  const byStatus = ["DRAFT", "SENT", "PARTIAL", "RECEIVED", "CANCELLED"].map((status) => ({
    status,
    count: snapshot.purchaseOrders.filter((order) => order.status === status).length,
    amount: snapshot.purchaseOrders.filter((order) => order.status === status).reduce((total, order) => total + (order.actualTotal || order.estimatedTotal), 0),
  }));
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex items-center justify-between border-b border-border pb-4">
          <div><p className="text-xs text-muted-foreground">Reportes</p><h1 className="text-2xl font-semibold">Reporte de compras</h1></div>
          <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
        </header>
        <section className="grid gap-3 md:grid-cols-5">
          {byStatus.map((item) => (
            <Card key={item.status}>
              <CardHeader><CardTitle>{item.status}</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-semibold">{item.count}</p><p className="text-sm text-muted-foreground">{money(item.amount)}</p></CardContent>
            </Card>
          ))}
        </section>
      </div>
    </main>
  );
}
