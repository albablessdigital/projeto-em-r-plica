import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { NameChart } from "@/components/NameChart";
import { ErrorState, Loading } from "@/components/States";
import { listWithoutPhoto, saveChartText, type NoPhotoSupplier } from "@/lib/admin-data";
import { CHART_LINES, CHART_MAX, defaultChart } from "@/lib/name-chart";

export const Route = createFileRoute("/admin/sem-foto")({ component: NoPhoto });

function NoPhoto() {
  const q = useQuery({ queryKey: ["admin", "no-photo"], queryFn: listWithoutPhoto });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl">Sem foto ({q.data.length})</h1>
        <p className="mt-1 text-muted-foreground">
          Escreva as palavras que aparecem no lugar da foto, no app e no PDF. Deixe tudo vazio para usar a sugestão.
        </p>
      </div>
      {q.data.length === 0 && <p>Todos os fornecedores têm foto.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {q.data.map((s) => (
          <li key={s.id}>
            <Editor s={s} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const pad = (text: string | null) => {
  const lines = (text ?? "").split("\n");
  return Array.from({ length: CHART_LINES }, (_, i) => lines[i] ?? "");
};

function Editor({ s }: { s: NoPhotoSupplier }) {
  const qc = useQueryClient();
  const [lines, setLines] = useState(() => pad(s.chart_text));
  const hint = defaultChart(s.name);
  const text = lines.map((l) => l.trim()).filter(Boolean).join("\n");
  const changed = text !== (s.chart_text ?? "");
  const save = useMutation({
    mutationFn: () => saveChartText(s.id, text || null),
    onSuccess: async () => {
      toast.success("Salvo");
      setLines(pad(text));
      await qc.invalidateQueries({ queryKey: ["admin", "no-photo"] });
      void qc.invalidateQueries({ queryKey: ["suppliers"] });
    },
    onError: () => toast.error("Não salvou. Confira sua internet."),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-3 rounded-lg border-2 border-border p-4"
    >
      <p className="font-bold">
        {s.name} {!s.published && <span className="font-normal text-muted-foreground">(oculto)</span>}
      </p>
      <div className="flex gap-4">
        <NameChart name={s.name} text={text} className="h-[152px] w-32 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          {lines.map((l, i) => (
            <input
              key={i}
              aria-label={`Linha ${i + 1} de ${s.name}`}
              value={l}
              maxLength={CHART_MAX}
              placeholder={text ? `Linha ${i + 1}` : (hint[i] ?? `Linha ${i + 1}`)}
              onChange={(e) => setLines(lines.map((x, j) => (j === i ? e.target.value : x)))}
              className="min-h-11 w-full rounded-lg border-2 border-border bg-card px-3 uppercase outline-hidden placeholder:text-muted-foreground/60 focus:border-primary"
            />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={!changed || save.isPending} className="min-h-12 flex-1 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">
          {save.isPending ? "Salvando..." : changed ? "Salvar" : "Salvo"}
        </button>
        <Link to="/admin/fornecedor/$id" params={{ id: s.id }} className="flex min-h-12 items-center px-2 font-bold text-primary">
          Subir foto
        </Link>
      </div>
    </form>
  );
}
