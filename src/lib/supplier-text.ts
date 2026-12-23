import { categories, categoryLabel } from "@/data/categories";
import type { Supplier } from "@/lib/supplier-model";

// Diz só o que se sabe: sem informação, a linha não aparece.
export function shipsText(s: Pick<Supplier, "shipsNationwide">): string | undefined {
  if (s.shipsNationwide === undefined) return undefined;
  return s.shipsNationwide ? "Sim, para todo o Brasil" : "Não envia para todo o Brasil";
}

const short: Record<string, string> = {
  "Armações Solares": "Solares",
  "Armações Receituário": "Receituário",
  "Armações Infantis": "Infantis",
  "Gravação e Personalização": "Gravação",
};
const hidden = new Set(["LAMO 2026"]); // nome de feira, não é produto

/** O que o fornecedor vende, em palavras curtas e sem repetir a própria categoria. */
export function productTags(s: Pick<Supplier, "category" | "subcategories">): string[] {
  const own = categoryLabel(s.category);
  const tags = [...new Set(s.subcategories.filter((t) => !hidden.has(t)).map((t) => short[t] ?? t))];
  const rest = tags.filter((t) => t !== own);
  return rest.length ? rest : own ? [own] : [];
}

/** Lista do que vende começando pela categoria principal (fora da página da categoria). */
export function sellsText(s: Pick<Supplier, "category" | "subcategories">, max: number): string {
  const own = s.category === "importacao" ? undefined : categories.find((c) => c.id === s.category)?.short;
  return [...new Set([own, ...productTags(s)])].filter((t) => t && t !== "Gravação da sua marca" && t !== "Máquinas e laboratório").slice(0, max).join(", ");
}

/** "À vista (5% OFF)", "Cartão de crédito" vira "à vista", "cartão". Só Pix fica com maiúscula. */
export function paymentNames(s: Pick<Supplier, "paymentMethods">) {
  return s.paymentMethods.map((p) => {
    const name = p.replace(/\s*\(.*$/, "").replace("Cartão de crédito", "cartão");
    return name === "Pix" ? name : name.toLowerCase();
  });
}

/** Nome em linhas de 1, 2 e 3 letras, como a tabela do exame de vista. Usado quando não há foto. */
export function nameChart(name: string): string[] {
  const letters = [...name.toUpperCase()].filter((c) => /[\p{L}\d]/u.test(c));
  return [letters.slice(0, 1), letters.slice(1, 3), letters.slice(3, 6)].map((l) => l.join("")).filter(Boolean);
}
