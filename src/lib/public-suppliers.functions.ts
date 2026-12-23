import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { dbClient, SUPPLIER_SELECT, toSuppliers, viewerHasAccess } from "./public-suppliers.server";
import { categoryLabel } from "@/data/categories";
import { isFreeCategory, maskedTitle } from "@/config/masking";

// Só fornecedores publicados (garantido pelas regras de acesso do banco).
export const listSuppliersByCategory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ category: z.string().max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await dbClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .eq("category", data.category)
      .order("featured", { ascending: false })
      .order("display_order")
      .order("name");
    if (error) throw new Error("Falha ao carregar fornecedores");
    return toSuppliers(rows, await viewerHasAccess());
  });

export const listSuppliersPage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ offset: z.number().int().min(0).max(5000), limit: z.number().int().min(1).max(30) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await dbClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("display_order")
      .order("name")
      .order("id")
      .range(data.offset, data.offset + data.limit);
    if (error) throw new Error("Falha ao carregar fornecedores");
    const hasMore = rows.length > data.limit;
    return { items: await toSuppliers(rows.slice(0, data.limit), await viewerHasAccess()), hasMore };
  });

export const getSupplierById = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await dbClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("Falha ao carregar fornecedor");
    if (!row) throw notFound();
    const [s] = await toSuppliers([row], await viewerHasAccess());
    return s!;
  });

// Busca: quem pagou (ou categoria gratuita) busca por nome, cidade, estado
// ou subcategoria. Para quem não pagou, a busca NÃO usa nome nem cidade —
// procurar o nome de uma empresa não pode confirmar que ela existe aqui.
export const searchSuppliersByName = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => {
    const q = data.q.trim().replace(/[%_,()]/g, " ");
    if (!q) return [];
    const hasAccess = await viewerHasAccess();
    const { data: rows, error } = await dbClient()
      .from("suppliers")
      .select("id,name,city,state,category,subcategories")
      .eq("published", true)
      .order("name");
    if (error) throw new Error("Falha na busca");
    const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const needle = norm(q);
    const visible = (r: (typeof rows)[number]) => hasAccess || isFreeCategory(r.category);
    const hits = rows.filter((r) => {
      const text = visible(r)
        ? `${r.name} ${r.city} ${r.state} ${r.category} ${categoryLabel(r.category) ?? ""} ${r.subcategories.join(" ")}`
        : `${r.category} ${categoryLabel(r.category) ?? ""} ${r.subcategories.join(" ")}`;
      return norm(text).includes(needle);
    });
    return hits.slice(0, 20).map((r) =>
      visible(r)
        ? { id: r.id, name: r.name, city: r.city, state: r.state, tags: [] as string[] }
        : { id: r.id, name: maskedTitle(categoryLabel(r.category)), city: "", state: "", tags: r.subcategories.slice(0, 3) },
    );
  });

// Contagem real de fornecedores publicados por categoria (para a grade da home).
export const categoryCounts = createServerFn({ method: "GET" }).handler(async () => {
  const { data: rows, error } = await dbClient()
    .from("suppliers")
    .select("category")
    .eq("published", true);
  if (error) throw new Error("Falha ao contar fornecedores");
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.category] = (counts[r.category] ?? 0) + 1;
  return counts;
});

export const listSuppliersByIds = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ ids: z.array(z.string().max(200)).max(200) }).parse(d))
  .handler(async ({ data }) => {
    if (!data.ids.length) return [];
    const { data: rows, error } = await dbClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .in("id", data.ids)
      .order("name");
    if (error) throw new Error("Falha ao carregar salvos");
    return toSuppliers(rows, await viewerHasAccess());
  });
