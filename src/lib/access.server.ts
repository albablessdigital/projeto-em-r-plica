import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import * as asaas from "./asaas.server";
import { paymentOutcome, type PaymentOutcome } from "./payment-rules";

// user_access, pix_charges e asaas_events ainda não estão nos tipos gerados pelo Lovable.
export const paymentDb = () => supabaseAdmin as unknown as SupabaseClient;

function check(error: { message: string } | null, where: string) {
  if (error) throw new Error(`${where}: ${error.message}`);
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Pergunta ao Asaas como está a cobrança e deixa o acesso igual a isso.
// Pode rodar várias vezes (webhook repetido, tela aberta): o resultado é o mesmo.
export async function syncPayment(paymentId: string): Promise<PaymentOutcome> {
  const db = paymentDb();
  const pay = await asaas.getPayment(paymentId);
  const outcome = paymentOutcome(pay, asaas.ACCESS_PRICE);

  const found = await db.from("pix_charges").select("user_id").eq("asaas_payment_id", paymentId).maybeSingle();
  check(found.error, "ler cobrança");
  let userId = found.data?.user_id as string | undefined;

  if (!userId) {
    // A cobrança existe no Asaas mas não foi gravada aqui: recupera pelo usuário anotado nela.
    const ref = pay.externalReference ?? "";
    if (!UUID.test(ref)) return "pending"; // cobrança de outro assunto da mesma conta
    const { error } = await db
      .from("pix_charges")
      .insert({ user_id: ref, asaas_payment_id: paymentId, status: pay.status, value: pay.value });
    if (error?.code === "23503") return "pending"; // usuário não existe mais
    if (error && error.code !== "23505") check(error, "gravar cobrança");
    userId = ref;
  }

  const status = pay.deleted ? "DELETED" : pay.status;
  check((await db.from("pix_charges").update({ status }).eq("asaas_payment_id", paymentId)).error, "atualizar cobrança");

  if (outcome === "paid") {
    const { error } = await db
      .from("user_access")
      .upsert(
        { user_id: userId, asaas_payment_id: paymentId, amount: pay.value },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    check(error, "liberar acesso");
    await record(`acesso:${paymentId}`, "ACCESS_GRANTED", paymentId);
  }
  if (outcome === "refunded") {
    check((await db.from("user_access").delete().eq("asaas_payment_id", paymentId)).error, "retirar acesso");
    await record(`estorno:${paymentId}`, "ACCESS_REVOKED", paymentId);
  }
  return outcome;
}

// Uma linha por pagamento e por estorno: é daqui que a API do painel tira as datas.
async function record(id: string, event: string, paymentId: string) {
  const { error } = await paymentDb()
    .from("asaas_events")
    .upsert({ id, event, payment_id: paymentId }, { onConflict: "id", ignoreDuplicates: true });
  check(error, "registrar evento");
}
