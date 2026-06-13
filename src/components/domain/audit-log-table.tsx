"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AuditSnapshot } from "@/server/actions/audit-service";

function formatDate(value: string) {
  return new Date(value).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

export function AuditLogTable({ snapshot }: { snapshot: AuditSnapshot }) {
  const [userId, setUserId] = useState("ALL");
  const [moduleName, setModuleName] = useState("ALL");
  const [action, setAction] = useState("ALL");
  const [date, setDate] = useState("");

  const rows = useMemo(() => {
    return snapshot.logs.filter((row) => {
      const matchesUser = userId === "ALL" || row.userId === userId;
      const matchesModule = moduleName === "ALL" || row.module === moduleName;
      const matchesAction = action === "ALL" || row.action === action;
      const matchesDate = !date || row.createdAt.slice(0, 10) === date;
      return matchesUser && matchesModule && matchesAction && matchesDate;
    });
  }, [action, date, moduleName, snapshot.logs, userId]);

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Search className="size-4" />
            Auditoría visible
          </CardTitle>
          <Badge variant="outline">{rows.length} eventos</Badge>
        </div>
        <div className="grid gap-2 md:grid-cols-4">
          <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={userId} onChange={(event) => setUserId(event.target.value)}>
            <option value="ALL">Todos los usuarios</option>
            {snapshot.users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
          </select>
          <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={moduleName} onChange={(event) => setModuleName(event.target.value)}>
            <option value="ALL">Todos los módulos</option>
            {snapshot.modules.map((module) => <option key={module} value={module}>{module}</option>)}
          </select>
          <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={action} onChange={(event) => setAction(event.target.value)}>
            <option value="ALL">Todas las acciones</option>
            {snapshot.actions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input className="h-9 rounded-md border border-border bg-background px-2 text-sm" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 pr-3">Usuario</th>
              <th className="py-2 pr-3">Acción</th>
              <th className="py-2 pr-3">Módulo</th>
              <th className="py-2 pr-3">Entidad</th>
              <th className="py-2 pr-3">Fecha</th>
              <th className="py-2 pr-3">Metadata</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border/70 align-top">
                <td className="py-3 pr-3 font-medium">{row.userName}</td>
                <td className="py-3 pr-3"><Badge variant="secondary">{row.action}</Badge></td>
                <td className="py-3 pr-3"><Badge variant="outline">{row.module}</Badge></td>
                <td className="py-3 pr-3">
                  <p>{row.entityName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{row.entityId ?? "-"}</p>
                </td>
                <td className="py-3 pr-3 text-muted-foreground">{formatDate(row.createdAt)}</td>
                <td className="max-w-[320px] truncate py-3 pr-3 font-mono text-xs text-muted-foreground">{row.metadata}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
