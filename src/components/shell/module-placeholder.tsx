import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  items: string[];
};

export function ModulePlaceholder({ title, description, items }: ModulePlaceholderProps) {
  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground md:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit" })}>
          <ArrowLeft className="size-4" />
          Volver
        </Link>
        <div>
          <p className="text-sm text-muted-foreground">Phase 0 foundation</p>
          <h1 className="text-3xl font-semibold tracking-normal">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Preparado para Phase 1+</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <div key={item} className="rounded-md border border-border bg-card px-4 py-3 text-sm">
                {item}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
