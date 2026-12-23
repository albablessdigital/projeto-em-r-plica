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
  // Acesso aos contatos: Pix único, sem mensalidade. Mude os dois juntos (há teste que confere).
  accessPrice: "R$ 47,90",
  accessPriceValue: 47.9,
  colors: {
    primary: "#0A6B5C",
    text: "#14181F",
    background: "#FFFFFF",
    whatsapp: "#0A6B5C",
    highlight: "#FFC83D",
    // Logo Óptica Hub: gradiente azul e efeito de lente sobre azul-marinho.
    logoBackground: "#081F3D",
    logoGradient: ["#7DD3FC", "#0EA5E9", "#1D4ED8"],
    logoLens: "#7DD3FC",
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
