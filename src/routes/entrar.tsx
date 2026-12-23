import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Offer } from "@/components/Offer";
import { PdfCard } from "@/components/PdfCard";
import { PlanPicker } from "@/components/PlanPicker";
import { countsQuery } from "@/lib/supplier-queries";
import type { Plan } from "@/lib/payment-rules";
import { chosenPlan, justPaid, markPaid, unlockTarget } from "@/lib/unlock-target";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { InstallCard } from "@/components/InstallCard";
import { useAccess } from "@/hooks/use-access";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { isValidCpfCnpj, onlyDigits } from "@/lib/cpf";
import { checkPixPayment, startPixPayment, type Pix } from "@/lib/payment.functions";
import { ErrorState, Loading } from "@/components/States";
import { supportMessage, whatsappLink, brand } from "@/config/brand";

export const Route = createFileRoute("/entrar")({
  head: () => pageHead("Entrar"),
  component: Entrar,
});

function maskDoc(v: string) {
  const d = onlyDigits(v).slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
}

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
  if (a.hasAccess) return <Ready email={a.user.email ?? ""} />;
  if (a.hasPdf && !(buying && a.enabled)) return <PdfOnly email={a.user.email ?? ""} canPay={a.enabled} onUpgrade={() => setBuying(true)} />;
  if (!a.enabled) return <Soon email={a.user.email ?? ""} />;
  const meta = a.user.user_metadata;
  return <Pay name={String(meta?.["full_name"] ?? meta?.["name"] ?? "")} hasPdf={a.hasPdf} pending={a.pix} onPaid={onPaid} />;
}

function SignOut() {
  return (
    <button type="button" onClick={() => void supabase.auth.signOut()} className="min-h-12 w-full font-bold text-primary">
      Sair
    </button>
  );
}

// Entrou, mas o Pix ainda não foi ligado (falta a chave do Asaas).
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
      <a href={whatsappLink(brand.supportWhatsapp, supportMessage)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center font-bold text-primary underline">
        Precisa de ajuda? Fale com a gente
      </a>
      <Link to="/privacidade" className="flex min-h-12 items-center text-muted-foreground underline">
        Privacidade e termos de uso
      </Link>
    </>
  );
}

type PayProps = { name: string; hasPdf: boolean; pending: Partial<Record<Plan, Pix | null>>; onPaid: () => Promise<unknown> };

function Pay({ name: initialName, hasPdf, pending, onPaid }: PayProps) {
  const [plan, setPlan] = useState<Plan>("acesso");
  useEffect(() => {
    if (!hasPdf) setPlan(chosenPlan.get() ?? "acesso");
  }, [hasPdf]);
  const { data: counts } = useQuery(countsQuery());
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;
  const PRICE = hasPdf ? brand.upgradePrice : plan === "pdf" ? brand.pdfPrice : brand.accessPrice;
  const [name, setName] = useState(initialName);
  const [doc, setDoc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Partial<Record<Plan, Pix>>>({});
  const [copied, setCopied] = useState(false);
  const pix = created[plan] ?? pending[plan] ?? null; // quem volta para esta tela continua no mesmo Pix
  const waiting = !!pix;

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
      const r = await startPixPayment({ data: { plan, name: name.trim(), cpfCnpj: onlyDigits(doc) } });
      if (r.paid) await onPaid();
      else {
        setCopied(false);
        setCreated((c) => ({ ...c, [plan]: r.pix }));
      }
    } catch {
      setError("Não deu certo. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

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
      <h1 className="text-[2.1rem] leading-[1.02]">{pix ? "Copie o código e pague no app do seu banco" : "Só falta o CPF para gerar o Pix"}</h1>
      {hasPdf ? (
        <p className="text-muted-foreground">Você já tem o PDF. Por mais {PRICE}, leva o app com todos os fornecedores.</p>
      ) : pix ? (
        <p>
          <b>{plan === "pdf" ? "Só o PDF" : "Acesso + PDF"}: {PRICE}.</b>{" "}
          <button type="button" onClick={() => choose(plan === "pdf" ? "acesso" : "pdf")} className="min-h-11 font-bold text-primary underline">
            Trocar para {plan === "pdf" ? `Acesso + PDF (${brand.accessPrice})` : `só o PDF (${brand.pdfPrice})`}
          </button>
        </p>
      ) : (
        <PlanPicker value={plan} onChange={choose} total={total} />
      )}
      {!pix ? (
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-base font-semibold">
            Seu nome completo
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="block space-y-1.5 text-base font-semibold">
            CPF ou CNPJ
            <input className={field} value={doc} onChange={(e) => setDoc(maskDoc(e.target.value))} inputMode="numeric" autoComplete="off" />
          </label>
          <p className="text-muted-foreground">O CPF vai só para o Asaas, que gera o Pix. Não mostramos para ninguém.</p>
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
          <p role="status" className="rounded-lg bg-secondary p-4 font-semibold">Esperando o Pix. Quando cair, esta tela abre sozinha.</p>
          <div className="flex items-center gap-4 border-t border-border pt-4">
            <img src={`data:image/png;base64,${pix.image}`} alt="QR Code do Pix" className="size-36 shrink-0" />
            <p className="text-[15px] text-muted-foreground">Vai pagar com outro celular? Aponte a câmera para o código.</p>
          </div>
        </div>
      )}
      <SignOut />
      <Help />
    </div>
  );
}

// Comprou só o PDF: baixa aqui e pode completar para o app.
function PdfOnly({ email, canPay, onUpgrade }: { email: string; canPay: boolean; onUpgrade: () => void }) {
  return (
    <div className="space-y-5 md:max-w-xl">
      <h1 className="flex items-center gap-2 text-[2.1rem]">
        <Check className="size-8 shrink-0 text-whatsapp" strokeWidth={3} aria-hidden /> {justPaid() ? "Pix recebido!" : "Sua conta"}
      </h1>
      <p className="text-muted-foreground">{email}</p>
      <PdfCard />
      {canPay && (
        <section className="space-y-3 rounded-lg bg-secondary p-4">
          <h2 className="text-2xl">Quer todos no app?</h2>
          <p>Por mais {brand.upgradePrice}, uma vez só, você vê todos os fornecedores, com busca e números atualizados.</p>
          <button type="button" onClick={onUpgrade} className="min-h-14 w-full rounded-lg border-2 border-primary bg-card px-4 text-lg font-bold text-primary">
            Completar por {brand.upgradePrice}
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
      <h1 className="flex items-center gap-2 text-[2.1rem]"><Check className="size-8 text-whatsapp" strokeWidth={3} aria-hidden /> {justPaid() ? "Pix recebido. Tudo liberado!" : "Conta liberada"}</h1>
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
