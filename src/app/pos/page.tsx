import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";
import { PosWorkspace } from "./pos-workspace";

type PosPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function PosPage({ searchParams }: PosPageProps) {
  const params = await searchParams;
  const demoMode = params?.demo === "spei" || params?.demo === "verified" ? params.demo : undefined;
  const initialSnapshot = await loadOperationalSnapshot();
  return <PosWorkspace demoMode={demoMode} initialSnapshot={initialSnapshot} />;
}
