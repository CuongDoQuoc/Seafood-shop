"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { requestOtp, verifyOtp } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { useCustomerAuthStore } from "@/store/customerAuthStore";
import { SHOP_NAME } from "@/lib/utils";

const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$/, "Số điện thoại không hợp lệ (VD: 0909123456)"),
});

const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{4,6}$/, "Mã OTP không hợp lệ"),
});

type PhoneForm = z.infer<typeof phoneSchema>;
type CodeForm = z.infer<typeof codeSchema>;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo") || "/";
  const setAuth = useCustomerAuthStore((s) => s.setAuth);

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);

  const phoneForm = useForm<PhoneForm>({ resolver: zodResolver(phoneSchema) });
  const codeForm = useForm<CodeForm>({ resolver: zodResolver(codeSchema) });

  const requestOtpMutation = useMutation({
    mutationFn: (values: PhoneForm) => requestOtp(values.phone),
    onSuccess: (data, values) => {
      setPhone(values.phone);
      setDevCode(data.devCode ?? null);
      setStep("code");
      toast.success(data.message || "Đã gửi mã OTP");
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Không thể gửi mã OTP")),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (values: CodeForm) => verifyOtp(phone, values.code),
    onSuccess: (data) => {
      setAuth(data.token, data.customer);
      toast.success("Đăng nhập thành công");
      router.replace(returnTo);
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Mã OTP không đúng")),
  });

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-center text-xl font-bold text-ocean-800">{SHOP_NAME}</h1>
        <p className="mt-1 text-center text-sm text-slate-500">Đăng nhập bằng số điện thoại</p>

        {step === "phone" ? (
          <form
            className="mt-6 flex flex-col gap-4"
            onSubmit={phoneForm.handleSubmit((v) => requestOtpMutation.mutate(v))}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Số điện thoại</label>
              <input
                {...phoneForm.register("phone")}
                placeholder="0909123456"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-ocean-500 focus:outline-none"
              />
              {phoneForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-coral-600">
                  {phoneForm.formState.errors.phone.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={requestOtpMutation.isPending}
              className="rounded-full bg-ocean-600 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700 disabled:opacity-50"
            >
              {requestOtpMutation.isPending ? "Đang gửi..." : "Gửi mã OTP"}
            </button>
          </form>
        ) : (
          <form
            className="mt-6 flex flex-col gap-4"
            onSubmit={codeForm.handleSubmit((v) => verifyOtpMutation.mutate(v))}
          >
            <p className="text-sm text-slate-500">
              Nhập mã OTP đã gửi đến <span className="font-medium text-slate-700">{phone}</span>
            </p>
            {devCode && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                (Chế độ thử nghiệm) Mã OTP: <span className="font-bold">{devCode}</span>
              </p>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Mã OTP</label>
              <input
                {...codeForm.register("code")}
                placeholder="123456"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-lg tracking-widest focus:border-ocean-500 focus:outline-none"
              />
              {codeForm.formState.errors.code && (
                <p className="mt-1 text-xs text-coral-600">{codeForm.formState.errors.code.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={verifyOtpMutation.isPending}
              className="rounded-full bg-ocean-600 py-2.5 text-sm font-semibold text-white hover:bg-ocean-700 disabled:opacity-50"
            >
              {verifyOtpMutation.isPending ? "Đang xác thực..." : "Xác nhận đăng nhập"}
            </button>
            <button
              type="button"
              onClick={() => setStep("phone")}
              className="text-center text-xs text-slate-400 hover:text-ocean-600"
            >
              Đổi số điện thoại khác
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-400">Đang tải...</div>}>
      <LoginContent />
    </Suspense>
  );
}
