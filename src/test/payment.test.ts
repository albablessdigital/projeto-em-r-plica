import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { brand, money } from "@/config/brand";
import { CARD_PRICES, cents, chargeRef, PRICES, productFor, readChargeRef } from "@/lib/payment-rules";
import { validSignature } from "@/lib/stripe-signature";
import { paymentNames, productTags, sellsText, shipsText } from "@/lib/supplier-text";
import { waDigits, webUrl, type Supplier } from "@/lib/supplier-model";

type Row = Record<string, unknown>;
const t: Record<string, Row[]> = {};
const pk: Record<string, string> = { pix_charges: "asaas_payment_id", user_access: "user_id", asaas_events: "id" };
let pay: Row = {};

// Banco de mentira, só com o que o pagamento usa.
function from(name: string) {
  const rows = (t[name] ??= []);
  const chain = (done: (m: Row[]) => void, m = rows): object => ({
    eq: (c: string, v: unknown) => chain(done, m.filter((r) => r[c] === v)),
    maybeSingle: async () => ({ data: m[0] ?? null, error: null }),
    then: (ok: (v: unknown) => void) => {
      done(m);
      ok({ data: [...m], error: null });
    },
  });
  return {
    select: () => chain(() => undefined),
    insert: async (r: Row) => {
      rows.push(r);
      return { error: null };
    },
    update: (p: Row) => chain((m) => m.forEach((r) => Object.assign(r, p))),
    delete: () => chain((m) => m.forEach((r) => rows.splice(rows.indexOf(r), 1))),
    upsert: async (r: Row) => {
      if (!rows.some((x) => x[pk[name]!] === r[pk[name]!])) rows.push(r);
      return { error: null };
    },
  };
}
const canceled: string[] = [];
let onCancel: () => unknown = () => undefined;
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (n: string) => from(n) } }));
vi.mock("@/lib/stripe.server", async (real) => ({
  ...(await real<object>()),
  getPayment: async () => pay,
  cancelPayment: async (id: string) => {
    canceled.push(id);
    onCancel();
  },
}));

const user = "11111111-1111-4111-8111-111111111111";
const sync = async () => (await import("@/lib/access.server")).syncPayment("pi_1");
const row = (product: string, more: Row = {}): Row => ({ user_id: user, asaas_payment_id: "pi_1", status: "PENDING", product, ...more });

