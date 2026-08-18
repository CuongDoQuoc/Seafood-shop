import { apiClient, authHeader } from "@/lib/api/client";
import type { Product } from "@/lib/types";

export interface ProductQuery {
  categoryId?: string;
  q?: string;
  onSale?: boolean;
}

export async function fetchProducts(query: ProductQuery = {}): Promise<Product[]> {
  const { data } = await apiClient.get("/products", { params: query });
  return data;
}

export async function fetchProduct(id: string): Promise<Product> {
  const { data } = await apiClient.get(`/products/${id}`);
  return data;
}

export async function fetchRelatedProducts(id: string): Promise<Product[]> {
  const { data } = await apiClient.get(`/products/${id}/related`);
  return data;
}

export interface ProductInput {
  name: string;
  description?: string;
  price: number;
  discountPercent?: number;
  unit: string;
  stock: number;
  lowStockThreshold?: number;
  categoryId: string;
  images?: string[];
}

export async function createProduct(token: string, input: ProductInput): Promise<Product> {
  const { data } = await apiClient.post("/products", input, authHeader(token));
  return data;
}

export async function updateProduct(
  token: string,
  id: string,
  input: Partial<ProductInput>
): Promise<Product> {
  const { data } = await apiClient.put(`/products/${id}`, input, authHeader(token));
  return data;
}

export async function deleteProduct(token: string, id: string): Promise<void> {
  await apiClient.delete(`/products/${id}`, authHeader(token));
}
