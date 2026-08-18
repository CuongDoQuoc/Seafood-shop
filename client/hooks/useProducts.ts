"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProduct, fetchProducts, fetchRelatedProducts, type ProductQuery } from "@/lib/api/products";

export function useProducts(query: ProductQuery = {}) {
  return useQuery({
    queryKey: ["products", query],
    queryFn: () => fetchProducts(query),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ["products", id],
    queryFn: () => fetchProduct(id as string),
    enabled: !!id,
  });
}

export function useRelatedProducts(id: string | undefined) {
  return useQuery({
    queryKey: ["products", id, "related"],
    queryFn: () => fetchRelatedProducts(id as string),
    enabled: !!id,
  });
}
