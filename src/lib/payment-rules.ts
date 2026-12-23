// Regras do pagamento, sem banco nem rede, para dar para testar.
import { brand } from "@/config/brand";

export type PaymentOutcome = "paid" | "refunded" | "pending";

export const PAID = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"];

export function paymentOutcome(pay: { status: string; value: number }, price: number): PaymentOutcome {
  if (pay.status === "REFUNDED") return "refunded";
  if (PAID.includes(pay.status) && Number(pay.value) >= price) return "paid";
  return "pending";
}

// O Asaas manda a validade como "2026-12-24 23:59:59", no horário de Brasília.
export function pixExpiry(raw: string | null | undefined, now = Date.now()): string {
  const v = (raw ?? "").trim().replace(" ", "T");
  const d = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(v) ? v : `${v}-03:00`);
  return (Number.isNaN(d.getTime()) ? new Date(now + 24 * 3600 * 1000) : d).toISOString();
}

// O que se vende. A pessoa escolhe um plano; o servidor decide o produto e o preço.
// acesso = app com todos + PDF. pdf = só o PDF. upgrade = quem já tem o PDF e quer o app.
export type Plan = "acesso" | "pdf";
export type Product = Plan | "upgrade";
export const PRICES: Record<Product, number> = {
  acesso: brand.accessPriceValue,
  pdf: brand.pdfPriceValue,
  upgrade: brand.upgradePriceValue,
};

export const isProduct = (v: unknown): v is Product => v === "acesso" || v === "pdf" || v === "upgrade";

export const productFor = (plan: Plan, hasPdf: boolean): Product => (plan === "acesso" && hasPdf ? "upgrade" : plan);

// Vai anotado na cobrança do Asaas, para recuperar a compra se ela não tiver sido gravada aqui.
export const chargeRef = (userId: string, product: Product) => `${userId}:${product}`;

export function readChargeRef(ref: string | null | undefined): { userId: string; product: Product } | null {
  const [userId = "", product = "acesso"] = (ref ?? "").split(":");
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(userId) && isProduct(product) ? { userId, product } : null;
}
