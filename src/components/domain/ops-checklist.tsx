"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ChecklistSection = {
  title: string;
  items: string[];
};

const sections: ChecklistSection[] = [
  { title: "Apertura", items: ["Encender computadora principal", "Abrir BaliBowlHouse OS", "Confirmar /health con DB conectada", "Abrir POS, KDS, Barra y Customer Display"] },
  { title: "Caja", items: ["Abrir turno de caja", "Confirmar fondo inicial", "Probar ticket cliente mock", "Confirmar SPEI pendiente visible"] },
  { title: "Cocina", items: ["Abrir KDS", "Confirmar pedidos de prueba ocultos", "Revisar pantalla en modo visible", "Confirmar ruta de bowls a cocina"] },
  { title: "Barra", items: ["Abrir Beverage Station", "Confirmar bebidas ruteadas", "Revisar pantalla de barra", "Confirmar cambio de estado"] },
  { title: "Inventario crítico", items: ["Revisar alertas de bajo stock", "Confirmar ingredientes críticos", "Registrar compra/ajuste si aplica", "Validar movimientos recientes"] },
  { title: "Impresoras mock", items: ["Revisar cola PrintJob", "Confirmar QRs de mesa imprimibles", "Probar reimpresión mock si aplica"] },
  { title: "Backup", items: ["Conectar USB/SSD si aplica", "Confirmar BACKUP_PATH", "Ejecutar backup local", "Verificar archivo generado"] },
  { title: "Cierre", items: ["Cerrar caja", "Validar diferencia", "Ejecutar backup", "Apagar pantallas/tablets"] },
];

function getDailyStorageKey() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
  return `balibowlhouse.ops.checklist.${today}`;
}

function itemKey(section: string, item: string) {
  return `${section}:${item}`;
}

export function OpsChecklist() {
  const storageKey = useMemo(() => getDailyStorageKey(), []);
  const allKeys = sections.flatMap((section) => section.items.map((item) => itemKey(section.title, item)));
  const [completed, setCompleted] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(getDailyStorageKey());
    if (!raw) return {};
    try {
      return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      window.localStorage.removeItem(storageKey);
      return {};
    }
  });

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(completed));
  }, [completed, storageKey]);

  const completedCount = allKeys.filter((key) => completed[key]).length;
  const progress = Math.round((completedCount / allKeys.length) * 100);

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Checklist persistido localmente por dia</p>
          <p className="font-mono text-2xl font-semibold">{completedCount}/{allKeys.length} completados</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{progress}%</Badge>
          <Button variant="secondary" onClick={() => setCompleted({})}>
            <RotateCcw className="size-4" />
            Reiniciar
          </Button>
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        {sections.map((section) => {
          const sectionKeys = section.items.map((item) => itemKey(section.title, item));
          const done = sectionKeys.filter((key) => completed[key]).length;
          return (
            <Card key={section.title}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                  <span>{section.title}</span>
                  <Badge variant={done === section.items.length ? "default" : "outline"}>{done}/{section.items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                {section.items.map((item) => {
                  const key = itemKey(section.title, item);
                  const checked = Boolean(completed[key]);
                  return (
                    <label key={key} className="flex min-h-11 items-center gap-3 rounded-md border border-border p-3">
                      <input
                        className="size-4 accent-primary"
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => setCompleted((current) => ({ ...current, [key]: event.target.checked }))}
                      />
                      <span className="flex-1 text-sm">{item}</span>
                      {checked ? <CheckCircle2 className="size-4 text-primary" /> : null}
                    </label>
                  );
                })}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
