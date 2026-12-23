import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import * as asaas from "./asaas.server";
import { isProduct, PAID, paymentOutcome, PRICES, readChargeRef, type PaymentOutcome, type Product } from "./payment-rules";

// user_access, pix_charges e asaas_events ainda não estão nos tipos gerados pelo Lovable.
export const paymentDb = () => supabaseAdmin as unknown as SupabaseClient;

function check(error: { message: string } | null, where: string) {
  if (error) throw new Error(`${where}: ${error.message}`);
}

// Pergunta ao Asaas como está a cobrança e deixa o que foi comprado igual a isso.
// Pode rodar várias vezes (webhook repetido, tela aberta): o resultado é o mesmo.
export async function syncPayment(paymentId: string): Promise<PaymentOutcome> {
  const db = paymentDb();
  const pay = await asaas.getPayment(paymentId);

  const found = await db.from("pix_charges").select("user_id,product").eq("asaas_payment_id", paymentId).maybeSingle();
  check(found.error, "ler cobrança");
  let userId = found.data?.user_id as string | undefined;
  let product: Product = isProduct(found.data?.product) ? found.data.product : "acesso";

  if (!userId) {
    // A cobrança existe no Asaas mas não foi gravada aqui: recupera pelo que está anotado nela.
    const ref = readChargeRef(pay.externalReference);
    if (!ref) return "pending"; // cobrança de outro assunto da mesma conta
    const { error } = await db
      .from("pix_charges")
      .insert({ user_id: ref.userId, asaas_payment_id: paymentId, status: pay.status, value: pay.value, product: ref.product });
    if (error?.code === "23503") return "pending"; // usuário não existe mais
    if (error && error.code !== "23505") check(error, "gravar cobrança");
    ({ userId, product } = ref);
  }

  const outcome = paymentOutcome(pay, PRICES[product]);
  const status = pay.deleted ? "DELETED" : pay.status;
  check((await db.from("pix_charges").update({ status }).eq("asaas_payment_id", paymentId)).error, "atualizar cobrança");

  // O PDF é de quem tem uma cobrança paga (hasPdf). O app precisa também da linha em user_access.
  if (outcome === "paid") {
    if (product !== "pdf") {
      const { error } = await db
        .from("user_access")
        .upsert(
          { user_id: userId, asaas_payment_id: paymentId, amount: pay.value },
          { onConflict: "user_id", ignoreDuplicates: true },
        );
      check(error, "liberar acesso");
    }
    await record(`acesso:${paymentId}`, "ACCESS_GRANTED", paymentId);
  }
  if (outcome === "refunded") {
    check((await db.from("user_access").delete().eq("asaas_payment_id", paymentId)).error, "retirar acesso");
    await record(`estorno:${paymentId}`, "ACCESS_REVOKED", paymentId);
  }
  return outcome;
}

/** Comprou o PDF e ele não foi estornado. Quem tem o acesso completo também leva o PDF. */
export async function hasPaidPdf(userId: string): Promise<boolean> {
  const { data, error } = await paymentDb()
    .from("pix_charges")
    .select("id")
    .eq("user_id", userId)
    .eq("product", "pdf")
    .in("status", PAID)
    .limit(1);
  check(error, "ler compra do PDF");
  return !!data?.length;
}

// Uma linha por pagamento e por estorno, de qualquer produto: é daqui que a API do painel tira as datas.
async function record(id: string, event: string, paymentId: string) {
  const { error } = await paymentDb()
    .from("asaas_events")
    .upsert({ id, event, payment_id: paymentId }, { onConflict: "id", ignoreDuplicates: true });
  check(error, "registrar evento");
}
