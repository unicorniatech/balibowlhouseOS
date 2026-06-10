import { CustomerDisplay } from "@/components/domain/customer-display";

type CustomerDisplayPageProps = {
  searchParams?: Promise<{ demo?: string }>;
};

export default async function CustomerDisplayPage({ searchParams }: CustomerDisplayPageProps) {
  const params = await searchParams;
  return <CustomerDisplay demoMode={params?.demo === "flow"} />;
}
