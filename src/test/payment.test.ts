import { beforeEach, describe, expect, it, vi } from "vitest";
import { brand } from "@/config/brand";
import { chargeRef, paymentOutcome, pixExpiry, PRICES, productFor, readChargeRef } from "@/lib/payment-rules";
import { nameChart, paymentNames, productTags, sellsText, shipsText } from "@/lib/supplier-text";
import { waDigits, webUrl, type Supplier } from "@/lib/supplier-model";

type Row = Record<string, unknown>;
const t: Record<string, Row[]> = {};
const pk: Record<string, string> = { pix_charges: "asaas_payment_id", user_access: "user_id", asaas_events: "id" };
let pay: Row = {};

// Banco de mentira, só com o que o pagamento usa.
function from(name: string) {
  const rows = (t[name] ??= []);
  const eq = (fn: (match: Row[]) => void) => ({
    eq: async (c: string, v: unknown) => {
      fn(rows.filter((r) => r[c] === v));
      return { error: null };
    },
  });
  return {
    select: () => ({
      eq: (c: string, v: unknown) => ({
        maybeSingle: async () => ({ data: rows.find((r) => r[c] === v) ?? null, error: null }),
      }),
    }),
    insert: async (r: Row) => {
      rows.push(r);
      return { error: null };
    },
    update: (p: Row) => eq((m) => m.forEach((r) => Object.assign(r, p))),
    delete: () => eq((m) => m.forEach((r) => rows.splice(rows.indexOf(r), 1))),
    upsert: async (r: Row) => {
      if (!rows.some((x) => x[pk[name]!] === r[pk[name]!])) rows.push(r);
      return { error: null };
    },
  };
}
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (n: string) => from(n) } }));
vi.mock("@/lib/asaas.server", () => ({ getPayment: async () => pay }));

const user = "11111111-1111-4111-8111-111111111111";
const sync = async () => (await import("@/lib/access.server")).syncPayment("pay_1");

describe("Pagamento", () => {
  beforeEach(() => {
    for (const k of Object.keys(t)) delete t[k];
    t["pix_charges"] = [{ user_id: user, asaas_payment_id: "pay_1", status: "PENDING", value: 47.9 }];
    pay = { id: "pay_1", status: "RECEIVED", value: 47.9, externalReference: user };
  });

  it("pago libera uma vez só, mesmo com aviso repetido", async () => {
    expect(await sync()).toBe("paid");
    await sync();
    expect(t["user_access"]).toHaveLength(1);
    expect(t["asaas_events"]!.map((e) => e["event"])).toEqual(["ACCESS_GRANTED"]);
  });
  it("não pago não libera", async () => {
    pay["status"] = "PENDING";
    expect(await sync()).toBe("pending");
    expect(t["user_access"] ?? []).toHaveLength(0);
  });
  it("estorno tira o acesso e fica registrado", async () => {
    await sync();
    pay["status"] = "REFUNDED";
    expect(await sync()).toBe("refunded");
    expect(t["user_access"]).toHaveLength(0);
    expect(t["asaas_events"]!.map((e) => e["event"])).toEqual(["ACCESS_GRANTED", "ACCESS_REVOKED"]);
  });
  it("cobrança que não foi gravada aqui é recuperada pelo usuário", async () => {
    t["pix_charges"] = [];
    expect(await sync()).toBe("paid");
    expect(t["user_access"]![0]!["user_id"]).toBe(user);
  });
  it("cobrança de outro assunto é ignorada", async () => {
    t["pix_charges"] = [];
    pay["externalReference"] = "pedido 123";
    expect(await sync()).toBe("pending");
    expect(t["user_access"] ?? []).toHaveLength(0);
  });
  it("valor menor que o preço não libera", () => {
    expect(paymentOutcome({ status: "RECEIVED", value: 1 }, 47.9)).toBe("pending");
  });
  it("só o PDF não libera o app; o complemento de R$ 18 libera", async () => {
    t["pix_charges"] = [{ user_id: user, asaas_payment_id: "pay_1", status: "PENDING", value: 29.9, product: "pdf" }];
    pay["value"] = 29.9;
    expect(await sync()).toBe("paid");
    expect(t["user_access"] ?? []).toHaveLength(0);
    expect(t["pix_charges"][0]!["status"]).toBe("RECEIVED");
    expect(t["asaas_events"]).toHaveLength(1);

    t["pix_charges"] = [{ user_id: user, asaas_payment_id: "pay_1", status: "PENDING", value: 18, product: "upgrade" }];
    pay["value"] = 18;
    expect(await sync()).toBe("paid");
    expect(t["user_access"]).toHaveLength(1);
  });
  it("pagar R$ 29,90 numa cobrança de acesso completo não libera", async () => {
    pay["value"] = 29.9;
    expect(await sync()).toBe("pending");
    expect(t["user_access"] ?? []).toHaveLength(0);
  });
  it("cada plano tem o produto certo", () => {
    expect(productFor("acesso", false)).toBe("acesso");
    expect(productFor("acesso", true)).toBe("upgrade");
    expect(productFor("pdf", false)).toBe("pdf");
    expect(readChargeRef(chargeRef(user, "pdf"))).toEqual({ userId: user, product: "pdf" });
    expect(readChargeRef("pedido 123")).toBeNull();
  });
  it("os preços escritos são os mesmos que são cobrados", () => {
    const text = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;
    expect(brand.accessPrice).toBe(text(PRICES.acesso));
    expect(brand.pdfPrice).toBe(text(PRICES.pdf));
    expect(brand.upgradePrice).toBe(text(PRICES.upgrade));
    expect(PRICES.pdf + PRICES.upgrade).toBeCloseTo(PRICES.acesso);
  });
  it("o PDF tem 50 fornecedores, sem repetir", async () => {
    const { pdfEdition } = await import("@/data/pdf-edition.server");
    expect(new Set(pdfEdition.supplierIds).size).toBe(brand.pdfSuppliers);
  });
  it("lê a validade do Pix no horário de Brasília e não quebra se faltar", () => {
    expect(pixExpiry("2026-12-24 23:59:59")).toBe("2026-12-25T02:59:59.000Z");
    expect(pixExpiry(undefined, 0)).toBe("1970-01-02T00:00:00.000Z");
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
  it("sem foto, o nome vira tabela de letras", () => {
    expect(nameChart("Fornecedor Lida")).toEqual(["F", "OR", "NEC"]);
    expect(nameChart("J&D Óculos")).toEqual(["J", "DÓ", "CUL"]);
    expect(nameChart("Li")).toEqual(["L", "I"]);
  });
});
