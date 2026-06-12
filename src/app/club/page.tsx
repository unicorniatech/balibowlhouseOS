import Link from "next/link";
import { Gift, HeartHandshake, QrCode, Sparkles, Star } from "lucide-react";
import { SimulateReviewButton } from "@/components/domain/club-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadClubSnapshot } from "@/server/actions/customer-engagement";

export const dynamic = "force-dynamic";

function date(value: string) {
  return new Date(value).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

type ClubPageProps = {
  searchParams: Promise<{ customer?: string | string[] }>;
};

export default async function ClubPage({ searchParams }: ClubPageProps) {
  const query = await searchParams;
  const customerId = Array.isArray(query.customer) ? query.customer[0] : query.customer;
  const snapshot = await loadClubSnapshot(customerId);
  const customer = snapshot.customer;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-5xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Club Bali PWA · es-MX</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Club BaliBowlHouse</h1>
          </div>
          <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
        </header>

        {customer ? (
          <>
            <section className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
              <Card>
                <CardHeader>
                  <CardTitle>Hola, {customer.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-md border border-border bg-primary/10 p-4">
                    <p className="text-sm text-muted-foreground">Tus puntos</p>
                    <p className="mt-1 text-5xl font-semibold">{customer.points}</p>
                    <p className="mt-2 text-sm text-muted-foreground">Segmento {customer.segment} · {customer.phone ?? "sin teléfono"}</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Link className="rounded-md border border-border p-3 text-sm hover:bg-secondary" href={`/rewards?customer=${customer.id}`}>
                      <Gift className="mb-2 size-4 text-primary" /> Recompensas
                    </Link>
                    <Link className="rounded-md border border-border p-3 text-sm hover:bg-secondary" href="/order">
                      <QrCode className="mb-2 size-4 text-primary" /> Ordenar por QR
                    </Link>
                    <Link className="rounded-md border border-border p-3 text-sm hover:bg-secondary" href="/reviews">
                      <Star className="mb-2 size-4 text-primary" /> Reseñas
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Beneficios</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="rounded-md border border-border p-3">
                    <Sparkles className="mb-2 size-4 text-primary" />
                    1 punto por cada $10 MXN en compras pagadas.
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <Star className="mb-2 size-4 text-primary" />
                    Primera reseña validada: +25 puntos.
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <HeartHandshake className="mb-2 size-4 text-primary" />
                    Referidos mock para programa de embajadores.
                  </div>
                  <SimulateReviewButton customerId={customer.id} />
                </CardContent>
              </Card>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>Recompensas</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {snapshot.rewards.map((reward) => (
                    <div key={reward.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
                      <div>
                        <p className="font-medium">{reward.name}</p>
                        <p className="text-xs text-muted-foreground">{reward.description ?? "Reward mock"}</p>
                      </div>
                      <Badge variant={customer.points >= reward.pointsCost ? "default" : "outline"}>{reward.pointsCost} pts</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Actividad reciente</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {snapshot.recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
                      <div>
                        <p className="font-medium">{transaction.reason}</p>
                        <p className="text-xs text-muted-foreground">{date(transaction.createdAt)}</p>
                      </div>
                      <Badge variant={transaction.points >= 0 ? "default" : "destructive"}>{transaction.points} pts</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          </>
        ) : (
          <Card>
            <CardHeader><CardTitle>Sin cliente activo</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">Crea una venta con teléfono desde POS para activar Club Bali.</CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
