import { describe, expect, it } from "vitest";
import { CHART_MAX, chartLayout, chartLines, defaultChart } from "@/lib/name-chart";

describe("Fornecedor sem foto", () => {
  it("sugere palavras inteiras do nome", () => {
    expect(defaultChart("Gemology Brasil")).toEqual(["G", "GEMOLOGY", "BRASIL"]);
    expect(defaultChart("Fornecedor Lida")).toEqual(["L", "LIDA"]);
    expect(defaultChart("SAMIR")).toEqual(["S", "SAMIR"]);
    expect(defaultChart("José Oliveira Lentes")).toEqual(["J", "JOSÉ", "OLIVEIRA"]);
    expect(defaultChart("()")).toHaveLength(1);
  });
  it("usa o que foi escrito no admin e volta à sugestão se ficar vazio", () => {
    expect(chartLines("Fornecedor Lida", "lida\n\nóculos")).toEqual(["LIDA", "ÓCULOS"]);
    expect(chartLines("SAMIR", " \n ")).toEqual(["S", "SAMIR"]);
    expect(chartLines("X", "a\nb\nc\nd")).toHaveLength(3);
    expect(chartLines("X", "a".repeat(40))[0]).toHaveLength(CHART_MAX);
  });
  it("nada sai da caixa, nem com palavras compridas", () => {
    for (const lines of [["L"], ["MMMMMMMMMMMMMM", "WWWWWWWWWWWWWW", "MMMMMMMMMMMMMM"], ["Ó", "ÓTICA", "VITAL"]]) {
      const rows = chartLayout(lines);
      expect(rows[0]!.y - rows[0]!.size * 0.62).toBeGreaterThanOrEqual(0);
      expect(rows.at(-1)!.y).toBeLessThanOrEqual(100);
      for (const r of rows) expect(r.size).toBeGreaterThan(5);
    }
  });
});
