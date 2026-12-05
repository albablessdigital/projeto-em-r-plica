import { placeText } from "@/lib/supplier-model";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Glasses, Sun, Eye, Package, Stamp, Cog, Ship, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { categories, type CategoryId } from "@/data/categories";
import { searchQuery } from "@/lib/supplier-queries";
import { useDebounced } from "@/hooks/use-debounced";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead(undefined),
  component: Index,
});

const icons: Record<CategoryId, typeof Glasses> = {
  armacoes: Glasses,
  solares: Sun,
  lentes: Eye,
  acessorios: Package,
  gravacao: Stamp,
  maquinas: Cog,
  importacao: Ship,
};

function Index() {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim(), 350);
  const search = useQuery(searchQuery(debounced));
  const results = search.data ?? [];
  const grid = categories.filter((c) => c.id !== "importacao");

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">O que você precisa?</h1>

      <ul className="grid grid-cols-2 gap-3">
        {grid.map((c) => {
          const Icon = icons[c.id];
          return (
            <li key={c.id}>
              <Link
                to="/categoria/$id"
                params={{ id: c.id }}
                className="flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-xl border-2 border-border bg-card p-3 text-center text-lg font-bold leading-tight active:bg-muted"
              >
                <Icon className="size-10 text-primary" aria-hidden />
                {c.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <Link
        to="/categoria/$id"
        params={{ id: "importacao" }}
        className="flex min-h-[60px] items-center justify-center gap-3 rounded-xl bg-accent px-4 text-lg font-bold text-accent-foreground"
      >
        <Ship className="size-7" aria-hidden />
        Importar da China
      </Link>

      <div className="space-y-2">
        <label htmlFor="busca" className="block text-lg font-bold">
          Procurar pelo nome
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite o nome"
            className="min-h-14 w-full rounded-xl border-2 border-input bg-card pr-3 pl-11 text-lg outline-hidden focus:border-primary"
          />
        </div>
        {query.trim() !== "" && (
          <ul className="space-y-2" aria-live="polite">
            {(search.isFetching || debounced !== query.trim()) && <li className="py-2">Procurando...</li>}
            {search.isError && <li className="py-2">Não deu para procurar. Confira sua internet.</li>}
            {search.isSuccess && debounced === query.trim() && !search.isFetching && results.length === 0 && (
              <li className="py-2">Nenhum fornecedor com esse nome.</li>
            )}
            {results.map((s) => (
              <li key={s.id}>
                <Link
                  to="/fornecedor/$id"
                  params={{ id: s.id }}
                  className="flex min-h-14 flex-col justify-center rounded-xl border-2 border-border bg-card px-4 py-2"
                >
                  <span className="font-bold">{s.name}</span>
                  <span className="text-muted-foreground">
                    {placeText(s)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
