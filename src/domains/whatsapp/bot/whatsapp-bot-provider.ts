export type WhatsappIntent = "START_ORDER" | "CHECK_REWARDS" | "ASK_HOURS" | "UNKNOWN";

export interface WhatsappBotProvider {
  receiveMessage(body: string): Promise<{ intent: WhatsappIntent; confidence: number }>;
  sendMessage(phone: string, body: string): Promise<{ messageId: string; mode: "mock" }>;
}

export const whatsappMockBot: WhatsappBotProvider = {
  async receiveMessage(body) {
    const normalized = body.toLowerCase();
    if (normalized.includes("pedir") || normalized.includes("orden")) {
      return { intent: "START_ORDER", confidence: 0.92 };
    }
    if (normalized.includes("puntos") || normalized.includes("recompensa")) {
      return { intent: "CHECK_REWARDS", confidence: 0.88 };
    }
    return { intent: "UNKNOWN", confidence: 0.4 };
  },
  async sendMessage(phone) {
    return { messageId: `wa_mock_${phone.replace(/\D/g, "")}`, mode: "mock" };
  },
};
