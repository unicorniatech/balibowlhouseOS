import { mockDeliveryAdapters } from "../adapters/mock-delivery-adapters";

export async function fetchMockDeliveryHubOrders() {
  const orders = await Promise.all(mockDeliveryAdapters.map((adapter) => adapter.fetchOrders()));
  return orders.flat();
}
