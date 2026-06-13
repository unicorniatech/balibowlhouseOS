import { ClipboardList, PackageCheck } from "lucide-react";
import { PurchaseOrderCreateForm, PurchaseReceivingPanel } from "@/components/domain/financial-actions";
import { PermissionGate } from "@/components/shell/session-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("es-MX", { day: "2-digit", month: "short" }) : "-";
}

function statusTone(status: string) {
  if (status === "RECEIVED") return "default";
  if (status === "PARTIAL") return "secondary";
  if (status === "CANCELLED") return "destructive";
  return "outline";
}

export default async function PurchasesPage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4A · Purchase Orders</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Compras</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.purchaseOrders.length} órdenes</Badge>
            <Badge variant="outline">{money(snapshot.kpis.monthPurchases)} compras mes</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Crear orden de compra</CardTitle></CardHeader>
            <CardContent>
              <PermissionGate permission="purchases.manage">
                <PurchaseOrderCreateForm suppliers={snapshot.suppliers} ingredients={snapshot.ingredients} />
              </PermissionGate>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><PackageCheck className="size-4" /> Recepción</CardTitle></CardHeader>
            <CardContent>
              <PermissionGate permission="purchases.manage">
                <PurchaseReceivingPanel orders={snapshot.purchaseOrders} />
              </PermissionGate>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="size-4" /> Órdenes recientes</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">Orden</th>
                  <th className="py-2 pr-3">Proveedor</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Items</th>
                  <th className="py-2 pr-3">Estimado</th>
                  <th className="py-2 pr-3">Real</th>
                  <th className="py-2 pr-3">Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.purchaseOrders.map((order) => (
                  <tr key={order.id} className="border-b border-border/70 align-top">
                    <td className="py-3 pr-3 font-mono text-xs">#{order.id.slice(-8)}</td>
                    <td className="py-3 pr-3 font-medium">{order.supplierName}</td>
                    <td className="py-3 pr-3"><Badge variant={statusTone(order.status)}>{order.status}</Badge></td>
                    <td className="py-3 pr-3">{date(order.expectedAt)}</td>
                    <td className="py-3 pr-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="mb-1">
                          <span className="font-medium">{item.ingredientName}</span>
                          <span className="text-muted-foreground"> · {item.receivedQty}/{item.quantity} {item.unit}</span>
                        </div>
                      ))}
                    </td>
                    <td className="py-3 pr-3 font-mono">{money(order.estimatedTotal)}</td>
                    <td className="py-3 pr-3 font-mono">{money(order.actualTotal)}</td>
                    <td className="py-3 pr-3 text-muted-foreground">{order.notes ?? "-"}</td>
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