describe("Pagamento", () => {
  beforeEach(() => {
    for (const k of Object.keys(t)) delete t[k];
    canceled.length = 0;
    onCancel = () => undefined;
    t["pix_charges"] = [row("acesso")];
    pay = { status: "succeeded", returned: false, value: 47.9, ref: `${user}:acesso`, buyer: null };
  });

  it("pago libera uma vez só, mesmo com aviso repetido", async () => {
    expect(await sync()).toBe("paid");
    await sync();
    expect(t["user_access"]).toHaveLength(1);
    expect(t["pix_charges"]![0]!["status"]).toBe("PAID");
    expect(t["asaas_events"]!.map((e) => e["event"])).toEqual(["ACCESS_GRANTED"]);
  });
  it("não pago não libera, e Pix vencido deixa de valer", async () => {
    pay["status"] = "requires_action";
    expect(await sync()).toBe("pending");
    pay["status"] = "requires_payment_method";
    expect(await sync()).toBe("canceled");
    expect(t["pix_charges"]![0]!["status"]).toBe("CANCELED");
    expect(t["user_access"] ?? []).toHaveLength(0);
  });
  it("devolução tira o acesso e fica registrada", async () => {
    await sync();
    pay["returned"] = true;
    expect(await sync()).toBe("refunded");
    expect(t["user_access"]).toHaveLength(0);
    expect(t["asaas_events"]!.map((e) => e["event"])).toEqual(["ACCESS_GRANTED", "ACCESS_REVOKED"]);
  });
  it("cartão é gravado na primeira notícia, com o valor cobrado, e o Pix aberto é cancelado", async () => {
    t["pix_charges"] = [row("acesso", { asaas_payment_id: "pi_velho" })];
    Object.assign(pay, { value: 52.9, buyer: "MARIA S" });
    expect(await sync()).toBe("paid");
    expect(t["pix_charges"][1]).toMatchObject({ user_id: user, value: 52.9, status: "PAID", buyer_name: "MARIA S" });
    expect(t["user_access"]![0]!["user_id"]).toBe(user);
    expect(canceled).toEqual(["pi_velho"]);
    expect(t["pix_charges"][0]!["status"]).toBe("CANCELED");
  });
  it("cartão recusado não grava nada", async () => {
    t["pix_charges"] = [];
    pay["status"] = "requires_payment_method";
    expect(await sync()).toBe("canceled");
    expect(t["pix_charges"]).toHaveLength(0);
  });
  it("pagamento de outro assunto é ignorado", async () => {
    t["pix_charges"] = [];
    for (const ref of [null, "pedido 123", user]) {
      pay["ref"] = ref;
      expect(await sync()).toBe("pending");
    }
    expect(t["user_access"] ?? []).toHaveLength(0);
  });
  it("só o PDF não libera o app; o complemento libera", async () => {
    t["pix_charges"] = [row("pdf")];
    pay["ref"] = `${user}:pdf`;
    expect(await sync()).toBe("paid");
    expect(t["user_access"] ?? []).toHaveLength(0);
    expect(t["pix_charges"][0]!["status"]).toBe("PAID");

    t["pix_charges"] = [row("upgrade")];
    pay["ref"] = `${user}:upgrade`;
    expect(await sync()).toBe("paid");
    expect(t["user_access"]).toHaveLength(1);
  });
  it("pagou em dobro: devolver uma cobrança não tira o acesso da outra", async () => {
    await sync();
    t["pix_charges"]!.push(row("acesso", { asaas_payment_id: "pi_2", status: "PAID", value: 52.9 }));
    pay["returned"] = true;
    expect(await sync()).toBe("refunded");
    expect(t["user_access"]).toEqual([{ user_id: user, asaas_payment_id: "pi_2", amount: 52.9 }]);
  });
  it("antes de outra forma de pagar, o Pix aberto é cancelado", async () => {
    const { closePendingPix } = await import("@/lib/access.server");
    pay["status"] = "requires_action";
    onCancel = () => (pay["status"] = "canceled");
    expect(await closePendingPix(user)).toBe(false);
    expect(canceled).toEqual(["pi_1"]);
    expect(t["pix_charges"]![0]!["status"]).toBe("CANCELED");
  });
  it("Pix já pago não é cancelado nem cobrado de novo", async () => {
    const { closePendingPix } = await import("@/lib/access.server");
    expect(await closePendingPix(user)).toBe(true);
    expect(canceled).toEqual([]);
    expect(t["user_access"]).toHaveLength(1);
  });
  it("se não der para cancelar, não abre outra cobrança", async () => {
    const { closePendingPix } = await import("@/lib/access.server");
    pay["status"] = "processing";
    await expect(closePendingPix(user)).rejects.toThrow();
  });
  it("fornecedor fora do ar é substituído no PDF", async () => {
    const { pickEdition } = await import("@/lib/pdf/pick");
    expect(pickEdition(["b", "c"], ["a", "b", "d"], 2)).toEqual(["b", "a"]);
    expect(pickEdition(["b", "a"], ["a", "b", "d"], 2)).toEqual(["b", "a"]);
  });
  it("cada plano tem o produto certo", () => {
    expect(productFor("acesso", false)).toBe("acesso");
    expect(productFor("acesso", true)).toBe("upgrade");
    expect(productFor("pdf", false)).toBe("pdf");
    expect(readChargeRef(chargeRef(user, "pdf"))).toEqual({ userId: user, product: "pdf" });
  });
  it("no Pix são R$ 5 a menos que no cartão, em todos", () => {
    for (const p of ["acesso", "pdf", "upgrade"] as const) expect(cents(CARD_PRICES[p]) - cents(PRICES[p])).toBe(500);
    expect([PRICES.acesso, PRICES.pdf, PRICES.upgrade].map(cents)).toEqual([4790, 2990, 1800]);
    expect(cents(PRICES.pdf) + cents(PRICES.upgrade)).toBe(cents(PRICES.acesso));
    expect(money(52.9)).toBe("R$\u00a052,90");
  });
  it("o PDF tem 50 fornecedores, sem repetir", async () => {
    const { pdfEdition } = await import("@/data/pdf-edition.server");
    expect(new Set(pdfEdition.supplierIds).size).toBe(brand.pdfSuppliers);
  });
});

