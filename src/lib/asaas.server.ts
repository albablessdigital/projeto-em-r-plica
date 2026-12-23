import { brand } from "@/config/brand";
import { chargeRef, PRICES, type Product } from "./payment-rules";

// Conversa com o Asaas. Só roda no servidor. A chave nunca vai para o navegador.

export function asaasEnabled() {
  return !!process.env["ASAAS_API_KEY"];
}

function base() {
  return process.env["ASAAS_ENV"] === "sandbox" ? "https://api-sandbox.asaas.com/v3" : "https://api.asaas.com/v3";
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const key = process.env["ASAAS_API_KEY"];
  if (!key) throw new Error("Pagamento não configurado");
  const res = await fetch(`${base()}${path}`, {
    method: init?.method ?? "GET",
    headers: { "content-type": "application/json", access_token: key, "User-Agent": `${brand.shortName}/1.0` },
    body: init?.body ? JSON.stringify(init.body) : null,
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { errors?: { description?: string }[] };
  if (!res.ok) {
    console.error("[asaas]", path, res.status, JSON.stringify(json).slice(0, 300));
    throw new Error(json.errors?.[0]?.description ?? "Falha no pagamento");
  }
  return json;
}

export const createCustomer = (name: string, cpfCnpj: string, email?: string) =>
  call<{ id: string }>("/customers", { method: "POST", body: { name, cpfCnpj, email, notificationDisabled: true } });

const names: Record<Product, string> = { acesso: "Acesso + PDF", pdf: "PDF", upgrade: "Acesso (complemento do PDF)" };

// O preço sai da tabela do servidor, nunca do navegador.
export function createPixPayment(customer: string, userId: string, product: Product) {
  const due = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  return call<{ id: string; status: string }>("/payments", {
    method: "POST",
    body: {
      customer,
      billingType: "PIX",
      value: PRICES[product],
      dueDate: due,
      description: `${brand.name}: ${names[product]}`,
      externalReference: chargeRef(userId, product),
    },
  });
}

export const getPixQr = (paymentId: string) =>
  call<{ encodedImage: string; payload: string; expirationDate: string }>(`/payments/${paymentId}/pixQrCode`);

export const getPayment = (paymentId: string) =>
  call<{ id: string; status: string; value: number; deleted?: boolean; externalReference: string | null }>(`/payments/${paymentId}`);
