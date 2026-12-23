import { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { installPrompt } from "@/lib/install-prompt";

type Device = "ios" | "android" | "other" | "installed";

function device(): Device {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return "installed";
  if (/iphone|ipad|ipod/i.test(nav.userAgent)) return "ios";
  return /android/i.test(nav.userAgent) ? "android" : "other";
}

// Só aparece depois do login/pagamento. Sem botão do navegador, mostramos o passo a passo.
export function InstallCard() {
  const evt = useSyncExternalStore(installPrompt.subscribe, installPrompt.get, () => null);
  const [where, setWhere] = useState<Device | null>(null);
  const [accepted, setAccepted] = useState(false);
  useEffect(() => setWhere(device()), []);

  if (!where || where === "installed" || accepted) return null;
  if (!evt && where === "other") return null;

  const install = async () => {
    if (!evt) return;
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    if (outcome === "accepted") setAccepted(true);
    installPrompt.clear(); // o navegador só deixa usar o aviso uma vez
  };

  return (
    <div className="space-y-3 rounded-2xl border-2 border-border bg-card p-4">
      <p className="text-xl font-bold">Deixe o app na tela do celular</p>
      {evt ? (
        <button
          type="button"
          onClick={() => void install()}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-secondary text-lg font-bold"
        >
          <Download className="size-6" aria-hidden /> Instalar o app
        </button>
      ) : where === "ios" ? (
        <p className="text-lg">
          No iPhone: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.
        </p>
      ) : (
        <p className="text-lg">
          No Chrome: toque nos <b>três pontinhos</b> e depois em <b>Instalar app</b>.
        </p>
      )}
    </div>
  );
}
