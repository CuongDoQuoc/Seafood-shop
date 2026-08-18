"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Descriptions, Modal, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ArrowLeftOutlined, ShareAltOutlined } from "@ant-design/icons";
import { confirmOrder, fetchOrder, fetchShareLinks, updateOrderStatus } from "@/lib/api/orders";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderItem, type OrderStatus } from "@/lib/types";

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "gold",
  confirmed: "blue",
  delivering: "purple",
  completed: "green",
  cancelled: "default",
};

const NEXT_STATUS_OPTIONS: { label: string; value: OrderStatus }[] = [
  { label: ORDER_STATUS_LABELS.delivering, value: "delivering" },
  { label: ORDER_STATUS_LABELS.completed, value: "completed" },
  { label: ORDER_STATUS_LABELS.cancelled, value: "cancelled" },
];

export default function AdminOrderDetailPage() {
  const { message } = App.useApp();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [shareOpen, setShareOpen] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ["orders", id],
    queryFn: () => fetchOrder(token as string, id),
    enabled: !!token && !!id,
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmOrder(token as string, id),
    onSuccess: () => {
      message.success("Đã chốt đơn hàng");
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Chốt đơn thất bại")),
  });

  const statusMutation = useMutation({
    mutationFn: (status: OrderStatus) => updateOrderStatus(token as string, id, status),
    onSuccess: () => {
      message.success("Đã cập nhật trạng thái");
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Cập nhật thất bại")),
  });

  const shareQuery = useQuery({
    queryKey: ["orders", id, "share-links"],
    queryFn: () => fetchShareLinks(token as string, id),
    enabled: shareOpen && !!token && !!id,
  });

  const itemColumns: ColumnsType<OrderItem> = [
    { title: "Sản phẩm", dataIndex: "productName", render: (v, r) => v || r.name || r.productId },
    { title: "Đơn vị", dataIndex: "unit" },
    { title: "Số lượng", dataIndex: "quantity" },
    {
      title: "Đơn giá",
      dataIndex: "price",
      render: (v) => (v != null ? formatCurrency(v) : "-"),
    },
    {
      title: "Thành tiền",
      render: (_, r) => (r.price != null ? formatCurrency(r.price * r.quantity) : "-"),
    },
  ];

  if (isLoading || !order) {
    return <p className="text-slate-400">Đang tải đơn hàng...</p>;
  }

  const customer = order.customer as { name?: string; phone?: string } | null | undefined;
  const employee = order.employee as
    | { employeeCode?: string; name?: string; phone?: string }
    | null
    | undefined;

  return (
    <div>
      <Link href="/admin/don-hang" className="mb-4 inline-flex items-center gap-1 text-sm text-ocean-700">
        <ArrowLeftOutlined /> Danh sách đơn hàng
      </Link>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800">
          Đơn hàng {order.code}{" "}
          <Tag color={STATUS_COLORS[order.status]} className="ml-2">
            {ORDER_STATUS_LABELS[order.status]}
          </Tag>
        </h1>
        <div className="flex gap-2">
          {order.status === "pending" && (
            <Button type="primary" loading={confirmMutation.isPending} onClick={() => confirmMutation.mutate()}>
              Chốt đơn
            </Button>
          )}
          {order.status !== "cancelled" && order.status !== "completed" && (
            <Select
              placeholder="Đổi trạng thái"
              style={{ width: 160 }}
              options={NEXT_STATUS_OPTIONS}
              onChange={(status) => statusMutation.mutate(status as OrderStatus)}
            />
          )}
          <Button icon={<ShareAltOutlined />} onClick={() => setShareOpen(true)}>
            Gửi MXH
          </Button>
        </div>
      </div>

      <Card className="mb-4">
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
          <Descriptions.Item label="Khách hàng">
            {customer?.name || "-"} ({customer?.phone || "-"})
          </Descriptions.Item>
          <Descriptions.Item label="Nhân viên phụ trách">
            {employee ? `${employee.name} (${employee.employeeCode}) - ${employee.phone}` : "Chưa chốt đơn"}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày đặt">{formatDateTime(order.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Ghi chú">{order.note || "-"}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Sản phẩm" className="mb-4">
        <Table
          rowKey={(r) => r.productId}
          columns={itemColumns}
          dataSource={order.items}
          pagination={false}
        />
      </Card>

      <Card>
        <div className="ml-auto flex max-w-xs flex-col gap-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Tạm tính</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-emerald-600">
            <span>Giảm giá</span>
            <span>-{formatCurrency(order.discountAmount)}</span>
          </div>
          {order.pointsUsed > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Điểm tích lũy dùng ({order.pointsUsed})</span>
              <span>-{formatCurrency(order.pointsUsed * 1000)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-100 pt-1.5 text-base font-bold">
            <span>Tổng thanh toán</span>
            <span className="text-coral-600">{formatCurrency(order.total)}</span>
          </div>
        </div>
      </Card>

      <Modal title="Chia sẻ đơn hàng" open={shareOpen} onCancel={() => setShareOpen(false)} footer={null}>
        {shareQuery.isLoading ? (
          <p>Đang tải liên kết chia sẻ...</p>
        ) : shareQuery.data ? (
          <div className="flex flex-col gap-3">
            <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              {shareQuery.data.text}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={shareQuery.data.zalo}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600"
              >
                Gửi qua Zalo
              </a>
              <a
                href={shareQuery.data.messenger}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
              >
                Gửi qua Messenger
              </a>
              <a
                href={shareQuery.data.viber}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-purple-500 px-4 py-2 text-sm font-medium text-white hover:bg-purple-600"
              >
                Gửi qua Viber
              </a>
            </div>
          </div>
        ) : (
          <p className="text-slate-400">Không thể tải liên kết chia sẻ.</p>
        )}
      </Modal>
    </div>
  );
}
