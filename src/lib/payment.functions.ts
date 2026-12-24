import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cleanDoc, isValidCpfCnpj } from "./cpf";
import { siteUrl } from "@/config/brand";
import { PRICES, productFor, type Plan, type Product } from "./payment-rules";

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
async function pendingPix(userId: string, product: Product): Promise<Pix | null> {
  const { paymentDb } = await import("./access.server");
  const { data } = await paymentDb()
    .from("pix_charges")
    .select("pix_payload,pix_image")
    .eq("user_id", userId)
    .eq("product", product)
    .eq("status", "PENDING")
    .eq("value", PRICES[product])
    .not("pix_payload", "is", null)
    .gt("pix_expires_at", new Date(Date.now() + 5 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { payload: data.pix_payload as string, image: data.pix_image as string } : null;
}

async function owned(supabase: { rpc: unknown }, userId: string) {
  const { hasPaidPdf } = await import("./access.server");
  const access = await hasAccess(supabase, userId);
  return { hasAccess: access, hasPdf: access || (await hasPaidPdf(userId)) };
}

// enabled = dá para pagar agora. hasAccess = app completo (pagou ou é admin). hasPdf = pode baixar o PDF.
export const getAccessStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { stripeEnabled } = await import("./stripe.server");
    const own = await owned(context.supabase, context.userId);
    const enabled = stripeEnabled();
    const pix: Partial<Record<Plan, Pix | null>> = {};
    if (enabled && !own.hasAccess) {
      pix.acesso = await pendingPix(context.userId, productFor("acesso", own.hasPdf));
      if (!own.hasPdf) pix.pdf = await pendingPix(context.userId, "pdf");
    }
    return { enabled, ...own, pix };
  });

// Confere no Stripe se o Pix caiu. Assim a compra libera mesmo se o webhook atrasar ou falhar.
export const checkPixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { stripeEnabled } = await import("./stripe.server");
    if (stripeEnabled()) {
      const { paymentDb, syncPayment } = await import("./access.server");
      const { data } = await paymentDb()
        .from("pix_charges")
        .select("asaas_payment_id")
        .eq("user_id", context.userId)
        .eq("status", "PENDING")
        .order("created_at", { ascending: false })
        .limit(3);
      for (const c of data ?? []) await syncPayment(c.asaas_payment_id as string);
    }
    return owned(context.supabase, context.userId);
  });

// Cria (ou reaproveita) a cobrança Pix para quem está logado. O preço vem do servidor.
export const startPixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        plan: z.enum(["acesso", "pdf"]),
        name: z.string().trim().min(3).max(120),
        cpfCnpj: z.string().max(20).refine(isValidCpfCnpj, "CPF ou CNPJ inválido"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const stripe = await import("./stripe.server");
    const { paymentDb } = await import("./access.server");
    if (!stripe.stripeEnabled()) throw new Error("Pagamento ainda não está ligado");

    let own = await owned(context.supabase, context.userId);
    const done = () => own.hasAccess || (data.plan === "pdf" && own.hasPdf);
    if (done()) return { paid: true as const };
    let old = await pendingPix(context.userId, productFor(data.plan, own.hasPdf));
    const { closePendingPix } = await import("./access.server");
    if (await closePendingPix(context.userId, old?.payload)) {
      own = await owned(context.supabase, context.userId);
      if (done()) return { paid: true as const };
      old = null;
    }
    if (old) return { paid: false as const, pix: old };
    const product = productFor(data.plan, own.hasPdf);

    const email = (context.claims as { email?: string }).email ?? "";
    const pix = await stripe.createPix(context.userId, product, { name: data.name, email, taxId: cleanDoc(data.cpfCnpj) });
    const { error } = await paymentDb()
      .from("pix_charges")
      .upsert(
        {
          user_id: context.userId,
          asaas_payment_id: pix.id,
          status: "PENDING",
          value: PRICES[product],
          product,
          buyer_name: data.name,
          pix_payload: pix.payload,
          pix_image: pix.image,
          pix_expires_at: pix.expiresAt,
        },
        { onConflict: "asaas_payment_id" },
      );
    if (error) {
      console.error("[pix] gravar cobrança", error.message);
      throw new Error("Falha ao salvar cobrança");
    }
    return { paid: false as const, pix: { payload: pix.payload, image: pix.image } };
  });

// Só volta para o nosso site ou para a versão de teste do Lovable.
const safeOrigin = (o: string) => (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(o) || o === siteUrl || o === `https://www.${new URL(siteUrl).host}` ? o : siteUrl);

// Cartão: abre a página do Stripe. O preço vem do servidor.
export const startCardPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ plan: z.enum(["acesso", "pdf"]), origin: z.string().max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const stripe = await import("./stripe.server");
    if (!stripe.stripeEnabled()) throw new Error("Pagamento ainda não está ligado");
    let own = await owned(context.supabase, context.userId);
    const done = () => own.hasAccess || (data.plan === "pdf" && own.hasPdf);
    if (done()) return { paid: true as const };
    const { closePendingPix } = await import("./access.server");
    if (await closePendingPix(context.userId)) {
      own = await owned(context.supabase, context.userId);
      if (done()) return { paid: true as const };
    }
    const email = (context.claims as { email?: string }).email ?? "";
    const url = await stripe.createCardPage(context.userId, productFor(data.plan, own.hasPdf), email, safeOrigin(data.origin));
    return { paid: false as const, url };
  });

// Voltou da página do cartão: confere no Stripe e libera na hora, sem esperar o webhook.
export const confirmCardPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ session: z.string().regex(/^cs_[A-Za-z0-9_]{10,200}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { paymentOfCardPage } = await import("./stripe.server");
    const { syncPayment } = await import("./access.server");
    const id = await paymentOfCardPage(data.session);
    return { paid: !!id && (await syncPayment(id)) === "paid" };
  });
