import { describe, expect, it } from "vitest";
import { isFreeCategory, maskedTitle } from "@/config/masking";

describe("Mascaramento da vitrine", () => {
  it("só Importação fica aberta de graça", () => {
    expect(isFreeCategory("importacao")).toBe(true);
    for (const c of ["armacoes", "solares", "lentes", "acessorios", "gravacao", "maquinas"])
      expect(isFreeCategory(c)).toBe(false);
  });
  it("título mascarado é genérico, sem dado da empresa", () => {
    expect(maskedTitle("Solares")).toBe("Fornecedor de Solares");
    expect(maskedTitle(undefined)).toBe("Fornecedor");
  });
});
