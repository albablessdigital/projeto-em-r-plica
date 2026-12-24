import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable/index";
import { isInAppBrowser } from "@/lib/in-app-browser";

export function GoogleButton({ redirectTo, label = "Entrar com Google", onStart }: { redirectTo?: string; label?: string; onStart?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isInAppBrowser(navigator.userAgent)), []);
  const go = async () => {
    setBusy(true);
    setError(false);
    onStart?.();
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: redirectTo ? `${window.location.origin}${redirectTo}` : window.location.origin,
      });
      if (result.error) setError(true);
      // Login em janela separada: não há redirecionamento, então seguimos daqui.
      else if (!result.redirected && redirectTo && window.location.pathname !== redirectTo) router.history.push(redirectTo);
    } catch {
      setError(true);
    }
    setBusy(false);
  };
  if (inApp) return <OpenInBrowser />;
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-lg bg-navy px-4 text-lg font-bold text-white disabled:opacity-60"
      >
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-white text-[17px] text-primary">G</span>
        {busy ? "Aguarde..." : label}
      </button>
      {error && <p role="alert" className="font-bold text-destructive">Não deu certo. Tente de novo.</p>}
    </div>
  );
}

function OpenInBrowser() {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.href), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* o endereço fica na tela para copiar com o dedo */
    }
  };
  return (
    <div role="status" className="space-y-3 rounded-lg border-2 border-primary p-4">
      <p className="font-bold">Para entrar, abra no navegador do celular (Chrome ou Safari).</p>
      <p className="text-[15px]">Aqui dentro do aplicativo o Google não deixa fazer o login. Toque nos três pontinhos e em “Abrir no navegador”, ou copie o endereço.</p>
      <p className="text-sm break-all text-muted-foreground select-all">{url}</p>
      <button type="button" onClick={() => void copy()} className="min-h-14 w-full rounded-lg bg-navy px-4 text-lg font-bold text-white">
        {copied ? "Endereço copiado" : "Copiar endereço"}
      </button>
    </div>
  );
}
