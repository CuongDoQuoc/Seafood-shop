import { apiClient, authHeader } from "@/lib/api/client";
import type { RevenueGroupBy, RevenueRow, StatisticsSummary } from "@/lib/types";

export async function fetchStatisticsSummary(token: string): Promise<StatisticsSummary> {
  const { data } = await apiClient.get("/statistics/summary", authHeader(token));
  return data;
}

export interface RevenueQuery {
  groupBy: RevenueGroupBy;
  from?: string;
  to?: string;
}

export async function fetchRevenueStatistics(
  token: string,
  query: RevenueQuery
): Promise<RevenueRow[]> {
  const { data } = await apiClient.get("/statistics/revenue", {
    ...authHeader(token),
    params: query,
  });
  return data;
}
