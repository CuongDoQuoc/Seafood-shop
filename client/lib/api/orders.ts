import { apiClient, authHeader } from "@/lib/api/client";
import type { Order, OrderStatus, ShareLinks } from "@/lib/types";

export interface CreateOrderInput {
  items: { productId: string; quantity: number }[];
  discountCode?: string;
  pointsToUse?: number;
  note?: string;
}

export async function createOrder(token: string, input: CreateOrderInput): Promise<Order> {
  const { data } = await apiClient.post("/orders", input, authHeader(token));
  return data;
}

export interface OrderQuery {
  status?: OrderStatus;
  employeeId?: string;
  from?: string;
  to?: string;
}

export async function fetchOrders(token: string, query: OrderQuery = {}): Promise<Order[]> {
  const { data } = await apiClient.get("/orders", { ...authHeader(token), params: query });
  return data;
}

export async function fetchOrder(token: string, id: string): Promise<Order> {
  const { data } = await apiClient.get(`/orders/${id}`, authHeader(token));
  return data;
}

export async function confirmOrder(token: string, id: string): Promise<Order> {
  const { data } = await apiClient.post(`/orders/${id}/confirm`, {}, authHeader(token));
  return data;
}

export async function updateOrderStatus(
  token: string,
  id: string,
  status: OrderStatus
): Promise<Order> {
  const { data } = await apiClient.post(`/orders/${id}/status`, { status }, authHeader(token));
  return data;
}

export async function fetchShareLinks(token: string, id: string): Promise<ShareLinks> {
  const { data } = await apiClient.get(`/orders/${id}/share-links`, authHeader(token));
  return data;
}
