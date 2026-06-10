import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function RewardsPage() {
  return (
    <ModulePlaceholder
      title="Rewards"
      description="Catálogo de recompensas para loyalty, reseñas y canjes futuros."
      items={["Reward", "RewardRedemption", "Puntos", "Canje"]}
    />
  );
}
