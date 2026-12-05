import { createClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/integrations/supabase/types";
import { isStoredPath, paymentList, PHOTO_BUCKET, type Supplier } from "./supplier-model";

export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const SUPPLIER_SELECT =
  "id,name,category,subcategories,city,state,address,description,cover_image_url,gallery_urls,payment_methods,instagram_url,maps_url,minimum_order,delivery_time,ships_nationwide,featured,display_order,supplier_phones(number,is_whatsapp,position)";

type Row = Pick<
  Tables<"suppliers">,
  | "id" | "name" | "category" | "subcategories" | "city" | "state" | "address" | "description"
  | "cover_image_url" | "gallery_urls" | "payment_methods" | "instagram_url" | "maps_url"
  | "minimum_order" | "delivery_time" | "ships_nationwide" | "featured"
> & { supplier_phones: { number: string; is_whatsapp: boolean; position: number }[] };

// Fotos ficam num bucket privado: gera links assinados (válidos por 1 dia).
async function signPhotos(rows: Row[]) {
  const paths = [...new Set(rows.flatMap((r) => [r.cover_image_url, ...r.gallery_urls]).filter((p): p is string => !!p && isStoredPath(p)))];
  const map = new Map<string, string>();
  if (paths.length) {
    const { data } = await publicClient().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60 * 24);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return (p: string) => (isStoredPath(p) ? map.get(p) : p);
}

export async function toSuppliers(rows: Row[]): Promise<Supplier[]> {
  const resolve = await signPhotos(rows);
  return rows.map((r) => {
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
      address: r.address,
      description: r.description,
      photos: [...new Set(photos)],
      paymentMethods: paymentList(r.payment_methods),
      featured: r.featured,
      phones: [...r.supplier_phones].sort((a, b) => a.position - b.position).map((p) => ({ number: p.number, whatsapp: p.is_whatsapp })),
    };
    if (r.instagram_url) s.instagramUrl = r.instagram_url;
    if (r.maps_url) s.mapsUrl = r.maps_url;
    if (r.minimum_order) s.minimumOrder = r.minimum_order;
    if (r.delivery_time) s.deliveryTime = r.delivery_time;
    if (r.ships_nationwide !== null) s.shipsNationwide = r.ships_nationwide;
    return s;
  });
}
