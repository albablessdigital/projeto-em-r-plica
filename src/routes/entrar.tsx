import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Offer } from "@/components/Offer";
import { PdfCard } from "@/components/PdfCard";
import { PlanPicker } from "@/components/PlanPicker";
import { countsQuery } from "@/lib/supplier-queries";
import type { Method, Plan } from "@/lib/payment-rules";
import { chosenPlan, justPaid, markPaid, unlockTarget } from "@/lib/unlock-target";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { InstallCard } from "@/components/InstallCard";
import { useAccess } from "@/hooks/use-access";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { cleanDoc, isValidCpfCnpj, maskDoc } from "@/lib/cpf";
import { checkPixPayment, confirmCardPayment, startCardPayment, startPixPayment, type Pix } from "@/lib/payment.functions";
import { ErrorState, Loading } from "@/components/States";
import { supportSubject, mailLink, brand, money } from "@/config/brand";

export const Route = createFileRoute("/entrar")({
  head: () => pageHead("Entrar"),
  component: Entrar,
});

function Entrar() {
  const a = useAccess();
  const navigate = useNavigate();
  const [target, setTarget] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  // Já tinha o PDF e escolheu completar na página de um fornecedor: cai direto no Pix.
  const first = useRef(true);
  const loaded = !a.checking && !!a.user && !a.failed;
  useEffect(() => {
    if (!loaded || !first.current) return;
    first.current = false;
    if (a.hasPdf && chosenPlan.get() === "acesso") setBuying(true);
  }, [loaded, a.hasPdf]);
  const { refetch } = a;
  const onPaid = useCallback(async () => {
    chosenPlan.clear();
    markPaid();
    setBuying(false);
    await refetch();
  }, [refetch]);
  // Voltou da página do cartão: confere o pagamento e limpa o endereço.
  const [session, setSession] = useState<string | null>(null);
  const [cardLate, setCardLate] = useState(false);
  useEffect(() => setSession(new URLSearchParams(window.location.search).get("pago")), []);
  useEffect(() => {
    if (!session || !loaded) return;
    let gone = false;
    void (async () => {
      let paid = false;
      for (let i = 0; i < 4 && !paid && !gone; i++) {
        if (i) await new Promise((r) => setTimeout(r, 3000));
        paid = await confirmCardPayment({ data: { session } }).then((r) => r.paid, () => false);
      }
      if (gone) return;
      if (paid) await onPaid();
      else setCardLate(true);
      window.history.replaceState(window.history.state, "", "/entrar");
      setSession(null);
    })();
    return () => {
      gone = true;
    };
  }, [session, loaded, onPaid]);
  // Liberado: volta para o fornecedor que a pessoa queria ver.
  useEffect(() => {
    if (!a.hasAccess) return;
    const id = unlockTarget.get();
    if (!id) return;
    setTarget(id);
    unlockTarget.clear();
    void navigate({ to: "/fornecedor/$id", params: { id }, replace: true });
  }, [a.hasAccess, navigate]);
  if (target) return <Loading />;
  if (a.checking) return <Loading />;
  if (!a.user) return <><Offer /><div className="pt-4"><Help /></div></>;
  if (a.failed) return <ErrorState onRetry={() => void a.refetch()} />;
  if (session) return <div className="space-y-4"><h1 className="text-[2.1rem]">Conferindo o seu pagamento...</h1><Loading /></div>;
  if (a.hasAccess) return <Ready email={a.user.email ?? ""} />;
  if (a.hasPdf && !(buying && a.enabled)) return <PdfOnly email={a.user.email ?? ""} canPay={a.enabled} onUpgrade={() => setBuying(true)} />;
  if (!a.enabled) return <Soon email={a.user.email ?? ""} />;
  const meta = a.user.user_metadata;
  return <Pay onChanged={a.refetch} cardLate={cardLate} name={String(meta?.["full_name"] ?? meta?.["name"] ?? "")} hasPdf={a.hasPdf} pending={a.pix} onPaid={onPaid} />;
}

function SignOut() {
  return (
    <button type="button" onClick={() => void supabase.auth.signOut()} className="min-h-12 w-full font-bold text-primary">
      Sair
    </button>
  );
}

