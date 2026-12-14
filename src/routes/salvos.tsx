import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useContacts } from "@/hooks/use-contacts";
import { CategoryArt } from "@/components/CategoryArt";
import { SupplierCard } from "@/components/SupplierCard";
import { ErrorState, Loading } from "@/components/States";
import { useSaved } from "@/hooks/use-saved";
import { savedQuery } from "@/lib/supplier-queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/salvos")({
  head: () => pageHead("Salvos"),
  component: SavedPage,
});

function SavedPage() {
  const { saved, ready } = useSaved();
  const query = useQuery({ ...savedQuery(saved), enabled: ready && saved.length > 0 });
  const list = query.data ?? [];
  const contacts = useContacts(list.map((s) => s.id));
  const empty = ready && (saved.length === 0 || (query.isSuccess && list.length === 0));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Salvos</h1>
      <p className="text-muted-foreground">Ficam guardados só neste celular.</p>
      {(!ready || query.isLoading) && <Loading />}
      {query.isError && <ErrorState onRetry={() => void query.refetch()} />}
      {empty && (
        <div className="space-y-4">
          <CategoryArt category="armacoes" className="aspect-[2/1] w-full rounded-2xl p-3" />
          <p className="text-base font-bold">Você ainda não salvou nenhum fornecedor.</p>
          <p className="text-base leading-relaxed text-muted-foreground">Toque em "Salvar" no perfil do fornecedor para guardar aqui.</p>
          <Link to="/" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground">
            Procurar fornecedores
          </Link>
        </div>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <li key={s.id}>
            <SupplierCard supplier={s} phones={contacts.loggedIn ? (contacts.map[s.id] ?? []) : undefined} />
          </li>
        ))}
      </ul>
    </div>
  );
}
