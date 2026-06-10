import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";
import { StationDisplay } from "@/components/domain/station-display";

type KdsPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function KdsPage({ searchParams }: KdsPageProps) {
  const params = await searchParams;
  const initialSnapshot = await loadOperationalSnapshot();
  return (
    <StationDisplay
      station="KITCHEN"
      title="Kitchen Display System"
      description="Solo muestra productos ruteados a cocina. Sus cambios de estado actualizan la pantalla cliente."
      demoMode={params?.demo === "flow"}
      initialSnapshot={initialSnapshot}
    />
  );
}
