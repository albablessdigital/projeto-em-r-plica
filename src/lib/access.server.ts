import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import * as stripe from "./stripe.server";
import { paymentOutcome, readChargeRef, STATUS, type PaymentOutcome } from "./payment-rules";

// user_access, pix_charges e asaas_events ainda não estão nos tipos gerados pelo Lovable.
// O pagamento é do Stripe; os nomes "asaas" ficaram do provedor anterior e guardam os ids do Stripe.
export const paymentDb = () => supabaseAdmin as unknown as SupabaseClient;

function check(error: { message: string } | null, where: string) {
  if (error) throw new Error(`${where}: ${error.message}`);
}

// Pergunta ao Stripe como está o pagamento e deixa o que foi comprado igual a isso.
// Pode rodar várias vezes (webhook repetido, tela aberta): o resultado é o mesmo.
export async function syncPayment(paymentId: string): Promise<PaymentOutcome> {
  const db = paymentDb();
  const pay = await stripe.getPayment(paymentId);
  const ref = readChargeRef(pay.ref);
  if (!ref) return "pending"; // pagamento de outro assunto da mesma conta
  const { userId, product } = ref;
  const outcome = paymentOutcome(pay);

  // O Pix já foi gravado ao gerar o código. O cartão é gravado aqui, na primeira notícia dele.
  const found = await db.from("pix_charges").select("user_id").eq("asaas_payment_id", paymentId).maybeSingle();
  check(found.error, "ler cobrança");
  if (!found.data) {
    if (outcome === "canceled") return outcome;
    const { error } = await db
      .from("pix_charges")
      .insert({ user_id: userId, asaas_payment_id: paymentId, status: STATUS[outcome], value: pay.value, product, buyer_name: pay.buyer });
    if (error?.code === "23503") return "pending"; // usuário não existe mais
    if (error && error.code !== "23505") check(error, "gravar cobrança");
  }
  check((await db.from("pix_charges").update({ status: STATUS[outcome] }).eq("asaas_payment_id", paymentId)).error, "atualizar cobrança");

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
    await cancelOthers(userId, paymentId);
  }
  if (outcome === "refunded") {
    check((await db.from("user_access").delete().eq("asaas_payment_id", paymentId)).error, "retirar acesso");
    await record(`estorno:${paymentId}`, "ACCESS_REVOKED", paymentId);
    await keepAccessIfPaidElsewhere(userId);
  }
  return outcome;
}

// Devolveu uma cobrança, mas outra do app continua paga (pagamento em dobro): o acesso fica.
async function keepAccessIfPaidElsewhere(userId: string) {
  const db = paymentDb();
  const { data, error } = await db.from("pix_charges").select("asaas_payment_id,product,value").eq("user_id", userId).eq("status", STATUS.paid);
  check(error, "ler outras cobranças");
  const other = data?.find((c) => c.product !== "pdf");
  if (!other) return;
  const saved = await db
    .from("user_access")
    .upsert({ user_id: userId, asaas_payment_id: other.asaas_payment_id, amount: other.value }, { onConflict: "user_id", ignoreDuplicates: true });
  check(saved.error, "manter acesso");
}

// Antes de abrir outra forma de pagar: cancela os Pix abertos (menos o que vai ser reaproveitado).
// Devolve true se algum deles já tinha sido pago, para não cobrar de novo.
export async function closePendingPix(userId: string, keepPayload?: string): Promise<boolean> {
  const { data, error } = await paymentDb().from("pix_charges").select("asaas_payment_id,pix_payload").eq("user_id", userId).eq("status", "PENDING");
  check(error, "ler Pix abertos");
  let paid = false;
  for (const c of data ?? []) {
    if (keepPayload && c.pix_payload === keepPayload) continue;
    const id = c.asaas_payment_id as string;
    let outcome = await syncPayment(id);
    if (outcome === "pending") {
      try {
        await stripe.cancelPayment(id);
      } catch {
        /* pode ter sido pago agora: a conferência abaixo diz */
      }
      outcome = await syncPayment(id);
      if (outcome === "pending") throw new Error("Não deu para cancelar o Pix anterior");
    }
    if (outcome === "paid") paid = true;
  }
  return paid;
}

// Pagou: os outros códigos Pix abertos da mesma pessoa deixam de valer, para ela não pagar duas vezes.
async function cancelOthers(userId: string, paidId: string) {
  const { data } = await paymentDb().from("pix_charges").select("asaas_payment_id").eq("user_id", userId).eq("status", "PENDING");
  for (const c of data ?? []) {
    const id = c.asaas_payment_id as string;
    if (id === paidId) continue;
    try {
      await stripe.cancelPayment(id);
      await paymentDb().from("pix_charges").update({ status: STATUS.canceled }).eq("asaas_payment_id", id);
    } catch {
      /* já pago ou vencido: o próximo aviso do Stripe acerta */
    }
  }
}

/** Comprou o PDF e ele não foi estornado. Quem tem o acesso completo também leva o PDF. */
export async function hasPaidPdf(userId: string): Promise<boolean> {
  const { data, error } = await paymentDb()
    .from("pix_charges")
    .select("id")
    .eq("user_id", userId)
    .eq("product", "pdf")
    .eq("status", STATUS.paid)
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
