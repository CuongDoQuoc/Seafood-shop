import { apiClient, authHeader } from "@/lib/api/client";
import type { AppNotification } from "@/lib/types";

export async function fetchNotifications(
  token: string,
  unreadOnly = false
): Promise<AppNotification[]> {
  const { data } = await apiClient.get("/notifications", {
    ...authHeader(token),
    params: unreadOnly ? { unreadOnly: true } : undefined,
  });
  return data;
}

export async function markNotificationRead(token: string, id: string): Promise<void> {
  await apiClient.patch(`/notifications/${id}/read`, {}, authHeader(token));
}

export async function markAllNotificationsRead(token: string): Promise<void> {
  await apiClient.post("/notifications/mark-all-read", {}, authHeader(token));
}
