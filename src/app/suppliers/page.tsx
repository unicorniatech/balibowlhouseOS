import { Mail, Phone, Truck } from "lucide-react";
import { SupplierCreateForm } from "@/components/domain/financial-actions";
import { PermissionGate } from "@/components/shell/session-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "Sin compra";
}

export default async function SuppliersPage() {
  const snapshot = await loadFinancialSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4A · Proveedores</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Proveedores</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.kpis.activeSuppliers} activos</Badge>
            <Badge variant="outline">{money(snapshot.kpis.accumulatedSpend)} gasto acumulado</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card><CardHeader><CardTitle>Activos</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{snapshot.kpis.activeSuppliers}</CardContent></Card>
          <Card><CardHeader><CardTitle>Compras</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{snapshot.kpis.totalPurchases}</CardContent></Card>
          <Card><CardHeader><CardTitle>Gasto</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.accumulatedSpend)}</CardContent></Card>
          <Card><CardHeader><CardTitle>Mes</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{money(snapshot.kpis.monthPurchases)}</CardContent></Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <Card>
            <CardHeader><CardTitle>Crear proveedor</CardTitle></CardHeader>
            <CardContent>
              <PermissionGate permission="suppliers.manage">
                <SupplierCreateForm />
              </PermissionGate>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="size-4" /> Directorio</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Nombre</th>
                    <th className="py-2 pr-3">Contacto</th>
                    <th className="py-2 pr-3">Categoría</th>
                    <th className="py-2 pr-3">Compras</th>
                    <th className="py-2 pr-3">Gasto</th>
                    <th className="py-2 pr-3">Última compra</th>
                    <th className="py-2 pr-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.suppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-b border-border/70">
                      <td className="py-3 pr-3 font-medium">{supplier.name}</td>
                      <td className="py-3 pr-3">
                        <p>{supplier.contact ?? "-"}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="size-3" /> {supplier.phone ?? "-"}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="size-3" /> {supplier.email ?? "-"}</p>
                      </td>
                      <td className="py-3 pr-3">{supplier.category ?? "-"}</td>
                      <td className="py-3 pr-3 font-mono">{supplier.purchaseCount}</td>
                      <td className="py-3 pr-3 font-mono">{money(supplier.totalSpend)}</td>
                      <td className="py-3 pr-3">{date(supplier.lastPurchase)}</td>
                      <td className="py-3 pr-3"><Badge variant={supplier.isActive ? "default" : "outline"}>{supplier.isActive ? "Activo" : "Inactivo"}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
