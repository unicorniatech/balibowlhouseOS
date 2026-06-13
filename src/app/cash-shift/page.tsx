import { Banknote, CreditCard, Landmark, WalletCards } from "lucide-react";
import { CashShiftCloseForm } from "@/components/domain/cash-shift-close-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadCashShiftSnapshot } from "@/server/actions/cash-shift-service";

export const dynamic = "force-dynamic";

function money(value: number | null) {
  if (value === null) return "-";
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" }) : "Abierto";
}

export default async function CashShiftPage() {
  const snapshot = await loadCashShiftSnapshot();
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4B · Corte financiero</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Corte de caja</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant={snapshot.shift.closedAt ? "secondary" : "default"}>{snapshot.shift.closedAt ? "Cerrado" : "Turno abierto"}</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Fondo inicial</CardTitle><WalletCards className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-2xl font-semibold">{money(snapshot.shift.openingAmount)}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Efectivo esperado</CardTitle><Banknote className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-2xl font-semibold">{money(snapshot.totals.expectedCash)}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Ventas SPEI</CardTitle><Landmark className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-2xl font-semibold">{money(snapshot.totals.speiSales)}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Mercado Pago mock</CardTitle><CreditCard className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-2xl font-semibold">{money(snapshot.totals.mercadoPagoSales)}</CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[420px_1fr]">
          <Card>
            <CardHeader><CardTitle>Cierre de caja</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <div className="rounded-md border border-border p-3 text-sm">
                <p><span className="text-muted-foreground">Apertura:</span> {date(snapshot.shift.openedAt)}</p>
                <p><span className="text-muted-foreground">Cierre:</span> {date(snapshot.shift.closedAt)}</p>
                <p><span className="text-muted-foreground">Abrió:</span> {snapshot.shift.openedBy}</p>
                <p><span className="text-muted-foreground">Cerró:</span> {snapshot.shift.closedBy ?? "-"}</p>
                <p><span className="text-muted-foreground">Contado:</span> {money(snapshot.shift.countedAmount)}</p>
                <p><span className="text-muted-foreground">Diferencia:</span> {money(snapshot.shift.varianceAmount)}</p>
              </div>
              <CashShiftCloseForm cashShiftId={snapshot.shift.id} expectedCash={snapshot.totals.expectedCash} isClosed={Boolean(snapshot.shift.closedAt)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Movimientos de caja</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Tipo</th>
                    <th className="py-2 pr-3">Monto</th>
                    <th className="py-2 pr-3">Usuario</th>
                    <th className="py-2 pr-3">Referencia</th>
                    <th className="py-2 pr-3">Notas</th>
                    <th className="py-2 pr-3">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.movements.map((movement) => (
                    <tr key={movement.id} className="border-b border-border/70">
                      <td className="py-3 pr-3"><Badge variant="outline">{movement.type}</Badge></td>
                      <td className="py-3 pr-3 font-mono">{money(movement.amount)}</td>
                      <td className="py-3 pr-3">{movement.userName}</td>
                      <td className="py-3 pr-3 font-mono text-xs text-muted-foreground">{movement.paymentReference ?? "-"}</td>
                      <td className="py-3 pr-3 text-muted-foreground">{movement.notes ?? "-"}</td>
                      <td className="py-3 pr-3 text-muted-foreground">{date(movement.createdAt)}</td>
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
