import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function MarginsReportPage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex items-center justify-between border-b border-border pb-4">
          <div><p className="text-xs text-muted-foreground">Reportes</p><h1 className="text-2xl font-semibold">Reporte de márgenes</h1></div>
          <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
        </header>
        <section className="grid gap-3 md:grid-cols-4">
          <Card><CardHeader><CardTitle>Ventas mes</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.monthSales)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Compras mes</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.monthPurchases)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Margen bruto</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{snapshot.kpis.grossMargin.toFixed(1)}%</CardContent></Card>
          <Card><CardHeader><CardTitle>Desperdicio</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.accumulatedWaste)}</CardContent></Card>
        </section>
      </div>
    </main>
  );
}
