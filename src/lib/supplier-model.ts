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
  address: string;
  description: string;
  photos: string[];
  paymentMethods: string[];
  instagramUrl?: string;
  mapsUrl?: string;
  minimumOrder?: string;
  deliveryTime?: string;
  shipsNationwide?: boolean;
  featured: boolean;
  phones: Phone[];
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

export function whatsappNumber(s: Supplier) {
  return s.phones.find((p) => p.whatsapp)?.number;
}

export const PHOTO_BUCKET = "supplier-photos";

export function isStoredPath(value: string) {
  return !/^https?:\/\//i.test(value);
}
