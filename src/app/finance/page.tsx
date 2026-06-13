import { AlertTriangle, ChartNoAxesCombined, PackageSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function FinancePage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4A · Dashboard financiero-operativo</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Finanzas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.alerts.length} alertas</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card><CardHeader><CardTitle>Costo inventario</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.inventoryValue)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Compras mes</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.monthPurchases)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Ventas mes</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.monthSales)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Margen bruto</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{snapshot.kpis.grossMargin.toFixed(1)}%</CardContent></Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><ChartNoAxesCombined className="size-4" /> Margen estimado</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-border p-3">
                <p className="text-xs text-muted-foreground">Margen estimado</p>
                <p className="mt-1 text-2xl font-semibold">{snapshot.kpis.estimatedMargin.toFixed(1)}%</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <p className="text-xs text-muted-foreground">Desperdicio acumulado</p>
                <p className="mt-1 text-2xl font-semibold">{money(snapshot.kpis.accumulatedWaste)}</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <p className="text-xs text-muted-foreground">Gasto acumulado</p>
                <p className="mt-1 text-2xl font-semibold">{money(snapshot.kpis.accumulatedSpend)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4" /> Alertas</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {snapshot.alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin alertas financieras críticas.</p>
              ) : (
                snapshot.alerts.map((alert, index) => (
                  <div key={`${alert.type}-${index}`} className="rounded-md border border-border p-3 text-sm">
                    <p className="font-medium">{alert.title}</p>
                    <p className="text-xs text-muted-foreground">{alert.detail}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><PackageSearch className="size-4" /> Top ingredientes más caros</CardTitle></CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-4">
            {snapshot.topExpensiveIngredients.map((ingredient) => (
              <div key={ingredient.name} className="rounded-md border border-border p-3">
                <p className="font-medium capitalize">{ingredient.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{ingredient.stock.toFixed(3)} {ingredient.unit}</p>
                <p className="mt-2 font-mono text-primary">{money(ingredient.averageCost)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
