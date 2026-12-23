import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useContacts } from "@/hooks/use-contacts";
import { CategoryArt } from "@/components/CategoryArt";
import { SupplierRow } from "@/components/SupplierRow";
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
      <h1 className="text-[2.4rem]">Salvos</h1>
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
      <ul className="md:max-w-3xl">
        {list.map((s) => (
          <li key={s.id}>
            <SupplierRow supplier={s} phones={contacts.canSee ? (contacts.map[s.id] ?? []) : undefined} />
          </li>
        ))}
      </ul>
    </div>
  );
}
