import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Bookmark, BookmarkCheck, MessageCircle, Phone } from "lucide-react";
import { categoryLabel, getSupplier, whatsappNumber } from "@/data/suppliers";
import { supplierMessage, whatsappLink } from "@/config/brand";
import { ASK, shipsText } from "@/lib/supplier-text";
import { useSaved } from "@/hooks/use-saved";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/fornecedor/$id")({
  loader: ({ params }) => {
    const supplier = getSupplier(params.id);
    if (!supplier) throw notFound();
    return { supplier };
  },
  head: ({ loaderData }) => pageHead(loaderData?.supplier.name ?? "Fornecedor", loaderData?.supplier.description),
  component: SupplierPage,
  notFoundComponent: () => <p className="text-lg">Fornecedor não encontrado.</p>,
  errorComponent: () => <p className="text-lg">Não foi possível abrir esta página.</p>,
});

function SupplierPage() {
  const { supplier: s } = Route.useLoaderData();
  const router = useRouter();
  const { isSaved, toggle, ready } = useSaved();
  const saved = ready && isSaved(s.id);
  const wa = whatsappNumber(s);
  const others = s.phones.filter((p) => !p.whatsapp);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => router.history.back()}
        className="inline-flex min-h-12 items-center gap-2 text-lg font-bold text-primary"
      >
        <ArrowLeft className="size-6" aria-hidden /> Voltar
      </button>

      <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4">
        {s.photos.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={`Foto ${i + 1} de ${s.name}`}
            width={720}
            height={400}
            loading={i === 0 ? "eager" : "lazy"}
            className="aspect-[16/9] w-[88%] shrink-0 snap-center rounded-xl bg-muted object-cover"
          />
        ))}
      </div>

      <div>
        <h1 className="text-3xl font-bold">{s.name}</h1>
        <p className="text-lg text-muted-foreground">
          {s.city}/{s.state} · {s.address}
        </p>
      </div>

      {wa ? (
        <a
          href={whatsappLink(wa, supplierMessage)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[60px] items-center justify-center gap-3 rounded-xl bg-whatsapp px-4 text-xl font-bold text-whatsapp-foreground"
        >
          <MessageCircle className="size-7" aria-hidden /> Chamar no WhatsApp
        </a>
      ) : null}

      <button
        type="button"
        onClick={() => toggle(s.id)}
        aria-pressed={saved}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-primary bg-card px-4 text-lg font-bold text-primary"
      >
        {saved ? <BookmarkCheck className="size-6" aria-hidden /> : <Bookmark className="size-6" aria-hidden />}
        {saved ? "Salvo" : "Salvar"}
      </button>

      <dl className="space-y-4 rounded-xl border-2 border-border bg-card p-4">
        <Item label="O que vende" value={[categoryLabel(s.category), ...s.subcategories].filter(Boolean).join(", ")} />
        <Item label="Sobre" value={s.description} />
        <Item label="Compra mínima" value={s.minimumOrder ?? ASK} />
        <Item label="Paga com" value={s.paymentMethods.length ? s.paymentMethods.join(", ") : ASK} />
        <Item label="Envia para sua cidade" value={shipsText(s)} />
        <Item label="Prazo de entrega" value={s.deliveryTime ?? ASK} />
      </dl>

      {others.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xl font-bold">Outros telefones</h2>
          {others.map((p) => (
            <a key={p.number} href={`tel:+${p.number}`} className="flex min-h-12 items-center gap-2 text-lg font-bold text-primary">
              <Phone className="size-6" aria-hidden /> Ligar
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-bold">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
