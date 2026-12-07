import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { categories } from "@/data/categories";
import { allQuery, searchQuery } from "@/lib/supplier-queries";
import { placeText } from "@/lib/supplier-model";
import { useDebounced } from "@/hooks/use-debounced";
import { useContacts } from "@/hooks/use-contacts";
import { useAccess } from "@/hooks/use-access";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SupplierCard } from "@/components/SupplierCard";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead(undefined),
  component: Index,
});

function Index() {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim(), 350);
  const search = useQuery(searchQuery(debounced));
  const all = useInfiniteQuery(allQuery());
  const items = all.data?.pages.flatMap((p) => p.items) ?? [];
  const results = search.data ?? [];
  const searching = query.trim() !== "";
  const contacts = useContacts(items.map((s) => s.id));
  // Primeira visita de quem não entrou: mostra a tela de boas-vindas uma vez.
  const { user } = useAccess();
  const navigate = useNavigate();
  useEffect(() => {
    if (user !== null) return;
    try {
      if (!localStorage.getItem("ox-welcome")) void navigate({ to: "/entrar", replace: true });
    } catch { /* sem armazenamento */ }
  }, [user, navigate]);

  return (
    <div className="space-y-5">
      <div className="space-y-1 rounded-2xl bg-secondary px-5 py-5">
        <h1 className="text-3xl leading-tight font-bold">Fornecedores para a sua ótica</h1>
        <p className="text-lg text-muted-foreground">Armações, lentes, solares e mais. Entre e chame direto no WhatsApp.</p>
      </div>

      <div>
        <label htmlFor="busca" className="sr-only">Procurar fornecedor</label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar fornecedor"
            className="min-h-14 w-full rounded-xl border-2 border-border bg-card pr-3 pl-11 text-lg outline-hidden focus:border-primary"
          />
        </div>
      </div>

      <nav aria-label="Categorias">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link
                to="/categoria/$id"
                params={{ id: c.id }}
                className="flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-base font-bold whitespace-nowrap shadow-sm active:bg-secondary"
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {searching ? (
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
                className="flex min-h-14 flex-col justify-center rounded-xl border border-border bg-card px-4 py-2"
              >
                <span className="font-bold">{s.name}</span>
                <span className="text-muted-foreground">{placeText(s)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section aria-live="polite">
          {all.isPending && <p className="py-2">Carregando...</p>}
          {all.isError && <p className="py-2">Não deu para carregar. Confira sua internet.</p>}
          {all.isSuccess && items.length === 0 && <p className="py-2 text-lg">Ainda não temos fornecedores aqui. Volte em breve.</p>}
          {items.length > 0 && (
            <ul className="space-y-4">
              {items.map((s) => (
                <li key={s.id}>
                  <SupplierCard supplier={s} phones={contacts.loggedIn ? (contacts.map[s.id] ?? []) : undefined} />
                </li>
              ))}
            </ul>
          )}
          {all.hasNextPage && (
            <button
              type="button"
              onClick={() => void all.fetchNextPage()}
              disabled={all.isFetchingNextPage}
              className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-primary text-lg font-bold text-primary disabled:opacity-60"
            >
              {all.isFetchingNextPage ? "Carregando..." : "Ver mais fornecedores"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
