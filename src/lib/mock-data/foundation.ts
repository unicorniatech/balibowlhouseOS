export const mockMenu = [
  {
    id: "bali-bowl-salmon",
    name: "Bali Bowl Salmón",
    price: 189,
    station: "Cocina fría",
    ingredients: ["Arroz sushi", "Salmón", "Mango", "Pepino", "Edamame"],
  },
  {
    id: "matcha-limon",
    name: "Matcha Limón",
    price: 79,
    station: "Barra de bebidas",
    ingredients: ["Matcha", "Limón", "Hielo"],
  },
  {
    id: "tropical-tuna",
    name: "Tropical Tuna Bowl",
    price: 179,
    station: "Cocina fría",
    ingredients: ["Atún", "Arroz", "Piña", "Cebollín"],
  },
];

export const mockMetrics = [
  { label: "Pedidos hoy", value: "42", detail: "POS, QR y delivery mock" },
  { label: "Caja abierta", value: "$1,500", detail: "Fondo inicial mock" },
  { label: "Tickets KDS", value: "8", detail: "Cocina y barra separados" },
  { label: "Puntos emitidos", value: "1,240", detail: "Loyalty y reseñas preparados" },
];

export const mockModules = [
  "POS",
  "KDS",
  "Barra de Bebidas",
  "Delivery Hub",
  "Inventario",
  "Recetas",
  "Producción",
  "Compras",
  "CRM",
  "Loyalty",
  "Reportes",
  "Settings",
  "Customer PWA",
];
