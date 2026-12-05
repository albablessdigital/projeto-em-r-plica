import { brand, pageTitle } from "@/config/brand";

export function pageHead(page: string | undefined, description: string = brand.description) {
  const title = pageTitle(page);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
