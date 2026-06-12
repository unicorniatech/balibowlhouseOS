import { QrCode, Star } from "lucide-react";
import { ReviewIntentActions } from "@/components/domain/review-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadReviewSnapshot } from "@/server/actions/customer-engagement";

export const dynamic = "force-dynamic";

function date(value: string | null) {
  return value ? new Date(value).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    MANUAL_REVIEW: "Pendiente",
    APPROVED: "Validada",
    REJECTED: "Rechazada",
    REWARDED: "Validada + reward",
    CREATED: "Creada",
  };
  return labels[status] ?? status;
}

function statusTone(status: string) {
  if (status === "REJECTED") return "destructive";
  if (status === "APPROVED" || status === "REWARDED") return "default";
  return "secondary";
}

export default async function ReviewsPage() {
  const snapshot = await loadReviewSnapshot();
  const pending = snapshot.intents.filter((intent) => intent.status === "MANUAL_REVIEW").length;
  const rewarded = snapshot.intents.filter((intent) => intent.rewardGranted).length;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 3 · Reviews persistidas</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Reviews</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{pending} pendientes</Badge>
            <Badge variant="outline">{rewarded} recompensas</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Campaña</CardTitle></CardHeader>
            <CardContent>
              <p className="font-medium">{snapshot.campaign?.name ?? "Campaña mock"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{snapshot.campaign?.rewardPoints ?? 25} puntos por primera reseña validada.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>QR Review</CardTitle></CardHeader>
            <CardContent className="flex items-center gap-3">
              <div className="grid size-16 place-items-center rounded-md border border-border bg-secondary">
                <QrCode className="size-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">Simulado desde ticket cliente y Club Bali PWA.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Regla anti-duplicado</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground">Solo una recompensa de reseña por cliente. Validaciones posteriores no duplican puntos.</CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Star className="size-4" /> Intenciones de reseña</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">Cliente</th>
                  <th className="py-2 pr-3">Orden</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 pr-3">Reward</th>
                  <th className="py-2 pr-3">Creada</th>
                  <th className="py-2 pr-3">Validada</th>
                  <th className="py-2 pr-3">Acción</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.intents.map((intent) => (
                  <tr key={intent.id} className="border-b border-border/70 align-top">
                    <td className="py-3 pr-3">
                      <p className="font-medium">{intent.customerName}</p>
                      <p className="text-xs text-muted-foreground">{intent.customerPhone ?? "Sin teléfono"}</p>
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs">{intent.orderId ? `#${intent.orderId.slice(-8)}` : "PWA"}</td>
                    <td className="py-3 pr-3"><Badge variant={statusTone(intent.status)}>{statusLabel(intent.status)}</Badge></td>
                    <td className="py-3 pr-3">
                      {intent.rewardGranted ? (
                        <Badge>Otorgada</Badge>
                      ) : intent.alreadyRewarded ? (
                        <Badge variant="outline">Ya recibió</Badge>
                      ) : (
                        <Badge variant="secondary">Disponible</Badge>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{date(intent.createdAt)}</td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{date(intent.approvedAt)}</td>
                    <td className="py-3 pr-3">
                      <ReviewIntentActions intentId={intent.id} disabled={intent.status === "REJECTED"} />
                    </td>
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
