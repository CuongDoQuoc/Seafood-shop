"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spin } from "antd";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { useHydrated } from "@/hooks/useHydrated";

export default function AdminGuard({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  /** When true, only role "admin" may view (staff gets redirected away). */
  requireAdmin?: boolean;
}) {
  const hydrated = useHydrated(useStaffAuthStore.persist);
  const token = useStaffAuthStore((s) => s.token);
  const employee = useStaffAuthStore((s) => s.employee);
  const router = useRouter();

  const roleOk = !requireAdmin || employee?.role === "admin";

  useEffect(() => {
    if (!hydrated) return;
    if (!token) {
      router.replace("/admin/dang-nhap");
      return;
    }
    if (!roleOk) {
      router.replace("/admin");
    }
  }, [hydrated, token, roleOk, router]);

  if (!hydrated || !token || !roleOk) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3">
        <Spin size="large" />
        <span className="text-slate-500">Đang kiểm tra đăng nhập...</span>
      </div>
    );
  }

  return <>{children}</>;
}
