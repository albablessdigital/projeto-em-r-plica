import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import type { Database, Tables } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { categoryLabel } from "@/data/categories";
import { isFreeCategory, maskedTitle } from "@/config/masking";
import { isStoredPath, paymentList, PHOTO_BUCKET, webUrl, type Supplier } from "./supplier-model";

// Leituras da vitrine rodam no servidor com a chave de serviço e o
// mascaramento é aplicado aqui, antes de qualquer dado sair:
// quem não pagou recebe só categoria + condições comerciais, sem nome,
// foto real, cidade, descrição nem Instagram. A trava no banco
// (docs/sql/mascaramento-1-trava.sql) fecha a leitura direta pela API.
export function dbClient() {
  return supabaseAdmin;
}

function userClient(token: string) {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}`, apikey: key } },
  });
}

// Quem está vendo pagou (ou é admin)? Na dúvida ou em erro, mascarado.
export async function viewerHasAccess(): Promise<boolean> {
  const auth = getRequest()?.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const client = userClient(token);
  const { data, error } = await client.auth.getClaims(token);
  const uid = data?.claims?.sub;
  if (error || !uid) return false;
  const { data: ok } = await client.rpc("has_access" as never, { _uid: uid } as never);
  return ok === true;
}

export const SUPPLIER_SELECT =
  "id,name,category,subcategories,city,state,description,cover_image_url,gallery_urls,payment_methods,instagram_url,minimum_order,delivery_time,ships_nationwide,featured,display_order";

type Row = Pick<
  Tables<"suppliers">,
  | "id" | "name" | "category" | "subcategories" | "city" | "state" | "description"
  | "cover_image_url" | "gallery_urls" | "payment_methods" | "instagram_url"
  | "minimum_order" | "delivery_time" | "ships_nationwide" | "featured"
>;

// Fotos ficam num bucket privado: gera links assinados (válidos por 1 dia).
// Só assina foto de quem pode ser visto (pagante ou categoria gratuita).
async function signPhotos(rows: Row[]) {
  const paths = [...new Set(rows.flatMap((r) => [r.cover_image_url, ...r.gallery_urls]).filter((p): p is string => !!p && isStoredPath(p)))];
  const map = new Map<string, string>();
  if (paths.length) {
    const { data } = await dbClient().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60 * 24);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return (p: string) => (isStoredPath(p) ? map.get(p) : p);
}

export async function toSuppliers(rows: Row[], hasAccess: boolean): Promise<Supplier[]> {
  const visible = (r: Row) => hasAccess || isFreeCategory(r.category);
  // Categoria gratuita libera também o contato, mesmo para visitante.
  const freeIds = rows.filter((r) => isFreeCategory(r.category)).map((r) => r.id);
  const freePhones = new Map<string, Supplier["phones"]>();
  if (freeIds.length) {
    const { data } = await dbClient()
      .from("supplier_phones")
      .select("supplier_id,number,is_whatsapp,position")
      .in("supplier_id", freeIds)
      .order("position");
    for (const ph of data ?? [])
      (freePhones.get(ph.supplier_id) ?? freePhones.set(ph.supplier_id, []).get(ph.supplier_id)!).push({
        number: ph.number,
        whatsapp: ph.is_whatsapp,
      });
  }
  const resolve = await signPhotos(rows.filter(visible));
  // Palavras no lugar da foto, só de quem pode ser visto e não tem nenhuma.
  const bare = rows.filter((r) => visible(r) && !r.cover_image_url && !r.gallery_urls.length).map((r) => r.id);
  const chart = new Map<string, string>();
  if (bare.length) {
    const { data } = await (dbClient() as unknown as SupabaseClient).from("suppliers").select("id,chart_text").in("id", bare).not("chart_text", "is", null);
    for (const c of data ?? []) chart.set(c.id as string, c.chart_text as string);
  }
  return rows.map((r) => {
    if (!visible(r)) {
      // Mascarado: nada que identifique a empresa sai do servidor.
      const s: Supplier = {
        id: r.id,
        name: maskedTitle(categoryLabel(r.category)),
        category: r.category,
        subcategories: r.subcategories,
        city: "",
        state: "",
        description: "",
        photos: [],
        paymentMethods: paymentList(r.payment_methods),
        featured: r.featured,
        phones: [],
        masked: true,
      };
      if (r.minimum_order) s.minimumOrder = r.minimum_order;
      if (r.delivery_time) s.deliveryTime = r.delivery_time;
      if (r.ships_nationwide !== null) s.shipsNationwide = r.ships_nationwide;
      return s;
    }
    const photos = [r.cover_image_url, ...r.gallery_urls]
      .filter((p): p is string => !!p)
      .map(resolve)
      .filter((u): u is string => !!u);
    const s: Supplier = {
      id: r.id,
      name: r.name,
      category: r.category,
      subcategories: r.subcategories,
      city: r.city,
      state: r.state,
      description: r.description,
      photos: [...new Set(photos)],
      paymentMethods: paymentList(r.payment_methods),
      featured: r.featured,
      phones: freePhones.get(r.id) ?? [],
    };
    const words = chart.get(r.id);
    if (words) s.chartText = words;
    const site = webUrl(r.instagram_url);
    if (site) s.instagramUrl = site;
    if (r.minimum_order) s.minimumOrder = r.minimum_order;
    if (r.delivery_time) s.deliveryTime = r.delivery_time;
    if (r.ships_nationwide !== null) s.shipsNationwide = r.ships_nationwide;
    return s;
  });
}
