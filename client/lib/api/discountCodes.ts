import { apiClient, authHeader } from "@/lib/api/client";
import type { DiscountCode, DiscountType, ValidateDiscountResponse } from "@/lib/types";

export async function fetchDiscountCodes(token: string): Promise<DiscountCode[]> {
  const { data } = await apiClient.get("/discount-codes", authHeader(token));
  return data;
}

export async function validateDiscountCode(
  code: string,
  subtotal: number
): Promise<ValidateDiscountResponse> {
  const { data } = await apiClient.post("/discount-codes/validate", { code, subtotal });
  return data;
}

export interface DiscountCodeInput {
  code: string;
  type: DiscountType;
  value: number;
  maxUses?: number | null;
  expiresAt?: string | null;
}

export async function createDiscountCode(
  token: string,
  input: DiscountCodeInput
): Promise<DiscountCode> {
  const { data } = await apiClient.post("/discount-codes", input, authHeader(token));
  return data;
}

export async function updateDiscountCode(
  token: string,
  id: string,
  input: Partial<DiscountCodeInput>
): Promise<DiscountCode> {
  const { data } = await apiClient.put(`/discount-codes/${id}`, input, authHeader(token));
  return data;
}

export async function deleteDiscountCode(token: string, id: string): Promise<void> {
  await apiClient.delete(`/discount-codes/${id}`, authHeader(token));
}
