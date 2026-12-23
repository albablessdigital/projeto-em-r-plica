import { Link } from "@tanstack/react-router";
import { Lock, MessageCircle } from "lucide-react";
import { NameChart } from "@/components/NameChart";
import { supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";
import { addRecent } from "@/hooks/use-recent";
import { placeText, waDigits, type Phone, type Supplier } from "@/lib/supplier-model";
import { paymentNames, productTags } from "@/lib/supplier-text";

/** Tarja no lugar do nome. A largura vem do código do cadastro, não do nome. */
export function HiddenName({ id }: { id: string }) {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span className="block">
      <span className="sr-only">Nome liberado com o acesso</span>
      <span aria-hidden className="block h-[18px] rounded-[3px] bg-navy" style={{ width: 120 + (n % 90) }} />
    </span>
  );
}

// phones: undefined = quem ainda não tem acesso.
export function SupplierRow({ supplier: s, phones }: { supplier: Supplier; phones?: Phone[] | undefined }) {
  const tags = productTags(s).slice(0, 3).join(", ");
  if (s.masked) {
    const pays = paymentNames(s).slice(0, 3).join(", ");
    return (
      <Link to="/fornecedor/$id" params={{ id: s.id }} className="flex items-center gap-3 border-b border-border py-4">
        <span className="min-w-0 flex-1 space-y-1.5">
          <HiddenName id={s.id} />
          <span className="block text-base leading-snug font-semibold">{tags}</span>
          {pays && <span className="block text-[15px] leading-snug text-muted-foreground">Aceita {pays}</span>}
        </span>
        <Lock className="size-6 shrink-0 text-primary" aria-hidden />
      </Link>
    );
  }
  const wa = (phones ?? s.phones).find((p) => p.whatsapp)?.number;
  return (
    <div className="flex items-center gap-3 border-b border-border py-3">
      <Link to="/fornecedor/$id" params={{ id: s.id }} className="flex min-w-0 flex-1 items-center gap-3">
        {s.photos[0] ? (
          <img src={s.photos[0]} alt="" loading="lazy" width={64} height={64} className="size-16 shrink-0 rounded-lg bg-secondary object-cover" />
        ) : (
          <NameChart name={s.name} text={s.chartText} className="size-16 shrink-0 rounded-lg" />
        )}
        <span className="min-w-0">
          <span className="block font-display text-xl leading-[1.05]">{s.name}</span>
          <span className="mt-1 block text-[15px] leading-snug text-muted-foreground">{[placeText(s), tags].filter(Boolean).join(". ")}</span>
        </span>
      </Link>
      {wa && (
        <a
          href={whatsappLink(waDigits(wa), s.category === "importacao" ? supplierMessageEn : supplierMessage)}
          target="_blank"
          rel="noreferrer"
          onClick={() => addRecent(s.id)}
          aria-label={`Chamar ${s.name} no WhatsApp`}
          className="grid size-13 shrink-0 place-items-center rounded-lg bg-whatsapp text-whatsapp-foreground"
        >
          <MessageCircle className="size-6" aria-hidden />
        </a>
      )}
    </div>
  );
}
