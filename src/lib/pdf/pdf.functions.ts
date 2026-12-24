import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { PdfData } from "./build";

// Dados do PDF, só para quem comprou o PDF ou o acesso (ou é admin).
export const getPdfData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PdfData> => {
    const { hasPaidPdf, paymentDb } = await import("@/lib/access.server");
    const { data: access, error } = await context.supabase.rpc("has_access" as never, { _uid: context.userId } as never);
    if (error) throw new Error("Falha ao conferir a compra");
    if (access !== true && !(await hasPaidPdf(context.userId))) throw new Error("PDF não comprado");

    const { pdfEdition } = await import("@/data/pdf-edition.server");
    const { dbClient, SUPPLIER_SELECT, toSuppliers } = await import("@/lib/public-suppliers.server");
    const { categories } = await import("@/data/categories");
    const { paymentNames, sellsText } = await import("@/lib/supplier-text");
    const { placeText } = await import("@/lib/supplier-model");
    const db = dbClient();
    const { pickEdition } = await import("./pick");
    const { brand } = await import("@/config/brand");
    // Quem pode entrar no PDF: no ar, fora da Importação, com WhatsApp e endereço.
    const [live, chat, located] = await Promise.all([
      db.from("suppliers").select("id").eq("published", true).neq("category", "importacao"),
      db.from("supplier_phones").select("supplier_id").eq("is_whatsapp", true),
      paymentDb().from("supplier_places").select("supplier_id,address").neq("address", ""),
    ]);
    if (live.error || chat.error || located.error) throw new Error("Falha ao carregar o PDF");
    const withChat = new Set(chat.data.map((p) => p.supplier_id as string));
    const withAddress = new Set((located.data ?? []).filter((p) => String(p.address ?? "").trim()).map((p) => p.supplier_id as string));
    const eligible = live.data.map((s) => s.id as string).filter((id) => withChat.has(id) && withAddress.has(id));
    const ids = pickEdition(pdfEdition.supplierIds, eligible, brand.pdfSuppliers);
    const [rows, phones, places, total, buyer] = await Promise.all([
      db.from("suppliers").select(SUPPLIER_SELECT).eq("published", true).in("id", ids).order("name").order("id"),
      db.from("supplier_phones").select("supplier_id,number,is_whatsapp,position").in("supplier_id", ids).order("position"),
      paymentDb().from("supplier_places").select("supplier_id,address").in("supplier_id", ids),
      db.from("suppliers").select("id", { count: "exact", head: true }).eq("published", true),
      paymentDb()
        .from("pix_charges")
        .select("buyer_name")
        .eq("user_id", context.userId)
        .eq("status", "PAID")
        .not("buyer_name", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (rows.error || phones.error || places.error || total.error) throw new Error("Falha ao carregar o PDF");

    const address = new Map((places.data ?? []).map((p) => [p.supplier_id as string, p.address as string]));
    const list = await toSuppliers(rows.data, true);
    const order = new Map<string, number>(categories.map((c, i) => [c.id, i]));
    list.sort((a, b) => (order.get(a.category) ?? 99) - (order.get(b.category) ?? 99)); // estável: mantém A a Z

    const claims = context.claims as { email?: string; user_metadata?: { full_name?: string; name?: string } };
    return {
      buyer: (buyer.data?.buyer_name as string | undefined) ?? claims.user_metadata?.full_name ?? claims.user_metadata?.name ?? claims.email ?? "",
      edition: pdfEdition.label,
      total: total.count ?? list.length,
      suppliers: list.map((s) => ({
        name: s.name,
        category: categories.find((c) => c.id === s.category)?.short ?? "",
        place: placeText(s),
        sells: sellsText(s, 5),
        description: s.description,
        payments: paymentNames(s).join(", ").replace(/^./, (c) => c.toUpperCase()),
        address: (address.get(s.id) ?? "").replace(/,?\s*\d{5}-?\d{3}\s*$/, ""),
        phones: phones.data.filter((p) => p.supplier_id === s.id).map((p) => ({ number: p.number, whatsapp: p.is_whatsapp })),
        photo: s.photos[0] ?? null,
        chartText: s.chartText ?? null,
      })),
    };
  });
