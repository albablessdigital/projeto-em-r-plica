import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAccessStatus } from "@/lib/payment.functions";
import { useUser } from "./use-user";

// hasAccess = pagou ou é admin. enabled = o Pix já está ligado.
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
    failed: !!user && q.isError && !q.data,
    enabled: q.data?.enabled ?? false,
    hasAccess: !!user && (q.data?.hasAccess ?? false),
    hasPdf: !!user && (q.data?.hasPdf ?? false),
    pix: q.data?.pix ?? {},
    refetch: q.refetch,
  };
}

// Ao entrar, pagar ou sair, troca a vitrine mascarada pela completa (e vice-versa).
export function AccessSync() {
  const qc = useQueryClient();
  const { user, hasAccess, checking } = useAccess();
  const before = useRef<boolean | null>(null);
  const uid = user?.id;
  useEffect(() => {
    if (checking) return;
    const was = before.current;
    before.current = hasAccess;
    if (was === null || was === hasAccess) return;
    if (hasAccess) void qc.invalidateQueries({ queryKey: ["suppliers"] });
    else {
      qc.removeQueries({ queryKey: ["contacts"] });
      qc.removeQueries({ queryKey: ["place"] });
      void qc.resetQueries({ queryKey: ["suppliers"] });
    }
  }, [checking, hasAccess, uid, qc]);
  return null;
}
