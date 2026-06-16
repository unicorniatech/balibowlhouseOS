import { ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { OpsChecklist } from "@/components/domain/ops-checklist";

export default function OpsChecklistPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Operacion piloto local</p>
            <h1 className="flex items-center gap-2 text-2xl font-semibold md:text-3xl">
              <ClipboardCheck className="size-6 text-primary" />
              Checklist diario
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Local-first</Badge>
            <Badge variant="outline">es-MX</Badge>
          </div>
        </header>
        <OpsChecklist />
      </div>
    </main>
  );
}
