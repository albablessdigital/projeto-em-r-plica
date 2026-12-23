import { queryOptions } from "@tanstack/react-query";
import { categoryCounts, getSupplierById, listSuppliersByCategory, listSuppliersByIds, searchSuppliersByName } from "./public-suppliers.functions";

export const categoryQuery = (category: string) =>
  queryOptions({ queryKey: ["suppliers", "category", category], queryFn: () => listSuppliersByCategory({ data: { category } }) });

export const countsQuery = () =>
  queryOptions({ queryKey: ["suppliers", "counts"], queryFn: () => categoryCounts(), staleTime: 5 * 60 * 1000 });

export const supplierQuery = (id: string) =>
  queryOptions({ queryKey: ["suppliers", "one", id], queryFn: () => getSupplierById({ data: { id } }) });

export const searchQuery = (q: string) =>
  queryOptions({ queryKey: ["suppliers", "search", q], queryFn: () => searchSuppliersByName({ data: { q } }), enabled: q.trim().length > 0 });

export const savedQuery = (ids: string[]) =>
  queryOptions({ queryKey: ["suppliers", "ids", [...ids].sort()], queryFn: () => listSuppliersByIds({ data: { ids } }) });
