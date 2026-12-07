import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isValidCpfCnpj, onlyDigits } from "./cpf";

// Diz se o pagamento está ligado e se esta pessoa já tem acesso.
export const getAccessStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { asaasEnabled } = await import("./asaas.server");
    if (!asaasEnabled()) return { enabled: false, hasAccess: true, pix: null };
    const { data } = await context.supabase.rpc("has_access" as never, { _uid: context.userId } as never);
    return { enabled: true, hasAccess: data === true, pix: null };
  });

// Cria (ou reaproveita) a cobrança Pix de R$ 47,90 para quem está logado.
export const startPixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: z.string().trim().min(3).max(120),
        cpfCnpj: z.string().refine(isValidCpfCnpj, "CPF ou CNPJ inválido"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const asaas = await import("./asaas.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!asaas.asaasEnabled()) throw new Error("Pagamento ainda não está ligado");
    const db = supabaseAdmin as any;

    const { data: has } = await context.supabase.rpc("has_access" as never, { _uid: context.userId } as never);
    if (has === true) return { paid: true as const };

    // Reaproveita cobrança pendente ainda válida.
    const { data: old } = await db
      .from("pix_charges")
      .select("pix_payload,pix_image,pix_expires_at")
      .eq("user_id", context.userId)
      .eq("status", "PENDING")
      .gt("pix_expires_at", new Date(Date.now() + 5 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (old?.pix_payload) return { paid: false as const, payload: old.pix_payload as string, image: old.pix_image as string };

    const email = (context.claims as { email?: string }).email;
    const customer = await asaas.createCustomer(data.name, onlyDigits(data.cpfCnpj), email);
    const pay = await asaas.createPixPayment(customer.id, context.userId);
    const qr = await asaas.getPixQr(pay.id);
    const { error } = await db.from("pix_charges").insert({
      user_id: context.userId,
      asaas_payment_id: pay.id,
      asaas_customer_id: customer.id,
      status: pay.status,
      value: asaas.ACCESS_PRICE,
      pix_payload: qr.payload,
      pix_image: qr.encodedImage,
      pix_expires_at: new Date(qr.expirationDate.replace(" ", "T") + (qr.expirationDate.includes("Z") ? "" : "-03:00")).toISOString(),
    });
    if (error) throw new Error("Falha ao salvar cobrança");
    return { paid: false as const, payload: qr.payload, image: qr.encodedImage };
  });
