import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { HiddenName } from "@/components/SupplierRow";
import { brand } from "@/config/brand";
import { countsQuery } from "@/lib/supplier-queries";
import { productTags } from "@/lib/supplier-text";
import { unlockTarget } from "@/lib/unlock-target";
import type { Supplier } from "@/lib/supplier-model";
import { useUser } from "@/hooks/use-user";

// O que a pessoa leva e quanto custa, antes de entrar.
export function Offer({ supplier }: { supplier?: Supplier }) {
  const user = useUser();
  const { data: counts } = useQuery(countsQuery());
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;
  const free = counts?.["importacao"];
  const remember = () => (supplier ? unlockTarget.set(supplier.id) : undefined);
  const gains = [
    [total ? `Nome e foto dos ${total}` : "Nome e foto de todos", "Você sabe com quem está falando"],
    ["WhatsApp e telefone", "A mensagem já vai pronta"],
    ["Endereço e mapa", "Para comprar pessoalmente"],
  ];
  return (
    <div className="space-y-4 md:max-w-xl">
      {supplier && (
        <div className="space-y-2 rounded-lg bg-secondary p-4">
          <p className="text-[15px] text-muted-foreground">Você quer falar com</p>
          <HiddenName id={supplier.id} />
          <p className="font-semibold">{productTags(supplier).slice(0, 3).join(", ")}</p>
        </div>
      )}
      <h1 className="text-[2rem] leading-[1.02]">{supplier ? "Libere este e todos os outros" : "Fale direto com quem vende para ótica"}</h1>
      <ul>
        {gains.map(([title, text]) => (
          <li key={title} className="flex gap-3 border-b border-border py-3">
            <Check className="mt-0.5 size-6 shrink-0 text-primary" strokeWidth={3} aria-hidden />
            <span>
              <span className="block text-[17px] font-bold">{title}</span>
              <span className="block text-[15px] text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap items-baseline gap-x-3 pt-2">
        <span className="font-display text-5xl leading-none whitespace-nowrap">{brand.accessPrice}</span>
        <span className="text-muted-foreground">uma vez só, no Pix</span>
      </p>
      {user ? (
        <Link to="/entrar" onClick={remember} className="flex min-h-[58px] items-center justify-center rounded-lg bg-primary px-4 text-lg font-bold text-primary-foreground">
          Continuar para o Pix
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