describe("Stripe", () => {
  const sent: { url: string; body: URLSearchParams }[] = [];
  beforeEach(() => {
    sent.length = 0;
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x");
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      sent.push({ url, body: new URLSearchParams(init.body) });
      return new Response(
        JSON.stringify({ id: "pi_9", status: "requires_action", url: "https://checkout.stripe.com/x", next_action: { pix_display_qr_code: { data: "000201", image_url_png: "https://qr/x.png", expires_at: 1798000000 } } }),
      );
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("chave de teste não liga o pagamento", async () => {
    const { stripeEnabled } = await import("@/lib/stripe.server");
    expect(stripeEnabled()).toBe(true);
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    expect(stripeEnabled()).toBe(false);
  });
  it("Pix cobra com desconto e cartão cobra o preço cheio", async () => {
    const s = await import("@/lib/stripe.server");
    const pix = await s.createPix(user, "acesso", { name: "Maria", email: "a@b.c", taxId: "1" });
    expect(pix.payload).toBe("000201");
    expect(sent[0]!.body.get("amount")).toBe("4790");
    expect(sent[0]!.body.get("metadata[ref]")).toBe(`${user}:acesso`);
    await s.createCardPage(user, "acesso", "a@b.c", "https://opticahub.com.br");
    expect(sent[1]!.body.get("line_items[0][price_data][unit_amount]")).toBe("5290");
    expect(sent[1]!.body.get("payment_intent_data[metadata][ref]")).toBe(`${user}:acesso`);
    expect(sent[1]!.body.get("success_url")).toBe("https://opticahub.com.br/entrar?pago={CHECKOUT_SESSION_ID}");
  });
  it("aviso só vale com assinatura certa e recente", async () => {
    const now = 1_798_000_000_000;
    const sig = createHmac("sha256", "whsec_x").update(`${now / 1000}.{}`).digest("hex");
    const head = `t=${now / 1000},v1=${sig}`;
    expect(await validSignature("{}", head, "whsec_x", now)).toBe(true);
    expect(await validSignature("{ }", head, "whsec_x", now)).toBe(false);
    expect(await validSignature("{}", head, "outro", now)).toBe(false);
    expect(await validSignature("{}", head, "whsec_x", now + 6 * 60 * 1000)).toBe(false);
    expect(await validSignature("{}", null, "whsec_x", now)).toBe(false);
  });
});

describe("Links e textos do fornecedor", () => {
  it("completa site sem https e recusa link perigoso", () => {
    expect(webUrl("www.youlilens.com")).toBe("https://www.youlilens.com/");
    expect(webUrl("https://instagram.com/x")).toBe("https://instagram.com/x");
    expect(webUrl("javascript:alert(1)")).toBeNull();
    expect(webUrl("")).toBeNull();
  });
  it("põe o 55 em número só com DDD", () => {
    expect(waDigits("(11) 99999-0000")).toBe("5511999990000");
    expect(waDigits("8613800000000")).toBe("8613800000000");
  });
  it("não diz 'Perguntar' quando já se sabe que não envia", () => {
    const s = { shipsNationwide: false } as Supplier;
    expect(shipsText(s)).toBe("Não envia para todo o Brasil");
  });
  it("mostra o que vende sem repetir a categoria nem nome de feira", () => {
    expect(productTags({ category: "armacoes", subcategories: ["Armações", "Armações Solares", "Metal"] })).toEqual(["Solares", "Metal"]);
    expect(productTags({ category: "lentes", subcategories: ["Lentes", "LAMO 2026"] })).toEqual(["Lentes"]);
  });
  it("fora da página da categoria, começa pela categoria principal", () => {
    expect(sellsText({ category: "armacoes", subcategories: ["Armações", "Armações Solares"] }, 5)).toBe("Armações, Solares");
    expect(sellsText({ category: "gravacao", subcategories: ["Gravação e Personalização"] }, 5)).toBe("Gravação");
    expect(sellsText({ category: "lentes", subcategories: ["Lentes"] }, 5)).toBe("Lentes");
    expect(paymentNames({ paymentMethods: ["À vista (5% OFF)", "Pix", "Cartão de crédito"] })).toEqual(["à vista", "Pix", "cartão"]);
  });
});
