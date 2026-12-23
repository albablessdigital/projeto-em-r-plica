// Regras do pagamento, sem banco nem rede, para dar para testar.
export type PaymentOutcome = "paid" | "refunded" | "pending";

const PAID = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"];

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
