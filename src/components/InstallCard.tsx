import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };

// Só aparece depois do login/pagamento. No iPhone não há botão: mostramos o passo a passo.
export function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const ios = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  if (installed) return null;
  const standalone = typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;
  if (standalone) return null;
  if (!evt && !ios) return null;
  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-card p-4">
      <p className="text-xl font-bold">Deixe o app na tela do celular</p>
      {evt ? (
        <button
          type="button"
          onClick={() => void evt.prompt()}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-secondary text-lg font-bold"
        >
          <Download className="size-6" aria-hidden /> Instalar o app
        </button>
      ) : (
        <p className="text-lg">No iPhone: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</p>
      )}
    </div>
  );
}
