export type PaymentIntentDraft = {
  orderId: string;
  amount: number;
  currency: "MXN";
};

export interface PaymentProvider {
  name: "MERCADO_PAGO_MOCK";
  createPaymentIntent(draft: PaymentIntentDraft): Promise<{ id: string; status: "mock_created" }>;
  confirmPayment(paymentIntentId: string): Promise<{ id: string; status: "mock_confirmed" }>;
  refundPayment(paymentIntentId: string): Promise<{ id: string; status: "mock_refunded" }>;
}

export const mercadoPagoMockProvider: PaymentProvider = {
  name: "MERCADO_PAGO_MOCK",
  async createPaymentIntent(draft) {
    return { id: `mp_mock_${draft.orderId}`, status: "mock_created" };
  },
  async confirmPayment(paymentIntentId) {
    return { id: paymentIntentId, status: "mock_confirmed" };
  },
  async refundPayment(paymentIntentId) {
    return { id: paymentIntentId, status: "mock_refunded" };
  },
};
