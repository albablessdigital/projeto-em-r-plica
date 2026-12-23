import { createFileRoute } from "@tanstack/react-router";
import { chaveConfere } from "@/lib/painel";

const reply = (text: string, status: number) => new Response(text, { status });

export const Route = createFileRoute("/api/asaas-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = process.env["ASAAS_WEBHOOK_TOKEN"];
        const got = request.headers.get("asaas-access-token") ?? "";
        if (!token || !got || !(await chaveConfere(got, token))) return reply("unauthorized", 401);

        let evt: { id?: unknown; event?: unknown; payment?: { id?: unknown } } | null;
        try {
          evt = await request.json();
        } catch {
          return reply("bad request", 400);
        }
        if (typeof evt?.id !== "string" || typeof evt.event !== "string") return reply("bad request", 400);
        const payId = typeof evt.payment?.id === "string" ? evt.payment.id : null;

        try {
          const { paymentDb, syncPayment } = await import("@/lib/access.server");
          const db = paymentDb();
          const seen = await db.from("asaas_events").select("id").eq("id", evt.id).maybeSingle();
          if (seen.data) return reply("ok", 200);

          // Não confia no corpo do aviso: o estado (pago, estornado, vencido, apagado)
          // é lido direto no Asaas. PAYMENT_CREATED não muda nada e chega antes de a
          // cobrança ser gravada aqui, por isso é ignorado.
          if (payId && evt.event !== "PAYMENT_CREATED") await syncPayment(payId);

          // Só marca como visto no fim: se algo falhar antes, o Asaas tenta de novo.
          const { error } = await db
            .from("asaas_events")
            .upsert({ id: evt.id, event: evt.event, payment_id: payId }, { onConflict: "id", ignoreDuplicates: true });
          if (error) throw new Error(error.message);
          return reply("ok", 200);
        } catch (e) {
          console.error("[webhook]", evt.event, payId, e instanceof Error ? e.message : e);
          return reply("erro", 500);
        }
      },
    },
  },
});
