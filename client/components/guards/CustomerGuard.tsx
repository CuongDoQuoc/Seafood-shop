"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useCustomerAuthStore } from "@/store/customerAuthStore";
import { useHydrated } from "@/hooks/useHydrated";

export default function CustomerGuard({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated(useCustomerAuthStore.persist);
  const token = useCustomerAuthStore((s) => s.token);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (hydrated && !token) {
      router.replace(`/dang-nhap?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, token, router, pathname]);

  if (!hydrated || !token) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-slate-500">
        Đang kiểm tra đăng nhập...
      </div>
    );
  }

  return <>{children}</>;
}
