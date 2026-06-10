import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function LoyaltyPage() {
  return (
    <ModulePlaceholder
      title="Loyalty"
      description="Puntos, recompensas, historial, canjes y recompensa única por primera reseña."
      items={["LoyaltyAccount", "Reward", "ReviewReward", "RewardRedemption"]}
    />
  );
}
