import { brand, siteUrl } from "@/config/brand";
import { CARD_PRICES, cents, chargeRef, PRICES, type Product } from "./payment-rules";

// Conversa com o Stripe. Só roda no servidor. A chave nunca vai para o navegador.

const key = () => process.env["STRIPE_SECRET_KEY"] ?? "";

// Com chave de teste, qualquer pessoa liberaria o app com um cartão falso. Por isso só vale a chave real
// (ou STRIPE_ALLOW_TEST=1, para testar no computador).
export function stripeEnabled() {
  return /^(sk|rk)_live_/.test(key()) || (!!key() && process.env["STRIPE_ALLOW_TEST"] === "1");
}

type Params = Record<string, string | number>;

async function call<T>(path: string, body?: Params): Promise<T> {
  if (!stripeEnabled()) throw new Error("Pagamento não configurado");
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      authorization: `Bearer ${key()}`,
      "Stripe-Version": "2026-12-16.endive",
      ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body ? new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)])).toString() : null,
    signal: AbortSignal.timeout(20000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { code?: string; type?: string; message?: string } };
  if (!res.ok) {
    console.error("[stripe]", path.split("?")[0], res.status, json.error?.type, json.error?.code, json.error?.message?.slice(0, 200));
    throw new Error("Falha no pagamento");
  }
  return json;
}

const names: Record<Product, string> = { acesso: "Acesso + PDF", pdf: "PDF", upgrade: "Acesso (complemento do PDF)" };
const title = (p: Product) => `${brand.name}: ${names[p]}`;

interface Intent {
  id: string;
  status: string;
  amount: number;
  metadata: Record<string, string>;
  latest_charge: { refunded: boolean; disputed: boolean; billing_details?: { name: string | null } } | null;
  next_action?: { pix_display_qr_code?: { data: string; image_url_png: string; expires_at: number } } | null;
}

// Cria o Pix já confirmado, para mostrar o código na nossa tela. O preço sai da tabela do servidor.
export async function createPix(userId: string, product: Product, buyer: { name: string; email: string; taxId: string }) {
  const pay = await call<Intent>("/payment_intents", {
    amount: cents(PRICES[product]),
    currency: "brl",
    confirm: "true",
    return_url: `${siteUrl}/entrar`,
    description: title(product),
    "allowed_payment_method_types[0]": "pix",
    "payment_method_data[type]": "pix",
    "payment_method_data[billing_details][name]": buyer.name,
    "payment_method_data[billing_details][email]": buyer.email,
    "payment_method_data[billing_details][tax_id]": buyer.taxId,
    "payment_method_options[pix][expires_after_seconds]": 24 * 3600,
    "metadata[ref]": chargeRef(userId, product),
  });
  const qr = pay.next_action?.pix_display_qr_code;
  if (!qr) {
    console.error("[stripe] Pix sem código", pay.id, pay.status);
    throw new Error("Falha ao gerar o Pix");
  }
  return { id: pay.id, payload: qr.data, image: qr.image_url_png, expiresAt: new Date(qr.expires_at * 1000).toISOString() };
}

/** Página de cartão do próprio Stripe: os dados do cartão nunca passam por aqui. */
export async function createCardPage(userId: string, product: Product, email: string, origin: string) {
  const ref = chargeRef(userId, product);
  const s = await call<{ url: string }>("/checkout/sessions", {
    mode: "payment",
    locale: "pt-BR",
    customer_email: email,
    "allowed_payment_method_types[0]": "card",
    "line_items[0][quantity]": 1,
    "line_items[0][price_data][currency]": "brl",
    "line_items[0][price_data][unit_amount]": cents(CARD_PRICES[product]),
    "line_items[0][price_data][product_data][name]": title(product),
    "metadata[ref]": ref,
    "payment_intent_data[metadata][ref]": ref,
    "payment_intent_data[description]": title(product),
    expires_at: Math.floor(Date.now() / 1000) + 35 * 60,
    success_url: `${origin}/entrar?pago={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/entrar`,
  });
  return s.url;
}

export const paymentOfCardPage = async (sessionId: string) =>
  (await call<{ payment_intent: string | null }>(`/checkout/sessions/${encodeURIComponent(sessionId)}`)).payment_intent;

export const cancelPayment = (id: string) => call(`/payment_intents/${encodeURIComponent(id)}/cancel`, {});

export async function getPayment(id: string) {
  const pay = await call<Intent>(`/payment_intents/${encodeURIComponent(id)}?expand[]=latest_charge`);
  const charge = pay.latest_charge;
  let lost = false;
  if (charge?.disputed) {
    const d = await call<{ data: { status: string }[] }>(`/disputes?payment_intent=${encodeURIComponent(id)}`);
    lost = d.data.some((x) => x.status === "lost");
  }
  return {
    status: pay.status,
    value: pay.amount / 100,
    returned: !!charge?.refunded || lost, // devolvido inteiro, ou contestação perdida
    ref: pay.metadata["ref"] ?? null,
    buyer: charge?.billing_details?.name ?? null,
  };
}