// Entrou, mas o pagamento ainda não foi ligado (falta a chave do Stripe).
function Soon({ email }: { email: string }) {
  return (
    <div className="space-y-5 md:max-w-xl">
      <h1 className="text-[2.1rem]">Você entrou. O pagamento abre em breve.</h1>
      <p className="text-lg text-muted-foreground">{email}</p>
      <p className="text-base leading-relaxed">
        Ainda não dá para pagar o acesso. Enquanto isso, veja as categorias e os fornecedores de importação, que são grátis.
      </p>
      <Link to="/" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground">
        Ver fornecedores
      </Link>
      <SignOut />
      <Help />
    </div>
  );
}

function Help() {
  return (
    <>
      <Link to="/ajuda" className="flex min-h-12 items-center font-bold text-primary underline">
        Ajuda e perguntas frequentes
      </Link>
      <a href={mailLink(supportSubject)} className="flex min-h-12 flex-wrap items-center gap-x-1 font-bold break-all text-primary underline">
        Precisa de ajuda? {brand.supportEmail}
      </a>
      <Link to="/privacidade" className="flex min-h-12 items-center text-muted-foreground underline">
        Privacidade e termos de uso
      </Link>
    </>
  );
}

type PayProps = { cardLate: boolean; name: string; hasPdf: boolean; pending: Partial<Record<Plan, Pix | null>>; onPaid: () => Promise<unknown>; onChanged: () => Promise<unknown> };

