"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Layout, Menu, Badge, Dropdown, Avatar, Grid } from "antd";
import {
  DashboardOutlined,
  ShoppingOutlined,
  AppstoreOutlined,
  TeamOutlined,
  TagOutlined,
  BarChartOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HomeOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { fetchNotifications } from "@/lib/api/notifications";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { useAdminSocket } from "@/hooks/useAdminSocket";
import { SHOP_NAME } from "@/lib/utils";

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const screens = useBreakpoint();
  const [collapsed, setCollapsed] = useState(false);
  const token = useStaffAuthStore((s) => s.token);
  const employee = useStaffAuthStore((s) => s.employee);
  const logout = useStaffAuthStore((s) => s.logout);
  const isAdmin = employee?.role === "admin";

  // Live realtime notifications (order:new / stock:low) - no-op if backend offline.
  useAdminSocket();

  // Baseline polling fallback every 30s.
  const { data: unread } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => fetchNotifications(token as string, true),
    enabled: !!token,
    refetchInterval: 30_000,
  });

  const menuItems = useMemo(() => {
    const items = [
      { key: "/admin", icon: <DashboardOutlined />, label: <Link href="/admin">Tổng quan</Link> },
      {
        key: "/admin/don-hang",
        icon: <ShoppingOutlined />,
        label: <Link href="/admin/don-hang">Đơn hàng</Link>,
      },
      {
        key: "/admin/san-pham",
        icon: <AppstoreOutlined />,
        label: <Link href="/admin/san-pham">Mặt hàng</Link>,
      },
      {
        key: "/admin/danh-muc",
        icon: <AppstoreOutlined />,
        label: <Link href="/admin/danh-muc">Danh mục</Link>,
      },
      ...(isAdmin
        ? [
            {
              key: "/admin/nhan-vien",
              icon: <TeamOutlined />,
              label: <Link href="/admin/nhan-vien">Nhân viên</Link>,
            },
          ]
        : []),
      {
        key: "/admin/ma-giam-gia",
        icon: <TagOutlined />,
        label: <Link href="/admin/ma-giam-gia">Mã giảm giá</Link>,
      },
      ...(isAdmin
        ? [
            {
              key: "/admin/thong-ke",
              icon: <BarChartOutlined />,
              label: <Link href="/admin/thong-ke">Thống kê</Link>,
            },
          ]
        : []),
      {
        key: "/admin/canh-bao",
        icon: <BellOutlined />,
        label: <Link href="/admin/canh-bao">Cảnh báo tồn kho</Link>,
      },
    ];
    return items;
  }, [isAdmin]);

  const selectedKey =
    menuItems
      .map((i) => i.key)
      .filter((key) => pathname === key || pathname.startsWith(key + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? "/admin";

  function handleLogout() {
    logout();
    router.replace("/admin/dang-nhap");
  }

  const userMenuItems = [
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Đăng xuất",
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        collapsedWidth={screens.lg ? 64 : 0}
        trigger={null}
        theme="dark"
        style={{ background: "#146174" }}
      >
        <div className="flex h-16 items-center justify-center px-3 text-center font-bold text-white">
          {collapsed ? "🐟" : SHOP_NAME}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          style={{ background: "#146174" }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: "#fff",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-lg text-slate-600 hover:bg-slate-100"
              aria-label="Thu gọn menu"
            >
              {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </button>
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-ocean-200 hover:bg-ocean-50 hover:text-ocean-700"
            >
              <HomeOutlined />
              <span className="hidden sm:inline">Về trang chủ</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin/canh-bao">
              <Badge count={unread?.length ?? 0} size="small" offset={[-2, 2]}>
                <BellOutlined style={{ fontSize: 18, color: "#475569" }} />
              </Badge>
            </Link>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div className="flex cursor-pointer items-center gap-2">
                <Avatar size="small" icon={<UserOutlined />} style={{ background: "#146174" }} />
                <div className="hidden text-right sm:block">
                  <div className="text-sm font-medium text-slate-800">{employee?.name}</div>
                  <div className="text-xs text-slate-400">
                    {employee?.employeeCode} ·{" "}
                    {employee?.role === "admin" ? "Quản trị viên" : "Nhân viên"}
                  </div>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 16 }}>
          <div className="rounded-xl bg-white p-4 shadow-sm sm:p-6">{children}</div>
        </Content>
      </Layout>
    </Layout>
  );
}
