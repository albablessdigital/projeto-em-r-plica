import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  AlignLeft, ArrowLeft, Bookmark, BookmarkCheck, Clock, CreditCard, Flag, Globe, MapPin,
  Lock, MessageCircle, Package, Phone, Share2, Tag, Truck, type LucideIcon,
} from "lucide-react";
import { categoryLabel } from "@/data/categories";
import { supplierQuery } from "@/lib/supplier-queries";
import { ErrorState, Loading } from "@/components/States";
import { brand, supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";
import { ASK, shipsText } from "@/lib/supplier-text";
import { useSaved } from "@/hooks/use-saved";
import { useContacts } from "@/hooks/use-contacts";
import { Link } from "@tanstack/react-router";
import { CategoryArt } from "@/components/CategoryArt";
import { GoogleButton } from "@/components/GoogleButton";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/fornecedor/$id")({
  loader: async ({ params, context }) => {
    const supplier = await context.queryClient.ensureQueryData(supplierQuery(params.id));
    return { name: supplier.name, description: supplier.description };
  },
  head: ({ loaderData }) => pageHead(loaderData?.name ?? "Fornecedor", loaderData?.description || undefined),
  pendingComponent: () => <Loading />,
  component: SupplierPage,
  notFoundComponent: () => <p className="text-lg">Fornecedor não encontrado.</p>,
  errorComponent: () => <ErrorState />,
});

