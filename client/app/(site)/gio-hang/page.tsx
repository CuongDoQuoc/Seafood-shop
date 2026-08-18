"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { TrashIcon, MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useCartStore } from "@/store/cartStore";
import { useCustomerAuthStore } from "@/store/customerAuthStore";
import { validateDiscountCode } from "@/lib/api/discountCodes";
import { createOrder } from "@/lib/api/orders";
import { apiErrorMessage } from "@/lib/api/client";
import { formatCurrency } from "@/lib/utils";
import type { Order } from "@/lib/types";

const checkoutSchema = z.object({
  discountCode: z.string().trim().optional(),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự").optional(),
  pointsToUse: z
    .string()
    .optional()
    .refine((v) => !v || /^\d+$/.test(v), "Số điểm không hợp lệ"),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

export default function CartPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clear = useCartStore((s) => s.clear);
  const token = useCustomerAuthStore((s) => s.token);
  const customer = useCustomerAuthStore((s) => s.customer);

  const [discount, setDiscount] = useState<{ discountCodeId: string; code: string; discountAmount: number } | null>(
    null
  );
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    formState: { errors },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { discountCode: "", note: "", pointsToUse: "" },
  });

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const applyDiscountMutation = useMutation({
    mutationFn: (code: string) => validateDiscountCode(code, subtotal),
    onSuccess: (data) => {
      setDiscount(data);
      toast.success(`Áp dụng mã "${data.code}" thành công`);
    },
    onError: (err) => {
      setDiscount(null);
      toast.error(apiErrorMessage(err, "Mã giảm giá không hợp lệ"));
    },
  });

  const placeOrderMutation = useMutation({
    mutationFn: (input: { discountCode?: string; pointsToUse?: number; note?: string }) =>
      createOrder(token as string, {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        ...input,
      }),
    onSuccess: (order) => {
      setPlacedOrder(order);
      clear();
      toast.success(`Đặt hàng thành công! Mã đơn: ${order.code}`);
    },
    onError: (err) => {
      toast.error(apiErrorMessage(err, "Đặt hàng thất bại, vui lòng thử lại"));
    },
  });

  const maxPoints = customer?.loyaltyPoints ?? 0;
  const pointsToUseWatch = watch("pointsToUse");
  const pointsPreviewValue = parseInt(pointsToUseWatch || "0", 10) || 0;
  const estimatedTotal = Math.max(
    0,
    subtotal - (discount?.discountAmount ?? 0) - pointsPreviewValue * 1000
  );

  function onSubmit(values: CheckoutForm) {
    if (!token) {
      router.push("/dang-nhap?returnTo=/gio-hang");
      return;
    }
    if (items.length === 0) {
      toast.error("Giỏ hàng đang trống");
      return;
    }
    const pointsToUse = values.pointsToUse ? parseInt(values.pointsToUse, 10) : undefined;
    placeOrderMutation.mutate({
      discountCode: discount?.code || values.discountCode || undefined,
      pointsToUse: pointsToUse || undefined,
      note: values.note || undefined,
    });
  }

  function handleApplyDiscount() {
    const code = getValues("discountCode")?.trim();
    if (!code) {
      toast.error("Vui lòng nhập mã giảm giá");
      return;
    }
    applyDiscountMutation.mutate(code);
  }

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8">
          <h1 className="text-2xl font-bold text-emerald-700">Đặt hàng thành công!</h1>
          <p className="mt-2 text-slate-600">
            Mã đơn hàng của bạn: <span className="font-bold text-slate-800">{placedOrder.code}</span>
          </p>
          <p className="mt-1 text-slate-600">
            Tổng thanh toán:{" "}
            <span className="font-bold text-coral-600">{formatCurrency(placedOrder.total)}</span>
          </p>
          <p className="mt-4 text-sm text-slate-500">
            Chúng tôi sẽ liên hệ với bạn sớm nhất để xác nhận đơn hàng.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/"
              className="rounded-full bg-ocean-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700"
            >
              Tiếp tục mua sắm
            </Link>
            <Link
              href="/tai-khoan"
              className="rounded-full border border-ocean-200 px-6 py-2.5 text-sm font-semibold text-ocean-700 hover:bg-ocean-50"
            >
              Xem đơn hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">Giỏ hàng của bạn</h1>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          Giỏ hàng đang trống.{" "}
          <Link href="/" className="text-ocean-600 underline">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* Items table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Đơn giá</th>
                  <th className="px-4 py-3">Số lượng</th>
                  <th className="px-4 py-3">Thành tiền</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.productId}>
                    <td className="flex items-center gap-3 px-4 py-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
                      </div>
                      <div>
                        <Link
                          href={`/san-pham/${item.productId}`}
                          className="line-clamp-2 font-medium text-slate-800 hover:text-ocean-600"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-slate-400">{item.unit}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-coral-600">{formatCurrency(item.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center rounded-full border border-slate-300 w-fit">
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center text-slate-600 disabled:opacity-40"
                          onClick={() => setQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center text-slate-600 disabled:opacity-40"
                          onClick={() => setQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= (item.stock || 99)}
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {formatCurrency(item.price * item.quantity)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="text-slate-400 hover:text-coral-600"
                        aria-label="Xóa sản phẩm"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-slate-800">Thanh toán</h2>

            <div className="mb-4">
              <label className="mb-1 block text-xs font-medium text-slate-600">Mã giảm giá</label>
              <div className="flex gap-2">
                <input
                  {...register("discountCode")}
                  placeholder="Nhập mã giảm giá"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyDiscount}
                  disabled={applyDiscountMutation.isPending}
                  className="rounded-lg bg-ocean-100 px-3 py-2 text-sm font-medium text-ocean-700 hover:bg-ocean-200 disabled:opacity-50"
                >
                  Áp dụng
                </button>
              </div>
              {discount && (
                <p className="mt-1 text-xs text-emerald-600">
                  Đã áp dụng mã {discount.code}: -{formatCurrency(discount.discountAmount)}
                </p>
              )}
            </div>

            {token && customer && (
              <div className="mb-4">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Điểm tích lũy dùng (bạn có {maxPoints} điểm, 1 điểm = 1.000đ)
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxPoints}
                  {...register("pointsToUse")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
                />
                {errors.pointsToUse && (
                  <p className="mt-1 text-xs text-coral-600">{errors.pointsToUse.message}</p>
                )}
              </div>
            )}

            <div className="mb-4">
              <label className="mb-1 block text-xs font-medium text-slate-600">Ghi chú</label>
              <textarea
                {...register("note")}
                rows={2}
                placeholder="Ghi chú cho đơn hàng (không bắt buộc)"
                className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ocean-500 focus:outline-none"
              />
              {errors.note && <p className="mt-1 text-xs text-coral-600">{errors.note.message}</p>}
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discount && (
                <div className="flex justify-between text-emerald-600">
                  <span>Giảm giá</span>
                  <span>-{formatCurrency(discount.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-bold text-slate-800">
                <span>Ước tính</span>
                <span className="text-coral-600">{formatCurrency(estimatedTotal)}</span>
              </div>
              <p className="text-[11px] italic text-slate-400">
                Số tiền cuối cùng sẽ do hệ thống tính toán và hiển thị sau khi đặt hàng thành công.
              </p>
            </div>

            <button
              type="submit"
              disabled={placeOrderMutation.isPending}
              className="mt-4 w-full rounded-full bg-coral-500 py-3 text-sm font-bold text-white transition hover:bg-coral-600 disabled:opacity-50"
            >
              {placeOrderMutation.isPending ? "Đang xử lý..." : "Đặt hàng"}
            </button>
            {!token && (
              <p className="mt-2 text-center text-xs text-slate-400">
                Bạn cần đăng nhập bằng số điện thoại để đặt hàng.
              </p>
            )}
          </aside>
        </form>
      )}
    </div>
  );
}
