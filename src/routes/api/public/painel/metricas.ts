import { createFileRoute } from "@tanstack/react-router";
import { responderPainel, type Pagamento } from "@/lib/painel";

// Lê só valores e datas de pagamentos recebidos. Nenhum dado de cliente sai daqui.
async function carregar(meses: string[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const [y, m] = meses[0]!.split("-").map(Number);
  const desde = new Date(Date.UTC(y!, m! - 1, 1) - 24 * 3600 * 1000).toISOString();
  const pagamentos: Pagamento[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("user_access").select("paid_at,amount").gte("paid_at", desde).order("paid_at").range(from, from + 999);
    // Tabela ainda não existe (pagamento não ligado): tudo zerado.
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") return { pagamentos: [] };
      throw new Error("falha ao ler");
    }
    for (const r of data ?? []) pagamentos.push({ data: r.paid_at, centavos: Math.round(Number(r.amount ?? 0) * 100) });
    if (!data || data.length < 1000) break;
  }
  return { pagamentos };
}

export const Route = createFileRoute("/api/public/painel/metricas")({
  server: {
    handlers: {
      GET: ({ request }) => responderPainel(request, { segredo: process.env["PAINEL_API_KEY"], carregar }),
    },
  },
});
