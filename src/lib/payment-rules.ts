// Regras do pagamento, sem banco nem rede, para dar para testar.
import { brand } from "@/config/brand";

export type PaymentOutcome = "paid" | "refunded" | "pending" | "canceled";

/** Situação gravada em pix_charges.status. */
export const STATUS: Record<PaymentOutcome, string> = { paid: "PAID", refunded: "REFUNDED", pending: "PENDING", canceled: "CANCELED" };

// "succeeded" no Stripe só acontece com o valor inteiro, e o valor é definido no nosso servidor.
export function paymentOutcome(pay: { status: string; returned: boolean }): PaymentOutcome {
  if (pay.returned) return "refunded";
  if (pay.status === "succeeded") return "paid";
  // Pix vencido volta para "requires_payment_method": aquele código não serve mais.
  if (pay.status === "canceled" || pay.status === "requires_payment_method") return "canceled";
  return "pending";
}

// O que se vende. A pessoa escolhe um plano; o servidor decide o produto e o preço.
// acesso = app com todos + PDF. pdf = só o PDF. upgrade = quem já tem o PDF e quer o app.
export type Plan = "acesso" | "pdf";
export type Method = "pix" | "cartao";
export type Product = Plan | "upgrade";
export const CARD_PRICES: Record<Product, number> = {
  acesso: brand.prices.acesso.card,
  pdf: brand.prices.pdf.card,
  upgrade: brand.prices.upgrade.card,
};
export const PRICES: Record<Product, number> = {
  acesso: brand.prices.acesso.pix,
  pdf: brand.prices.pdf.pix,
  upgrade: brand.prices.upgrade.pix,
};
export const cents = (v: number) => Math.round(v * 100);

export const isProduct = (v: unknown): v is Product => v === "acesso" || v === "pdf" || v === "upgrade";

export const productFor = (plan: Plan, hasPdf: boolean): Product => (plan === "acesso" && hasPdf ? "upgrade" : plan);

// Vai anotado no pagamento do Stripe: diz de quem é e o que foi comprado.
export const chargeRef = (userId: string, product: Product) => `${userId}:${product}`;

export function readChargeRef(ref: string | null | undefined): { userId: string; product: Product } | null {
  const [userId = "", product] = (ref ?? "").split(":");
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(userId) && isProduct(product) ? { userId, product } : null;
}
