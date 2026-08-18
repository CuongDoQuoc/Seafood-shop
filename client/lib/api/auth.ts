import { apiClient, authHeader } from "@/lib/api/client";
import type { CustomerAuthResponse, OtpRequestResponse, StaffAuthResponse } from "@/lib/types";

export async function requestOtp(phone: string): Promise<OtpRequestResponse> {
  const { data } = await apiClient.post("/auth/otp/request", { phone });
  return data;
}

export async function verifyOtp(phone: string, code: string): Promise<CustomerAuthResponse> {
  const { data } = await apiClient.post("/auth/otp/verify", { phone, code });
  return data;
}

export async function staffLogin(username: string, password: string): Promise<StaffAuthResponse> {
  const { data } = await apiClient.post("/auth/staff/login", { username, password });
  return data;
}

export async function fetchMe(token: string) {
  const { data } = await apiClient.get("/auth/me", authHeader(token));
  return data;
}
