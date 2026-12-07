import { useQuery } from "@tanstack/react-query";
import { fetchPhones, fetchPlace } from "@/lib/contacts";
import type { Phone } from "@/lib/supplier-model";
import { useAccess } from "./use-access";

// loggedIn=false: nenhum número é buscado nem mostrado.
export function useContacts(ids: string[]) {
  const { user, hasAccess, checking: checkingAccess } = useAccess();
  const key = [...ids].sort();
  const q = useQuery({
    queryKey: ["contacts", user?.id ?? null, key],
    queryFn: () => fetchPhones(key),
    enabled: hasAccess && key.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  const map: Record<string, Phone[]> = q.data ?? {};
  // loggedIn = pode ver contatos (entrou e, se o pagamento estiver ligado, já pagou).
  return { loggedIn: hasAccess, needsPayment: !!user && !hasAccess && !checkingAccess, checking: checkingAccess, map };
}

// Endereço e link do mapa: só busca se estiver logado.
export function usePlace(id: string) {
  const { user, hasAccess } = useAccess();
  const q = useQuery({
    queryKey: ["place", user?.id ?? null, id],
    queryFn: () => fetchPlace(id),
    enabled: hasAccess,
    staleTime: 5 * 60 * 1000,
  });
  return q.data ?? null;
}
