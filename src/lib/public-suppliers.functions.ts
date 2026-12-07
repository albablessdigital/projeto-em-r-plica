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

export const searchSuppliersByName = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => {
    const q = data.q.trim().replace(/[%_,()]/g, " ");
    if (!q) return [];
    const { data: rows, error } = await publicClient()
      .from("suppliers")
      .select("id,name,city,state")
      .eq("published", true)
      .ilike("name", `%${q}%`)
      .order("name")
      .limit(20);
    if (error) throw new Error("Falha na busca");
    return rows;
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
