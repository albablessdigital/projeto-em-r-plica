import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { categoryCounts, getSupplierById, listSuppliersPage, listSuppliersByCategory, listSuppliersByIds, searchSuppliersByName } from "./public-suppliers.functions";

export const categoryQuery = (category: string) =>
  queryOptions({ queryKey: ["suppliers", "category", category], queryFn: () => listSuppliersByCategory({ data: { category } }) });

export const countsQuery = () =>
  queryOptions({ queryKey: ["suppliers", "counts"], queryFn: () => categoryCounts(), staleTime: 5 * 60 * 1000 });

export const PAGE_SIZE = 12;
export const allQuery = () =>
  infiniteQueryOptions({
    queryKey: ["suppliers", "all"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listSuppliersPage({ data: { offset: pageParam, limit: PAGE_SIZE } }),
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length * PAGE_SIZE : undefined),
  });

export const supplierQuery = (id: string) =>
  queryOptions({ queryKey: ["suppliers", "one", id], queryFn: () => getSupplierById({ data: { id } }) });

export const searchQuery = (q: string) =>
  queryOptions({ queryKey: ["suppliers", "search", q], queryFn: () => searchSuppliersByName({ data: { q } }), enabled: q.trim().length > 0 });

export const savedQuery = (ids: string[]) =>
  queryOptions({ queryKey: ["suppliers", "ids", [...ids].sort()], queryFn: () => listSuppliersByIds({ data: { ids } }) });
