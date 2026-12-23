import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isValidCpfCnpj, onlyDigits } from "./cpf";
import { pixExpiry } from "./payment-rules";

export interface Pix {
  payload: string;
  image: string;
}

async function hasAccess(supabase: { rpc: unknown }, userId: string): Promise<boolean> {
  const rpc = supabase.rpc as (
    fn: string,
    args: { _uid: string },
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
  const { data, error } = await rpc.call(supabase, "has_access", { _uid: userId });
  if (error) throw new Error("Falha ao conferir o acesso");
  return data === true;
}

// Pix gerado antes e ainda válido (não vence nos próximos 5 minutos).
async function pendingPix(userId: string): Promise<Pix | null> {
  const { paymentDb } = await import("./access.server");
  const { ACCESS_PRICE } = await import("./asaas.server");
  const { data } = await paymentDb()
    .from("pix_charges")
    .select("pix_payload,pix_image")
    .eq("user_id", userId)
    .eq("status", "PENDING")
    .eq("value", ACCESS_PRICE)
    .not("pix_payload", "is", null)
    .gt("pix_expires_at", new Date(Date.now() + 5 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { payload: data.pix_payload as string, image: data.pix_image as string } : null;
}

// enabled = dá para pagar agora. hasAccess = pagou ou é admin (quem decide é o banco).
export const getAccessStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { asaasEnabled } = await import("./asaas.server");
    const access = await hasAccess(context.supabase, context.userId);
    const enabled = asaasEnabled();
    return { enabled, hasAccess: access, pix: enabled && !access ? await pendingPix(context.userId) : null };
  });

// Confere no Asaas se o Pix caiu. Assim a conta libera mesmo se o webhook atrasar ou falhar.
export const checkPixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { asaasEnabled } = await import("./asaas.server");
    if (!asaasEnabled()) return { paid: false };
    const { paymentDb, syncPayment } = await import("./access.server");
    const { data } = await paymentDb()
      .from("pix_charges")
      .select("asaas_payment_id")
      .eq("user_id", context.userId)
      .in("status", ["PENDING", "OVERDUE"])
      .order("created_at", { ascending: false })
      .limit(3);
    for (const c of data ?? []) {
      if ((await syncPayment(c.asaas_payment_id as string)) === "paid") return { paid: true };
    }
    return { paid: await hasAccess(context.supabase, context.userId) };
  });

// Cria (ou reaproveita) a cobrança Pix para quem está logado. O preço vem do servidor.
export const startPixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: z.string().trim().min(3).max(120),
        cpfCnpj: z.string().max(20).refine(isValidCpfCnpj, "CPF ou CNPJ inválido"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const asaas = await import("./asaas.server");
    const { paymentDb } = await import("./access.server");
    if (!asaas.asaasEnabled()) throw new Error("Pagamento ainda não está ligado");

    if (await hasAccess(context.supabase, context.userId)) return { paid: true as const };
    const old = await pendingPix(context.userId);
    if (old) return { paid: false as const, pix: old };

    const email = (context.claims as { email?: string }).email;
    const customer = await asaas.createCustomer(data.name, onlyDigits(data.cpfCnpj), email);
    const pay = await asaas.createPixPayment(customer.id, context.userId);
    const qr = await asaas.getPixQr(pay.id);
    const { error } = await paymentDb()
      .from("pix_charges")
      .upsert(
        {
          user_id: context.userId,
          asaas_payment_id: pay.id,
          asaas_customer_id: customer.id,
          status: pay.status,
          value: asaas.ACCESS_PRICE,
          pix_payload: qr.payload,
          pix_image: qr.encodedImage,
          pix_expires_at: pixExpiry(qr.expirationDate),
        },
        { onConflict: "asaas_payment_id" },
      );
    if (error) {
      console.error("[pix] gravar cobrança", error.message);
      throw new Error("Falha ao salvar cobrança");
    }
    return { paid: false as const, pix: { payload: qr.payload, image: qr.encodedImage } };
  });
