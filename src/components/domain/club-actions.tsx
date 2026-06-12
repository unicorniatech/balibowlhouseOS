"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { simulateReviewFromClub, type EngagementResult } from "@/server/actions/customer-engagement";

export function SimulateReviewButton({ customerId }: { customerId: string }) {
  const [result, setResult] = useState<EngagementResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-2">
      <Button
        data-testid="club-simulate-review"
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setResult(await simulateReviewFromClub({ customerId }));
          })
        }
      >
        <Star className="size-4" />
        {pending ? "Enviando..." : "Simular reseña"}
      </Button>
      {result ? <p className={`text-xs ${result.ok ? "text-muted-foreground" : "text-destructive"}`}>{result.message}</p> : null}
    </div>
  );
}
