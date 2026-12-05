import type { Supplier } from "@/data/suppliers";

export const ASK = "Perguntar";

export function shipsText(s: Supplier) {
  return s.shipsNationwide ? "Sim, para todo o Brasil" : ASK;
}
