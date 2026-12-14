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
  const [logoLight, logoMid, logoDark] = brand.colors.logoGradient;
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${logoLight}"/><stop offset="45%" stop-color="${logoMid}"/><stop offset="100%" stop-color="${logoDark}"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="${brand.colors.logoBackground}"/><circle cx="44" cy="60" r="30" fill="none" stroke="url(#g)" stroke-width="12"/><circle cx="44" cy="60" r="19" fill="none" stroke="${brand.colors.logoLens}" stroke-opacity="0.45" stroke-width="3"/><circle cx="44" cy="60" r="12" fill="none" stroke="${brand.colors.logoLens}" stroke-opacity="0.28" stroke-width="3"/><path d="M82 30 A34 34 0 0 1 82 90" fill="none" stroke="url(#g)" stroke-width="12" stroke-linecap="round"/><line x1="62" y1="60" x2="99" y2="60" stroke="${logoMid}" stroke-width="11" stroke-linecap="round"/></svg>\n`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  const llms = `# ${brand.name}\n\n> ${brand.slogan}\n\n${brand.description}\n\n## Pages\n\n- [Início](${siteUrl}/): Escolha o que você precisa.\n- [Ajuda](${siteUrl}/ajuda): Perguntas frequentes e contato.\n`;
  return {
    "manifest.webmanifest": JSON.stringify(manifest, null, 2) + "\n",
    "favicon.svg": favicon,
    "robots.txt": robots,
    "llms.txt": llms,
  };
}
