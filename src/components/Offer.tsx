import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { HiddenName } from "@/components/SupplierRow";
import { brand, money } from "@/config/brand";
import { countsQuery } from "@/lib/supplier-queries";
import { sellsText } from "@/lib/supplier-text";
import { chosenPlan, unlockTarget } from "@/lib/unlock-target";
import type { Supplier } from "@/lib/supplier-model";
import { useAccess } from "@/hooks/use-access";
import { PlanPicker } from "@/components/PlanPicker";
import type { Plan } from "@/lib/payment-rules";

// O que a pessoa leva e quanto custa, antes de entrar.
export function Offer({ supplier }: { supplier?: Supplier }) {
  const { user, hasPdf } = useAccess();
  const [plan, setPlan] = useState<Plan>("acesso");
  const { data: counts } = useQuery(countsQuery());
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;
  const free = counts?.["importacao"];
  const remember = () => {
    chosenPlan.set(hasPdf ? "acesso" : plan);
    if (supplier) unlockTarget.set(supplier.id);
  };
  const gains = [
    [plan === "pdf" ? `Nome e foto de ${brand.pdfSuppliers}${total ? ` dos ${total}` : ""}` : total ? `Nome e foto dos ${total}` : "Nome e foto de todos", "Você sabe com quem está falando"],
    ["WhatsApp e telefone", "A mensagem já vai pronta"],
    ["Endereço e mapa", "Para comprar pessoalmente"],
  ];
  return (
    <div className="space-y-4 md:max-w-xl">
      {supplier && (
        <div className="space-y-2 rounded-lg bg-secondary p-4">
          <p className="text-[15px] text-muted-foreground">Você quer falar com</p>
          <HiddenName id={supplier.id} />
          <p className="font-semibold">{sellsText(supplier, 3)}</p>
        </div>
      )}
      <h1 className="text-[2rem] leading-[1.02]">{supplier ? "Libere este e todos os outros" : "Fale direto com quem vende para ótica"}</h1>
      <ul>
        {gains.map(([title, text]) => (
          <li key={title} className="flex gap-3 border-b border-border py-2.5">
            <Check className="mt-0.5 size-6 shrink-0 text-primary" strokeWidth={3} aria-hidden />
            <span>
              <span className="block text-[17px] font-bold">{title}</span>
              <span className="block text-[15px] text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      {hasPdf ? (
        <p>
          <span className="block text-muted-foreground">Você já tem o PDF. Complete e leve o app:</span>
          <span className="font-display text-5xl leading-tight whitespace-nowrap">{money(brand.prices.upgrade.pix)}</span>{" "}
          <span className="text-muted-foreground">no Pix, ou {money(brand.prices.upgrade.card)} no cartão</span>
        </p>
      ) : (
        <PlanPicker value={plan} onChange={setPlan} total={total} />
      )}
      {supplier && plan === "pdf" && !hasPdf && (
        <p role="status" className="rounded-lg border-2 border-primary p-3 font-semibold">
          Este fornecedor pode não estar no PDF. Para falar com ele, escolha Acesso + PDF.
        </p>
      )}
      {user ? (
        <Link to="/entrar" onClick={remember} className="flex min-h-[58px] items-center justify-center rounded-lg bg-primary px-4 text-lg font-bold text-primary-foreground">
          Continuar para o pagamento
        </Link>
      ) : (
        <GoogleButton redirectTo="/entrar" label="Continuar com Google" onStart={remember} />
      )}
      <Link to="/categoria/$id" params={{ id: "importacao" }} className="flex min-h-12 items-center justify-center text-center font-bold text-primary">
        {free ? `Ver antes ${free} fornecedores grátis` : "Ver antes os fornecedores grátis"}
      </Link>
    </div>
  );
}
