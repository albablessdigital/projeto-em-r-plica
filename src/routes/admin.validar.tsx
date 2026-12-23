import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageCircle, Phone } from "lucide-react";
import { brand, whatsappLink } from "@/config/brand";
import { hideSuppliers, listAdminSuppliers, markPhone, parseChecks, removePhone, type PhoneCheck } from "@/lib/admin-data";
import { formatPhone, waDigits } from "@/lib/supplier-model";
import { ErrorState, Loading } from "@/components/States";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/validar")({
  component: Validate,
});

type Row = { key: string; supplierId: string; name: string; number: string; whatsapp: boolean; status: PhoneCheck | undefined };
type Filter = "todos" | "pendentes" | "ok" | "bad";

const checkMessage = (name: string) =>
  `Olá! Tudo bem? Aqui é do ${brand.name}, um catálogo de fornecedores para óticas. Estamos conferindo os contatos. Este é o WhatsApp da ${name}?`;

function Validate() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "suppliers"], queryFn: listAdminSuppliers });
  const [filter, setFilter] = useState<Filter>("pendentes");
  const [opened, setOpened] = useState<Row | null>(null);
  const [asking, setAsking] = useState<Row | null>(null);

  // Ao voltar do WhatsApp, pergunta se o número funcionou.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === "visible" && opened) {
        setAsking(opened);
        setOpened(null);
      }
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [opened]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const mark = useMutation({
    mutationFn: (v: { row: Row; status: PhoneCheck }) => markPhone(v.row.supplierId, v.row.number, v.status),
    onSuccess: () => void refresh(),
    onError: () => toast.error("Não foi possível salvar."),
  });
  const remove = useMutation({
    // Um por vez: dois números do mesmo fornecedor gravam na mesma anotação.
    mutationFn: async (rows: Row[]) => {
      for (const r of rows) await removePhone(r.supplierId, r.number);
    },
    onSuccess: (_d, rows) => { toast.success(`${rows.length} números removidos.`); void refresh(); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
    onError: () => toast.error("Não foi possível remover."),
  });
  const hide = useMutation({
    mutationFn: hideSuppliers,
    onSuccess: (_d, ids) => { toast.success(`${ids.length} fornecedores ocultados.`); void refresh(); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
    onError: () => toast.error("Não foi possível ocultar."),
  });

  const { rows, noNumber } = useMemo(() => {
    const out: Row[] = [];
    const none: { id: string; name: string }[] = [];
    for (const s of q.data ?? []) {
      const checks = parseChecks(s.supplier_notes?.contact_status);
      const phones = [...s.supplier_phones].sort((a, b) => a.position - b.position);
      const valid = phones.filter((p) => checks[p.number] !== "bad");
      if (s.published && valid.length === 0) none.push({ id: s.id, name: s.name });
      for (const p of phones) {
        out.push({ key: `${s.id}|${p.number}`, supplierId: s.id, name: s.name, number: p.number, whatsapp: p.is_whatsapp, status: checks[p.number] });
      }
    }
    return { rows: out, noNumber: none };
  }, [q.data]);

  if (q.isLoading) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;

  const count = (f: Filter) => rows.filter((r) => (f === "todos" ? true : f === "pendentes" ? !r.status : r.status === f)).length;
  const list = rows.filter((r) => (filter === "todos" ? true : filter === "pendentes" ? !r.status : r.status === filter));
  const bad = rows.filter((r) => r.status === "bad");
  const tabs: { id: Filter; label: string }[] = [
    { id: "pendentes", label: "Falta conferir" },
    { id: "ok", label: "Funcionou" },
    { id: "bad", label: "Não funcionou" },
    { id: "todos", label: "Todos" },
  ];

  const open = (r: Row) => {
    setOpened(r);
    window.open(whatsappLink(waDigits(r.number), checkMessage(r.name)), "_blank", "noopener");
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Validar contatos</h1>
        <p className="text-muted-foreground">
          Toque em "Enviar mensagem", mande a mensagem no WhatsApp e volte aqui. Uma mensagem de cada vez, sem envio automático.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            aria-pressed={filter === t.id}
            className={`min-h-11 rounded-full border px-4 font-bold ${filter === t.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
          >
            {t.label} ({count(t.id)})
          </button>
        ))}
      </div>

      {(bad.length > 0 || noNumber.length > 0) && (
        <div className="space-y-2 rounded-xl border border-border bg-secondary p-3">
          <p className="font-bold">Limpeza</p>
          <div className="flex flex-wrap gap-2">
            {bad.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger className="min-h-11 rounded-lg border-2 border-destructive px-3 font-bold text-destructive">
                  Remover os {bad.length} números que não funcionaram
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remover {bad.length} números?</AlertDialogTitle>
                    <AlertDialogDescription>Eles saem dos fornecedores. Não dá para desfazer.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove.mutate(bad)}>Remover</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {noNumber.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger className="min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary">
                  Ocultar {noNumber.length === 1 ? "o fornecedor" : `os ${noNumber.length} fornecedores`} sem número válido
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Ocultar {noNumber.length} fornecedores?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Saem da vitrine, mas continuam no painel. {noNumber.slice(0, 8).map((n) => n.name).join(", ")}
                      {noNumber.length > 8 ? "..." : ""}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => hide.mutate(noNumber.map((n) => n.id))}>Ocultar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <p className="py-6 text-lg">Nada por aqui.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {list.map((r) => (
            <li key={r.key} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-bold">{r.name}</p>
                <p className="text-lg">
                  {formatPhone(r.number)} <span className="text-sm text-muted-foreground">{r.whatsapp ? "WhatsApp" : "Telefone"}</span>
                </p>
                {r.status === "ok" && <p className="font-bold text-primary">Funcionou</p>}
                {r.status === "bad" && <p className="font-bold text-destructive">Não funcionou</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {r.whatsapp ? (
                  <button onClick={() => open(r)} className="flex min-h-12 items-center gap-2 rounded-lg bg-whatsapp px-3 font-bold text-whatsapp-foreground">
                    <MessageCircle className="size-5" aria-hidden /> Enviar mensagem
                  </button>
                ) : (
                  <a href={`tel:+${waDigits(r.number)}`} className="flex min-h-12 items-center gap-2 rounded-lg border-2 border-primary px-3 font-bold text-primary">
                    <Phone className="size-5" aria-hidden /> Ligar
                  </a>
                )}
                <button onClick={() => mark.mutate({ row: r, status: "ok" })} className="min-h-12 rounded-lg border-2 border-input px-3 font-bold">Funcionou</button>
                <button onClick={() => mark.mutate({ row: r, status: "bad" })} className="min-h-12 rounded-lg border-2 border-input px-3 font-bold">Não</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {asking && (
        <div role="dialog" aria-modal="true" aria-label="Este número funcionou?" className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-primary bg-card p-4 shadow-2xl">
          <div className="mx-auto max-w-xl space-y-3">
            <p className="text-xl font-bold">Este número funcionou?</p>
            <p className="text-lg">{asking.name} · {formatPhone(asking.number)}</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => { mark.mutate({ row: asking, status: "ok" }); setAsking(null); }} className="min-h-14 rounded-xl bg-whatsapp text-lg font-bold text-whatsapp-foreground">Sim</button>
              <button onClick={() => { mark.mutate({ row: asking, status: "bad" }); setAsking(null); }} className="min-h-14 rounded-xl border-2 border-destructive text-lg font-bold text-destructive">Não</button>
              <button onClick={() => setAsking(null)} className="min-h-14 rounded-xl border-2 border-input text-lg font-bold">Depois</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
