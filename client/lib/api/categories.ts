import { apiClient, authHeader } from "@/lib/api/client";
import type { Category } from "@/lib/types";

export async function fetchCategoryTree(): Promise<Category[]> {
  const { data } = await apiClient.get("/categories");
  return data;
}

export async function fetchCategoriesFlat(): Promise<Category[]> {
  const { data } = await apiClient.get("/categories/flat");
  return data;
}

export interface CategoryInput {
  name: string;
  parentId?: string | null;
  image?: string | null;
}

export async function createCategory(token: string, input: CategoryInput): Promise<Category> {
  const { data } = await apiClient.post("/categories", input, authHeader(token));
  return data;
}

export async function updateCategory(
  token: string,
  id: string,
  input: CategoryInput
): Promise<Category> {
  const { data } = await apiClient.put(`/categories/${id}`, input, authHeader(token));
  return data;
}

export async function deleteCategory(token: string, id: string): Promise<void> {
  await apiClient.delete(`/categories/${id}`, authHeader(token));
}
