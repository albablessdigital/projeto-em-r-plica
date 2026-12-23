import { brand, pageTitle, siteUrl } from "@/config/brand";

export function pageHead(page: string | undefined, description: string = brand.description) {
  const title = pageTitle(page);
  const image = `${siteUrl}/og.png`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: image },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: image },
    ],
  };
}
