import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable/index";

export function GoogleButton({ redirectTo, label = "Entrar com Google", onStart }: { redirectTo?: string; label?: string; onStart?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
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
