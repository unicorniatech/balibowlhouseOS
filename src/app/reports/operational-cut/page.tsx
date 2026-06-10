import { OperationalCut } from "@/components/domain/operational-cut";
import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";

type OperationalCutPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function OperationalCutPage({ searchParams }: OperationalCutPageProps) {
  const params = await searchParams;
  const initialSnapshot = await loadOperationalSnapshot();
  return <OperationalCut initialSnapshot={initialSnapshot} demoMode={params?.demo === "flow"} />;
}
