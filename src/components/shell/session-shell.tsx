"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { demoUsers, protectedRoutes } from "@/lib/authz/permissions";
import { useActiveSession, useSessionStore } from "@/store/session-store";
import { cn } from "@/lib/utils";

export function PermissionGate({ permission, children, fallback }: { permission: Parameters<ReturnType<typeof useActiveSession>["can"]>[0]; children: React.ReactNode; fallback?: React.ReactNode }) {
  const { can } = useActiveSession();
  if (can(permission)) return <>{children}</>;
  return fallback ?? <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">No tienes permiso</div>;
}

export function SessionShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, role, can } = useActiveSession();
  const setActiveUserId = useSessionStore((state) => state.setActiveUserId);
  const publicCustomerRoute = pathname === "/order" || pathname.startsWith("/order/");
  if (publicCustomerRoute) return <>{children}</>;

  const routeGuard = protectedRoutes.find((route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`));
  const allowed = !routeGuard || can(routeGuard.permission);

  return (
    <>
      <div className="sticky top-0 z-50 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <ShieldCheck className="size-4 text-primary" />
            <span className="font-medium">{user.name}</span>
            <Badge>{role}</Badge>
            {routeGuard ? <Badge variant={allowed ? "outline" : "destructive"}>{allowed ? "Permiso activo" : "No tienes permiso"}</Badge> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select data-testid="session-role-selector" className="h-8 rounded-lg border border-border bg-background px-2 text-sm" value={user.id} onChange={(event) => setActiveUserId(event.target.value)}>
              {demoUsers.map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {item.role}</option>
              ))}
            </select>
            <Link href="/" className={cn(buttonVariants({ size: "sm", variant: "secondary" }))}>Inicio</Link>
            <Link href="/audit" className={cn(buttonVariants({ size: "sm", variant: "secondary" }))}>Audit</Link>
          </div>
        </div>
      </div>
      {!allowed ? (
        <main className="min-h-screen bg-background px-4 py-6 text-foreground">
          <div className="mx-auto max-w-3xl rounded-lg border border-destructive/40 bg-destructive/10 p-6">
            <h1 className="text-2xl font-semibold">No tienes permiso</h1>
            <p className="mt-2 text-sm text-muted-foreground">Cambia a Owner/Admin/Finance para acceder a este módulo.</p>
          </div>
        </main>
      ) : (
        children
      )}
    </>
  );
}
