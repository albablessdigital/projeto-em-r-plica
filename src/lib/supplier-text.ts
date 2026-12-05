import type { Supplier } from "@/lib/supplier-model";

export const ASK = "Perguntar";

export function shipsText(s: Supplier) {
  return s.shipsNationwide ? "Sim, para todo o Brasil" : ASK;
}
