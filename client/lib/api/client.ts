import axios, { AxiosError } from "axios";
import { API_URL } from "@/lib/env";
import type { ApiErrorBody } from "@/lib/types";

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

/** Build an Authorization header config for a given bearer token (if any). */
export function authHeader(token?: string | null) {
  return token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
}

/** Extract a human readable (Vietnamese) message from an API error. */
export function apiErrorMessage(err: unknown, fallback = "Đã có lỗi xảy ra") {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<ApiErrorBody>;
    return axiosErr.response?.data?.error ?? axiosErr.message ?? fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
