"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/shell/session-shell";
import type { CsvExport } from "@/server/actions/export-service";

function escapeCell(value: string | number | null) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll("\"", "\"\"")}"`;
  return text;
}

function toCsv(rows: CsvExport["rows"]) {
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((header) => escapeCell(row[header])).join(","));
  }
  return lines.join("\n");
}

function downloadCsv(item: CsvExport) {
  const csv = toCsv(item.rows.length ? item.rows : [{ estado: "Sin datos" }]);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = item.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function CsvExportPanel({ exports }: { exports: CsvExport[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {exports.map((item) => (
        <div key={item.id} className="rounded-lg border border-border bg-card p-4">
          <div className="flex min-h-28 flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">{item.rows.length} filas</p>
            </div>
            <PermissionGate permission="exports.access" fallback={<div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">No tienes permiso</div>}>
              <Button type="button" variant="secondary" onClick={() => downloadCsv(item)} data-testid={`download-${item.id}`}>
                <Download className="size-4" />
                Descargar CSV
              </Button>
            </PermissionGate>
          </div>
        </div>
      ))}
    </div>
  );
}
