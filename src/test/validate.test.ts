import { describe, expect, it } from "vitest";
import { parseChecks } from "@/lib/admin-data";
import { formatPhone, waDigits } from "@/lib/supplier-model";

describe("validação de contatos", () => {
  it("formata e normaliza números", () => {
    expect(formatPhone("5511978091879")).toBe("(11) 97809-1879");
    expect(formatPhone("1133334444")).toBe("(11) 3333-4444");
    expect(waDigits("11978091879")).toBe("5511978091879");
    expect(waDigits("5511978091879")).toBe("5511978091879");
  });
  it("lê o resultado salvo, mesmo se vier texto qualquer", () => {
    expect(parseChecks('{"5511900000000":"ok"}')).toEqual({ "5511900000000": "ok" });
    expect(parseChecks("ligar depois")).toEqual({});
    expect(parseChecks(null)).toEqual({});
  });
});
