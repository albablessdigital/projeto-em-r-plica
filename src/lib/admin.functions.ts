import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PHOTO_BUCKET } from "./supplier-model";

const MAX_BYTES = 10 * 1024 * 1024;

async function hashName(url: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url));
  return [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Copia fotos de URLs externas para o armazenamento do projeto. Só admin.
export const copyPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ supplierId: z.string().min(1).max(200), urls: z.array(z.string().url().max(2000)).max(30) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Sem permissão");

    const results: { url: string; path?: string; error?: string }[] = [];
    for (const url of data.urls) {
      try {
        if (!/^https?:\/\//i.test(url)) throw new Error("endereço inválido");
        const res = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "follow" });
        if (!res.ok) throw new Error(`resposta ${res.status}`);
        const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim();
        if (!type.startsWith("image/")) throw new Error("não é uma imagem");
        const bytes = await res.arrayBuffer();
        if (bytes.byteLength > MAX_BYTES) throw new Error("imagem maior que 10 MB");
        const ext = type.split("/")[1]?.replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `${data.supplierId.replace(/[^a-zA-Z0-9_-]/g, "_")}/${await hashName(url)}.${ext}`;
        const { error } = await context.supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, bytes, { contentType: type, upsert: true });
        if (error) throw new Error("falha ao salvar");
        results.push({ url, path });
      } catch (e) {
        results.push({ url, error: e instanceof Error ? e.message : "erro" });
      }
    }
    return results;
  });
