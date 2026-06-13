import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function CostsReportPage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex items-center justify-between border-b border-border pb-4">
          <div><p className="text-xs text-muted-foreground">Reportes</p><h1 className="text-2xl font-semibold">Reporte de costos</h1></div>
          <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
        </header>
        <Card>
          <CardHeader><CardTitle>Ingredientes por costo promedio</CardTitle></CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-3">
            {snapshot.topExpensiveIngredients.map((ingredient) => (
              <div key={ingredient.name} className="rounded-md border border-border p-3">
                <p className="font-medium capitalize">{ingredient.name}</p>
                <p className="text-sm text-muted-foreground">{ingredient.stock.toFixed(3)} {ingredient.unit}</p>
                <p className="font-mono text-primary">{money(ingredient.averageCost)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
