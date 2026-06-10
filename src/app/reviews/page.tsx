import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function ReviewsPage() {
  return (
    <ModulePlaceholder
      title="Reviews"
      description="QR de reseñas en ticket, intención de review, validación manual y reward único."
      items={["ReviewCampaign", "CustomerReviewIntent", "ReviewReward", "Aprobación manual"]}
    />
  );
}
