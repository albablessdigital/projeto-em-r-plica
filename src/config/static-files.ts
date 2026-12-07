import { brand, siteUrl } from "./brand";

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
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${brand.colors.primary}"/><text x="32" y="42" font-family="Arial, sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="${brand.colors.highlight}">${brand.logoText}</text></svg>\n`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  const llms = `# ${brand.name}\n\n> ${brand.slogan}\n\n${brand.description}\n\n## Pages\n\n- [Início](${siteUrl}/): Escolha o que você precisa.\n- [Ajuda](${siteUrl}/ajuda): Perguntas frequentes e contato.\n`;
  return {
    "manifest.webmanifest": JSON.stringify(manifest, null, 2) + "\n",
    "favicon.svg": favicon,
    "robots.txt": robots,
    "llms.txt": llms,
  };
}
