import { categoryLabel } from "@/data/categories";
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

/** "Pix (10% OFF)" vira "Pix". */
export function paymentNames(s: Pick<Supplier, "paymentMethods">) {
  return s.paymentMethods.map((p) => p.replace(/\s*\(.*$/, "").replace("Cartão de crédito", "cartão"));
}
