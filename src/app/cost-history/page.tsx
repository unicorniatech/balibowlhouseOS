import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string) {
  return new Date(value).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function CostHistoryPage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4A · Costeo real</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Historial de costos</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.costHistory.length} cambios</Badge>
          </div>
        </header>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="size-4" /> Cambios de costo promedio</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">Ingrediente</th>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Costo anterior</th>
                  <th className="py-2 pr-3">Costo nuevo</th>
                  <th className="py-2 pr-3">Proveedor</th>
                  <th className="py-2 pr-3">Orden</th>
                  <th className="py-2 pr-3">Recepción</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.costHistory.map((item) => {
                  const variation = item.previousCost > 0 ? ((item.newCost - item.previousCost) / item.previousCost) * 100 : 0;
                  return (
                    <tr key={item.id} className="border-b border-border/70">
                      <td className="py-3 pr-3 font-medium capitalize">{item.ingredientName}</td>
                      <td className="py-3 pr-3">{date(item.createdAt)}</td>
                      <td className="py-3 pr-3 font-mono">{money(item.previousCost)}</td>
                      <td className="py-3 pr-3 font-mono">{money(item.newCost)}</td>
                      <td className="py-3 pr-3">{item.supplierName ?? "-"}</td>
                      <td className="py-3 pr-3 font-mono text-xs">{item.purchaseOrderId ? `#${item.purchaseOrderId.slice(-8)}` : "-"}</td>
                      <td className="py-3 pr-3">
                        <Badge variant={Math.abs(variation) > 15 ? "destructive" : "outline"}>{variation.toFixed(1)}%</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
