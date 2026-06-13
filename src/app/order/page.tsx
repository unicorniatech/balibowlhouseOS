import { DigitalOrderWorkspace } from "@/components/domain/digital-order-workspace";
import { loadDigitalMenuSnapshot } from "@/server/actions/qr-ordering-service";

export const dynamic = "force-dynamic";

type OrderPageProps = {
  searchParams?: Promise<{ table?: string }>;
};

export default async function OrderPage({ searchParams }: OrderPageProps) {
  const params = await searchParams;
  const tableCode = params?.table ?? "1";
  const snapshot = await loadDigitalMenuSnapshot(tableCode);
  return <DigitalOrderWorkspace snapshot={snapshot} tableCode={tableCode} />;
}
