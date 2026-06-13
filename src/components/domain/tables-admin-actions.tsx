"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { releaseTableSession } from "@/server/actions/qr-ordering-service";
import { useActiveSession } from "@/store/session-store";
import { cn } from "@/lib/utils";

export function TableAdminActions({ url, tableName, sessionId, orderId }: { url: string; tableName: string; sessionId?: string | null; orderId?: string | null }) {
  const { user, role } = useActiveSession();
  const [message, setMessage] = useState<string | null>(null);
  const absoluteUrl = typeof window === "undefined" ? url : `${window.location.origin}${url}`;

  async function copyUrl() {
    await navigator.clipboard.writeText(absoluteUrl);
    setMessage("URL copiada");
  }

  function printMock() {
    setMessage(`QR mock de ${tableName} enviado a cola visual.`);
  }

  async function release() {
    if (!sessionId) return;
    const result = await releaseTableSession({ sessionId, userId: user.id, role });
    setMessage(result.message);
  }

  return (
    <div className="grid gap-2">
      <div className="grid aspect-square place-items-center rounded-md border border-border bg-[repeating-linear-gradient(45deg,var(--muted),var(--muted)_5px,transparent_5px,transparent_10px)] p-4 text-center">
        <div className="grid size-24 place-items-center rounded-sm border border-primary/60 bg-background text-sm font-semibold text-primary">QR</div>
      </div>
      <p className="break-all font-mono text-xs text-muted-foreground">{url}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={copyUrl} data-testid={`copy-${tableName.toLowerCase().replace(/\s+/g, "-")}`}>
          <Copy className="size-4" />
          Copiar
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={printMock}>
          <Printer className="size-4" />
          Imprimir
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {orderId ? (
          <Link href={`/tables/ticket/${orderId}`} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
            Ver pedido
          </Link>
        ) : (
          <Button type="button" size="sm" variant="outline" disabled>Ver pedido</Button>
        )}
        <Button type="button" size="sm" variant="outline" onClick={release} disabled={!sessionId}>
          Liberar
        </Button>
      </div>
      {message ? <p className="text-xs text-primary">{message}</p> : null}
    </div>
  );
}
