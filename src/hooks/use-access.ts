import { useQuery } from "@tanstack/react-query";
import { getAccessStatus } from "@/lib/payment.functions";
import { useUser } from "./use-user";

// enabled=false: o pagamento ainda não foi ligado, então entrar basta (hasAccess=true).
export function useAccess() {
  const user = useUser();
  const q = useQuery({
    queryKey: ["access", user?.id ?? null],
    enabled: !!user,
    staleTime: 60 * 1000,
    queryFn: () => getAccessStatus(),
  });
  return {
    user,
    checking: user === undefined || (!!user && q.isPending),
    enabled: q.data?.enabled ?? false,
    hasAccess: !!user && (q.data?.hasAccess ?? false),
    refetch: q.refetch,
  };
}
