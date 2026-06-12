import { Calculator, ChefHat, Percent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadInventorySnapshot } from "@/server/actions/inventory-service";

export const dynamic = "force-dynamic";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function formatQty(value: number, unit: string) {
  return `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value)} ${unit}`;
}

export default async function RecipesPage() {
  const snapshot = await loadInventorySnapshot();
  const averageMargin =
    snapshot.recipes.length > 0 ? snapshot.recipes.reduce((total, recipe) => total + recipe.marginPercent, 0) / snapshot.recipes.length : 0;

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 2 · Recetas y costeo</p>
            <h1 className="text-3xl font-semibold tracking-normal">Recetas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Badge variant="outline">{snapshot.recipes.length} recetas</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Productos con receta</CardTitle>
              <ChefHat className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{snapshot.recipes.length}</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Margen promedio</CardTitle>
              <Percent className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="font-mono text-3xl font-semibold">{averageMargin.toFixed(1)}%</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>CostSnapshot</CardTitle>
              <Calculator className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">ProductCost persistido por producto</CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          {snapshot.recipes.map((recipe) => (
            <Card key={recipe.productId}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{recipe.productName}</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">Precio {formatCurrency(recipe.price)}</p>
                  </div>
                  <Badge variant={recipe.marginPercent < 45 ? "secondary" : "default"}>{recipe.marginPercent.toFixed(1)}% margen</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Ingredientes</p>
                    <p className="font-mono font-semibold">{formatCurrency(recipe.ingredientCost)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Costo total</p>
                    <p className="font-mono font-semibold">{formatCurrency(recipe.totalCost)}</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Utilidad</p>
                    <p className="font-mono font-semibold">{formatCurrency(recipe.price - recipe.totalCost)}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {recipe.ingredients.map((ingredient) => (
                    <div key={ingredient.ingredientName} className="grid grid-cols-[1fr_auto] gap-3 rounded-md border border-border p-3 text-sm">
                      <div>
                        <p className="font-medium capitalize">{ingredient.ingredientName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatQty(ingredient.quantity, ingredient.unit)} · merma {(ingredient.wasteFactor * 100).toFixed(0)}%
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p>{formatCurrency(ingredient.extendedCost)}</p>
                        <p className="text-xs text-muted-foreground">{formatCurrency(ingredient.unitCost)} / {ingredient.unit}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </main>
  );
}
