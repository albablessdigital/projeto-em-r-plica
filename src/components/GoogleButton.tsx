import { useState } from "react";
import { lovable } from "@/integrations/lovable/index";

export function GoogleButton({ redirectTo, label = "Entrar com Google" }: { redirectTo?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const go = async () => {
    setBusy(true);
    setError(false);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: redirectTo ? `${window.location.origin}${redirectTo}` : window.location.origin,
    });
    if (result.error) setError(true);
    setBusy(false);
  };
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="flex min-h-[60px] w-full items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-60"
      >
        {busy ? "Aguarde..." : label}
      </button>
      {error && <p role="alert" className="font-bold text-destructive">Não deu certo. Tente de novo.</p>}
    </div>
  );
}
