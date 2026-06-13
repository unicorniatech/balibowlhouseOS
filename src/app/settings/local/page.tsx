import Link from "next/link";
import { Network, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLocalRuntimeConfig, localLanUrl } from "@/lib/local-runtime";
import { getPrisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

async function dbStatus() {
  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true, message: "DB conectada" };
  } catch (error) {
    return { connected: false, message: error instanceof Error ? error.message : "Error DB" };
  }
}

export default async function LocalSettingsPage() {
  const config = getLocalRuntimeConfig();
  const db = await dbStatus();
  const links = [
    ["POS", "/pos"],
    ["KDS", "/kds"],
    ["Barra", "/beverages"],
    ["Customer Display", "/customer-display"],
    ["Mesas", "/tables"],
    ["Order PWA Mesa 1", "/order?table=1"],
    ["QRs imprimibles", "/tables/print"],
    ["Health", "/health"],
  ] as const;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Production-local</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Configuración local</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={db.connected ? "default" : "destructive"}>{db.connected ? "DB conectada" : "Error DB"}</Badge>
            <Badge variant="outline">{config.appMode}</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="size-4" /> Variables</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p><span className="text-muted-foreground">APP_BASE_URL:</span> {config.appBaseUrl}</p>
              <p><span className="text-muted-foreground">LAN_HOST:</span> {config.lanHost}</p>
              <p><span className="text-muted-foreground">BACKUP_PATH:</span> {config.backupPath}</p>
              <p><span className="text-muted-foreground">STORE_NAME:</span> {config.storeName}</p>
              <p><span className="text-muted-foreground">STORE_TIMEZONE:</span> {config.storeTimezone}</p>
              <p><span className="text-muted-foreground">DB status:</span> {db.message}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Network className="size-4" /> Links LAN para dispositivos</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {links.map(([label, path]) => (
                <div key={path} className="rounded-md border border-border p-3">
                  <p className="font-medium">{label}</p>
                  <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{localLanUrl(path)}</p>
                  <Link href={path} className={buttonVariants({ size: "sm", variant: "secondary", className: "mt-3" })}>Abrir</Link>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
