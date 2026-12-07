import { useQuery } from "@tanstack/react-query";
import { fetchPhones, fetchPlace } from "@/lib/contacts";
import type { Phone } from "@/lib/supplier-model";
import { useUser } from "./use-user";

// loggedIn=false: nenhum número é buscado nem mostrado.
export function useContacts(ids: string[]) {
  const user = useUser();
  const key = [...ids].sort();
  const q = useQuery({
    queryKey: ["contacts", user?.id ?? null, key],
    queryFn: () => fetchPhones(key),
    enabled: !!user && key.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  const map: Record<string, Phone[]> = q.data ?? {};
  return { loggedIn: !!user, checking: user === undefined, map };
}

// Endereço e link do mapa: só busca se estiver logado.
export function usePlace(id: string) {
  const user = useUser();
  const q = useQuery({
    queryKey: ["place", user?.id ?? null, id],
    queryFn: () => fetchPlace(id),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
  return q.data ?? null;
}
