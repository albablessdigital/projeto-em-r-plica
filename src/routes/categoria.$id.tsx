import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { categories, categoryLabel, normalizeText } from "@/data/categories";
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
  component: CategoryRoute,
  pendingComponent: () => <Loading />,
  notFoundComponent: () => <p className="text-lg">Categoria não encontrada.</p>,
  errorComponent: () => <ErrorState />,
});

// key: ao trocar de categoria, limpa a busca e o filtro de estado.
function CategoryRoute() {
  const { id } = Route.useParams();
  return <CategoryPage key={id} id={id} />;
}

function CategoryPage({ id }: { id: string }) {
  const { label } = Route.useLoaderData();
  const { data: list } = useSuspenseQuery(categoryQuery(id));
  const [text, setText] = useState("");
  const [uf, setUf] = useState("");
  const ufs = [...new Set(list.map((s) => s.state).filter(Boolean))].sort();
  const masked = list.some((s) => s.masked);
  const t = normalizeText(text);
  const shown = list.filter((s) => (!uf || s.state === uf) && (!t || normalizeText(`${s.name} ${s.city} ${s.state} ${s.subcategories.join(" ")}`).includes(t)));
  const contacts = useContacts(list.map((s) => s.id));
  return (
    <div className="space-y-5">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-primary">
        <ArrowLeft className="size-6" aria-hidden /> Voltar
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{label}</h1>
        {list.length > 0 && <p className="mt-1 text-base text-muted-foreground">{list.length} {list.length === 1 ? "fornecedor" : "fornecedores"}</p>}
      </div>
      <nav aria-label="Categorias">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link
                to="/categoria/$id"
                params={{ id: c.id }}
                aria-current={c.id === id ? "page" : undefined}
                className={`flex min-h-12 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap shadow-sm ${c.id === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {list.length > 6 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            aria-label={`Procurar em ${label}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={masked ? "Procurar por produto" : "Nome, cidade ou produto"}
            className="min-h-14 w-full rounded-xl border-2 border-border bg-card pr-3 pl-11 text-base outline-hidden focus:border-primary"
          />
        </div>
      )}
      {ufs.length > 1 && (
        <ul aria-label="Filtrar por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {["", ...ufs].map((u) => (
            <li key={u || "todos"} className="shrink-0">
              <button
                type="button"
                onClick={() => setUf(u)}
                aria-pressed={uf === u}
                className={`flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold ${uf === u ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
              >
                {u || "Todos"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length === 0 ? (
        <p className="text-lg">Ainda não temos fornecedores aqui. Volte em breve.</p>
      ) : shown.length === 0 ? (
        <p className="text-lg">Nenhum fornecedor encontrado. Tente outra palavra{uf ? " ou limpe o filtro de estado" : ""}.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id}>
              <SupplierCard supplier={s} phones={contacts.canSee ? (contacts.map[s.id] ?? []) : undefined} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
