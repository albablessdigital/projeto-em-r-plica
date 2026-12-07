import { Link } from "@tanstack/react-router";
import { Lock, MessageCircle } from "lucide-react";
import { CategoryArt } from "@/components/CategoryArt";
import { categoryLabel } from "@/data/categories";
import { placeText, type Phone, type Supplier } from "@/lib/supplier-model";
import { supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";

// phones: undefined = visitante (contato travado); lista = quem entrou.
export function SupplierCard({ supplier, phones }: { supplier: Supplier; phones?: Phone[] | undefined }) {
  const wa = phones?.find((p) => p.whatsapp)?.number;
  const place = placeText(supplier);
  const locked = phones === undefined;
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <Link to="/fornecedor/$id" params={{ id: supplier.id }} className="block">
        {supplier.photos[0] ? (
          <div className="relative aspect-[2/1] w-full overflow-hidden bg-secondary">
            <img src={supplier.photos[0]} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl" />
            <img
              src={supplier.photos[0]}
              alt=""
              loading="lazy"
              width={720}
              height={360}
              className="relative size-full object-contain p-3"
            />
          </div>
        ) : (
          <CategoryArt category={supplier.category} className="aspect-[2/1] w-full p-3" />
        )}
        <div className="space-y-1 px-4 pt-3">
          <p className="text-sm font-bold text-primary">{categoryLabel(supplier.category)}</p>
          <h2 className="text-xl font-bold">{supplier.name}</h2>
          {place && <p className="text-muted-foreground">{place}</p>}
        </div>
      </Link>
      <div className="flex gap-2 p-4">
        <Link
          to="/fornecedor/$id"
          params={{ id: supplier.id }}
          className="flex min-h-14 flex-1 items-center justify-center rounded-xl bg-secondary px-4 text-lg font-bold text-foreground"
        >
          Ver fornecedor
        </Link>
        {locked ? (
          <Link
            to="/entrar"
            aria-label="Entre para ver o contato"
            className="grid min-h-14 w-16 place-items-center rounded-xl border-2 border-primary text-primary"
          >
            <Lock className="size-6" aria-hidden />
          </Link>
        ) : wa ? (
          <a
            href={whatsappLink(wa, supplier.category === "importacao" ? supplierMessageEn : supplierMessage)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Chamar ${supplier.name} no WhatsApp`}
            className="grid min-h-14 w-16 place-items-center rounded-xl bg-whatsapp text-whatsapp-foreground"
          >
            <MessageCircle className="size-7" aria-hidden />
          </a>
        ) : null}
      </div>
    </article>
  );
}
