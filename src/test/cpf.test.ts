import { describe, expect, it } from "vitest";
import { isValidCpfCnpj } from "@/lib/cpf";

describe("CPF/CNPJ", () => {
  it("aceita CPF e CNPJ válidos", () => {
    expect(isValidCpfCnpj("529.982.247-25")).toBe(true);
    expect(isValidCpfCnpj("11.222.333/0001-81")).toBe(true);
  });
  it("recusa números errados ou repetidos", () => {
    expect(isValidCpfCnpj("529.982.247-24")).toBe(false);
    expect(isValidCpfCnpj("111.111.111-11")).toBe(false);
    expect(isValidCpfCnpj("123")).toBe(false);
  });
});
