import { createFileRoute, Link } from "@tanstack/react-router";
import { LogoMark } from "@/components/LogoMark";
import { useState } from "react";
import { BadgeCheck, MessageCircle, Search, Smartphone, Store } from "lucide-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { categories } from "@/data/categories";
import { allQuery, countsQuery, searchQuery } from "@/lib/supplier-queries";
import { placeText } from "@/lib/supplier-model";
import { useDebounced } from "@/hooks/use-debounced";
import { useContacts } from "@/hooks/use-contacts";
import { SupplierCard } from "@/components/SupplierCard";
import { CategoryArt } from "@/components/CategoryArt";
import { brand, sellMessage, whatsappLink } from "@/config/brand";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead(undefined),
  component: Index,
});

// Vitrine mascarada: quem não pagou vê categorias e condições, sem nome/foto
// do fornecedor (categoria gratuita é a exceção). O Pix libera tudo.
function Index() {
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query.trim(), 350);
  const search = useQuery(searchQuery(debounced));
  const counts = useQuery(countsQuery());
  const all = useInfiniteQuery(allQuery());
  const items = all.data?.pages.flatMap((p) => p.items) ?? [];
  const featured = items.filter((s) => s.featured);
  const results = search.data ?? [];
  const searching = query.trim() !== "";
  const contacts = useContacts(items.map((s) => s.id));
  const total = counts.data ? Object.values(counts.data).reduce((a, b) => a + b, 0) : undefined;
  const phones = (id: string) => (contacts.canSee ? (contacts.map[id] ?? []) : undefined);

  return (
    <div className="space-y-12">
      {/* Proposta + busca + ação principal */}
      <section className="-mx-4 space-y-6 bg-primary px-5 pt-9 pb-8 text-primary-foreground md:mx-0 md:rounded-3xl md:px-10 md:py-12">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-[2rem] leading-[1.12] font-bold tracking-tight md:text-5xl md:leading-[1.08]">{brand.slogan}</h1>
          <p className="max-w-xl text-base leading-relaxed opacity-90 md:text-lg">
            Armações, lentes, solares e mais, de fornecedores de todo o Brasil.
            {total ? ` São ${total} fornecedores para você comparar.` : ""} Nome e contato de cada um são liberados com o acesso.
          </p>
        </div>
        <div className="max-w-2xl">
          <label htmlFor="busca" className="sr-only">Procurar fornecedor</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              id="busca"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Procurar por categoria ou produto"
              className="min-h-14 w-full rounded-xl border-2 border-transparent bg-card pr-3 pl-12 text-base text-foreground outline-hidden focus:border-accent"
            />
          </div>
          {searching && (
            <ul className="mt-2 space-y-2" aria-live="polite">
              {(search.isFetching || debounced !== query.trim()) && <li className="py-2">Procurando...</li>}
              {search.isError && <li className="py-2">Não deu para procurar. Confira sua internet.</li>}
              {search.isSuccess && debounced === query.trim() && !search.isFetching && results.length === 0 && (
                <li className="py-2">Nenhum fornecedor encontrado. Tente outra palavra.</li>
              )}
              {results.map((s) => (
                <li key={s.id}>
                  <Link
                    to="/fornecedor/$id"
                    params={{ id: s.id }}
                    className="flex min-h-14 flex-col justify-center rounded-xl bg-card px-4 py-2 text-foreground"
                  >
                    <span className="font-bold">{s.name}</span>
                    <span className="text-muted-foreground">{placeText(s) || s.tags.join(", ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <a
          href="#fornecedores"
          className="flex min-h-14 max-w-2xl items-center justify-center rounded-xl bg-accent px-4 text-base font-bold text-accent-foreground"
        >
          Ver fornecedores
        </a>
      </section>

      {/* Faixa de confiança */}
      <section aria-label="Como funciona" className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: MessageCircle, title: "WhatsApp direto", text: "Com o acesso liberado, você fala com o fornecedor sem intermediário." },
          { icon: BadgeCheck, title: "Pagamento único", text: `${brand.accessPrice} uma vez só, sem mensalidade.` },
          { icon: Smartphone, title: "Feito para o celular", text: "Botões grandes e linguagem simples." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
              <Icon className="size-6" aria-hidden />
            </span>
            <span>
              <span className="block text-base leading-snug font-bold">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{text}</span>
            </span>
          </div>
        ))}
      </section>

      {/* Categorias com contagem real */}
      <section aria-labelledby="categorias" className="space-y-4">
        <h2 id="categorias" className="text-2xl font-bold tracking-tight md:text-3xl">O que você procura?</h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {categories.map((c) => {
            const n = counts.data?.[c.id];
            return (
              <li key={c.id}>
                <Link
                  to="/categoria/$id"
                  params={{ id: c.id }}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm active:bg-secondary"
                >
                  <CategoryArt category={c.id} className="aspect-[16/7] w-full p-2" />
                  <span className="space-y-1 p-4">
                    <span className="block text-base leading-snug font-bold">{c.label}</span>
                    <span className="block text-sm leading-relaxed text-muted-foreground">{c.desc}</span>
                    {n !== undefined && (
                      <span className="block font-bold text-primary">
                        {n} {n === 1 ? "fornecedor" : "fornecedores"}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Destaques */}
      {featured.length > 0 && (
        <section aria-labelledby="destaques" className="space-y-4">
          <h2 id="destaques" className="text-2xl font-bold tracking-tight md:text-3xl">Fornecedores em destaque</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((s) => (
              <li key={s.id}>
                <SupplierCard supplier={s} phones={phones(s.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Preço em 3 passos */}
      <section aria-labelledby="preco" className="space-y-6 rounded-3xl bg-secondary p-5 md:p-8">
        <h2 id="preco" className="text-2xl font-bold tracking-tight md:text-3xl">Para falar com o fornecedor</h2>
        <div className="grid items-start gap-5 md:grid-cols-[1fr_auto]">
          <ol className="space-y-3">
            {[
              "Entre com sua conta Google",
              `Ative com Pix: ${brand.accessPrice}, pagamento único`,
              "Chame direto quem vende, no WhatsApp",
            ].map((t, i) => (
              <li key={t} className="flex items-center gap-3 text-base leading-snug">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card font-bold text-primary">{i + 1}</span> {t}
              </li>
            ))}
          </ol>
          <div className="rounded-2xl bg-card p-5 text-center shadow-sm md:min-w-64">
            <p className="text-muted-foreground">Acesso completo aos fornecedores</p>
            <p className="py-1 text-4xl font-extrabold tracking-tight">{brand.accessPrice}</p>
            <p className="pb-4 text-muted-foreground">uma vez só, sem mensalidade</p>
            <Link
              to="/entrar"
              className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-center text-base font-bold text-accent-foreground"
            >
              Liberar acesso
            </Link>
          </div>
        </div>
      </section>

      {/* Lista completa */}
      <section id="fornecedores" aria-labelledby="lista" className="scroll-mt-24 space-y-4">
        <h2 id="lista" className="text-2xl font-bold tracking-tight md:text-3xl">Todos os fornecedores</h2>
        <nav aria-label="Categorias">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {categories.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link
                  to="/categoria/$id"
                  params={{ id: c.id }}
                  className="flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold whitespace-nowrap shadow-sm active:bg-secondary"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div aria-live="polite">
          {all.isPending && <p className="py-2 text-lg">Carregando...</p>}
          {all.isError && <p className="py-2 text-lg">Não deu para carregar. Confira sua internet.</p>}
          {all.isSuccess && items.length === 0 && <p className="py-2 text-lg">Ainda não temos fornecedores aqui. Volte em breve.</p>}
          {items.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <li key={s.id}>
                  <SupplierCard supplier={s} phones={phones(s.id)} />
                </li>
              ))}
            </ul>
          )}
          {all.hasNextPage && (
            <button
              type="button"
              onClick={() => void all.fetchNextPage()}
              disabled={all.isFetchingNextPage}
              className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-primary text-base font-bold text-primary disabled:opacity-60"
            >
              {all.isFetchingNextPage ? "Carregando..." : "Ver mais fornecedores"}
            </button>
          )}
        </div>
      </section>

      {/* Cadastro de fornecedor */}
      <section className="space-y-4 rounded-3xl bg-primary p-5 text-primary-foreground md:p-8">
        <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight md:text-3xl">
          <Store className="size-8" aria-hidden /> Você vende para óticas?
        </h2>
        <p className="max-w-2xl text-base leading-relaxed opacity-90">
          Entre para a lista do {brand.name} e receba pedidos direto no seu WhatsApp, de óticas de todo o Brasil.
        </p>
        <a
          href={whatsappLink(brand.supportWhatsapp, sellMessage)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-14 max-w-md items-center justify-center rounded-xl bg-accent px-5 text-center text-base font-bold text-accent-foreground"
        >
          Quero cadastrar minha empresa
        </a>
      </section>

      <footer className="space-y-1.5 pb-2 text-center text-sm leading-relaxed text-muted-foreground">
        <LogoMark className="mx-auto size-12" />
        <p className="font-bold text-foreground">{brand.name}</p>
        <p>{brand.domain} · {brand.slogan}</p>
        <Link to="/privacidade" className="inline-flex min-h-11 items-center underline">
          Privacidade e termos de uso
        </Link>
      </footer>
    </div>
  );
}
