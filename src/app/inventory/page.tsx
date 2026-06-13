import { AlertTriangle, ArrowDownUp, Boxes, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InventoryOperations } from "@/components/domain/inventory-operations";
import { PermissionGate } from "@/components/shell/session-shell";
import { loadInventorySnapshot, type InventoryHealth } from "@/server/actions/inventory-service";

export const dynamic = "force-dynamic";

function statusBadge(status: InventoryHealth) {
  if (status === "CRITICAL") return <Badge variant="destructive">Crítico</Badge>;
  if (status === "LOW") return <Badge variant="secondary">Bajo</Badge>;
  return <Badge>OK</Badge>;
}

function movementLabel(type: string) {
  const labels: Record<string, string> = {
    PURCHASE_RECEIPT: "Compra",
    SALE_CONSUMPTION: "Consumo por venta",
    ADJUSTMENT: "Ajuste manual",
    WASTE: "Merma",
    PRODUCTION_CONSUMPTION: "Producción input",
    PRODUCTION_OUTPUT: "Producción output",
    MANUAL_ADJUSTMENT: "Ajuste manual",
  };
  return labels[type] ?? type;
}

function formatQty(value: number, unit: string) {
  return `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value)} ${unit}`;
}

function formatCurrency(value: number | null) {
  if (value === null) return "-";
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function InventoryPage() {
  const snapshot = await loadInventorySnapshot();
  const lowCount = snapshot.ingredients.filter((ingredient) => ingredient.status === "LOW").length;
  const criticalCount = snapshot.ingredients.filter((ingredient) => ingredient.status === "CRITICAL").length;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 2 · Inventario persistido</p>
            <h1 className="text-3xl font-semibold tracking-normal">Inventario</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant={criticalCount > 0 ? "destructive" : "outline"}>{criticalCount} críticos</Badge>
            <Badge variant={lowCount > 0 ? "secondary" : "outline"}>{lowCount} bajos</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Ingredientes</CardTitle>
              <Boxes className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.ingredients.length}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Stock bajo</CardTitle>
              <AlertTriangle className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{lowCount}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Críticos</CardTitle>
              <AlertTriangle className="size-4 text-destructive" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{criticalCount}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Movimientos</CardTitle>
              <ArrowDownUp className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.movements.length}</CardContent>
          </Card>
        </section>

        <PermissionGate permission="inventory.manage">
          <InventoryOperations ingredients={snapshot.ingredients} movements={snapshot.movements} />
        </PermissionGate>

        <section className="grid gap-4 xl:grid-cols-[1fr_420px]">
          <Card>
            <CardHeader>
              <CardTitle>Stock actual</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Ingrediente</th>
                    <th className="py-2 pr-3">Stock actual</th>
                    <th className="py-2 pr-3">Stock mínimo</th>
                    <th className="py-2 pr-3">Unidad</th>
                    <th className="py-2 pr-3">Costo unitario</th>
                    <th className="py-2 pr-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.ingredients.map((ingredient) => (
                    <tr key={ingredient.id} className="border-b border-border/70">
                      <td className="py-3 pr-3 font-medium capitalize">{ingredient.name}</td>
                      <td className="py-3 pr-3 font-mono">{formatQty(ingredient.stock, ingredient.unit)}</td>
                      <td className="py-3 pr-3 font-mono">{formatQty(ingredient.reorderPoint, ingredient.unit)}</td>
                      <td className="py-3 pr-3">{ingredient.unit}</td>
                      <td className="py-3 pr-3 font-mono">{formatCurrency(ingredient.lastUnitCost)}</td>
                      <td className="py-3 pr-3">{statusBadge(ingredient.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Alertas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {snapshot.alerts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin alertas de inventario.</p>
                ) : (
                  snapshot.alerts.map((ingredient) => (
                    <div key={ingredient.id} className="flex items-center justify-between rounded-md border border-border p-3">
                      <div>
                        <p className="font-medium capitalize">{ingredient.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatQty(ingredient.stock, ingredient.unit)} / mínimo {formatQty(ingredient.reorderPoint, ingredient.unit)}
                        </p>
                      </div>
                      {statusBadge(ingredient.status)}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Producción mock</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {snapshot.recentProduction.map((batch) => (
                  <div key={batch.id} className="flex items-center justify-between rounded-md border border-border p-3">
                    <div>
                      <p className="font-medium">{batch.batchCode}</p>
                      <p className="text-xs text-muted-foreground">{batch.status}</p>
                    </div>
                    <Badge variant="secondary">
                      <PackageCheck className="size-3" />
                      {formatQty(batch.producedQty, batch.producedUnit)}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Movimientos recientes</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">Tipo</th>
                  <th className="py-2 pr-3">Ingrediente</th>
                  <th className="py-2 pr-3">Cantidad</th>
                  <th className="py-2 pr-3">Costo</th>
                  <th className="py-2 pr-3">Referencia</th>
                  <th className="py-2 pr-3">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.movements.map((movement) => (
                  <tr key={movement.id} className="border-b border-border/70">
                    <td className="py-3 pr-3">{movementLabel(movement.type)}</td>
                    <td className="py-3 pr-3 font-medium capitalize">{movement.ingredientName}</td>
                    <td className="py-3 pr-3 font-mono">{formatQty(movement.quantity, movement.unit)}</td>
                    <td className="py-3 pr-3 font-mono">{formatCurrency(movement.unitCost)}</td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{movement.reference ?? "-"}</td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{new Date(movement.createdAt).toLocaleString("es-MX")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