function Pay({ cardLate, name: initialName, hasPdf, pending, onPaid, onChanged }: PayProps) {
  const [plan, setPlan] = useState<Plan>("acesso");
  useEffect(() => {
    if (!hasPdf) setPlan(chosenPlan.get() ?? "acesso");
  }, [hasPdf]);
  const { data: counts } = useQuery(countsQuery());
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;
  const [method, setMethod] = useState<Method>("pix");
  const price = brand.prices[hasPdf ? "upgrade" : plan];
  const PRICE = money(price.pix);
  const [name, setName] = useState(initialName);
  const [doc, setDoc] = useState("");
  const [letters, setLetters] = useState(false); // teclado com letras, só para o CNPJ novo
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Partial<Record<Plan, Pix>>>({});
  const [copied, setCopied] = useState(false);
  const code = created[plan] ?? pending[plan] ?? null;
  const pix = method === "pix" ? code : null; // quem volta para esta tela continua no mesmo Pix
  const waiting = !!code;

  // Confere se o Pix caiu: a cada 8 segundos e na hora em que a pessoa volta do app do banco.
  useEffect(() => {
    if (!waiting) return;
    let running = false;
    const check = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      try {
        const own = await checkPixPayment();
        if (own.hasAccess || (own.hasPdf && !hasPdf)) {
          await onPaid();
        }
      } catch {
        /* sem internet: tenta de novo na próxima */
      } finally {
        running = false;
      }
    };
    const t = setInterval(() => void check(), 8000);
    const back = () => void check();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", back);
    };
  }, [waiting, hasPdf, onPaid]);

  const choose = (p: Plan) => {
    setPlan(p);
    chosenPlan.set(p);
    setCopied(false);
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 3) return setError("Escreva seu nome completo.");
    if (!isValidCpfCnpj(doc)) return setError("CPF ou CNPJ inválido. Confira os números.");
    setBusy(true);
    try {
      const r = await startPixPayment({ data: { plan, name: name.trim(), cpfCnpj: cleanDoc(doc) } });
      if (r.paid) await onPaid();
      else {
        setCopied(false);
        // Gerar um Pix cancela os outros abertos: a tela esquece os códigos antigos.
        setCreated({ [plan]: r.pix });
        await onChanged();
      }
    } catch {
      setError(/[A-Z]/.test(cleanDoc(doc)) ? "Não deu certo com este CNPJ. Use um CPF ou pague no cartão." : "Não deu certo. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  const payCard = async () => {
    setError("");
    setBusy(true);
    try {
      const r = await startCardPayment({ data: { plan, origin: window.location.origin } });
      if (!r.paid) return window.location.assign(r.url); // o botão fica em "Abrindo" até a página trocar
      await onPaid();
    } catch {
      setError("Não deu certo. Tente de novo.");
      setCreated({});
      await onChanged();
    }
    setBusy(false);
  };
  // Voltou do Stripe pelo botão "voltar" do celular: a página vem da memória com o botão ainda travado.
  useEffect(() => {
    const show = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setBusy(false);
      setCreated({}); // ir para o cartão cancelou o Pix que estava aberto
      void onChanged();
    };
    window.addEventListener("pageshow", show);
    return () => window.removeEventListener("pageshow", show);
  }, [onChanged]);

  const copy = async () => {
    if (!pix) return;
    try { await navigator.clipboard.writeText(pix.payload); setCopied(true); } catch { setError("Não consegui copiar. Segure o dedo no código abaixo e copie."); }
  };

  const field = "min-h-14 w-full rounded-xl border-2 border-border bg-card px-3 text-lg outline-hidden focus:border-primary";
  return (
    <div className="space-y-5 md:max-w-xl">
      <div>
        <p className="text-[15px] font-semibold text-muted-foreground">{pix ? "2 de 2" : "1 de 2"}</p>
        <div aria-hidden className="mt-2 flex gap-1.5">
          <span className="h-[5px] flex-1 rounded-full bg-primary" />
          <span className={`h-[5px] flex-1 rounded-full ${pix ? "bg-primary" : "bg-border"}`} />
        </div>
      </div>
      <h1 className="text-[2.1rem] leading-[1.02]">{pix ? "Copie o código e pague no app do seu banco" : "Como você quer pagar?"}</h1>
      {hasPdf ? (
        <p className="text-muted-foreground">Você já tem o PDF. Complete e leve o app com todos os fornecedores.</p>
      ) : pix ? (
        <p>
          <b>{plan === "pdf" ? "Só o PDF" : "Acesso + PDF"}: {PRICE}.</b>{" "}
          <button type="button" onClick={() => choose(plan === "pdf" ? "acesso" : "pdf")} className="min-h-11 font-bold text-primary underline">
            Trocar para {plan === "pdf" ? `Acesso + PDF (${money(brand.prices.acesso.pix)})` : `só o PDF (${money(brand.prices.pdf.pix)})`}
          </button>
        </p>
      ) : (
        <PlanPicker value={plan} onChange={choose} total={total} />
      )}
      {cardLate && (
        <p role="status" className="rounded-lg border-2 border-primary p-3 font-semibold">
          O cartão ainda não foi confirmado. Se você já pagou, espere um minuto e abra esta tela de novo. Não pague outra vez.
        </p>
      )}
      {!pix && <MethodPicker value={method} onChange={(m) => { setMethod(m); setError(""); }} price={price} />}
      {!pix && method === "cartao" ? (
        <div className="space-y-4">
          <p className="text-muted-foreground">Você digita o cartão na página segura do Stripe e volta para cá com tudo liberado.</p>
          {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
          <button type="button" onClick={() => void payCard()} disabled={busy} className="flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground disabled:opacity-60">
            {busy ? "Abrindo..." : `Pagar ${money(price.card)} no cartão`}
          </button>
        </div>
      ) : !pix ? (
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-base font-semibold">
            Seu nome completo
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="block space-y-1.5 text-base font-semibold">
            CPF ou CNPJ
            <input className={field} value={doc} onChange={(e) => setDoc(maskDoc(e.target.value))} inputMode={letters ? "text" : "numeric"} autoCapitalize="characters" autoComplete="off" />
          </label>
          {!letters && (
            <button type="button" onClick={() => setLetters(true)} className="min-h-11 font-bold text-primary underline">
              Meu CNPJ tem letras
            </button>
          )}
          <p className="text-muted-foreground">O CPF vai só para o Stripe, que gera o Pix. Não mostramos para ninguém.</p>
          {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
          <button disabled={busy} className="flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground disabled:opacity-60">
            {busy ? "Aguarde..." : `Gerar Pix de ${PRICE}`}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="space-y-3">
            <p className="max-h-24 overflow-y-auto rounded-lg border-2 border-dashed border-primary p-3 text-sm break-all text-muted-foreground select-all">{pix.payload}</p>
            <button type="button" onClick={copy} className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-lg font-bold text-primary-foreground">
              <Copy className="size-6" aria-hidden /> {copied ? "Código copiado" : "Copiar código Pix"}
            </button>
            {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
          </div>
          <ol className="list-decimal space-y-1.5 pl-6 text-[17px]">
            <li>Abra o app do seu banco</li>
            <li>Escolha <b>Pix copia e cola</b></li>
            <li>Cole, confira {PRICE} e pague</li>
          </ol>
          <p className="text-[15px] text-muted-foreground">No banco pode aparecer o nome Ebanx ou Stripe. É normal: eles processam o Pix para o {brand.name}.</p>
          <p role="status" className="rounded-lg bg-secondary p-4 font-semibold">Esperando o Pix. Quando cair, esta tela abre sozinha.</p>
          <div className="flex items-center gap-4 border-t border-border pt-4">
            <img src={pix.image} alt="QR Code do Pix" className="size-36 shrink-0" />
            <p className="text-[15px] text-muted-foreground">Vai pagar com outro celular? Aponte a câmera para o código.</p>
          </div>
          <button type="button" onClick={() => { setMethod("cartao"); setError(""); }} className="min-h-12 font-bold text-primary underline">
            Prefiro pagar no cartão ({money(price.card)})
          </button>
        </div>
      )}
      <SignOut />
      <Help />
    </div>
  );
}

function MethodPicker({ value, onChange, price }: { value: Method; onChange: (m: Method) => void; price: { pix: number; card: number } }) {
  const options: { id: Method; title: string; price: number; text: string }[] = [
    { id: "pix", title: "Pix", price: price.pix, text: `${money(price.card - price.pix)} de desconto` },
    { id: "cartao", title: "Cartão de crédito", price: price.card, text: "Em 1 vez" },
  ];
  return (
    <fieldset className="space-y-2.5">
      <legend className="mb-2.5 text-base font-semibold">Forma de pagamento</legend>
      {options.map((o) => (
        <label key={o.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 ${value === o.id ? "border-primary bg-secondary" : "border-border"}`}>
          <input type="radio" name="forma" value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="size-5 shrink-0 accent-primary" />
          <span className="flex-1">
            <span className="block text-[17px] font-bold">{o.title}</span>
            <span className={`block text-[15px] ${o.id === "pix" ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{o.text}</span>
          </span>
          <span className="font-display text-2xl leading-none whitespace-nowrap">{money(o.price)}</span>
        </label>
      ))}
    </fieldset>
  );
}

// Comprou só o PDF: baixa aqui e pode completar para o app.
function PdfOnly({ email, canPay, onUpgrade }: { email: string; canPay: boolean; onUpgrade: () => void }) {
  return (
    <div className="space-y-5 md:max-w-xl">
      <h1 className="flex items-center gap-2 text-[2.1rem]">
        <Check className="size-8 shrink-0 text-whatsapp" strokeWidth={3} aria-hidden /> {justPaid() ? "Pagamento recebido!" : "Sua conta"}
      </h1>
      <p className="text-muted-foreground">{email}</p>
      <PdfCard />
      {canPay && (
        <section className="space-y-3 rounded-lg bg-secondary p-4">
          <h2 className="text-2xl">Quer todos no app?</h2>
          <p>Por mais {money(brand.prices.upgrade.pix)} no Pix ou {money(brand.prices.upgrade.card)} no cartão, uma vez só, você vê todos os fornecedores, com busca e números atualizados.</p>
          <button type="button" onClick={onUpgrade} className="min-h-14 w-full rounded-lg border-2 border-primary bg-card px-4 text-lg font-bold text-primary">
            Completar por {money(brand.prices.upgrade.pix)}
          </button>
        </section>
      )}
      <SignOut />
      <Help />
    </div>
  );
}

function Ready({ email }: { email: string }) {
  return (
    <div className="space-y-5 md:max-w-xl">
      <h1 className="flex items-center gap-2 text-[2.1rem]"><Check className="size-8 shrink-0 text-whatsapp" strokeWidth={3} aria-hidden /> {justPaid() ? "Pagamento recebido. Tudo liberado!" : "Conta liberada"}</h1>
      <p className="text-lg text-muted-foreground">{email}</p>
      <Link to="/" className="flex min-h-[60px] items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
        Ver fornecedores
      </Link>
      <PdfCard />
      <InstallCard />
      <SignOut />
      <Help />
    </div>
  );
}
