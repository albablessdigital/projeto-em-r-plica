import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { categoryLabel } from "@/data/categories";
import { useContacts } from "@/hooks/use-contacts";
import { SupplierCard } from "@/components/SupplierCard";
import { ErrorState, Loading } from "@/components/States";
import { categoryQuery } from "@/lib/supplier-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/categoria/$id")({
  loader: async ({ params, context }) => {
    const label = categoryLabel(params.id);
    if (!label) throw notFound();
    await context.queryClient.ensureQueryData(categoryQuery(params.id));
    return { label };
  },
  head: ({ loaderData }) => pageHead(loaderData?.label ?? "Categoria"),
  component: CategoryPage,
  pendingComponent: () => <Loading />,
  notFoundComponent: () => <p className="text-lg">Categoria não encontrada.</p>,
  errorComponent: () => <ErrorState />,
});

function CategoryPage() {
  const { id } = Route.useParams();
  const { label } = Route.useLoaderData();
  const { data: list } = useSuspenseQuery(categoryQuery(id));
  const contacts = useContacts(list.map((s) => s.id));
  return (
    <div className="space-y-5">
      <Link to="/" className="inline-flex min-h-12 items-center gap-2 text-lg font-bold text-primary">
        <ArrowLeft className="size-6" aria-hidden /> Voltar
      </Link>
      <h1 className="text-3xl font-bold">{label}</h1>
      {list.length === 0 ? (
        <p className="text-lg">Ainda não temos fornecedores aqui. Volte em breve.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((s) => (
            <li key={s.id}>
              <SupplierCard supplier={s} phones={contacts.loggedIn ? (contacts.map[s.id] ?? []) : undefined} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
