import { brand, siteUrl } from "./brand";
import { categories } from "../data/categories";
import { logoImage } from "./logo-image";

// Arquivos estáticos gerados a partir da marca (escritos em public/ pelo plugin do Vite).
export function staticFiles(): Record<string, string> {
  const manifest = {
    name: brand.name,
    short_name: brand.shortName,
    description: brand.description,
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: brand.colors.background,
    theme_color: brand.colors.primary,
    icons: [
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="r"><rect width="120" height="120" rx="26"/></clipPath></defs><image href="${logoImage}" width="120" height="120" clip-path="url(#r)"/></svg>
`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  const llms = `# ${brand.name}\n\n> ${brand.slogan}\n\n${brand.description}\n\n## Pages\n\n- [Início](${siteUrl}/): Escolha o que você precisa.\n- [Ajuda](${siteUrl}/ajuda): Perguntas frequentes e contato.\n`;
  const pages = ["/", ...categories.map((c) => `/categoria/${c.id}`), "/ajuda", "/privacidade"];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join("\n")}\n</urlset>\n`;
  return {
    "manifest.webmanifest": JSON.stringify(manifest, null, 2) + "\n",
    "favicon.svg": favicon,
    "robots.txt": robots,
    "sitemap.xml": sitemap,
    "llms.txt": llms,
  };
}
