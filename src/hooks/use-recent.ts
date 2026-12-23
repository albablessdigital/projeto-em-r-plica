import { useEffect, useState } from "react";

const KEY = "recent-suppliers";

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

// Chamado no toque em "WhatsApp". Fica só neste aparelho.
export function addRecent(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...read().filter((x) => x !== id)].slice(0, 3)));
  } catch {
    /* sem armazenamento */
  }
}

export function useRecent() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => setIds(read()), []);
  return ids;
}
