// O Chrome avisa uma vez só, logo que o site abre, que dá para instalar o app.
// Guardamos o aviso aqui para o cartão usar depois do login (e o Chrome não oferecer antes).
export type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();

function set(evt: InstallEvent | null) {
  saved = evt;
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    set(e as InstallEvent);
  });
  window.addEventListener("appinstalled", () => set(null));
}

export const installPrompt = {
  get: () => saved,
  clear: () => set(null),
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
