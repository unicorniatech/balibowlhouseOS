import { CalendarDays, Crown, Phone, ReceiptText, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadCrmSnapshot } from "@/server/actions/customer-engagement";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "Sin visita";
}

function segmentTone(segment: string) {
  if (segment === "VIP" || segment === "Embajador") return "default";
  if (segment === "Dormido") return "destructive";
  return "secondary";
}

export default async function CrmPage() {
  const snapshot = await loadCrmSnapshot();
  const selected = snapshot.customers[0] ?? null;
  const totalSpend = snapshot.customers.reduce((total, customer) => total + customer.totalSpend, 0);

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 3 · CRM persistido</p>
            <h1 className="text-2xl font-semibold md:text-3xl">CRM</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.customers.length} clientes</Badge>
            <Badge variant="outline">{money(totalSpend)} gasto total</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader><CardTitle>Clientes</CardTitle></CardHeader>
            <CardContent className="text-3xl font-semibold">{snapshot.customers.length}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>VIP</CardTitle></CardHeader>
            <CardContent className="text-3xl font-semibold">{snapshot.customers.filter((customer) => customer.segment === "VIP").length}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Embajadores</CardTitle></CardHeader>
            <CardContent className="text-3xl font-semibold">{snapshot.customers.filter((customer) => customer.segment === "Embajador").length}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Dormidos</CardTitle></CardHeader>
            <CardContent className="text-3xl font-semibold">{snapshot.customers.filter((customer) => customer.segment === "Dormido").length}</CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>Clientes mock/persistidos</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Cliente</th>
                    <th className="py-2 pr-3">Teléfono</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Pedidos</th>
                    <th className="py-2 pr-3">Gasto</th>
                    <th className="py-2 pr-3">Última visita</th>
                    <th className="py-2 pr-3">Segmento</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.customers.map((customer) => (
                    <tr key={customer.id} className="border-b border-border/70">
                      <td className="py-3 pr-3 font-medium">{customer.name}</td>
                      <td className="py-3 pr-3">{customer.phone ?? "-"}</td>
                      <td className="py-3 pr-3">{customer.email ?? "-"}</td>
                      <td className="py-3 pr-3 font-mono">{customer.totalOrders}</td>
                      <td className="py-3 pr-3 font-mono">{money(customer.totalSpend)}</td>
                      <td className="py-3 pr-3">{date(customer.lastVisit)}</td>
                      <td className="py-3 pr-3"><Badge variant={segmentTone(customer.segment)}>{customer.segment}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Perfil de cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {selected ? (
                <>
                  <div className="rounded-md border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold">{selected.name}</p>
                        <p className="text-xs text-muted-foreground">{selected.email ?? "Sin email"}</p>
                      </div>
                      <Badge variant={segmentTone(selected.segment)}>{selected.segment}</Badge>
                    </div>
                    <div className="mt-4 grid gap-3 text-sm">
                      <div className="flex items-center gap-2"><Phone className="size-4 text-primary" /> {selected.phone ?? "Sin teléfono"}</div>
                      <div className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" /> Cumpleaños: {date(selected.birthday)}</div>
                      <div className="flex items-center gap-2"><Crown className="size-4 text-primary" /> {selected.points} puntos · {selected.ambassadorCode ?? "Sin código embajador"}</div>
                      <div className="flex items-center gap-2"><Users className="size-4 text-primary" /> {selected.referralCount} referidos mock</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Historial de pedidos</p>
                    {selected.orders.map((order) => (
                      <div key={order.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
                        <div className="flex items-center gap-2">
                          <ReceiptText className="size-4 text-primary" />
                          <div>
                            <p className="font-medium">#{order.id.slice(-8)}</p>
                            <p className="text-xs text-muted-foreground">{date(order.createdAt)}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono">{money(order.total)}</p>
                          <p className="text-xs text-muted-foreground">{order.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Crea una venta con teléfono desde POS para alimentar el CRM.</p>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
