import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { isStoredPath, PHOTO_BUCKET, waDigits } from "./supplier-model";
import type { ImportedSupplier } from "./supplier-import";

export type AdminSupplier = Tables<"suppliers"> & {
  supplier_phones: Pick<Tables<"supplier_phones">, "number" | "is_whatsapp" | "position">[];
  supplier_notes: Pick<Tables<"supplier_notes">, "pending" | "contact_status" | "contact_date" | "notes"> | null;
};

const SELECT = "*,supplier_phones(number,is_whatsapp,position),supplier_notes(pending,contact_status,contact_date,notes),supplier_places(address,maps_url)";

// Endereço e mapa ficam em supplier_places (trava de pagamento). Aqui voltam para o formato antigo.
type Place = { address: string; maps_url: string | null };
function withPlace<T extends { address: string; maps_url: string | null }>(row: T): T {
  const raw = (row as unknown as { supplier_places?: Place | Place[] | null }).supplier_places;
  const p = Array.isArray(raw) ? raw[0] : raw;
  return { ...row, address: p?.address ?? "", maps_url: p?.maps_url ?? null };
}

async function savePlace(id: string, address: string, maps_url: string | null) {
  const { error } = await supabase
    .from("supplier_places" as never)
    .upsert({ supplier_id: id, address, maps_url } as never, { onConflict: "supplier_id" });
  if (error) throw error;
}

export async function listAdminSuppliers(): Promise<AdminSupplier[]> {
  const { data, error } = await supabase.from("suppliers").select(SELECT).order("name");
  if (error) throw error;
  return (data as unknown as AdminSupplier[]).map(withPlace);
}

export async function getAdminSupplier(id: string): Promise<AdminSupplier | null> {
  const { data, error } = await supabase.from("suppliers").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? withPlace(data as unknown as AdminSupplier) : null;
}

export async function setPublished(id: string, published: boolean) {
  const { error } = await supabase.from("suppliers").update({ published }).eq("id", id);
  if (error) throw error;
}

export async function publishMany(ids: string[]) {
  if (!ids.length) return;
  const { error } = await supabase.from("suppliers").update({ published: true }).in("id", ids);
  if (error) throw error;
}

export async function deleteSupplier(id: string) {
  const { data, error } = await supabase.from("suppliers").delete().eq("id", id).select("cover_image_url,gallery_urls").maybeSingle();
  if (error) throw error;
  // Apaga também as fotos guardadas. Se falhar, só sobra arquivo sem uso.
  const paths = [data?.cover_image_url, ...(data?.gallery_urls ?? [])].filter((p): p is string => !!p && isStoredPath(p));
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
}

export interface SupplierInput {
  supplier: TablesInsert<"suppliers">;
  phones: { number: string; is_whatsapp: boolean }[];
  notes: { pending: string[]; contact_status: string | null; contact_date: string | null; notes: string | null };
}

export async function saveSupplier(input: SupplierInput, originalId?: string) {
  const { supplier, phones, notes } = input;
  if (originalId && originalId !== supplier.id) {
    const { error } = await supabase.from("suppliers").update({ id: supplier.id }).eq("id", originalId);
    if (error) throw error;
  }
  const { address, maps_url, ...base } = supplier;
  const row = { ...base, address: "", maps_url: null };
  // Novo: insert (falha se o id já existir, em vez de apagar o fornecedor que está lá).
  const { error } = originalId
    ? await supabase.from("suppliers").update(row).eq("id", supplier.id)
    : await supabase.from("suppliers").insert(row);
  if (error) throw error;
  await savePlace(supplier.id, address ?? "", maps_url ?? null);
  await replacePhones(supplier.id, phones);
  const { error: nErr } = await supabase.from("supplier_notes").upsert({ supplier_id: supplier.id, ...notes });
  if (nErr) throw nErr;
}

async function replacePhones(id: string, phones: { number: string; is_whatsapp: boolean }[]) {
  // Grava os novos antes de apagar os antigos: se a internet cair no meio, nenhum número se perde.
  const { data: old, error: oErr } = await supabase.from("supplier_phones").select("id").eq("supplier_id", id);
  if (oErr) throw oErr;
  const unique = [...new Map(phones.map((p) => [waDigits(p.number), p])).entries()];
  if (unique.length) {
    const { error } = await supabase
      .from("supplier_phones")
      .insert(unique.map(([number, p], i) => ({ supplier_id: id, number, is_whatsapp: p.is_whatsapp, position: i })));
    if (error) throw error;
  }
  if (old.length) {
    const { error } = await supabase.from("supplier_phones").delete().in("id", old.map((o) => o.id));
    if (error) throw error;
  }
}