function SupplierPage() {
  const { id } = Route.useParams();
  const { data: s } = useSuspenseQuery(supplierQuery(id));
  const router = useRouter();
  const { isSaved, toggle, ready } = useSaved();
  const saved = ready && isSaved(s.id);
  const contacts = useContacts([s.id]);
  const loggedIn = contacts.loggedIn;
  const phones = contacts.map[s.id] ?? [];
  const wa = phones.find((p) => p.whatsapp)?.number;

  const place = [s.city && s.state ? `${s.city}/${s.state}` : s.city || s.state, s.address].filter(Boolean).join(" · ");
  const first = phones[0];
  const message = s.category === "importacao" ? supplierMessageEn : supplierMessage;
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: s.name, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* o cliente cancelou */
    }
  };
  const action = "flex min-h-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-secondary px-1 text-center text-sm font-bold text-foreground";

  return (
    <div className="-mx-4 -mt-5 pb-6">
      <div className="px-4 pt-3">
        <button
          type="button"
          onClick={() => router.history.back()}
          className="inline-flex min-h-12 items-center gap-2 text-lg font-bold text-primary"
        >
          <ArrowLeft className="size-6" aria-hidden /> Voltar
        </button>
      </div>

      {s.photos.length === 0 && <CategoryArt category={s.category} className="mx-4 mb-4 aspect-[16/7] rounded-xl p-3" />}

      <div className="flex flex-col items-center gap-1 px-4 pb-5 text-center">
        <div className="grid size-24 place-items-center overflow-hidden rounded-full border-4 border-background bg-secondary text-3xl font-bold text-primary shadow">
          {s.photos[0] ? <img src={s.photos[0]} alt="" className="size-full object-cover" /> : s.name.slice(0, 1).toUpperCase()}
        </div>
        <h1 className="mt-2 text-3xl font-bold">{s.name}</h1>
        {loggedIn && first && <p className="text-xl text-muted-foreground">{formatPhone(first.number)}</p>}
        {place && <p className="text-muted-foreground">{place}</p>}
      </div>

      <div className="flex gap-2 px-4 pb-5">
        {!loggedIn ? (
          <Link
            to="/entrar"
            className="flex min-h-[76px] flex-[2] flex-col items-center justify-center gap-1 rounded-xl bg-primary px-1 text-sm font-bold text-primary-foreground"
          >
            <Lock className="size-6" aria-hidden /> Entre para ver o contato
          </Link>
        ) : wa ? (
          <a
            href={whatsappLink(wa, message)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-whatsapp px-1 text-sm font-bold text-whatsapp-foreground"
          >
            <MessageCircle className="size-6" aria-hidden /> WhatsApp
          </a>
        ) : null}
        {loggedIn && first ? (
          <a href={`tel:+${first.number}`} className={action}>
            <Phone className="size-6" aria-hidden /> Ligar
          </a>
        ) : null}
        <button type="button" onClick={share} className={action}>
          <Share2 className="size-6" aria-hidden /> Compartilhar
        </button>
        <button type="button" onClick={() => toggle(s.id)} aria-pressed={saved} className={action}>
          {saved ? <BookmarkCheck className="size-6" aria-hidden /> : <Bookmark className="size-6" aria-hidden />}
          {saved ? "Salvo" : "Salvar"}
        </button>
      </div>

      <Block>
        <Line icon={Tag} label="Categorias" value={[categoryLabel(s.category), ...s.subcategories].filter(Boolean).join(", ")} />
        {s.description && <Line icon={AlignLeft} label="Sobre" value={s.description} multiline />}
      </Block>

      <Block>
        <Line icon={Package} label="Compra mínima" value={s.minimumOrder ?? ASK} />
        <Line icon={Truck} label="Envia para sua cidade" value={shipsText(s)} />
        <Line icon={Clock} label="Prazo de entrega" value={s.deliveryTime ?? ASK} />
        <Line icon={CreditCard} label="Paga com" value={s.paymentMethods.length ? s.paymentMethods.join(", ") : ASK} />
      </Block>

      <Block title="Contatos">
        {!loggedIn ? (
          <div className="space-y-3 px-4 py-3">
            <p className="flex items-start gap-3 text-lg">
              <Lock className="mt-1 size-6 shrink-0 text-muted-foreground" aria-hidden />
              Os telefones e WhatsApp ficam liberados depois que você entra.
            </p>
            <GoogleButton redirectTo={`/fornecedor/${s.id}`} label="Entrar com Google para ver" />
          </div>
        ) : phones.length === 0 ? (
          <p className="px-4 py-3 text-lg text-muted-foreground">Sem contato cadastrado.</p>
        ) : (
          phones.map((p) => {
            const Icon = p.whatsapp ? MessageCircle : Phone;
            return (
              <a
                key={p.number}
                href={p.whatsapp ? whatsappLink(p.number, message) : `tel:+${p.number}`}
                target={p.whatsapp ? "_blank" : undefined}
                rel="noreferrer"
                className="flex min-h-14 items-center gap-4 px-4 py-2"
              >
                <Icon className="size-6 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  <span className="block text-lg font-bold">{formatPhone(p.number)}</span>
                  <span className="block text-sm text-muted-foreground">{p.whatsapp ? "WhatsApp" : "Telefone"}</span>
                </span>
              </a>
            );
          })
        )}
      </Block>

      {s.photos.length > 1 && (
        <Block title={`Fotos do catálogo (${s.photos.length})`}>
          <div className="flex snap-x gap-2 overflow-x-auto px-4 py-1">
            {s.photos.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={`Foto ${i + 1} de ${s.name}`}
                width={224}
                height={224}
                loading="lazy"
                className="size-28 shrink-0 snap-start rounded-lg bg-muted object-cover"
              />
            ))}
          </div>
        </Block>
      )}

      {(s.instagramUrl || s.mapsUrl) && (
        <Block>
          {s.mapsUrl && <LinkLine href={s.mapsUrl} icon={MapPin} text="Ver no mapa" />}
          {s.instagramUrl && <LinkLine href={s.instagramUrl} icon={Globe} text="Ver Instagram" />}
        </Block>
      )}

      <Block>
        <a
          href={whatsappLink(brand.supportWhatsapp, `Olá! O contato do fornecedor ${s.name} mudou ou está errado.`)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-14 items-center gap-4 px-4 py-2 font-bold text-destructive"
        >
          <Flag className="size-6 shrink-0" aria-hidden /> O número mudou ou está errado? Avise
        </a>
      </Block>
    </div>
  );
}

function formatPhone(n: string) {
  const d = n.replace(/\D/g, "");
  const br = d.startsWith("55") && d.length >= 12 ? d.slice(2) : null;
  if (!br) return `+${d}`;
  const ddd = br.slice(0, 2);
  const rest = br.slice(2);
  return `(${ddd}) ${rest.length === 9 ? `${rest.slice(0, 5)}-${rest.slice(5)}` : `${rest.slice(0, 4)}-${rest.slice(4)}`}`;
}

function Block({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="border-t-[10px] border-secondary py-2">
      {title && <h2 className="px-4 pt-2 text-base font-bold text-muted-foreground">{title}</h2>}
      {children}
    </section>
  );
}

function Line({ icon: Icon, label, value, multiline }: { icon: LucideIcon; label: string; value: string; multiline?: boolean }) {
  return (
    <div className="flex items-start gap-4 px-4 py-3">
      <Icon className="mt-1 size-6 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <p className={`text-lg ${multiline ? "whitespace-pre-line" : ""}`}>{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function LinkLine({ href, icon: Icon, text }: { href: string; icon: LucideIcon; text: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-4 px-4 py-2 text-lg font-bold text-primary">
      <Icon className="size-6 shrink-0" aria-hidden /> {text}
    </a>
  );
}
