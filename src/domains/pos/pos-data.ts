export type PosProduct = {
  id: string;
  category: "Bowls" | "Bebidas" | "Extras";
  name: string;
  description: string;
  price: number;
  station: "Cocina" | "Barra";
  routeTarget: "KITCHEN" | "BEVERAGE" | "BOTH";
  ingredients: string[];
  loyaltyPoints: number;
};

export type PosTable = {
  id: string;
  label: string;
  area: "Salón" | "Terraza" | "Pickup";
};

export const posCatalog: PosProduct[] = [
  {
    id: "bali-bowl-salmon",
    category: "Bowls",
    name: "Bali Bowl Salmón",
    description: "Arroz sushi, salmón, mango, pepino, edamame y ponzu.",
    price: 189,
    station: "Cocina",
    routeTarget: "KITCHEN",
    ingredients: ["Arroz sushi", "Salmón", "Mango", "Pepino", "Edamame"],
    loyaltyPoints: 19,
  },
  {
    id: "tropical-tuna",
    category: "Bowls",
    name: "Tropical Tuna Bowl",
    description: "Atún, arroz, piña, cebollín, ajonjolí y spicy mayo.",
    price: 179,
    station: "Cocina",
    routeTarget: "KITCHEN",
    ingredients: ["Atún", "Arroz", "Piña", "Cebollín"],
    loyaltyPoints: 18,
  },
  {
    id: "veggie-bali",
    category: "Bowls",
    name: "Veggie Bali Bowl",
    description: "Tofu, mix verde, edamame, pepino, zanahoria y ponzu.",
    price: 159,
    station: "Cocina",
    routeTarget: "KITCHEN",
    ingredients: ["Tofu", "Mix verde", "Edamame", "Pepino"],
    loyaltyPoints: 16,
  },
  {
    id: "matcha-limon",
    category: "Bebidas",
    name: "Matcha Limón",
    description: "Matcha frío con limón, hielo y toque dulce.",
    price: 79,
    station: "Barra",
    routeTarget: "BEVERAGE",
    ingredients: ["Matcha", "Limón", "Hielo"],
    loyaltyPoints: 8,
  },
  {
    id: "agua-coco",
    category: "Bebidas",
    name: "Agua de Coco",
    description: "Agua de coco fría con garnish tropical.",
    price: 69,
    station: "Barra",
    routeTarget: "BEVERAGE",
    ingredients: ["Coco", "Hielo"],
    loyaltyPoints: 7,
  },
  {
    id: "extra-avocado",
    category: "Extras",
    name: "Extra Aguacate",
    description: "Porción extra para bowls.",
    price: 29,
    station: "Cocina",
    routeTarget: "KITCHEN",
    ingredients: ["Aguacate"],
    loyaltyPoints: 3,
  },
];

export const posTables: PosTable[] = [
  { id: "t1", label: "Mesa 1", area: "Salón" },
  { id: "t2", label: "Mesa 2", area: "Salón" },
  { id: "t3", label: "Mesa 3", area: "Salón" },
  { id: "terraza", label: "Terraza", area: "Terraza" },
  { id: "pickup", label: "Pickup", area: "Pickup" },
];
