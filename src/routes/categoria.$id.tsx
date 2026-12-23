import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, Search } from "lucide-react";
import { categoryLabel, normalizeText } from "@/data/categories";
import { useContacts } from "@/hooks/use-contacts";
import { SupplierRow } from "@/components/SupplierRow";
import { brand, money } from "@/config/brand";
import { productTags } from "@/lib/supplier-text";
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
  const [tag, setTag] = useState("");
  const contacts = useContacts(list.map((s) => s.id));
  const masked = list.some((s) => s.masked);
  const ufs = [...new Set(list.map((s) => s.state).filter(Boolean))].sort();
  const count = new Map<string, number>();
  for (const s of list) for (const t of productTags(s)) if (t !== label) count.set(t, (count.get(t) ?? 0) + 1);
  const tags = [...count].filter(([, n]) => n > 1 && n < list.length).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
  const t = normalizeText(text);
  const shown = list.filter(
    (s) =>
      (!uf || s.state === uf) &&
      (!tag || productTags(s).includes(tag)) &&
      (!t || normalizeText(`${s.masked ? "" : s.name} ${s.city} ${s.state} ${s.subcategories.join(" ")}`).includes(t)),
  );
  return (
    <div className={`md:max-w-3xl ${masked ? "pb-24" : ""}`}>
      <Link to="/" className="-mt-2 inline-flex min-h-12 items-center gap-1.5 font-semibold text-primary">
        <ChevronLeft className="size-6" aria-hidden /> Início
      </Link>
      <h1 className="text-[2.6rem] leading-none">{label}</h1>
      <p className="mt-1 text-muted-foreground">
        {list.length} {list.length === 1 ? "fornecedor" : "fornecedores"}
      </p>
      {!masked && list.length > 6 && (
        <div className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              aria-label={`Procurar em ${label}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nome ou cidade"
              className="min-h-14 w-full rounded-lg border-2 border-border bg-card pr-3 pl-11 text-base outline-hidden focus:border-primary"
            />
          </div>
          {ufs.length > 1 && (
            <select
              aria-label="Filtrar por estado"
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className="min-h-14 rounded-lg border-2 border-border bg-card px-3 text-base font-semibold outline-hidden focus:border-primary"
            >
              <option value="">Estado</option>
              {ufs.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {tags.length > 1 && (
        <ul aria-label="Filtrar por produto" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {["", ...tags].map((x) => (
            <li key={x || "todos"} className="shrink-0">
              <button
                type="button"
                onClick={() => setTag(x)}
                aria-pressed={tag === x}
                className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold ${tag === x ? "border-navy bg-navy text-white" : "border-border bg-card"}`}
              >
                {x || "Todos"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length === 0 ? (
        <p className="py-4 text-lg">Ainda não temos fornecedores aqui. Volte em breve.</p>
      ) : shown.length === 0 ? (
        <p className="py-4 text-lg">Nenhum fornecedor encontrado. Tente outra palavra ou tire o filtro.</p>
      ) : (
        <ul className="mt-2">
          {shown.map((s) => (
            <li key={s.id}>
              <SupplierRow supplier={s} phones={contacts.canSee ? (contacts.map[s.id] ?? []) : undefined} />
            </li>
          ))}
        </ul>
      )}
      {masked && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-border bg-card px-4 py-3 shadow-[0_-6px_18px_rgba(12,31,63,.08)] md:bottom-0">
          <Link to="/entrar" className="mx-auto flex min-h-14 max-w-3xl items-center justify-center rounded-lg bg-primary px-4 text-lg font-bold text-primary-foreground">
            Liberar tudo por {money(brand.prices.acesso.pix)}
          </Link>
        </div>
      )}
    </div>
  );
}
