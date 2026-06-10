import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";
import { StationDisplay } from "@/components/domain/station-display";

type BeveragesPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function BeveragesPage({ searchParams }: BeveragesPageProps) {
  const params = await searchParams;
  const initialSnapshot = await loadOperationalSnapshot();
  return (
    <StationDisplay
      station="BEVERAGE"
      title="Barra de Bebidas"
      description="Solo muestra productos ruteados a barra. Sus cambios de estado alimentan la pantalla cliente."
      demoMode={params?.demo === "flow"}
      initialSnapshot={initialSnapshot}
    />
  );
}
