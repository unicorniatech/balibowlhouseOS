import Link from "next/link";
import { ArrowLeft, Gift } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadClubSnapshot } from "@/server/actions/customer-engagement";

export const dynamic = "force-dynamic";

type RewardsPageProps = {
  searchParams: Promise<{ customer?: string | string[] }>;
};

export default async function RewardsPage({ searchParams }: RewardsPageProps) {
  const query = await searchParams;
  const customerId = Array.isArray(query.customer) ? query.customer[0] : query.customer;
  const snapshot = await loadClubSnapshot(customerId);
  const points = snapshot.customer?.points ?? 0;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/club" className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Club Bali
            </Link>
            <h1 className="text-2xl font-semibold md:text-3xl">Recompensas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{points} puntos</Badge>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2">
          {snapshot.rewards.map((reward) => (
            <Card key={reward.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Gift className="size-4" /> {reward.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{reward.description ?? "Recompensa mock Club Bali."}</p>
                <div className="flex items-center justify-between gap-3">
                  <Badge variant={points >= reward.pointsCost ? "default" : "outline"}>{reward.pointsCost} pts</Badge>
                  <span className="text-xs text-muted-foreground">{points >= reward.pointsCost ? "Disponible" : "Te faltan puntos"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </main>
  );
}
