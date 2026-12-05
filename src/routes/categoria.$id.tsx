import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { categoryLabel, suppliers } from "@/data/suppliers";
import { SupplierCard } from "@/components/SupplierCard";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/categoria/$id")({
  loader: ({ params }) => {
    const label = categoryLabel(params.id);
    if (!label) throw notFound();
    return { label, list: suppliers.filter((s) => s.category === params.id) };
  },
  head: ({ loaderData }) => pageHead(loaderData?.label ?? "Categoria"),
  component: CategoryPage,
  notFoundComponent: () => <p className="text-lg">Categoria não encontrada.</p>,
  errorComponent: () => <p className="text-lg">Não foi possível abrir esta página.</p>,
});

function CategoryPage() {
  const { label, list } = Route.useLoaderData();
  return (
    <div className="space-y-5">
      <Link to="/" className="inline-flex min-h-12 items-center gap-2 text-lg font-bold text-primary">
        <ArrowLeft className="size-6" aria-hidden /> Voltar
      </Link>
      <h1 className="text-3xl font-bold">{label}</h1>
      {list.length === 0 ? (
        <p className="text-lg">Ainda não temos fornecedores aqui.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((s) => (
            <li key={s.id}>
              <SupplierCard supplier={s} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
