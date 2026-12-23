import { useCallback, useEffect, useState } from "react";

const KEY = "saved-suppliers";
const EVENT = "saved-suppliers-change";

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

// Salvos ficam só no próprio aparelho.
export function useSaved() {
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(read());
    sync();
    setReady(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    const current = read();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next.slice(-200)));
    } catch {
      return; // aparelho sem espaço ou em modo privado
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { saved, ready, toggle, isSaved: (id: string) => saved.includes(id) };
}
