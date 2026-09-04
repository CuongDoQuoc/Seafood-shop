"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { App, Button, Card, Form, Input, Typography } from "antd";
import { staffLogin } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { useHydrated } from "@/hooks/useHydrated";
import { SHOP_NAME } from "@/lib/utils";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const hydrated = useHydrated(useStaffAuthStore.persist);
  const setAuth = useStaffAuthStore((s) => s.setAuth);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  useEffect(() => {
    if (hydrated && token) router.replace("/admin");
  }, [hydrated, token, router]);

  const loginMutation = useMutation({
    mutationFn: (values: LoginForm) => staffLogin(values.username, values.password),
    onSuccess: (data) => {
      setAuth(data.token, data.employee);
      message.success("Đăng nhập thành công");
      router.replace("/admin");
    },
    onError: (err) => message.error(apiErrorMessage(err, "Đăng nhập thất bại")),
  });

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gradient-to-br from-ocean-800 to-ocean-600 px-4">
      <Link
        href="/"
        className="flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
      >
        ← Về trang chủ
      </Link>
      <Card className="w-full max-w-sm shadow-xl" styles={{ body: { padding: 32 } }}>
        <div className="mb-6 text-center">
          <Typography.Title level={3} style={{ marginBottom: 0, color: "#146174" }}>
            {SHOP_NAME}
          </Typography.Title>
          <Typography.Text type="secondary">Đăng nhập khu vực quản trị</Typography.Text>
        </div>
        <Form layout="vertical" onFinish={handleSubmit((v) => loginMutation.mutate(v))}>
          <Form.Item
            label="Tên đăng nhập"
            validateStatus={errors.username ? "error" : ""}
            help={errors.username?.message}
          >
            <Controller
              name="username"
              control={control}
              render={({ field }) => <Input {...field} placeholder="admin" autoComplete="username" />}
            />
          </Form.Item>
          <Form.Item
            label="Mật khẩu"
            validateStatus={errors.password ? "error" : ""}
            help={errors.password?.message}
          >
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <Input.Password {...field} placeholder="••••••••" autoComplete="current-password" />
              )}
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={loginMutation.isPending}
            style={{ background: "#146174" }}
          >
            Đăng nhập
          </Button>
        </Form>
      </Card>
    </div>
  );
}
