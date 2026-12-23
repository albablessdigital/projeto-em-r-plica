import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, CreditCard, Lock, MessageCircle, Package, Star, Truck } from "lucide-react";
import { CategoryArt } from "@/components/CategoryArt";
import { categoryLabel } from "@/data/categories";
import { placeText, waDigits, type Phone, type Supplier } from "@/lib/supplier-model";
import { ASK, shipsText } from "@/lib/supplier-text";
import { useSaved } from "@/hooks/use-saved";
import { brand, supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";

// phones: undefined = visitante (contato travado); lista = quem entrou e liberou.
export function SupplierCard({ supplier, phones }: { supplier: Supplier; phones?: Phone[] | undefined }) {
  const wa = (phones ?? supplier.phones).find((p) => p.whatsapp)?.number;
  const place = placeText(supplier);
  const locked = phones === undefined && supplier.phones.length === 0;
  const { isSaved, toggle, ready } = useSaved();
  const saved = ready && isSaved(supplier.id);
  const tags = supplier.subcategories.slice(0, 3);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <Link to="/fornecedor/$id" params={{ id: supplier.id }} className="block">
        <div className="relative">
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
          {supplier.masked && (
            <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground shadow">
              <Lock className="size-4" aria-hidden /> Liberar acesso · {brand.accessPrice}
            </span>
          )}
          {supplier.featured && (
            <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground shadow">
              <Star className="size-4" aria-hidden /> Destaque
            </span>
          )}
        </div>
        <div className="space-y-1.5 px-4 pt-4">
          <p className="text-[13px] font-bold tracking-wide text-primary uppercase">{categoryLabel(supplier.category)}</p>
          <h3 className="text-lg leading-snug font-bold tracking-tight">{supplier.name}</h3>
          {place && <p className="text-sm text-muted-foreground">{place}</p>}
          {tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="O que vende">
              {tags.map((t) => (
                <li key={t} className="rounded-full bg-secondary px-2.5 py-1 text-[13px] font-semibold">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Link>
      <dl className="space-y-2.5 px-4 pt-4 text-sm leading-relaxed">
        <div className="flex items-start gap-2.5">
          <Package className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-hidden />
          <dt className="shrink-0 font-semibold text-foreground">Compra mínima:</dt>
          <dd className="font-normal text-muted-foreground">{supplier.minimumOrder ?? ASK}</dd>
        </div>
        <div className="flex items-start gap-2.5">
          <Truck className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-hidden />
          <dt className="shrink-0 font-semibold text-foreground">Envio:</dt>
          <dd className="font-normal text-muted-foreground">{shipsText(supplier)}</dd>
        </div>
        <div className="flex items-start gap-2.5">
          <CreditCard className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-hidden />
          <dt className="shrink-0 font-semibold text-foreground">Paga com:</dt>
          <dd className="line-clamp-2 font-normal text-muted-foreground">{supplier.paymentMethods.length ? supplier.paymentMethods.join(", ") : ASK}</dd>
        </div>
      </dl>
      <div className="mt-auto flex gap-2 p-4">
        <Link
          to="/fornecedor/$id"
          params={{ id: supplier.id }}
          className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-primary px-3 text-[15px] font-bold whitespace-nowrap text-primary-foreground"
        >
          Ver fornecedor
        </Link>
        <button
          type="button"
          onClick={() => toggle(supplier.id)}
          aria-pressed={saved}
          aria-label={saved ? `Tirar ${supplier.name} dos salvos` : `Salvar ${supplier.name}`}
          className="grid min-h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-border text-primary"
        >
          {saved ? <BookmarkCheck className="pop size-6" aria-hidden /> : <Bookmark className="size-6" aria-hidden />}
        </button>
        {locked ? (
          <Link
            to="/entrar"
            aria-label="Liberar o acesso a este fornecedor"
            className="grid min-h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-primary text-primary"
          >
            <Lock className="size-6" aria-hidden />
          </Link>
        ) : wa ? (
          <a
            href={whatsappLink(waDigits(wa), supplier.category === "importacao" ? supplierMessageEn : supplierMessage)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Chamar ${supplier.name} no WhatsApp`}
            className="grid min-h-12 w-12 shrink-0 place-items-center rounded-xl bg-whatsapp text-whatsapp-foreground"
          >
            <MessageCircle className="size-6" aria-hidden />
          </a>
        ) : null}
      </div>
    </article>
  );
}
