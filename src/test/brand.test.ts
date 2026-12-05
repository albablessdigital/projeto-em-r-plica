import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { brand, supplierMessage } from "@/config/brand";
import { staticFiles } from "@/config/static-files";

const root = join(__dirname, "../..");
const allowed = new Set(["src/config/brand.ts"]);
const generated = new Set(Object.keys(staticFiles()).map((f) => `public/${f}`));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("Marca centralizada", () => {
  it("o nome da marca só aparece em src/config/brand.ts", () => {
    const files = [...walk(join(root, "src")), ...walk(join(root, "public")), join(root, "vite.config.ts")];
    const offenders = files
      .map((f) => relative(root, f))
      .filter((f) => !allowed.has(f) && !generated.has(f))
      .filter((f) => readFileSync(join(root, f), "utf8").includes(brand.name));
    expect(offenders).toEqual([]);
  });

  it("a mensagem do WhatsApp usa o nome da marca", () => {
    expect(supplierMessage).toBe(`Olá! Vi vocês no ${brand.name} e quero saber os preços.`);
  });

  it("manifest, robots e llms.txt vêm da marca", () => {
    const files = staticFiles();
    expect(JSON.parse(files["manifest.webmanifest"] ?? "{}").name).toBe(brand.name);
    expect(files["llms.txt"]).toContain(`# ${brand.name}`);
    expect(files["robots.txt"]).toContain(brand.domain);
  });
});
