import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { categoryLabel, normalizeText } from "@/data/categories";
import { deleteSupplier, listAdminSuppliers, publishMany, setPublished } from "@/lib/admin-data";
import { ErrorState, Loading } from "@/components/States";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/")({
  component: AdminList,
});

function AdminList() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "suppliers"], queryFn: listAdminSuppliers });
  const [text, setText] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);

  const publish = useMutation({
    mutationFn: (v: { id: string; published: boolean }) => setPublished(v.id, v.published),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }).then(() => qc.invalidateQueries({ queryKey: ["suppliers"] })),
    onError: () => toast.error("Não foi possível alterar."),
  });
  const publishClean = useMutation({
    mutationFn: publishMany,
    onSuccess: (_d, ids) => {
      toast.success(`${ids.length} fornecedores publicados.`);
      void qc.invalidateQueries({ queryKey: ["admin"] });
      void qc.invalidateQueries({ queryKey: ["suppliers"] });
    },
    onError: () => toast.error("Não foi possível publicar."),
  });
  const remove = useMutation({
    mutationFn: deleteSupplier,
    onSuccess: () => { toast.success("Fornecedor excluído."); void qc.invalidateQueries({ queryKey: ["admin"] }); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
    onError: () => toast.error("Não foi possível excluir."),
  });

  if (q.isLoading) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;

  const cleanHidden = (q.data ?? []).filter((s) => !s.published && (s.supplier_notes?.pending.length ?? 0) === 0);
  const t = normalizeText(text);
  const rows = (q.data ?? []).filter(
    (s) =>
      (!t || normalizeText(`${s.name} ${s.id} ${s.city}`).includes(t)) &&
      (!onlyPending || (s.supplier_notes?.pending.length ?? 0) > 0),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Fornecedores ({q.data?.length ?? 0})</h1>
        <Link to="/admin/fornecedor/$id" params={{ id: "novo" }} className="ml-auto flex min-h-12 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">
          Novo fornecedor
        </Link>
      </div>
      <Coverage suppliers={(q.data ?? []).filter((s) => s.published)} />
      {cleanHidden.length > 0 && (
        <AlertDialog>
          <AlertDialogTrigger className="min-h-12 rounded-xl bg-whatsapp px-4 font-bold text-whatsapp-foreground">
            Publicar os {cleanHidden.length} sem pendência
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Publicar {cleanHidden.length} fornecedores?</AlertDialogTitle>
              <AlertDialogDescription>
                Eles passam a aparecer na vitrine. Os que têm pendência continuam ocultos.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => publishClean.mutate(cleanHidden.map((s) => s.id))}>Publicar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <input type="search" aria-label="Buscar" placeholder="Buscar por nome, id ou cidade" value={text} onChange={(e) => setText(e.target.value)} className="min-h-12 flex-1 rounded-xl border-2 border-input bg-card px-3" />
        <label className="flex min-h-12 items-center gap-2 font-bold">
          <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} className="size-6" />
          Com pendência
        </label>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-lg">Nenhum fornecedor encontrado.</p>
      ) : (
        <ul className="divide-y-2 divide-border rounded-xl border-2 border-border bg-card">
          {rows.map((s) => {
            const pending = s.supplier_notes?.pending ?? [];
            return (
              <li key={s.id} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate font-bold">{s.name} {s.featured && <span className="rounded bg-accent px-2 text-sm text-accent-foreground">destaque</span>}</p>
                  <p className="truncate text-muted-foreground">{s.id} · {categoryLabel(s.category) ?? s.category} · {s.city}/{s.state} · ordem {s.display_order}</p>
                  {pending.length > 0 && <p className="text-destructive">Pendências: {pending.join(" | ")}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => publish.mutate({ id: s.id, published: !s.published })}
                    className={`min-h-12 rounded-lg px-3 font-bold ${s.published ? "bg-whatsapp text-whatsapp-foreground" : "border-2 border-input"}`}
                  >
                    {s.published ? "Publicado" : "Oculto"}
                  </button>
                  <Link to="/admin/fornecedor/$id" params={{ id: s.id }} className="flex min-h-12 items-center rounded-lg border-2 border-primary px-3 font-bold text-primary">Editar</Link>
                  <AlertDialog>
                    <AlertDialogTrigger className="min-h-12 rounded-lg border-2 border-destructive px-3 font-bold text-destructive">Excluir</AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir {s.name}?</AlertDialogTitle>
                        <AlertDialogDescription>Isso apaga o fornecedor, telefones e observações. Não dá para desfazer.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(s.id)}>Excluir</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const REGIONS: { name: string; ufs: string[] }[] = [
  { name: "Nordeste", ufs: ["MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA"] },
  { name: "Sudeste", ufs: ["SP", "RJ", "MG", "ES"] },
  { name: "Sul", ufs: ["PR", "SC", "RS"] },
  { name: "Centro-Oeste", ufs: ["DF", "GO", "MT", "MS"] },
  { name: "Norte", ufs: ["AM", "PA", "AC", "RO", "RR", "AP", "TO"] },
];

/** Quantos fornecedores publicados existem por estado, para ver onde falta cobertura. */
function Coverage({ suppliers }: { suppliers: { state: string }[] }) {
  const count = (uf: string) => suppliers.filter((s) => s.state.trim().toUpperCase() === uf).length;
  const abroad = suppliers.filter((s) => !s.state.trim()).length;
  return (
    <details className="rounded-xl border-2 border-border bg-card p-3" open>
      <summary className="min-h-12 cursor-pointer py-2 text-lg font-bold">Cobertura por estado (publicados)</summary>
      <div className="space-y-3 pt-2">
        {REGIONS.map((r) => {
          const total = r.ufs.reduce((n, uf) => n + count(uf), 0);
          return (
            <div key={r.name}>
              <p className="font-bold">
                {r.name} <span className="font-normal text-muted-foreground">({total})</span>
              </p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {r.ufs.map((uf) => {
                  const n = count(uf);
                  return (
                    <li key={uf} className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${n === 0 ? "border-destructive text-destructive" : "border-border"}`}>
                      {uf} {n}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        <p className="text-sm text-muted-foreground">Fora do Brasil ou sem estado: {abroad}. Em vermelho: estados sem nenhum fornecedor.</p>
      </div>
    </details>
  );
}