// Importação: reimportar o mesmo id atualiza; tudo entra como não publicado.
export async function importSupplier(item: ImportedSupplier) {
  // As fotos não entram aqui: só mudam depois de copiadas, para uma falha não apagar as antigas.
  const { phones, pending, address, maps_url, cover_image_url: _cover, gallery_urls: _gallery, ...rest } = item;
  const before = await supabase.from("suppliers").select("cover_image_url,gallery_urls").eq("id", item.id).maybeSingle();
  if (before.error) throw before.error;
  const hadPhotos = !!(before.data?.cover_image_url || before.data?.gallery_urls?.length);
  const { error } = await supabase.from("suppliers").upsert({ ...rest, address: "", maps_url: null, payment_methods: rest.payment_methods as never, published: false }, { onConflict: "id" });
  if (error) throw error;
  await savePlace(item.id, address, maps_url);
  await replacePhones(item.id, phones);
  const { error: nErr } = await supabase.from("supplier_notes").upsert({ supplier_id: item.id, pending });
  if (nErr) throw nErr;
  return { hadPhotos };
}

export async function setPhotos(id: string, cover: string | null, gallery: string[]) {
  const { error } = await supabase.from("suppliers").update({ cover_image_url: cover, gallery_urls: gallery }).eq("id", id);
  if (error) throw error;
}

export async function uploadPhoto(supplierId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${supplierId.replace(/[^a-zA-Z0-9_-]/g, "_")}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function photoUrls(paths: string[]) {
  const stored = paths.filter(isStoredPath);
  const map = new Map<string, string>();
  if (stored.length) {
    const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(stored, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return paths.map((p) => (isStoredPath(p) ? map.get(p) ?? "" : p));
}

// Validação de contatos: o resultado de cada número fica em supplier_notes.contact_status (JSON).
export type PhoneCheck = "ok" | "bad";

export function parseChecks(raw: string | null | undefined): Record<string, PhoneCheck> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, PhoneCheck>) : {};
  } catch {
    return {};
  }
}

export async function markPhone(supplierId: string, number: string, status: PhoneCheck | null) {
  const { data, error } = await supabase.from("supplier_notes").select("contact_status").eq("supplier_id", supplierId).maybeSingle();
  if (error) throw error;
  const checks = parseChecks(data?.contact_status);
  if (status) checks[number] = status;
  else delete checks[number];
  const { error: wErr } = await supabase
    .from("supplier_notes")
    .upsert({ supplier_id: supplierId, contact_status: JSON.stringify(checks), contact_date: new Date().toISOString().slice(0, 10) });
  if (wErr) throw wErr;
}

export async function removePhone(supplierId: string, number: string) {
  const { error } = await supabase.from("supplier_phones").delete().eq("supplier_id", supplierId).eq("number", number);
  if (error) throw error;
  await markPhone(supplierId, number, null);
}

export async function hideSuppliers(ids: string[]) {
  if (!ids.length) return;
  const { error } = await supabase.from("suppliers").update({ published: false }).in("id", ids);
  if (error) throw error;
}

// chart_text ainda não está nos tipos gerados pelo Lovable.
const untyped = supabase as unknown as SupabaseClient;

export interface NoPhotoSupplier {
  id: string;
  name: string;
  published: boolean;
  chart_text: string | null;
}

export async function listWithoutPhoto(): Promise<NoPhotoSupplier[]> {
  const { data, error } = await untyped
    .from("suppliers")
    .select("id,name,published,chart_text,cover_image_url,gallery_urls")
    .order("name");
  if (error) throw error;
  return (data as (NoPhotoSupplier & { cover_image_url: string | null; gallery_urls: string[] })[]).filter(
    (s) => !s.cover_image_url && s.gallery_urls.length === 0,
  );
}

export async function saveChartText(id: string, text: string | null) {
  const { data, error } = await untyped.from("suppliers").update({ chart_text: text }).eq("id", id).select("id");
  if (error) throw error;
  if (!data.length) throw new Error("Nada foi salvo");
}
