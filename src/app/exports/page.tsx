import { Download } from "lucide-react";
import { CsvExportPanel } from "@/components/domain/csv-export-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadExportSnapshot } from "@/server/actions/export-service";

export const dynamic = "force-dynamic";

export default async function ExportsPage() {
  const snapshot = await loadExportSnapshot();
  const rows = snapshot.exports.reduce((total, item) => total + item.rows.length, 0);
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 4B · Exportables mock</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Exportables CSV</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.exports.length} archivos</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle>CSV disponibles</CardTitle><Download className="size-4 text-primary" /></CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.exports.length}</CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Filas exportables</CardTitle></CardHeader><CardContent className="font-mono text-3xl font-semibold">{rows}</CardContent></Card>
          <Card><CardHeader><CardTitle>Modo</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">Mock CSV</CardContent></Card>
        </section>

        <CsvExportPanel exports={snapshot.exports} />
      </div>
    </main>
  );
}
