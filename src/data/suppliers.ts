import { photos } from "./photos";

// Tipo preparado para vir do banco de dados numa próxima etapa.
export type CategoryId =
  | "armacoes"
  | "solares"
  | "lentes"
  | "acessorios"
  | "gravacao"
  | "maquinas"
  | "importacao";

export interface Phone {
  number: string; // somente dígitos, com DDI 55
  whatsapp: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  category: CategoryId;
  subcategories: string[];
  city: string;
  state: string;
  address: string;
  description: string;
  phones: Phone[];
  photos: string[];
  paymentMethods: string[];
  minimumOrder?: string;
  deliveryTime?: string;
  shipsNationwide?: boolean;
}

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

export const suppliers: Supplier[] = [
  {
    id: "exemplo-a",
    name: "Fornecedor Exemplo A",
    category: "armacoes",
    subcategories: ["Acetato", "Metal", "Infantil"],
    city: "São Paulo",
    state: "SP",
    address: "Rua Exemplo, 100 — Centro",
    description: "Armações de acetato e metal para adultos e crianças.",
    phones: [{ number: "5511900000001", whatsapp: true }],
    photos: [photos.armacoes, photos.solares],
    paymentMethods: ["Pix", "Boleto", "Cartão"],
    minimumOrder: "10 peças",
    deliveryTime: "5 a 10 dias úteis",
    shipsNationwide: true,
  },
  {
    id: "exemplo-b",
    name: "Fornecedor Exemplo B",
    category: "armacoes",
    subcategories: ["Metal", "Titânio"],
    city: "Belo Horizonte",
    state: "MG",
    address: "Avenida Fictícia, 250",
    description: "Armações leves de metal e titânio.",
    phones: [{ number: "5531900000002", whatsapp: true }],
    photos: [photos.armacoes],
    paymentMethods: ["Pix", "Boleto"],
  },
  {
    id: "exemplo-c",
    name: "Fornecedor Exemplo C",
    category: "solares",
    subcategories: ["Masculino", "Feminino", "Esportivo"],
    city: "Curitiba",
    state: "PR",
    address: "Rua Modelo, 45",
    description: "Óculos de sol com proteção UV para revenda.",
    phones: [{ number: "5541900000003", whatsapp: true }],
    photos: [photos.solares],
    paymentMethods: ["Pix", "Cartão"],
    minimumOrder: "R$ 500,00",
    shipsNationwide: true,
  },
  {
    id: "exemplo-d",
    name: "Fornecedor Exemplo D",
    category: "lentes",
    subcategories: ["Visão simples", "Multifocal", "Antirreflexo"],
    city: "Campinas",
    state: "SP",
    address: "Rua Teste, 300",
    description: "Lentes prontas e surfaçadas, com tratamentos.",
    phones: [
      { number: "5519900000004", whatsapp: true },
      { number: "551933330004", whatsapp: false },
    ],
    photos: [photos.lentes],
    paymentMethods: ["Boleto", "Pix"],
    deliveryTime: "3 a 7 dias úteis",
    shipsNationwide: true,
  },
  {
    id: "exemplo-e",
    name: "Fornecedor Exemplo E",
    category: "acessorios",
    subcategories: ["Estojos", "Flanelas", "Cordões"],
    city: "Recife",
    state: "PE",
    address: "Rua Amostra, 12",
    description: "Estojos, flanelas, cordões e líquidos de limpeza.",
    phones: [{ number: "5581900000005", whatsapp: true }],
    photos: [photos.acessorios],
    paymentMethods: ["Pix"],
    minimumOrder: "50 unidades",
  },
  {
    id: "exemplo-f",
    name: "Fornecedor Exemplo F",
    category: "gravacao",
    subcategories: ["Gravação a laser", "Estojos personalizados"],
    city: "Porto Alegre",
    state: "RS",
    address: "Avenida Exemplo, 800",
    description: "Grava a marca da sua ótica em armações e estojos.",
    phones: [{ number: "5551900000006", whatsapp: true }],
    photos: [photos.gravacao],
    paymentMethods: ["Pix", "Cartão"],
    minimumOrder: "100 peças",
    deliveryTime: "15 dias úteis",
    shipsNationwide: true,
  },
  {
    id: "exemplo-g",
    name: "Fornecedor Exemplo G",
    category: "maquinas",
    subcategories: ["Surfaçagem", "Montagem", "Peças"],
    city: "Goiânia",
    state: "GO",
    address: "Rua Fictícia, 77",
    description: "Máquinas para laboratório e montagem, com assistência.",
    phones: [{ number: "5562900000007", whatsapp: true }],
    photos: [photos.maquinas],
    paymentMethods: ["Boleto", "Cartão"],
  },
  {
    id: "exemplo-h",
    name: "Fornecedor Exemplo H",
    category: "importacao",
    subcategories: ["Armações", "Solares", "Acessórios"],
    city: "Florianópolis",
    state: "SC",
    address: "Rua Exemplo, 9",
    description: "Ajuda a trazer produtos da China para sua ótica.",
    phones: [{ number: "5548900000008", whatsapp: true }],
    photos: [photos.solares, photos.acessorios],
    paymentMethods: ["Pix", "Transferência"],
    minimumOrder: "R$ 5.000,00",
    deliveryTime: "45 a 60 dias",
  },
];

export function getSupplier(id: string) {
  return suppliers.find((s) => s.id === id);
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function searchSuppliers(query: string) {
  const q = normalize(query);
  if (!q) return [];
  return suppliers.filter((s) => normalize(s.name).includes(q));
}

export function whatsappNumber(s: Supplier) {
  return s.phones.find((p) => p.whatsapp)?.number;
}
