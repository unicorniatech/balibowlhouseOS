"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { QrHistorySnapshot } from "@/server/actions/qr-ordering-service";

function money(value: number | null) {
  return value === null ? "-" : new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export function QrHistoryTable({ snapshot }: { snapshot: QrHistorySnapshot }) {
  const [tableName, setTableName] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [date, setDate] = useState("");
  const statuses = Array.from(new Set(snapshot.rows.map((row) => row.status))).sort();
  const rows = useMemo(() => snapshot.rows.filter((row) => {
    const tableOk = tableName === "ALL" || row.tableName === tableName;
    const statusOk = status === "ALL" || row.status === status;
    const dateOk = !date || row.startedAt.slice(0, 10) === date;
    return tableOk && statusOk && dateOk;
  }), [date, snapshot.rows, status, tableName]);

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="grid gap-2 border-b border-border p-4 md:grid-cols-4">
        <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={tableName} onChange={(event) => setTableName(event.target.value)}>
          <option value="ALL">Todas las mesas</option>
          {snapshot.tables.map((table) => <option key={table.id} value={table.name}>{table.name}</option>)}
        </select>
        <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="ALL">Todos los estados</option>
          {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <input className="h-9 rounded-md border border-border bg-background px-2 text-sm" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        <Badge variant="outline" className="w-fit self-center">{rows.length} sesiones</Badge>
      </div>
      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 pr-3">Mesa</th>
              <th className="py-2 pr-3">Estado</th>
              <th className="py-2 pr-3">Cliente</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Inicio</th>
              <th className="py-2 pr-3">Cierre</th>
              <th className="py-2 pr-3">Pedido</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sessionId} className="border-b border-border/70">
                <td className="py-3 pr-3 font-medium">{row.tableName}</td>
                <td className="py-3 pr-3"><Badge variant="secondary">{row.status}</Badge></td>
                <td className="py-3 pr-3">
                  <p>{row.customerName ?? "Cliente mesa"}</p>
                  <p className="text-xs text-muted-foreground">{row.customerPhone ?? "sin teléfono"}</p>
                </td>
                <td className="py-3 pr-3 font-mono">{money(row.total)}</td>
                <td className="py-3 pr-3 text-muted-foreground">{new Date(row.startedAt).toLocaleString("es-MX")}</td>
                <td className="py-3 pr-3 text-muted-foreground">{row.closedAt ? new Date(row.closedAt).toLocaleString("es-MX") : "-"}</td>
                <td className="py-3 pr-3">
                  {row.orderId ? <Link className={buttonVariants({ size: "sm", variant: "outline" })} href={`/tables/ticket/${row.orderId}`}>Ver ticket</Link> : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
