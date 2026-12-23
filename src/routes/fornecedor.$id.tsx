import { useState } from "react";
import { createFileRoute, Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  AlignLeft, ArrowLeft, Bookmark, BookmarkCheck, Clock, CreditCard, Flag, Globe, MapPin,
  Lock, MessageCircle, Package, Phone, Share2, Tag, Truck, X, type LucideIcon,
} from "lucide-react";
import { categoryLabel } from "@/data/categories";
import { formatPhone, waDigits } from "@/lib/supplier-model";
import { supplierQuery } from "@/lib/supplier-queries";
import { ErrorState, Loading } from "@/components/States";
import { brand, supplierMessage, supplierMessageEn, whatsappLink } from "@/config/brand";
import { ASK, shipsText } from "@/lib/supplier-text";
import { useSaved } from "@/hooks/use-saved";
import { useContacts, usePlace } from "@/hooks/use-contacts";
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
  const canGoBack = useCanGoBack();
  const [copied, setCopied] = useState(false);
  const { isSaved, toggle, ready } = useSaved();
  const saved = ready && isSaved(s.id);
  const [zoom, setZoom] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const contacts = useContacts([s.id]);
  const loggedIn = contacts.canSee || s.phones.length > 0;
  const needsPayment = contacts.needsPayment;
  const placeInfo = usePlace(s.id);
  const phones = contacts.map[s.id] ?? s.phones; // categoria gratuita traz o contato do servidor
  const wa = phones.find((p) => p.whatsapp)?.number;

  const place = s.city && s.state ? `${s.city}/${s.state}` : s.city || s.state;
  const first = phones[0];
  const message = s.category === "importacao" ? supplierMessageEn : supplierMessage;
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
  const conditions: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Package, label: "Compra mínima", value: s.minimumOrder ?? ASK },
    { icon: Truck, label: "Envia para sua cidade", value: shipsText(s) },
    { icon: Clock, label: "Prazo de entrega", value: s.deliveryTime ?? ASK },
    { icon: CreditCard, label: "Paga com", value: s.paymentMethods.length ? s.paymentMethods.join(", ") : ASK },
  ];
  const action = "flex min-h-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-secondary px-1 text-center text-sm font-bold text-foreground";

  return (
    <div className="-mx-4 -mt-5 pb-6 md:mx-auto md:max-w-3xl">
      <div className="px-4 pt-3">
        <button
          type="button"
          // Quem abriu por um link compartilhado não tem página anterior: vai para o início.
          onClick={() => (canGoBack ? router.history.back() : void router.navigate({ to: "/" }))}
          className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-primary"
        >
          <ArrowLeft className="size-6" aria-hidden /> Voltar
        </button>
      </div>

      {s.photos.length === 0 ? (
        <CategoryArt category={s.category} className="mx-4 mb-4 aspect-[16/7] rounded-2xl p-3" />
      ) : (
        <div className="px-4 pb-4">
          <button type="button" onClick={() => setZoom(s.photos[photo] ?? s.photos[0]!)} className="block w-full" aria-label="Ampliar foto">
            <span className="relative block aspect-[16/9] w-full overflow-hidden rounded-2xl bg-secondary">
              <img src={s.photos[photo] ?? s.photos[0]} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl" />
              <img src={s.photos[photo] ?? s.photos[0]} alt={`Foto de ${s.name}`} className="relative size-full object-contain p-3" />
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
                    <img src={src} alt="" loading="lazy" width={96} height={96} className="size-20 bg-muted object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-col items-center gap-1 px-4 pb-5 text-center">
        <h1 className="mt-2 text-[1.65rem] leading-tight font-bold tracking-tight">{s.name}</h1>
        {loggedIn && first && <p className="text-lg text-muted-foreground">{formatPhone(first.number)}</p>}
        {place && <p className="text-sm text-muted-foreground">{place}</p>}
      </div>

      <div className="flex gap-2 px-4 pb-5">
        {contacts.checking && !loggedIn ? null : !loggedIn ? (
          <Link
            to="/entrar"
            className="flex min-h-[76px] flex-[2] flex-col items-center justify-center gap-1 rounded-xl bg-primary px-1 text-sm font-bold text-primary-foreground"
          >
            <Lock className="size-6" aria-hidden /> {needsPayment ? "Liberar contato" : "Ver contato"}
          </Link>
        ) : wa ? (
          <a
            href={whatsappLink(waDigits(wa), message)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-whatsapp px-1 text-sm font-bold text-whatsapp-foreground"
          >
            <MessageCircle className="size-6" aria-hidden /> WhatsApp
          </a>
        ) : null}
        {loggedIn && first ? (
          <a href={`tel:+${waDigits(first.number)}`} className={action}>
            <Phone className="size-6" aria-hidden /> Ligar
          </a>
        ) : null}
        <button type="button" onClick={share} className={action}>
          <Share2 className="size-6" aria-hidden /> {copied ? "Link copiado" : "Compartilhar"}
        </button>
        <button type="button" onClick={() => toggle(s.id)} aria-pressed={saved} className={action}>
          {saved ? <BookmarkCheck key="on" className="pop size-6" aria-hidden /> : <Bookmark key="off" className="size-6" aria-hidden />}
          {saved ? "Salvo" : "Salvar"}
        </button>
      </div>

      <Block>
        <Line icon={Tag} label="Categorias" value={tagList([categoryLabel(s.category), ...s.subcategories])} />
        {loggedIn && placeInfo?.address && <Line icon={MapPin} label="Endereço" value={placeInfo.address} />}
        {s.description && <About text={s.description} />}
      </Block>

      <Block title="Condições">
        {conditions.map((c) => (
          <Line key={c.label} icon={c.icon} label={c.label} value={c.value} />
        ))}
      </Block>

      <Block title="Contatos">
        {(contacts.checking && !loggedIn) || (contacts.loading && phones.length === 0) ? (
          <div className="px-4"><Loading /></div>
        ) : contacts.failed && phones.length === 0 ? (
          <div className="px-4"><ErrorState onRetry={contacts.retry} /></div>
        ) : !loggedIn ? (
          <div className="space-y-3 px-4 py-3">
            <p className="flex items-start gap-3 text-base leading-relaxed">
              <Lock className="mt-1 size-6 shrink-0 text-muted-foreground" aria-hidden />
              {s.masked ? `O nome, a foto, o endereço e o contato deste fornecedor ficam liberados depois que você entra e ativa a conta por ${brand.accessPrice}, uma vez só e sem mensalidade.` : `O endereço, os telefones e o WhatsApp ficam liberados depois que você entra e ativa a conta por ${brand.accessPrice}, uma vez só e sem mensalidade.`}
            </p>
            {needsPayment ? (
              <Link to="/entrar" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 text-center text-base font-bold text-primary-foreground">
                Liberar acesso por {brand.accessPrice}
              </Link>
            ) : (
              <GoogleButton redirectTo={`/fornecedor/${s.id}`} label="Entrar com Google para ver" />
            )}
          </div>
        ) : phones.length === 0 ? (
          <p className="px-4 py-3 text-lg text-muted-foreground">Sem contato cadastrado.</p>
        ) : (
          <>
          <p className="px-4 py-3 text-lg text-muted-foreground">
            Toque em um número para chamar. A mensagem já vai pronta: “{message}”
          </p>
          {phones.map((p) => {
            const Icon = p.whatsapp ? MessageCircle : Phone;
            return (
              <a
                key={p.number}
                href={p.whatsapp ? whatsappLink(waDigits(p.number), message) : `tel:+${waDigits(p.number)}`}
                target={p.whatsapp ? "_blank" : undefined}
                rel="noreferrer"
                className="flex min-h-14 items-center gap-4 px-4 py-2"
              >
                <Icon className="size-6 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  <span className="block text-base font-bold">{formatPhone(p.number)}</span>
                  <span className="block text-sm text-muted-foreground">{p.whatsapp ? "WhatsApp" : "Telefone"}</span>
                </span>
              </a>
            );
          })}
          </>
        )}
      </Block>

      {(s.instagramUrl || (loggedIn && placeInfo?.mapsUrl)) && (
        <Block>
          {loggedIn && placeInfo?.mapsUrl && <LinkLine href={placeInfo.mapsUrl} icon={MapPin} text="Ver no mapa" />}
          {s.instagramUrl && <LinkLine href={s.instagramUrl} icon={Globe} text={/(^|\.)instagram\.com$/i.test(new URL(s.instagramUrl).hostname) ? "Ver Instagram" : "Ver site"} />}
        </Block>
      )}

      {loggedIn && (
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
      )}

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

const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Tira repetições e termos que só juntam outros já listados (ex.: "Armações Solares"). */
function tagList(items: (string | undefined)[]): string {
  const seen = new Set<string>();
  const uniq = items.filter((i): i is string => {
    const k = norm(i || "");
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const singles = new Set(uniq.map(norm).filter((k) => !k.includes(" ")));
  return uniq
    .filter((i, idx) => idx === 0 || !norm(i).includes(" ") || !norm(i).split(" ").every((w) => singles.has(w)))
    .slice(0, 4)
    .join(", ");
}

function About({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 220;
  return (
    <div className="flex items-start gap-3.5 px-4 py-3">
      <AlignLeft className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">Sobre</p>
        <p className={`mt-0.5 text-[15px] leading-relaxed whitespace-pre-line text-muted-foreground ${long && !open ? "line-clamp-4" : ""}`}>{text}</p>
        {long && (
          <button type="button" onClick={() => setOpen(!open)} className="min-h-11 text-base font-semibold text-primary">
            {open ? "Mostrar menos" : "Ler mais"}
          </button>
        )}
      </div>
    </div>
  );
}

function Block({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="border-t-[10px] border-secondary py-2">
      {title && <h2 className="px-4 pt-2 text-base font-bold text-muted-foreground">{title}</h2>}
      {children}
    </section>
  );
}

function Line({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3.5 px-4 py-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 text-[15px] leading-relaxed font-normal text-muted-foreground">{value}</p>
      </div>
    </div>
  );
}

function LinkLine({ href, icon: Icon, text }: { href: string; icon: LucideIcon; text: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-3.5 px-4 py-2 text-base font-semibold text-primary">
      <Icon className="size-5 shrink-0" aria-hidden /> {text}
    </a>
  );
}
