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
import { startPixPayment } from "@/lib/payment.functions";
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
  if (a.checking) return <p className="text-lg text-muted-foreground">Carregando...</p>;
  if (!a.user) return <Welcome />;
  if (a.enabled && !a.hasAccess) return <Pay name={String(a.user.user_metadata?.["full_name"] ?? "")} onPaid={() => void a.refetch()} />;
  return <Ready email={a.user.email ?? ""} />;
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
  useEffect(() => {
    try { localStorage.setItem("hub-welcome", "1"); } catch { /* sem armazenamento */ }
  }, []);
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

function Pay({ name: initialName, onPaid }: { name: string; onPaid: () => void }) {
  const [name, setName] = useState(initialName);
  const [doc, setDoc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pix, setPix] = useState<{ payload: string; image: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!pix) return;
    const t = setInterval(onPaid, 5000);
    return () => clearInterval(t);
  }, [pix, onPaid]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 3) return setError("Escreva seu nome completo.");
    if (!isValidCpfCnpj(doc)) return setError("CPF ou CNPJ inválido. Confira os números.");
    setBusy(true);
    try {
      const r = await startPixPayment({ data: { name: name.trim(), cpfCnpj: onlyDigits(doc) } });
      if (r.paid) onPaid();
      else setPix({ payload: r.payload, image: r.image });
    } catch {
      setError("Não deu certo. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!pix) return;
    try { await navigator.clipboard.writeText(pix.payload); setCopied(true); } catch { setError("Não consegui copiar. Segure o código e copie."); }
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
          <p className="text-lg text-muted-foreground">Pague no app do seu banco. Esta tela libera sozinha em poucos segundos.</p>
        </div>
      )}
      <button type="button" onClick={() => void supabase.auth.signOut()} className="min-h-12 w-full font-bold text-primary">
        Sair
      </button>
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
      <button type="button" onClick={() => void supabase.auth.signOut()} className="min-h-12 w-full font-bold text-primary">
        Sair
      </button>
      <Help />
    </div>
  );
}
