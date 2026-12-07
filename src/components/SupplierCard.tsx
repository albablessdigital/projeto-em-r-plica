import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { categoryLabel } from "@/data/categories";
import { placeText, whatsappNumber, type Supplier } from "@/lib/supplier-model";
import { supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";

export function SupplierCard({ supplier }: { supplier: Supplier }) {
  const wa = whatsappNumber(supplier);
  const place = placeText(supplier);
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card">
      <Link to="/fornecedor/$id" params={{ id: supplier.id }} className="block">
        {supplier.photos[0] ? (
          <img
            src={supplier.photos[0]}
            alt=""
            loading="lazy"
            width={720}
            height={400}
            className="aspect-[16/9] w-full bg-muted object-cover"
          />
        ) : (
          <div className="grid aspect-[16/9] w-full place-items-center bg-secondary text-5xl font-bold text-primary" aria-hidden>
            {supplier.name.slice(0, 1).toUpperCase()}
          </div>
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
        {wa && (
          <a
            href={whatsappLink(wa, supplier.category === "importacao" ? supplierMessageEn : supplierMessage)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Chamar ${supplier.name} no WhatsApp`}
            className="grid min-h-14 w-16 place-items-center rounded-xl bg-whatsapp text-whatsapp-foreground"
          >
            <MessageCircle className="size-7" aria-hidden />
          </a>
        )}
      </div>
    </article>
  );
}
