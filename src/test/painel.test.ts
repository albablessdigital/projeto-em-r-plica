import { describe, expect, it } from "vitest";
import { agregarMeses, intervalo, mesSP, responderPainel } from "@/lib/painel";

const req = (qs = "", auth?: string) =>
  new Request(`https://x.test/api/public/painel/metricas${qs}`, { headers: auth ? { authorization: auth } : {} });
const deps = (over = {}) => ({
  segredo: "segredo-123",
  carregar: async () => ({ pagamentos: [] }),
  agora: new Date("2026-12-16T12:00:00Z"),
  ...over,
});

describe("painel: autenticação", () => {
  it("503 sem segredo", async () => expect((await responderPainel(req("", "Bearer x"), deps({ segredo: undefined }))).status).toBe(503));
  it("401 sem chave ou com chave errada", async () => {
    expect((await responderPainel(req(), deps())).status).toBe(401);
    expect((await responderPainel(req("", "Bearer errada"), deps())).status).toBe(401);
  });
  it("200 com chave certa e sem cache", async () => {
    const r = await responderPainel(req("", "Bearer segredo-123"), deps());
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    const j = await r.json();
    expect(j.versao).toBe(1);
    expect(j.meses).toHaveLength(12);
    expect(j.meses.at(-1).mes).toBe("2026-12");
  });
});

describe("painel: intervalo", () => {
  it("400 para formato ruim, ordem errada ou mais de 36 meses", async () => {
    for (const qs of ["?de=2026-13&ate=2026-12", "?de=2026-05&ate=2026-01", "?de=2020-01&ate=2026-12", "?de=2026-01"]) {
      expect((await responderPainel(req(qs, "Bearer segredo-123"), deps())).status).toBe(400);
    }
  });
  it("aceita 36 meses", () => expect("meses" in intervalo("2024-01", "2026-12")).toBe(true));
});

describe("painel: agregação", () => {
  const meses = ["2026-10", "2026-11", "2026-12"];
  it("meses sem movimento saem zerados", () => {
    const r = agregarMeses(meses, []);
    expect(r).toHaveLength(3);
    expect(r.every((m) => m.receita_bruta_centavos === 0 && m.transacoes === 0 && m.assinantes_ativos === null)).toBe(true);
  });
  it("01/12 01:00 UTC pertence a novembro em São Paulo", () => {
    expect(mesSP("2026-12-01T01:00:00Z")).toBe("2026-11");
    const r = agregarMeses(meses, [{ data: "2026-12-01T01:00:00Z", centavos: 4790 }]);
    expect(r[1]!.receita_bruta_centavos).toBe(4790);
    expect(r[2]!.receita_bruta_centavos).toBe(0);
  });
  it("estorno entra no mês do estorno e a líquida desconta", () => {
    const r = agregarMeses(meses, [{ data: "2026-10-10T15:00:00Z", centavos: 4790 }], [{ data: "2026-11-05T15:00:00Z", centavos: 4790 }], [{ data: "2026-10-10T15:00:00Z", centavos: 100 }]);
    expect(r[0]!.receita_liquida_centavos).toBe(4690);
    expect(r[1]!.estornos_centavos).toBe(4790);
    expect(r[1]!.receita_liquida_centavos).toBe(-4790);
  });
  it("soma em centavos inteiros", () => {
    const r = agregarMeses(["2026-12"], Array.from({ length: 3 }, () => ({ data: "2026-12-10T15:00:00Z", centavos: 4790 })));
    expect(r[0]!.receita_bruta_centavos).toBe(14370);
    expect(Number.isInteger(r[0]!.receita_bruta_centavos)).toBe(true);
    expect(r[0]!.transacoes).toBe(3);
  });
});
