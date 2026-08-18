"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Modal, Segmented, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ShareAltOutlined } from "@ant-design/icons";
import {
  confirmOrder,
  fetchOrders,
  fetchShareLinks,
  updateOrderStatus,
} from "@/lib/api/orders";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type Order, type OrderStatus, type ShareLinks } from "@/lib/types";

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "gold",
  confirmed: "blue",
  delivering: "purple",
  completed: "green",
  cancelled: "default",
};

const STATUS_OPTIONS: { label: string; value: OrderStatus | "all" }[] = [
  { label: "Tất cả", value: "all" },
  { label: ORDER_STATUS_LABELS.pending, value: "pending" },
  { label: ORDER_STATUS_LABELS.confirmed, value: "confirmed" },
  { label: ORDER_STATUS_LABELS.delivering, value: "delivering" },
  { label: ORDER_STATUS_LABELS.completed, value: "completed" },
  { label: ORDER_STATUS_LABELS.cancelled, value: "cancelled" },
];

export default function AdminOrdersPage() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [shareOrder, setShareOrder] = useState<Order | null>(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["orders", statusFilter],
    queryFn: () => fetchOrders(token as string, statusFilter === "all" ? {} : { status: statusFilter }),
    enabled: !!token,
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => confirmOrder(token as string, id),
    onSuccess: () => {
      message.success("Đã chốt đơn hàng");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Chốt đơn thất bại")),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      updateOrderStatus(token as string, id, status),
    onSuccess: () => {
      message.success("Đã cập nhật trạng thái");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Cập nhật thất bại")),
  });

  const shareQuery = useQuery({
    queryKey: ["orders", shareOrder?.id, "share-links"],
    queryFn: () => fetchShareLinks(token as string, shareOrder!.id),
    enabled: !!shareOrder,
  });

  const columns: ColumnsType<Order> = [
    {
      title: "Mã đơn",
      dataIndex: "code",
      render: (code, record) => (
        <Link href={`/admin/don-hang/${record.id}`} className="font-medium text-ocean-700">
          {code}
        </Link>
      ),
    },
    {
      title: "Khách hàng",
      dataIndex: "customer",
      render: (customer) =>
        customer && typeof customer === "object"
          ? (customer as { name?: string; phone?: string }).name ||
            (customer as { phone?: string }).phone ||
            "-"
          : "-",
    },
    {
      title: "Nhân viên phụ trách",
      dataIndex: "employee",
      render: (employee) =>
        employee && typeof employee === "object" ? (
          <span>
            {(employee as { name?: string }).name}{" "}
            <span className="text-xs text-slate-400">
              ({(employee as { employeeCode?: string }).employeeCode})
            </span>
          </span>
        ) : (
          <span className="text-slate-400">Chưa chốt</span>
        ),
    },
    {
      title: "Tổng tiền",
      dataIndex: "total",
      render: (total) => <span className="font-semibold text-coral-600">{formatCurrency(total)}</span>,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      render: (status: OrderStatus) => <Tag color={STATUS_COLORS[status]}>{ORDER_STATUS_LABELS[status]}</Tag>,
    },
    {
      title: "Ngày đặt",
      dataIndex: "createdAt",
      render: (v) => formatDateTime(v),
    },
    {
      title: "Hành động",
      render: (_, record) => (
        <div className="flex flex-wrap items-center gap-2">
          {record.status === "pending" && (
            <Button
              size="small"
              type="primary"
              loading={confirmMutation.isPending}
              onClick={() => confirmMutation.mutate(record.id)}
            >
              Chốt đơn
            </Button>
          )}
          {record.status !== "cancelled" && record.status !== "completed" && (
            <Select
              size="small"
              placeholder="Đổi trạng thái"
              style={{ width: 140 }}
              options={STATUS_OPTIONS.filter((o) => o.value !== "all")}
              onChange={(status) => statusMutation.mutate({ id: record.id, status: status as OrderStatus })}
            />
          )}
          <Button size="small" icon={<ShareAltOutlined />} onClick={() => setShareOrder(record)}>
            Gửi MXH
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800">Đơn hàng</h1>
        <Segmented
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as OrderStatus | "all")}
          options={STATUS_OPTIONS}
        />
      </div>

      <Table
        rowKey="id"
        loading={isLoading}
        columns={columns}
        dataSource={orders ?? []}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 900 }}
      />

      <Modal
        title={`Chia sẻ đơn hàng ${shareOrder?.code ?? ""}`}
        open={!!shareOrder}
        onCancel={() => setShareOrder(null)}
        footer={null}
      >
        {shareQuery.isLoading ? (
          <p>Đang tải liên kết chia sẻ...</p>
        ) : shareQuery.data ? (
          <ShareLinksView links={shareQuery.data} />
        ) : (
          <p className="text-slate-400">Không thể tải liên kết chia sẻ.</p>
        )}
      </Modal>
    </div>
  );
}

function ShareLinksView({ links }: { links: ShareLinks }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        {links.text}
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={links.zalo}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600"
        >
          Gửi qua Zalo
        </a>
        <a
          href={links.messenger}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
        >
          Gửi qua Messenger
        </a>
        <a
          href={links.viber}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-purple-500 px-4 py-2 text-sm font-medium text-white hover:bg-purple-600"
        >
          Gửi qua Viber
        </a>
      </div>
    </div>
  );
}
