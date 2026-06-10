import { PosWorkspace } from "./pos-workspace";

type PosPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function PosPage({ searchParams }: PosPageProps) {
  const params = await searchParams;
  const demoMode = params?.demo === "spei" || params?.demo === "verified" ? params.demo : undefined;
  return <PosWorkspace demoMode={demoMode} />;
}
