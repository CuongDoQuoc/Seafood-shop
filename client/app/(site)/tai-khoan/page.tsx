"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import CustomerGuard from "@/components/guards/CustomerGuard";
import { fetchMyCustomerProfile, updateMyCustomerProfile } from "@/lib/api/customers";
import { apiErrorMessage } from "@/lib/api/client";
import { useCustomerAuthStore } from "@/store/customerAuthStore";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập họ tên").max(120),
  address: z.string().trim().max(255).optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

function AccountContent() {
  const token = useCustomerAuthStore((s) => s.token);
  const customer = useCustomerAuthStore((s) => s.customer);
  const updateCustomer = useCustomerAuthStore((s) => s.updateCustomer);
  const logout = useCustomerAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["customers", "me"],
    queryFn: () => fetchMyCustomerProfile(token as string),
    enabled: !!token,
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: customer?.name ?? "", address: customer?.address ?? "" },
  });

  useEffect(() => {
    if (data?.customer) {
      reset({ name: data.customer.name ?? "", address: data.customer.address ?? "" });
    }
  }, [data, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: ProfileForm) => updateMyCustomerProfile(token as string, values),
    onSuccess: (updated) => {
      updateCustomer(updated);
      queryClient.invalidateQueries({ queryKey: ["customers", "me"] });
      toast.success("Cập nhật thông tin thành công");
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Cập nhật thất bại")),
  });

  const loyaltyPoints = data?.customer.loyaltyPoints ?? customer?.loyaltyPoints ?? 0;
  const orders = data?.orders ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Tài khoản của tôi</h1>
        <button
          onClick={logout}
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Đăng xuất
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Profile form */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-slate-800">Thông tin cá nhân</h2>
          <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Số điện thoại</label>
              <input
                disabled
                value={customer?.phone ?? ""}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Họ và tên</label>
              <input
                {...register("name")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-coral-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Địa chỉ</label>
              <input
                {...register("address")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="mt-2 rounded-full bg-ocean-600 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700 disabled:opacity-50"
            >
              {updateMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </form>
        </div>

        {/* Loyalty points */}
        <div className="flex flex-col justify-center rounded-xl border border-ocean-200 bg-gradient-to-br from-ocean-50 to-white p-5 text-center">
          <p className="text-sm font-medium text-slate-500">Điểm tích lũy</p>
          <p className="mt-2 text-4xl font-extrabold text-ocean-700">{loyaltyPoints}</p>
          <p className="mt-1 text-xs text-slate-400">1 điểm = 1.000đ, dùng khi thanh toán</p>
        </div>
      </div>

      {/* Order history */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-bold text-slate-800">Lịch sử đơn hàng</h2>
        {isLoading ? (
          <p className="text-sm text-slate-400">Đang tải...</p>
        ) : orders.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            Bạn chưa có đơn hàng nào.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Ngày đặt</th>
                  <th className="px-4 py-3">Tổng tiền</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-medium text-slate-800">{order.code}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(order.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold text-coral-600">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const colors: Record<OrderStatus, string> = {
    pending: "bg-amber-50 text-amber-600",
    confirmed: "bg-ocean-50 text-ocean-700",
    delivering: "bg-indigo-50 text-indigo-600",
    completed: "bg-emerald-50 text-emerald-600",
    cancelled: "bg-slate-100 text-slate-500",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${colors[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export default function AccountPage() {
  return (
    <CustomerGuard>
      <AccountContent />
    </CustomerGuard>
  );
}
