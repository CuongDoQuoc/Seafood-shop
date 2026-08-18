import { apiClient, authHeader } from "@/lib/api/client";
import type { Customer, Order } from "@/lib/types";

export interface MeResponse {
  customer: Customer;
  orders: Order[];
}

export async function fetchMyCustomerProfile(token: string): Promise<MeResponse> {
  const { data } = await apiClient.get("/customers/me", authHeader(token));
  return data;
}

export interface UpdateCustomerInput {
  name?: string;
  address?: string;
}

export async function updateMyCustomerProfile(
  token: string,
  input: UpdateCustomerInput
): Promise<Customer> {
  const { data } = await apiClient.put("/customers/me", input, authHeader(token));
  return data;
}

export async function fetchCustomers(token: string): Promise<Customer[]> {
  const { data } = await apiClient.get("/customers", authHeader(token));
  return data;
}

export interface CustomerDetail {
  customer: Customer;
  orders: Order[];
}

export async function fetchCustomer(token: string, id: string): Promise<CustomerDetail> {
  const { data } = await apiClient.get(`/customers/${id}`, authHeader(token));
  return data;
}
