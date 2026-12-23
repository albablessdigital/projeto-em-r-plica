// Única fonte da marca. Nenhum destes valores pode ser escrito em outro arquivo.
export const brand = {
  name: "Óptica Hub",
  shortName: "Hub",
  slogan: "Quem vende para ótica, num lugar só.",
  description:
    "Lista simples de fornecedores para óticas no Brasil: armações, solares, lentes, acessórios e mais. Veja a vitrine grátis e libere o contato direto no WhatsApp.",
  domain: "opticahub.com.br",
  supportEmail: "contato@opticahub.com.br",
  // Número fictício (somente dígitos, com DDI 55) — trocar pelo WhatsApp real de suporte.
  supportWhatsapp: "5511900000000",
  // Preços: Pix único, sem mensalidade. Mude o texto e o número juntos (há teste que confere).
  // access = app com todos + PDF. pdf = só o PDF. upgrade = quem tem o PDF e quer o app.
  accessPrice: "R$ 47,90",
  accessPriceValue: 47.9,
  pdfPrice: "R$ 29,90",
  pdfPriceValue: 29.9,
  upgradePrice: "R$ 18,00",
  upgradePriceValue: 18,
  pdfSuppliers: 50,
  // Cores tiradas do logo. O verde é só do WhatsApp e do que é grátis ou já liberado.
  colors: {
    primary: "#1F5FA8",
    text: "#0C1F3F", // também é o fundo do topo: igual ao fundo da imagem do logo
    background: "#FFFFFF",
    whatsapp: "#1B7A4B",
    highlight: "#8FC4F2",
  },
} as const;

export const siteUrl = `https://${brand.domain}`;

export function whatsappLink(phone: string, message: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export const supplierMessage = `Olá! Vi vocês no ${brand.name} e quero saber os preços.`;
export const supplierMessageEn = `Hello! I found you on ${brand.name} and would like to know your prices.`;
export const supportMessage = `Olá! Preciso de ajuda com o ${brand.name}.`;
export const sellMessage = `Olá! Vendo para óticas e quero cadastrar minha empresa no ${brand.name}.`;

export function pageTitle(page?: string) {
  return page ? `${page} | ${brand.name}` : `${brand.name} — ${brand.slogan}`;
}
