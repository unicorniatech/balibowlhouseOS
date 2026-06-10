import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";
import { CustomerDisplay } from "@/components/domain/customer-display";

type CustomerDisplayPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function CustomerDisplayPage({ searchParams }: CustomerDisplayPageProps) {
  const params = await searchParams;
  const initialSnapshot = await loadOperationalSnapshot();
  return <CustomerDisplay demoMode={params?.demo === "flow"} initialSnapshot={initialSnapshot} />;
}
