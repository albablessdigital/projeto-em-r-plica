import { createFileRoute, Link } from "@tanstack/react-router";
import { LogoMark } from "@/components/LogoMark";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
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

const PRICE = brand.accessPrice;

function maskDoc(v: string) {
  const d = onlyDigits(v).slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
}

function Entrar() {
  const a = useAccess();
  if (a.checking) return <Loading />;
  if (!a.user) return <Welcome />;
  if (a.failed) return <ErrorState onRetry={() => void a.refetch()} />;
  if (a.hasAccess) return <Ready email={a.user.email ?? ""} />;
  if (!a.enabled) return <Soon email={a.user.email ?? ""} />;
  const meta = a.user.user_metadata;
  return <Pay name={String(meta?.["full_name"] ?? meta?.["name"] ?? "")} pending={a.pix} onPaid={a.refetch} />;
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
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Você entrou. O pagamento abre em breve.</h1>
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
      <a href={whatsappLink(brand.supportWhatsapp, supportMessage)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center font-bold text-primary underline">
        Precisa de ajuda? Fale com a gente
      </a>
      <Link to="/privacidade" className="flex min-h-12 items-center text-muted-foreground underline">
        Privacidade e termos de uso
      </Link>
    </>
  );
}

function Welcome() {
  const steps = [
    "Entre com sua conta Google",
    `Ative com Pix: ${PRICE}, pagamento único`,
    "Chame direto quem vende",
  ];
  return (
    <div className="-mx-4 -mt-4 space-y-5 pb-4">
      <div className="space-y-3 bg-primary px-5 pt-8 pb-7 text-primary-foreground">
        <LogoMark className="size-14" />
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight md:text-3xl">{brand.slogan}</h1>
        <p className="text-base leading-relaxed opacity-90">Armações, lentes, solares e mais, com WhatsApp direto.</p>
      </div>
      <div className="space-y-5 px-4">
        <ol className="space-y-3">
          {steps.map((t, i) => (
            <li key={t} className="flex items-center gap-3 text-base leading-snug">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-bold">{i + 1}</span> {t}
            </li>
          ))}
        </ol>
        <Link to="/" className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-center text-base font-bold text-accent-foreground">
          Ver fornecedores grátis
        </Link>
        <GoogleButton redirectTo="/entrar" />
        <Help />
      </div>
    </div>
  );
}

function Pay({ name: initialName, pending, onPaid }: { name: string; pending: Pix | null; onPaid: () => Promise<unknown> }) {
  const [name, setName] = useState(initialName);
  const [doc, setDoc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Pix | null>(null);
  const [copied, setCopied] = useState(false);
  const pix = created ?? pending; // quem volta para esta tela continua no mesmo Pix
  const waiting = !!pix;

  // Confere se o Pix caiu: a cada 8 segundos e na hora em que a pessoa volta do app do banco.
  useEffect(() => {
    if (!waiting) return;
    let running = false;
    const check = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      try {
        if ((await checkPixPayment()).paid) await onPaid();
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
  }, [waiting, onPaid]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 3) return setError("Escreva seu nome completo.");
    if (!isValidCpfCnpj(doc)) return setError("CPF ou CNPJ inválido. Confira os números.");
    setBusy(true);
    try {
      const r = await startPixPayment({ data: { name: name.trim(), cpfCnpj: onlyDigits(doc) } });
      if (r.paid) await onPaid();
      else setCreated(r.pix);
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
    <div className="space-y-5">
      <p className="font-bold text-muted-foreground">Passo 2 de 3</p>
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Falta só ativar sua conta</h1>
      <p className="text-base leading-relaxed">
        {PRICE} em um único Pix. Depois é só usar, sem mensalidade.
      </p>
      {!pix ? (
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-base font-semibold">
            Nome completo
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="block space-y-1.5 text-base font-semibold">
            CPF ou CNPJ
            <input className={field} value={doc} onChange={(e) => setDoc(maskDoc(e.target.value))} inputMode="numeric" autoComplete="off" />
          </label>
          <p className="text-muted-foreground">O banco exige o CPF para gerar o Pix. Não mostramos para ninguém.</p>
          {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
          <button disabled={busy} className="flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground disabled:opacity-60">
            {busy ? "Aguarde..." : `Gerar Pix de ${PRICE}`}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <img src={`data:image/png;base64,${pix.image}`} alt="QR Code do Pix" className="mx-auto size-64 rounded-xl border-2 border-border" />
          <button type="button" onClick={copy} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground">
            <Copy className="size-6" aria-hidden /> {copied ? "Código copiado" : "Copiar código Pix"}
          </button>
          {error && <p role="alert" className="font-bold text-destructive">{error}</p>}
          <p className="rounded-xl border-2 border-border bg-card p-3 text-sm break-all select-all">{pix.payload}</p>
          <p className="text-lg text-muted-foreground">Pague no app do seu banco. Esta tela libera sozinha em poucos segundos.</p>
        </div>
      )}
      <SignOut />
      <Help />
    </div>
  );
}

function Ready({ email }: { email: string }) {
  return (
    <div className="space-y-5">
      <p className="font-bold text-muted-foreground">Passo 3 de 3</p>
      <h1 className="flex items-center gap-2 text-3xl font-bold"><Check className="size-8 text-primary" aria-hidden /> Conta liberada!</h1>
      <p className="text-lg text-muted-foreground">{email}</p>
      <Link to="/" className="flex min-h-[60px] items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
        Ver fornecedores
      </Link>
      <InstallCard />
      <SignOut />
      <Help />
    </div>
  );
}
