import { brand } from "@/config/brand";
import type { Plan } from "@/lib/payment-rules";

// As duas formas de comprar. O completo vem primeiro e já marcado.
export function PlanPicker({ value, onChange, total }: { value: Plan; onChange: (p: Plan) => void; total: number | undefined }) {
  const all = total ? `Os ${total} fornecedores` : "Todos os fornecedores";
  const plans: { id: Plan; title: string; price: string; text: string }[] = [
    { id: "acesso", title: "Acesso + PDF", price: brand.accessPrice, text: `${all} no app, sempre atualizados, e o PDF de brinde.` },
    { id: "pdf", title: "Só o PDF", price: brand.pdfPrice, text: `${brand.pdfSuppliers}${total ? ` dos ${total}` : ""} fornecedores, a nossa seleção, para guardar ou imprimir. Sem o app.` },
  ];
  return (
    <fieldset className="space-y-2.5">
      <legend className="sr-only">Escolha o que comprar</legend>
      {plans.map((p) => (
        <label
          key={p.id}
          className={`flex cursor-pointer gap-3 rounded-lg border-2 p-4 ${value === p.id ? "border-primary bg-secondary" : "border-border"}`}
        >
          <input type="radio" name="plano" value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} className="mt-1 size-5 shrink-0 accent-primary" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-[17px] font-bold">{p.title}</span>
              <span className={`font-display leading-none whitespace-nowrap ${p.id === "acesso" ? "text-3xl" : "text-2xl"}`}>{p.price}</span>
            </span>
            <span className="mt-1 block text-[15px] leading-snug text-muted-foreground">{p.text}</span>
          </span>
        </label>
      ))}
      <p className="text-[15px] text-muted-foreground">Pagamento único no Pix, sem mensalidade.</p>
    </fieldset>
  );
}
