export type CategoryId =
  | "armacoes"
  | "solares"
  | "lentes"
  | "acessorios"
  | "gravacao"
  | "maquinas"
  | "importacao";

export const categories: { id: CategoryId; label: string; short: string; desc: string }[] = [
  { id: "armacoes", label: "Armações", short: "Armações", desc: "Atacado de armações" },
  { id: "solares", label: "Solares", short: "Solares", desc: "Óculos de sol" },
  { id: "lentes", label: "Lentes", short: "Lentes", desc: "Lentes e tratamentos" },
  { id: "acessorios", label: "Acessórios", short: "Acessórios", desc: "Estojos, cordões e mais" },
  { id: "gravacao", label: "Gravação da sua marca", short: "Gravação", desc: "Sua logo na armação" },
  { id: "maquinas", label: "Máquinas e laboratório", short: "Máquinas", desc: "Equipamentos e surfaçagem" },
  { id: "importacao", label: "Importar da China", short: "Importação", desc: "Fornecedores de fora" },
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
