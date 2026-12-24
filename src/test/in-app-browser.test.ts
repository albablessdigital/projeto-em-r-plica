import { describe, expect, it } from "vitest";
import { isInAppBrowser } from "@/lib/in-app-browser";

describe("Navegador de dentro do aplicativo", () => {
  it("reconhece Instagram e Facebook e deixa Chrome e Safari passarem", () => {
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) Chrome/126 Mobile Safari/537.36 Instagram 340.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) Chrome/126 Mobile Safari/537.36")).toBe(false);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Version/17.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});
