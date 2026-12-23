import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import { SupplierRow } from "@/components/SupplierRow";
import { brand, money, sellMessage, whatsappLink } from "@/config/brand";
import { isFreeCategory } from "@/config/masking";
import { categories } from "@/data/categories";
import { useAccess } from "@/hooks/use-access";
import { useContacts } from "@/hooks/use-contacts";
import { useDebounced } from "@/hooks/use-debounced";
import { useRecent } from "@/hooks/use-recent";
import { pageHead } from "@/lib/head";
import { placeText } from "@/lib/supplier-model";
import { countsQuery, savedQuery, searchQuery } from "@/lib/supplier-queries";

export const Route = createFileRoute("/")({
  head: () => pageHead(undefined),
  component: Index,
});

// As letras diminuem como na tabela do exame de vista, sem ficar pequenas demais.
const sizes = ["text-[2.25rem]", "text-[2.05rem]", "text-[1.95rem]", "text-[1.8rem]", "text-[1.7rem]", "text-[1.6rem]", "text-[1.6rem]"];

function Index() {
  const { hasAccess } = useAccess();
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim(), 350);
  const search = useQuery(searchQuery(debounced));
  const counts = useQuery(countsQuery());
  const total = counts.data ? Object.values(counts.data).reduce((a, b) => a + b, 0) : undefined;
  const results = search.data ?? [];
  const searching = query.trim() !== "";
  const waiting = search.isFetching || debounced !== query.trim();

  return (
    <div className="space-y-6">
      <section className="-mx-4 -mt-5 bg-navy px-4 pt-2 pb-6 text-white md:mx-0 md:mt-0 md:rounded-xl md:px-8 md:py-8">
        {!hasAccess && (
          <div className="pb-4">
            <h1 className="text-[2.3rem] leading-none md:text-5xl">O que falta na sua ótica?</h1>
            <p className="mt-2 text-white/80">{total ? `${total} fornecedores` : "Fornecedores"} do Brasil e da China. Fale direto no WhatsApp.</p>
          </div>
        )}
        <label htmlFor="busca" className="sr-only">Procurar fornecedor</label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={hasAccess ? "Nome, cidade ou produto" : "Procurar produto"}
            className="min-h-14 w-full rounded-lg border-2 border-transparent bg-card pr-3 pl-12 text-base text-foreground outline-hidden focus:border-accent"
          />
        </div>
      </section>

      {searching ? (
        <ul aria-live="polite">
          {waiting && <li className="py-2">Procurando...</li>}
          {search.isError && !waiting && <li className="py-2">Não deu para procurar. Confira sua internet.</li>}
          {search.isSuccess && !waiting && results.length === 0 && <li className="py-2">Nenhum fornecedor encontrado. Tente outra palavra.</li>}
          {!waiting &&
            results.map((s) => (
              <li key={s.id}>
                <Link to="/fornecedor/$id" params={{ id: s.id }} className="flex min-h-14 items-center gap-3 border-b border-border py-3">
                  <span className="flex-1">
                    <span className="block font-display text-xl leading-tight">{s.name}</span>
                    <span className="block text-[15px] text-muted-foreground">{placeText(s) || s.tags.join(", ")}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
        </ul>
      ) : (
        <>
          {hasAccess && <Recent />}
          <section aria-label="Categorias">
            {hasAccess && <h2 className="pb-1 text-2xl">Categorias</h2>}
            <ul className={hasAccess ? "" : "-mt-4"}>
              {categories.map((c, i) => (
                <li key={c.id}>
                  <Link to="/categoria/$id" params={{ id: c.id }} className="flex min-h-[58px] items-center gap-3 border-b border-border">
                    <span className={`flex-1 font-display leading-none ${sizes[i] ?? "text-[1.6rem]"}`}>{c.short}</span>
                    {!hasAccess && isFreeCategory(c.id) && <span className="font-bold text-whatsapp">grátis</span>}
                    <span className="min-w-6 text-right text-muted-foreground">{counts.data?.[c.id] ?? ""}</span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {!hasAccess && (
            <p className="text-muted-foreground">
              Acesso a todos: <b className="text-foreground">{money(brand.prices.acesso.pix)} no Pix, uma vez só.</b> Só o PDF: {money(brand.prices.pdf.pix)}.
              <Link to="/entrar" className="flex min-h-11 items-center font-bold text-primary">Como funciona</Link>
            </p>
          )}
        </>
      )}

      <footer className="flex flex-wrap gap-x-6 border-t border-border pt-3 text-[15px] text-muted-foreground">
        <a href={whatsappLink(brand.supportWhatsapp, sellMessage)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center underline">
          Vende para óticas? Cadastre sua empresa
        </a>
        <Link to="/ajuda" className="flex min-h-12 items-center underline">Ajuda</Link>
        <Link to="/privacidade" className="flex min-h-12 items-center underline">Privacidade e termos</Link>
      </footer>
    </div>
  );
}

// Últimos fornecedores chamados no WhatsApp neste celular.
function Recent() {
  const ids = useRecent();
  const { data } = useQuery({ ...savedQuery(ids), enabled: ids.length > 0 });
  const contacts = useContacts(ids);
  const list = ids.flatMap((id) => data?.find((s) => s.id === id) ?? []);
  if (!list.length) return null;
  return (
    <section aria-labelledby="recentes">
      <h2 id="recentes" className="text-2xl">Você chamou por último</h2>
      {list.map((s) => (
        <SupplierRow key={s.id} supplier={s} phones={contacts.map[s.id] ?? []} />
      ))}
    </section>
  );
}
