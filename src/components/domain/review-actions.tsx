"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { approveReviewIntent, rejectReviewIntent, type EngagementResult } from "@/server/actions/customer-engagement";

export function ReviewIntentActions({ intentId, disabled }: { intentId: string; disabled?: boolean }) {
  const [result, setResult] = useState<EngagementResult | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: "approve" | "reject") {
    startTransition(async () => {
      setResult(action === "approve" ? await approveReviewIntent(intentId) : await rejectReviewIntent(intentId));
    });
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button data-testid={`approve-review-${intentId}`} type="button" size="sm" onClick={() => run("approve")} disabled={disabled || pending}>
          <CheckCircle2 className="size-4" />
          Validar
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => run("reject")} disabled={disabled || pending}>
          <XCircle className="size-4" />
          Rechazar
        </Button>
      </div>
      {result ? <p className={`text-xs ${result.ok ? "text-muted-foreground" : "text-destructive"}`}>{result.message}</p> : null}
    </div>
  );
}
