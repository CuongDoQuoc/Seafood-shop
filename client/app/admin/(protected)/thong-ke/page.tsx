"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, DatePicker, Segmented, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import dayjs, { Dayjs } from "dayjs";
import AdminGuard from "@/components/guards/AdminGuard";
import { fetchRevenueStatistics } from "@/lib/api/statistics";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency } from "@/lib/utils";
import type { RevenueByCustomer, RevenueGroupBy, RevenueRow } from "@/lib/types";

const { RangePicker } = DatePicker;

const GROUP_OPTIONS: { label: string; value: RevenueGroupBy }[] = [
  { label: "Theo ngày", value: "day" },
  { label: "Theo nhân viên", value: "employee" },
  { label: "Theo sản phẩm", value: "product" },
  { label: "Theo danh mục", value: "category" },
  { label: "Theo khách hàng", value: "customer" },
];

function getColumns(groupBy: RevenueGroupBy): ColumnsType<RevenueRow> {
  switch (groupBy) {
    case "day":
      return [
        { title: "Ngày", dataIndex: "date" },
        { title: "Số đơn", dataIndex: "orderCount" },
        {
          title: "Doanh thu",
          dataIndex: "revenue",
          render: (v: number) => formatCurrency(v),
        },
      ] as unknown as ColumnsType<RevenueRow>;
    case "employee":
      return [
        { title: "Mã NV", dataIndex: "employeeCode" },
        { title: "Nhân viên", dataIndex: "employeeName" },
        { title: "Số đơn", dataIndex: "orderCount" },
        { title: "Doanh thu", dataIndex: "revenue", render: (v: number) => formatCurrency(v) },
      ] as unknown as ColumnsType<RevenueRow>;
    case "product":
      return [
        { title: "Sản phẩm", dataIndex: "productName" },
        { title: "Số lượng bán", dataIndex: "quantity" },
        { title: "Doanh thu", dataIndex: "revenue", render: (v: number) => formatCurrency(v) },
      ] as unknown as ColumnsType<RevenueRow>;
    case "category":
      return [
        { title: "Danh mục", dataIndex: "categoryName" },
        { title: "Số lượng bán", dataIndex: "quantity" },
        { title: "Doanh thu", dataIndex: "revenue", render: (v: number) => formatCurrency(v) },
      ] as unknown as ColumnsType<RevenueRow>;
    case "customer":
      return [
        {
          title: "Khách hàng",
          dataIndex: "name",
          render: (v: string, r: RevenueByCustomer) => v || r.phone,
        },
        { title: "Số điện thoại", dataIndex: "phone" },
        { title: "Số đơn", dataIndex: "orderCount" },
        { title: "Doanh thu", dataIndex: "revenue", render: (v: number) => formatCurrency(v) },
      ] as unknown as ColumnsType<RevenueRow>;
    default:
      return [];
  }
}

function getChartKey(groupBy: RevenueGroupBy): string {
  switch (groupBy) {
    case "day":
      return "date";
    case "employee":
      return "employeeName";
    case "product":
      return "productName";
    case "category":
      return "categoryName";
    case "customer":
      return "name";
    default:
      return "date";
  }
}

function StatisticsContent() {
  const token = useStaffAuthStore((s) => s.token);
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>("day");
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().subtract(29, "day"), dayjs()]);

  const { data, isLoading } = useQuery({
    queryKey: ["statistics", "revenue", groupBy, range[0].format("YYYY-MM-DD"), range[1].format("YYYY-MM-DD")],
    queryFn: () =>
      fetchRevenueStatistics(token as string, {
        groupBy,
        from: range[0].format("YYYY-MM-DD"),
        to: range[1].format("YYYY-MM-DD"),
      }),
    enabled: !!token,
  });

  const columns = useMemo(() => getColumns(groupBy), [groupBy]);
  const chartKey = getChartKey(groupBy);
  const rows = data ?? [];

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-800">Thống kê</h1>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={groupBy} onChange={(v) => setGroupBy(v as RevenueGroupBy)} options={GROUP_OPTIONS} />
        <RangePicker
          value={range}
          format="DD/MM/YYYY"
          onChange={(values) => {
            if (values && values[0] && values[1]) setRange([values[0], values[1]]);
          }}
        />
      </div>

      <Card className="mb-4" loading={isLoading}>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={rows as unknown as Record<string, unknown>[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey={chartKey} tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: unknown) => formatCurrency(Number(v))} />
              <Bar dataKey="revenue" fill="#146174" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Table
        rowKey={(_, idx) => String(idx)}
        loading={isLoading}
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
}

export default function AdminStatisticsPage() {
  return (
    <AdminGuard requireAdmin>
      <StatisticsContent />
    </AdminGuard>
  );
}
