import { useState } from "react";
import { createFileRoute, Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  AlignLeft, Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, Clock, CreditCard, Flag, Globe, MapPin,
  MessageCircle, Package, Phone as PhoneIcon, Share2, Truck, X, type LucideIcon,
} from "lucide-react";
import { categoryLabel } from "@/data/categories";
import { formatPhone, placeText, waDigits, type Phone, type Supplier } from "@/lib/supplier-model";
import { countsQuery, supplierQuery } from "@/lib/supplier-queries";
import { productTags, shipsText } from "@/lib/supplier-text";
import { justPaid } from "@/lib/unlock-target";
import { ErrorState, Loading } from "@/components/States";
import { CategoryArt } from "@/components/CategoryArt";
import { InstallCard } from "@/components/InstallCard";
import { Offer } from "@/components/Offer";
import { brand, supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";
import { useAccess } from "@/hooks/use-access";
import { addRecent } from "@/hooks/use-recent";
import { useContacts, usePlace } from "@/hooks/use-contacts";
import { useSaved } from "@/hooks/use-saved";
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
  const query = useSuspenseQuery(supplierQuery(id));
  const { hasAccess } = useAccess();
  const s = query.data;
  if (!s.masked) return <SupplierProfile s={s} />;
  // Acabou de liberar e os dados completos ainda estão chegando.
  if (hasAccess) return query.isError ? <ErrorState onRetry={() => void query.refetch()} /> : <Loading />;
  return (
    <div>
      <Link to="/categoria/$id" params={{ id: s.category }} className="-mt-2 mb-2 inline-flex min-h-12 items-center gap-1.5 font-semibold text-primary">
        <ChevronLeft className="size-6" aria-hidden /> {categoryLabel(s.category) ?? "Voltar"}
      </Link>
      <Offer supplier={s} />
    </div>
  );
}

