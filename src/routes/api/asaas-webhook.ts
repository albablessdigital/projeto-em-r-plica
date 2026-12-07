import { createFileRoute } from "@tanstack/react-router";

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const Route = createFileRoute("/api/asaas-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = process.env["ASAAS_WEBHOOK_TOKEN"];
        const got = request.headers.get("asaas-access-token") ?? "";
        if (!token || !same(got, token)) return new Response("unauthorized", { status: 401 });

        let evt: { id?: string; event?: string; payment?: { id?: string } };
        try {
          evt = await request.json();
        } catch {
          return new Response("bad request", { status: 400 });
        }
        if (!evt.id || !evt.event) return new Response("bad request", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const asaas = await import("@/lib/asaas.server");
        const db = supabaseAdmin as any;

        // Idempotência: o mesmo evento pode chegar mais de uma vez. O evento só é marcado
        // como feito no fim, assim uma falha no meio deixa o Asaas tentar de novo.
        const { data: seen } = await db.from("asaas_events").select("id").eq("id", evt.id).maybeSingle();
        if (seen) return new Response("ok", { status: 200 });

        const paidEvent = evt.event === "PAYMENT_RECEIVED" || evt.event === "PAYMENT_CONFIRMED";
        const payId = evt.payment?.id;
        if (paidEvent && payId) {
          // Não confia no corpo: confere o pagamento direto no Asaas.
          const pay = await asaas.getPayment(payId);
          const ok = (pay.status === "RECEIVED" || pay.status === "CONFIRMED") && Number(pay.value) === asaas.ACCESS_PRICE;
          const { data: charge } = await db.from("pix_charges").select("user_id").eq("asaas_payment_id", payId).maybeSingle();
          if (ok && charge) {
            await db.from("pix_charges").update({ status: pay.status }).eq("asaas_payment_id", payId);
            const { error } = await db
              .from("user_access")
              .upsert({ user_id: charge.user_id, asaas_payment_id: payId, amount: asaas.ACCESS_PRICE }, { onConflict: "user_id" });
            if (error) return new Response("erro", { status: 500 });
          } else {
            console.error("[webhook] pagamento não confere", payId, pay.status);
          }
        }
        await db.from("asaas_events").insert({ id: evt.id, event: evt.event, payment_id: payId ?? null });
        return new Response("ok", { status: 200 });
      },
    },
  },
});
