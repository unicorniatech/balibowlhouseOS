"use client";

import { useState, useTransition } from "react";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { redeemReward, type EngagementResult } from "@/server/actions/customer-engagement";

export function RewardRedeemButton({ customerId, rewardId, disabled }: { customerId: string; rewardId: string; disabled?: boolean }) {
  const [result, setResult] = useState<EngagementResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || pending}
        onClick={() =>
          startTransition(async () => {
            setResult(await redeemReward({ customerId, rewardId }));
          })
        }
      >
        <Gift className="size-4" />
        {pending ? "Canjeando..." : "Canjear"}
      </Button>
      {result ? <p className={`text-xs ${result.ok ? "text-muted-foreground" : "text-destructive"}`}>{result.message}</p> : null}
    </div>
  );
}
