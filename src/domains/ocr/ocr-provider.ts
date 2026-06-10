export type OcrPurchaseExtraction = {
  supplierName: string;
  total: number;
  items: Array<{ name: string; quantity: number; unit: string }>;
};

export interface OcrProvider {
  extractText(fileName: string): Promise<string>;
  extractPurchaseData(fileName: string): Promise<OcrPurchaseExtraction>;
}

export const mockOcrProvider: OcrProvider = {
  async extractText(fileName) {
    return `Texto OCR mock para ${fileName}: arroz sushi, salmon, mango, total 1430.00`;
  },
  async extractPurchaseData() {
    return {
      supplierName: "Proveedor del Pacífico Mock",
      total: 1430,
      items: [
        { name: "Arroz sushi", quantity: 10, unit: "kg" },
        { name: "Salmón", quantity: 5, unit: "kg" },
      ],
    };
  },
};
