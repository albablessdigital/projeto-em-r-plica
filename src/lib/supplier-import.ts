import { toCategoryId, categories } from "@/data/categories";
import type { PaymentMethods } from "./supplier-model";

export interface ImportedSupplier {
  id: string;
  name: string;
  category: string;
  subcategories: string[];
  city: string;
  state: string;
  address: string;
  description: string;
  cover_image_url: string | null;
  gallery_urls: string[];
  payment_methods: PaymentMethods;
  instagram_url: string | null;
  maps_url: string | null;
  display_order: number;
  featured: boolean;
  phones: { number: string; is_whatsapp: boolean }[];
  pending: string[];
}

export interface ImportPreview {
  items: ImportedSupplier[];
  errors: { line: number; id: string; message: string }[];
}

function json<T>(raw: string | undefined, fallback: T, field: string, errs: string[]): T {
  const v = (raw ?? "").trim();
  if (!v) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    errs.push(`"${field}" não é um JSON válido`);
    return fallback;
  }
}

const bool = (v: string | undefined) => ["true", "1", "sim", "s", "yes", "verdadeiro"].includes((v ?? "").trim().toLowerCase());
const text = (v: string | undefined) => (v ?? "").trim();
const orNull = (v: string | undefined) => text(v) || null;

export function buildImport(rows: Record<string, string>[]): ImportPreview {
  const items: ImportedSupplier[] = [];
  const errors: ImportPreview["errors"] = [];
  const seen = new Set<string>();

  rows.forEach((r, i) => {
    const line = i + 2; // linha 1 é o cabeçalho
    const errs: string[] = [];
    const id = text(r["id"]);
    const name = text(r["name"]);
    if (!id) errs.push("falta o id");
    if (!name) errs.push("falta o nome");
    if (id && seen.has(id)) errs.push("id repetido no arquivo");
    const category = toCategoryId(text(r["category"]));
    if (!category)
      errs.push(`categoria "${text(r["category"])}" desconhecida (use: ${categories.map((c) => c.id).join(", ")})`);

    const subcategories = json<unknown>(r["categories"], [], "categories", errs);
    const phonesRaw = json<unknown>(r["phones"], [], "phones", errs);
    const gallery = json<unknown>(r["gallery_urls"], [], "gallery_urls", errs);
    const payments = json<unknown>(r["payment_methods"], {}, "payment_methods", errs);

    const phones = Array.isArray(phonesRaw)
      ? phonesRaw.flatMap((p) => {
          if (!p || typeof p !== "object") return [];
          const o = p as { number?: unknown; isWhatsApp?: unknown };
          const number = String(o.number ?? "").replace(/\D/g, "");
          return number ? [{ number, is_whatsapp: o.isWhatsApp === true }] : [];
        })
      : (errs.push('"phones" deve ser uma lista'), []);

    const order = Number.parseInt(text(r["display_order"]) || "0", 10);
    if (Number.isNaN(order)) errs.push('"display_order" deve ser um número');

    if (errs.length) {
      errors.push({ line, id, message: errs.join("; ") });
      return;
    }
    seen.add(id);
    items.push({
      id,
      name,
      category: category ?? "",
      subcategories: Array.isArray(subcategories) ? subcategories.map(String).filter(Boolean) : [],
      city: text(r["city"]),
      state: text(r["state"]).toUpperCase(),
      address: text(r["address"]),
      description: text(r["description"]),
      cover_image_url: orNull(r["cover_image_url"]),
      gallery_urls: Array.isArray(gallery) ? gallery.map(String).filter(Boolean) : [],
      payment_methods: payments && typeof payments === "object" && !Array.isArray(payments) ? (payments as PaymentMethods) : {},
      instagram_url: orNull(r["instagram_url"]),
      maps_url: orNull(r["maps_url"]),
      display_order: order,
      featured: bool(r["featured"]),
      phones,
      pending: text(r["conferir"]).split("|").map((s) => s.trim()).filter(Boolean),
    });
  });
  return { items, errors };
}
