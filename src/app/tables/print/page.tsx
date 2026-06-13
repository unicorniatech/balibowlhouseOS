import Link from "next/link";
import { QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getLocalRuntimeConfig, localLanUrl } from "@/lib/local-runtime";

export const dynamic = "force-dynamic";

export default function TablesPrintPage() {
  const config = getLocalRuntimeConfig();
  const tables = [1, 2, 3, 4].map((number) => ({
    name: `Mesa ${number}`,
    url: localLanUrl(`/order?table=${number}`),
  }));

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-5xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 print:hidden md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Production-local · Imprimible</p>
            <h1 className="text-2xl font-semibold md:text-3xl">QRs de mesas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{config.storeName}</Badge>
            <Badge variant="outline">{config.lanHost}</Badge>
            <Link href="/tables" className={buttonVariants({ variant: "secondary" })}>Mesas</Link>
          </div>
        </header>

        <section className="grid gap-4 print:grid-cols-2 md:grid-cols-2">
          {tables.map((table) => (
            <article key={table.name} className="break-inside-avoid rounded-lg border border-border bg-card p-6 text-center print:border-black">
              <p className="text-sm text-muted-foreground">{config.storeName}</p>
              <h2 className="mt-1 text-3xl font-semibold">{table.name}</h2>
              <div className="mx-auto mt-5 grid aspect-square max-w-64 place-items-center rounded-md border border-border bg-[repeating-linear-gradient(45deg,var(--muted),var(--muted)_6px,transparent_6px,transparent_12px)] p-6 print:border-black">
                <div className="grid size-full place-items-center rounded-sm border border-primary bg-background">
                  <QrCode className="size-28 text-primary print:text-black" />
                </div>
              </div>
              <p className="mt-4 break-all font-mono text-sm">{table.url}</p>
              <p className="mt-3 text-xs text-muted-foreground">Escanea, arma tu pedido y confirma en caja.</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
