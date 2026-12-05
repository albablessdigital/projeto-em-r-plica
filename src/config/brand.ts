// Única fonte da marca. Nenhum destes valores pode ser escrito em outro arquivo.
export const brand = {
  name: "Projeto OX",
  shortName: "OX",
  slogan: "Fornecedores para sua ótica, fácil de achar.",
  description:
    "Lista simples de fornecedores para óticas no Brasil: armações, solares, lentes, acessórios e mais.",
  domain: "projetoox.com.br",
  supportEmail: "contato@projetoox.com.br",
  // Número fictício (somente dígitos, com DDI 55)
  supportWhatsapp: "5511900000000",
  logoText: "OX",
  colors: {
    primary: "#0B4F8A",
    text: "#13202B",
    background: "#F4F7F9",
    whatsapp: "#0F6B3A",
    highlight: "#FFC83D",
  },
} as const;

export const siteUrl = `https://${brand.domain}`;

export function whatsappLink(phone: string, message: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export const supplierMessage = `Olá! Vi vocês no ${brand.name} e quero saber os preços.`;
export const supplierMessageEn = `Hello! I found you on ${brand.name} and would like to know your prices.`;
export const supportMessage = `Olá! Preciso de ajuda com o ${brand.name}.`;

export function pageTitle(page?: string) {
  return page ? `${page} | ${brand.name}` : `${brand.name} — ${brand.slogan}`;
}
