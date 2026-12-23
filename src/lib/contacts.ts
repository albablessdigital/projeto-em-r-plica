import { supabase } from "@/integrations/supabase/client";
import { webUrl, type Phone } from "./supplier-model";

// Telefones só são lidos no navegador de quem entrou (as regras do banco bloqueiam visitantes).
export async function fetchPhones(ids: string[]): Promise<Record<string, Phone[]>> {
  if (!ids.length) return {};
  const { data, error } = await supabase
    .from("supplier_phones")
    .select("supplier_id,number,is_whatsapp,position")
    .in("supplier_id", ids)
    .order("position");
  if (error) throw error;
  const map: Record<string, Phone[]> = {};
  for (const r of data ?? []) (map[r.supplier_id] ??= []).push({ number: r.number, whatsapp: r.is_whatsapp });
  return map;
}

export interface Place {
  address: string;
  mapsUrl: string | null;
}

// Endereço e mapa também só saem para quem entrou.
export async function fetchPlace(id: string): Promise<Place> {
  const { data, error } = await supabase
    .from("supplier_places" as never)
    .select("address,maps_url")
    .eq("supplier_id", id)
    .maybeSingle();
  if (error) throw error;
  const row = data as { address: string; maps_url: string | null } | null;
  return { address: row?.address ?? "", mapsUrl: webUrl(row?.maps_url) };
}
