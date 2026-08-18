"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Empty, List, Tag } from "antd";
import { CheckOutlined, WarningOutlined, ShoppingOutlined } from "@ant-design/icons";
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/api/notifications";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatDateTime } from "@/lib/utils";

export default function AdminAlertsPage() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications", "all"],
    queryFn: () => fetchNotifications(token as string, false),
    enabled: !!token,
    refetchInterval: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationRead(token as string, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Không thể cập nhật")),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => markAllNotificationsRead(token as string),
    onSuccess: () => {
      message.success("Đã đánh dấu tất cả là đã đọc");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Không thể cập nhật")),
  });

  const items = notifications ?? [];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Cảnh báo tồn kho</h1>
        <Button
          icon={<CheckOutlined />}
          onClick={() => markAllReadMutation.mutate()}
          loading={markAllReadMutation.isPending}
          disabled={items.every((n) => n.read)}
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </div>

      <List
        loading={isLoading}
        dataSource={items}
        locale={{ emptyText: <Empty description="Không có cảnh báo nào" /> }}
        renderItem={(item) => (
          <List.Item
            className={item.read ? "opacity-60" : ""}
            actions={
              item.read
                ? []
                : [
                    <Button
                      key="read"
                      size="small"
                      onClick={() => markReadMutation.mutate(item.id)}
                      loading={markReadMutation.isPending}
                    >
                      Đánh dấu đã đọc
                    </Button>,
                  ]
            }
          >
            <List.Item.Meta
              avatar={
                item.type === "stock:low" ? (
                  <WarningOutlined style={{ color: "#f59e0b", fontSize: 20 }} />
                ) : (
                  <ShoppingOutlined style={{ color: "#146174", fontSize: 20 }} />
                )
              }
              title={
                <div className="flex items-center gap-2">
                  <span>{item.message}</span>
                  {!item.read && <Tag color="processing">Mới</Tag>}
                </div>
              }
              description={formatDateTime(item.createdAt)}
            />
          </List.Item>
        )}
      />
    </div>
  );
}
