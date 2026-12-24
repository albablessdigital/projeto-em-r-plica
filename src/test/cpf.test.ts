import { describe, expect, it } from "vitest";
import { cleanDoc, isValidCpfCnpj, maskDoc } from "@/lib/cpf";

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

describe("CNPJ com letras", () => {
  it("aceita o formato novo e confere os dígitos", () => {
    expect(isValidCpfCnpj("12.ABC.345/01DE-35")).toBe(true);
    expect(isValidCpfCnpj("12.abc.345/01de-35")).toBe(true);
    expect(isValidCpfCnpj("12.ABC.345/01DE-36")).toBe(false);
    expect(isValidCpfCnpj("5299822472A")).toBe(false);
  });
  it("a máscara mantém as letras", () => {
    expect(maskDoc("12abc34501de35")).toBe("12.ABC.345/01DE-35");
    expect(maskDoc("11222333000181")).toBe("11.222.333/0001-81");
    expect(maskDoc("52998224725")).toBe("529.982.247-25");
    expect(cleanDoc("12.ABC.345/01DE-35")).toBe("12ABC34501DE35");
  });
});
