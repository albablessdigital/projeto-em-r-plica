import type { Supplier } from "@/lib/supplier-model";

export const ASK = "Perguntar";

export function shipsText(s: Supplier) {
  if (s.shipsNationwide === undefined) return ASK;
  return s.shipsNationwide ? "Sim, para todo o Brasil" : "Não envia para todo o Brasil";
}
