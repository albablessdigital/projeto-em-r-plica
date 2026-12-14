import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { publicClient, SUPPLIER_SELECT, toSuppliers } from "./public-suppliers.server";

// Só fornecedores publicados (garantido pelas regras de acesso do banco).
export const listSuppliersByCategory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ category: z.string().max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await publicClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .eq("category", data.category)
      .order("featured", { ascending: false })
      .order("display_order")
      .order("name");
    if (error) throw new Error("Falha ao carregar fornecedores");
    return toSuppliers(rows);
  });

export const listSuppliersPage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ offset: z.number().int().min(0).max(5000), limit: z.number().int().min(1).max(30) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await publicClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("display_order")
      .order("name")
      .range(data.offset, data.offset + data.limit);
    if (error) throw new Error("Falha ao carregar fornecedores");
    const hasMore = rows.length > data.limit;
    return { items: await toSuppliers(rows.slice(0, data.limit)), hasMore };
  });

export const getSupplierById = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await publicClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("Falha ao carregar fornecedor");
    if (!row) throw notFound();
    const [s] = await toSuppliers([row]);
    return s!;
  });

// Busca por nome, cidade, estado ou subcategoria. Só dados da vitrine pública.
export const searchSuppliersByName = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => {
    const q = data.q.trim().replace(/[%_,()]/g, " ");
    if (!q) return [];
    // Base pequena: lê a vitrine pública e filtra aqui, para a busca pegar
    // também subcategoria e ignorar acento (ex.: "armacao" acha "Armações").
    const { data: rows, error } = await publicClient()
      .from("suppliers")
      .select("id,name,city,state,category,subcategories")
      .eq("published", true)
      .order("name");
    if (error) throw new Error("Falha na busca");
    const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const needle = norm(q);
    const extra = rows.filter((r) =>
      norm(`${r.name} ${r.city} ${r.state} ${r.category} ${r.subcategories.join(" ")}`).includes(needle),
    );
    return extra.slice(0, 20).map(({ id, name, city, state }) => ({ id, name, city, state }));
  });

// Contagem real de fornecedores publicados por categoria (para a grade da home).
export const categoryCounts = createServerFn({ method: "GET" }).handler(async () => {
  const { data: rows, error } = await publicClient()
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
    const { data: rows, error } = await publicClient()
      .from("suppliers")
      .select(SUPPLIER_SELECT)
      .eq("published", true)
      .in("id", data.ids)
      .order("name");
    if (error) throw new Error("Falha ao carregar salvos");
    return toSuppliers(rows);
  });
