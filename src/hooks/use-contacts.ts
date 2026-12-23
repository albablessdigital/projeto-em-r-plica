import { useQuery } from "@tanstack/react-query";
import { fetchPhones, fetchPlace } from "@/lib/contacts";
import type { Phone } from "@/lib/supplier-model";
import { useAccess } from "./use-access";

// canSee=false: nenhum número é buscado nem mostrado.
export function useContacts(ids: string[]) {
  const { user, hasAccess, checking, failed } = useAccess();
  const uid = user?.id ?? null;
  const key = [...ids].sort();
  const q = useQuery({
    queryKey: ["contacts", uid, key],
    queryFn: () => fetchPhones(key),
    enabled: hasAccess && key.length > 0,
    staleTime: 5 * 60 * 1000,
    // Ao carregar mais fornecedores, mantém os contatos que já estavam na tela.
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey[1] === uid ? prev : undefined),
  });
  const map: Record<string, Phone[]> = q.data ?? {};
  return {
    canSee: hasAccess,
    needsPayment: !!user && !hasAccess && !checking && !failed,
    checking,
    loading: hasAccess && q.isPending && key.length > 0,
    failed: q.isError,
    retry: () => void q.refetch(),
    map,
  };
}

// Endereço e link do mapa: só busca para quem tem acesso.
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
