export type CategoryId =
  | "armacoes"
  | "solares"
  | "lentes"
  | "acessorios"
  | "gravacao"
  | "maquinas"
  | "importacao";

export const categories: { id: CategoryId; label: string }[] = [
  { id: "armacoes", label: "Armações" },
  { id: "solares", label: "Solares" },
  { id: "lentes", label: "Lentes" },
  { id: "acessorios", label: "Acessórios" },
  { id: "gravacao", label: "Gravação da sua marca" },
  { id: "maquinas", label: "Máquinas e laboratório" },
  { id: "importacao", label: "Importar da China" },
];

export function categoryLabel(id: string) {
  return categories.find((c) => c.id === id)?.label;
}

export function normalizeText(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const aliases: Record<string, CategoryId> = {
  armacao: "armacoes",
  armacoes: "armacoes",
  solar: "solares",
  solares: "solares",
  "oculos de sol": "solares",
  lente: "lentes",
  lentes: "lentes",
  acessorio: "acessorios",
  acessorios: "acessorios",
  gravacao: "gravacao",
  "gravacao da sua marca": "gravacao",
  personalizacao: "gravacao",
  maquinas: "maquinas",
  "maquinas e laboratorio": "maquinas",
  laboratorio: "maquinas",
  equipamentos: "maquinas",
  "equipamentos e laboratorio": "maquinas",
  importacao: "importacao",
  "importar da china": "importacao",
  china: "importacao",
};

export function toCategoryId(value: string): CategoryId | undefined {
  return aliases[normalizeText(value).replace(/[_-]/g, " ")] ?? aliases[normalizeText(value)];
}