function SupplierProfile({ s }: { s: Supplier }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [copied, setCopied] = useState(false);
  const { isSaved, toggle, ready } = useSaved();
  const saved = ready && isSaved(s.id);
  const [zoom, setZoom] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const [paid] = useState(justPaid);
  const contacts = useContacts([s.id]);
  const placeInfo = usePlace(s.id);
  const { data: counts } = useQuery(countsQuery());
  const phones = contacts.map[s.id] ?? s.phones; // categoria gratuita traz o contato do servidor
  const waiting = phones.length === 0 && (contacts.checking || contacts.loading);
  const wa = phones.find((p) => p.whatsapp);
  const others = phones.filter((p) => p !== wa);
  const message = s.category === "importacao" ? supplierMessageEn : supplierMessage;
  const ships = shipsText(s);
  const label = categoryLabel(s.category);
  const more = (counts?.[s.category] ?? 1) - 1;
  const cover = s.photos[photo] ?? s.photos[0];
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: s.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      /* o cliente cancelou */
    }
  };
  const small = "flex min-h-14 flex-1 items-center justify-center gap-2 rounded-lg bg-secondary px-2 text-[15px] font-bold";

  return (
    <div className="space-y-5 md:max-w-2xl">
      {paid && (
        <p role="status" className="-mx-4 -mt-5 flex items-center gap-3 bg-whatsapp/15 px-4 py-3 text-[17px] font-bold text-whatsapp md:mx-0 md:mt-0 md:rounded-lg">
          <Check className="size-6" strokeWidth={3} aria-hidden /> Pix recebido. Tudo liberado!
        </p>
      )}
      <button
        type="button"
        // Quem abriu por um link compartilhado não tem página anterior: vai para o início.
        onClick={() => (canGoBack && !paid ? router.history.back() : void router.navigate({ to: "/" }))}
        className="-mt-2 mb-0 inline-flex min-h-12 items-center gap-1.5 font-semibold text-primary"
      >
        <ChevronLeft className="size-6" aria-hidden /> {canGoBack && !paid ? "Voltar" : "Início"}
      </button>

      {!cover ? (
        <CategoryArt category={s.category} className="aspect-[16/7] rounded-lg p-3" />
      ) : (
        <div>
          <button type="button" onClick={() => setZoom(cover)} className="block w-full" aria-label="Ampliar foto">
            <span className="relative block aspect-[16/9] w-full overflow-hidden rounded-lg bg-secondary">
              <img src={cover} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl" />
              <img src={cover} alt={`Foto de ${s.name}`} className="relative size-full object-contain p-3" />
            </span>
          </button>
          {s.photos.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto pt-2" aria-label="Fotos do fornecedor">
              {s.photos.map((src, i) => (
                <li key={src + i} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setPhoto(i)}
                    aria-pressed={photo === i}
                    aria-label={`Ver foto ${i + 1}`}
                    className={`block overflow-hidden rounded-lg border-4 ${photo === i ? "border-primary" : "border-transparent"}`}
                  >
                    <img src={src} alt="" loading="lazy" width={80} height={80} className="size-18 bg-muted object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div>
        <h1 className="text-[2.1rem] leading-[1.02]">{s.name}</h1>
        <p className="mt-1 text-muted-foreground">{[placeText(s), productTags(s).slice(0, 4).join(", ")].filter(Boolean).join(". ")}</p>
      </div>

      <div className="space-y-2.5">
        {waiting ? (
          <Loading />
        ) : wa ? (
          <a
            href={whatsappLink(waDigits(wa.number), message)}
            target="_blank"
            rel="noreferrer"
            onClick={() => addRecent(s.id)}
            className="flex min-h-[58px] items-center justify-center gap-2.5 rounded-lg bg-whatsapp px-4 text-lg font-bold text-whatsapp-foreground"
          >
            <MessageCircle className="size-6" aria-hidden /> Chamar no WhatsApp
          </a>
        ) : contacts.failed ? (
          <ErrorState onRetry={contacts.retry} />
        ) : phones.length === 0 ? (
          <p className="rounded-lg bg-secondary p-4">Este fornecedor ainda não tem telefone cadastrado.</p>
        ) : null}
        <div className="flex gap-2.5">
          <button type="button" onClick={share} className={small}>
            <Share2 className="size-5" aria-hidden /> {copied ? "Link copiado" : "Compartilhar"}
          </button>
          <button type="button" onClick={() => toggle(s.id)} aria-pressed={saved} className={small}>
            {saved ? <BookmarkCheck key="on" className="pop size-5" aria-hidden /> : <Bookmark key="off" className="size-5" aria-hidden />}
            {saved ? "Salvo" : "Salvar"}
          </button>
        </div>
      </div>

      <div>
        {wa && <PhoneLine phone={wa} message={message} id={s.id} />}
        {others.map((p) => (
          <PhoneLine key={p.number} phone={p} message={message} id={s.id} />
        ))}
        {placeInfo?.address && <Line icon={MapPin} label="Endereço" value={placeInfo.address} />}
        {placeInfo?.mapsUrl && <LinkLine href={placeInfo.mapsUrl} icon={MapPin} text="Ver no mapa" />}
        {s.paymentMethods.length > 0 && <Line icon={CreditCard} label="Paga com" value={s.paymentMethods.join(", ")} />}
        {s.minimumOrder && <Line icon={Package} label="Compra mínima" value={s.minimumOrder} />}
        {ships && <Line icon={Truck} label="Envia para sua cidade" value={ships} />}
        {s.deliveryTime && <Line icon={Clock} label="Prazo de entrega" value={s.deliveryTime} />}
        {s.description && <About text={s.description} />}
        {s.instagramUrl && <LinkLine href={s.instagramUrl} icon={Globe} text={/(^|\.)instagram\.com$/i.test(new URL(s.instagramUrl).hostname) ? "Ver Instagram" : "Ver site"} />}
        {phones.length > 0 && (
          <LinkLine href={whatsappLink(brand.supportWhatsapp, `Olá! O contato do fornecedor ${s.name} mudou ou está errado.`)} icon={Flag} text="O número está errado? Avise" />
        )}
        {more > 0 && (
          <Link to="/categoria/$id" params={{ id: s.category }} className="flex min-h-14 items-center justify-between gap-3 text-[17px] font-bold text-primary">
            Ver {more === 1 ? "o outro" : `os outros ${more}`} de {label} <ChevronRight className="size-5" aria-hidden />
          </Link>
        )}
      </div>

      {paid && (
        <Link to="/entrar" className="flex min-h-14 items-center justify-center rounded-lg bg-secondary px-4 text-center font-bold">
          Seu PDF está pronto na tela Conta
        </Link>
      )}
      {paid && <InstallCard />}

      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-3" role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
          <button type="button" onClick={() => setZoom(null)} aria-label="Fechar" className="absolute top-3 right-3 grid size-12 place-items-center rounded-full bg-white text-black">
            <X className="size-6" aria-hidden />
          </button>
          <img src={zoom} alt="" className="max-h-full max-w-full object-contain" />
        </div>
      )}
    </div>
  );
}

const row = "flex items-start gap-3.5 border-b border-border py-3";

function PhoneLine({ phone: p, message, id }: { phone: Phone; message: string; id: string }) {
  const Icon = p.whatsapp ? MessageCircle : PhoneIcon;
  return (
    <a
      href={p.whatsapp ? whatsappLink(waDigits(p.number), message) : `tel:+${waDigits(p.number)}`}
      target={p.whatsapp ? "_blank" : undefined}
      rel="noreferrer"
      onClick={() => p.whatsapp && addRecent(id)}
      className={row}
    >
      <Icon className={`mt-0.5 size-6 shrink-0 ${p.whatsapp ? "text-whatsapp" : "text-primary"}`} aria-hidden />
      <span>
        <span className="block text-[15px] text-muted-foreground">{p.whatsapp ? "WhatsApp" : "Telefone"}</span>
        <span className="block font-semibold">{formatPhone(p.number)}</span>
      </span>
    </a>
  );
}

function About({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 220;
  return (
    <div className={row}>
      <AlignLeft className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="text-[15px] text-muted-foreground">Sobre</p>
        <p className={`whitespace-pre-line ${long && !open ? "line-clamp-4" : ""}`}>{text}</p>
        {long && (
          <button type="button" onClick={() => setOpen(!open)} className="min-h-11 font-semibold text-primary">
            {open ? "Mostrar menos" : "Ler mais"}
          </button>
        )}
      </div>
    </div>
  );
}

function Line({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className={row}>
      <Icon className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="text-[15px] text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

function LinkLine({ href, icon: Icon, text }: { href: string; icon: LucideIcon; text: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3.5 border-b border-border font-semibold text-primary">
      <Icon className="size-6 shrink-0" aria-hidden /> {text}
    </a>
  );
}
