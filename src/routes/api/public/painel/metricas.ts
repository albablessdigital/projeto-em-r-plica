import { createFileRoute } from "@tanstack/react-router";
import { responderPainel, type Pagamento } from "@/lib/painel";

// Lê só valores e datas de pagamentos e estornos. Nenhum dado de cliente sai daqui.
async function carregar(meses: string[]) {
  const { paymentDb } = await import("@/lib/access.server");
  const db = paymentDb();
  const [y, m] = meses[0]!.split("-").map(Number);
  const desde = new Date(Date.UTC(y!, m! - 1, 1) - 24 * 3600 * 1000).toISOString();
  const pagamentos: Pagamento[] = [];
  const estornos: Pagamento[] = [];
  const PAGE = 200;
  for (let from = 0; ; from += PAGE) {
    const { data: events, error } = await db
      .from("asaas_events")
      .select("id,event,payment_id,received_at")
      .in("event", ["ACCESS_GRANTED", "ACCESS_REVOKED"])
      .gte("received_at", desde)
      .order("received_at")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("falha ao ler");
    if (!events.length) break;
    const ids = [...new Set(events.map((e) => e.payment_id as string))];
    const charges = await db.from("pix_charges").select("asaas_payment_id,value").in("asaas_payment_id", ids);
    if (charges.error) throw new Error("falha ao ler");
    const value = new Map(charges.data.map((c) => [c.asaas_payment_id as string, Number(c.value)]));
    for (const e of events) {
      const item = { data: e.received_at as string, centavos: Math.round((value.get(e.payment_id as string) ?? 0) * 100) };
      (e.event === "ACCESS_GRANTED" ? pagamentos : estornos).push(item);
    }
    if (events.length < PAGE) break;
  }
  return { pagamentos, estornos };
}

export const Route = createFileRoute("/api/public/painel/metricas")({
  server: {
    handlers: {
      GET: ({ request }) => responderPainel(request, { segredo: process.env["PAINEL_API_KEY"], carregar }),
    },
  },
});
