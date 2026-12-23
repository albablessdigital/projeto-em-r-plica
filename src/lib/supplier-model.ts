// Formato do fornecedor que o app do cliente usa (vindo do banco).
export interface PaymentMethod {
  accepted: boolean;
  note?: string;
}
export type PaymentKey = "cash" | "pix" | "credit" | "installments" | "payment_link";
export type PaymentMethods = Partial<Record<PaymentKey, PaymentMethod>>;

export const paymentLabels: Record<PaymentKey, string> = {
  cash: "À vista",
  pix: "Pix",
  credit: "Cartão de crédito",
  installments: "Parcelado",
  payment_link: "Link de pagamento",
};

export interface Phone {
  number: string;
  whatsapp: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  category: string;
  subcategories: string[];
  city: string;
  state: string;
  description: string;
  photos: string[];
  chartText?: string; // palavras no lugar da foto, quando não há nenhuma
  paymentMethods: string[];
  instagramUrl?: string;
  minimumOrder?: string;
  deliveryTime?: string;
  shipsNationwide?: boolean;
  featured: boolean;
  phones: Phone[];
  // true = vitrine mascarada (não pagou): nome/foto/cidade não vieram do servidor.
  masked?: boolean;
}

export function paymentList(value: unknown): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const methods = value as Record<string, unknown>;
  return (Object.keys(paymentLabels) as PaymentKey[]).flatMap((key) => {
    const m = methods[key];
    if (!m || typeof m !== "object") return [];
    const { accepted, note } = m as { accepted?: unknown; note?: unknown };
    if (accepted !== true) return [];
    const n = typeof note === "string" && note.trim() ? ` (${note.trim()})` : "";
    return [paymentLabels[key] + n];
  });
}

export function placeText(s: { city: string; state: string }) {
  return [s.city, s.state].filter(Boolean).join("/");
}

// Link seguro para abrir: completa "www.site.com" e recusa o que não for http(s).
export function webUrl(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export const PHOTO_BUCKET = "supplier-photos";

export function isStoredPath(value: string) {
  return !/^https?:\/\//i.test(value);
}

export function formatPhone(n: string) {
  const d = n.replace(/\D/g, "");
  const br = d.startsWith("55") && d.length >= 12 ? d.slice(2) : d.length <= 11 ? d : null;
  if (!br) return `+${d}`;
  const ddd = br.slice(0, 2);
  const rest = br.slice(2);
  return `(${ddd}) ${rest.length === 9 ? `${rest.slice(0, 5)}-${rest.slice(5)}` : `${rest.slice(0, 4)}-${rest.slice(4)}`}`;
}

// Número com DDI para o WhatsApp (se vier só com DDD, assume Brasil).
export function waDigits(n: string) {
  const d = n.replace(/\D/g, "");
  return d.length <= 11 ? `55${d}` : d;
}
