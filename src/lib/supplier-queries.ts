import { queryOptions } from "@tanstack/react-query";
import { getSupplierById, listAllSuppliers, listSuppliersByCategory, listSuppliersByIds, searchSuppliersByName } from "./public-suppliers.functions";

export const categoryQuery = (category: string) =>
  queryOptions({ queryKey: ["suppliers", "category", category], queryFn: () => listSuppliersByCategory({ data: { category } }) });

export const allQuery = () =>
  queryOptions({ queryKey: ["suppliers", "all"], queryFn: () => listAllSuppliers() });

export const supplierQuery = (id: string) =>
  queryOptions({ queryKey: ["suppliers", "one", id], queryFn: () => getSupplierById({ data: { id } }) });

export const searchQuery = (q: string) =>
  queryOptions({ queryKey: ["suppliers", "search", q], queryFn: () => searchSuppliersByName({ data: { q } }), enabled: q.trim().length > 0 });

export const savedQuery = (ids: string[]) =>
  queryOptions({ queryKey: ["suppliers", "ids", [...ids].sort()], queryFn: () => listSuppliersByIds({ data: { ids } }) });
