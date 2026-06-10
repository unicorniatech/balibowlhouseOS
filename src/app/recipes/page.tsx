import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function RecipesPage() {
  return (
    <ModulePlaceholder
      title="Recetas"
      description="Recetas normalizadas por producto para costeo, preparación y descuento de inventario."
      items={["Recipe", "RecipeIngredient", "Yield", "Waste factor"]}
    />
  );
}
