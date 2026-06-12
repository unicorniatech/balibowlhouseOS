import { Gift, History, Sparkles, Trophy } from "lucide-react";
import { RewardRedeemButton } from "@/components/domain/loyalty-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadLoyaltySnapshot } from "@/server/actions/customer-engagement";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function date(value: string) {
  return new Date(value).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function LoyaltyPage() {
  const snapshot = await loadLoyaltySnapshot();
  const selected = snapshot.customers[0] ?? null;
  const totalPoints = snapshot.customers.reduce((total, customer) => total + customer.points, 0);

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 3 · Loyalty persistido</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Loyalty</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{totalPoints} puntos activos</Badge>
            <Badge variant="outline">$10 MXN = 1 punto</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader><CardTitle>Clientes con puntos</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {snapshot.customers.map((customer) => (
                <div key={customer.id} className="rounded-md border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">{customer.phone ?? "Sin teléfono"} · {money(customer.totalSpend)}</p>
                    </div>
                    <Badge>{customer.points} pts</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant="outline">{customer.tier}</Badge>
                    <Badge variant="outline">{customer.segment}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recompensas disponibles</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {snapshot.rewards.map((reward) => {
                const canRedeem = Boolean(selected && selected.points >= reward.pointsCost);
                return (
                  <div key={reward.id} className="rounded-md border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{reward.name}</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{reward.description ?? "Recompensa mock Club Bali."}</p>
                      </div>
                      <Badge variant={canRedeem ? "default" : "outline"}>{reward.pointsCost} pts</Badge>
                    </div>
                    {selected ? (
                      <div className="mt-3">
                        <RewardRedeemButton customerId={selected.id} rewardId={reward.id} disabled={!canRedeem} />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><History className="size-4" /> Historial de puntos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {snapshot.transactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
                  <div>
                    <p className="font-medium">{transaction.customerName}</p>
                    <p className="text-xs text-muted-foreground">{transaction.reason} · {transaction.reference ?? "Sin referencia"}</p>
                  </div>
                  <div className="text-right">
                    <p className={transaction.points >= 0 ? "font-mono text-primary" : "font-mono text-destructive"}>{transaction.points} pts</p>
                    <p className="text-xs text-muted-foreground">{date(transaction.createdAt)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Gift className="size-4" /> Canjes mock</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {snapshot.redemptions.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-sm text-muted-foreground">
                  Todavía no hay canjes. Selecciona una recompensa con puntos suficientes.
                </div>
              ) : (
                snapshot.redemptions.map((redemption) => (
                  <div key={redemption.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
                    <div>
                      <p className="font-medium">{redemption.rewardName}</p>
                      <p className="text-xs text-muted-foreground">{redemption.customerName}</p>
                    </div>
                    <Badge variant="secondary">{redemption.status}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-4" /> Regla activa</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">Cada venta pagada otorga 1 punto por cada $10 MXN. SPEI suma puntos hasta validación manual.</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="size-4" /> Reviews</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">La primera reseña validada manualmente otorga 25 puntos una sola vez por cliente.</CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
