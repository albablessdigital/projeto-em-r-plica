import { createFileRoute } from "@tanstack/react-router";
import { validSignature } from "@/lib/stripe-signature";

const reply = (text: string, status: number) => new Response(text, { status });

type Event = { id?: unknown; type?: unknown; data?: { object?: { object?: unknown; id?: unknown; payment_intent?: unknown } } } | null;

export const Route = createFileRoute("/api/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        const body = await request.text();
        if (!secret || !(await validSignature(body, request.headers.get("stripe-signature"), secret))) return reply("unauthorized", 401);

        let evt: Event;
        try {
          evt = JSON.parse(body) as Event;
        } catch {
          return reply("bad request", 400);
        }
        if (typeof evt?.id !== "string" || typeof evt.type !== "string") return reply("bad request", 400);
        const obj = evt.data?.object;
        const raw = obj?.object === "payment_intent" ? obj.id : obj?.payment_intent;
        const payId = typeof raw === "string" ? raw : null;

        try {
          const { paymentDb, syncPayment } = await import("@/lib/access.server");
          const db = paymentDb();
          const seen = await db.from("asaas_events").select("id").eq("id", evt.id).maybeSingle();
          if (seen.data) return reply("ok", 200);

          // Não confia no corpo do aviso: o estado (pago, devolvido, vencido) é lido direto no Stripe.
          // "created" e "requires_action" não mudam nada e chegam antes de a cobrança ser gravada aqui.
          const skip = evt.type === "payment_intent.created" || evt.type === "payment_intent.requires_action";
          if (payId && !skip) await syncPayment(payId);

          // Só marca como visto no fim: se algo falhar antes, o Stripe tenta de novo.
          const { error } = await db
            .from("asaas_events")
            .upsert({ id: evt.id, event: evt.type, payment_id: payId }, { onConflict: "id", ignoreDuplicates: true });
          if (error) throw new Error(error.message);
          return reply("ok", 200);
        } catch (e) {
          console.error("[webhook]", evt.type, payId, e instanceof Error ? e.message : e);
          return reply("erro", 500);
        }
      },
    },
  },
});
