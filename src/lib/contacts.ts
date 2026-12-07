import { supabase } from "@/integrations/supabase/client";
import type { Phone } from "./supplier-model";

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
