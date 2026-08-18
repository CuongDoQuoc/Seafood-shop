"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, Col, Row, Statistic } from "antd";
import {
  ShoppingCartOutlined,
  DollarCircleOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CarOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchRevenueStatistics } from "@/lib/api/statistics";
import { fetchStatisticsSummary } from "@/lib/api/statistics";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency } from "@/lib/utils";
import type { RevenueByDay } from "@/lib/types";

export default function AdminDashboardPage() {
  const token = useStaffAuthStore((s) => s.token);

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ["statistics", "summary"],
    queryFn: () => fetchStatisticsSummary(token as string),
    enabled: !!token,
    refetchInterval: 30_000,
  });

  const from = new Date();
  from.setDate(from.getDate() - 29);

  const { data: revenue, isLoading: loadingRevenue } = useQuery({
    queryKey: ["statistics", "revenue", "day"],
    queryFn: () =>
      fetchRevenueStatistics(token as string, {
        groupBy: "day",
        from: from.toISOString().slice(0, 10),
        to: new Date().toISOString().slice(0, 10),
      }),
    enabled: !!token,
  });

  const revenueDay = (revenue as RevenueByDay[] | undefined) ?? [];

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-slate-800">Tổng quan</h1>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Doanh thu hôm nay"
              value={summary?.todayRevenue ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
              valueStyle={{ color: "#de311a" }}
              prefix={<DollarCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Tổng doanh thu"
              value={summary?.totalRevenue ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
              valueStyle={{ color: "#146174" }}
              prefix={<DollarCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Đơn hàng hôm nay"
              value={summary?.todayOrderCount ?? 0}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Sắp hết hàng"
              value={summary?.lowStockCount ?? 0}
              valueStyle={{ color: "#f59e0b" }}
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Chờ xử lý"
              value={summary?.pendingOrders ?? 0}
              valueStyle={{ color: "#f59e0b" }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Đã chốt đơn"
              value={summary?.confirmedOrders ?? 0}
              valueStyle={{ color: "#146174" }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic
              title="Đang giao"
              value={summary?.deliveringOrders ?? 0}
              prefix={<CarOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={6}>
          <Card loading={loadingSummary}>
            <Statistic title="Tổng khách hàng" value={summary?.totalCustomers ?? 0} />
          </Card>
        </Col>
      </Row>

      <Card title="Doanh thu 30 ngày gần nhất" className="mt-6" loading={loadingRevenue}>
        <div style={{ width: "100%", height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={revenueDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: unknown) => formatCurrency(Number(v))} />
              <Line type="monotone" dataKey="revenue" stroke="#146174" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
