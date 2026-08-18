"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCategoriesFlat, fetchCategoryTree } from "@/lib/api/categories";

export function useCategoryTree() {
  return useQuery({ queryKey: ["categories", "tree"], queryFn: fetchCategoryTree });
}

export function useCategoriesFlat() {
  return useQuery({ queryKey: ["categories", "flat"], queryFn: fetchCategoriesFlat });
}
