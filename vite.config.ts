// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external. Never add compression.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { staticFiles } from "./src/config/static-files";

// Writes manifest, robots, llms.txt and favicon from the brand source before dev/build.
function brandStaticFiles() {
  const write = () => {
    const dir = resolve(__dirname, "public");
    mkdirSync(dir, { recursive: true });
    for (const [file, content] of Object.entries(staticFiles())) {
      writeFileSync(resolve(dir, file), content);
    }
  };
  write();
  return { name: "brand-static-files", buildStart: write };
}

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: { plugins: [brandStaticFiles()] },
});
