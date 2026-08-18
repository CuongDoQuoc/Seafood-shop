"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { App, Button, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import {
  createDiscountCode,
  deleteDiscountCode,
  fetchDiscountCodes,
  updateDiscountCode,
  type DiscountCodeInput,
} from "@/lib/api/discountCodes";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { DiscountCode } from "@/lib/types";

const discountSchema = z.object({
  code: z.string().trim().min(1, "Vui lòng nhập mã giảm giá"),
  type: z.enum(["percent", "amount"]),
  value: z.number().positive("Giá trị phải lớn hơn 0"),
  maxUses: z.number().min(0).optional(),
  expiresAt: z.string().optional(),
});

type DiscountForm = z.infer<typeof discountSchema>;

export default function AdminDiscountCodesPage() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();

  const { data: codes, isLoading } = useQuery({
    queryKey: ["discount-codes"],
    queryFn: () => fetchDiscountCodes(token as string),
    enabled: !!token,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountCode | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DiscountForm>({
    resolver: zodResolver(discountSchema),
    defaultValues: { code: "", type: "percent", value: 0, maxUses: undefined, expiresAt: "" },
  });

  useEffect(() => {
    if (modalOpen) {
      reset(
        editing
          ? {
              code: editing.code,
              type: editing.type,
              value: editing.value,
              maxUses: editing.maxUses ?? undefined,
              expiresAt: editing.expiresAt ?? "",
            }
          : { code: "", type: "percent", value: 0, maxUses: undefined, expiresAt: "" }
      );
    }
  }, [modalOpen, editing, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: DiscountForm) => {
      const input: DiscountCodeInput = {
        code: values.code,
        type: values.type,
        value: values.value,
        maxUses: values.maxUses ?? null,
        expiresAt: values.expiresAt || null,
      };
      return editing
        ? updateDiscountCode(token as string, editing.id, input)
        : createDiscountCode(token as string, input);
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật mã giảm giá" : "Đã thêm mã giảm giá");
      queryClient.invalidateQueries({ queryKey: ["discount-codes"] });
      setModalOpen(false);
    },
    onError: (err) => message.error(apiErrorMessage(err, "Lưu mã giảm giá thất bại")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDiscountCode(token as string, id),
    onSuccess: () => {
      message.success("Đã xóa mã giảm giá");
      queryClient.invalidateQueries({ queryKey: ["discount-codes"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Xóa mã giảm giá thất bại")),
  });

  const columns: ColumnsType<DiscountCode> = [
    { title: "Mã", dataIndex: "code" },
    { title: "Loại", dataIndex: "type", render: (v) => (v === "percent" ? "Phần trăm" : "Số tiền") },
    {
      title: "Giá trị",
      dataIndex: "value",
      render: (v, r) => (r.type === "percent" ? `${v}%` : formatCurrency(v)),
    },
    {
      title: "Lượt dùng",
      render: (_, r) => `${r.usedCount ?? 0}${r.maxUses ? ` / ${r.maxUses}` : ""}`,
    },
    { title: "Hết hạn", dataIndex: "expiresAt", render: (v) => (v ? formatDate(v) : "Không giới hạn") },
    {
      title: "Hành động",
      render: (_, record) => (
        <div className="flex gap-2">
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditing(record);
              setModalOpen(true);
            }}
          />
          <Popconfirm
            title="Xóa mã giảm giá này?"
            okText="Xóa"
            cancelText="Hủy"
            onConfirm={() => deleteMutation.mutate(record.id)}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Mã giảm giá</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Thêm mã giảm giá
        </Button>
      </div>

      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={codes ?? []} />

      <Modal
        title={editing ? "Cập nhật mã giảm giá" : "Thêm mã giảm giá"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit((v) => saveMutation.mutate(v))}
        confirmLoading={saveMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form layout="vertical">
          <Form.Item label="Mã giảm giá" validateStatus={errors.code ? "error" : ""} help={errors.code?.message}>
            <Controller name="code" control={control} render={({ field }) => <Input {...field} style={{ textTransform: "uppercase" }} />} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Loại giảm giá">
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    options={[
                      { label: "Phần trăm (%)", value: "percent" },
                      { label: "Số tiền (đ)", value: "amount" },
                    ]}
                  />
                )}
              />
            </Form.Item>
            <Form.Item label="Giá trị" validateStatus={errors.value ? "error" : ""} help={errors.value?.message}>
              <Controller
                name="value"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} style={{ width: "100%" }} />}
              />
            </Form.Item>
            <Form.Item label="Giới hạn lượt dùng (không bắt buộc)">
              <Controller
                name="maxUses"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} style={{ width: "100%" }} />}
              />
            </Form.Item>
            <Form.Item label="Ngày hết hạn (không bắt buộc)">
              <Controller
                name="expiresAt"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    style={{ width: "100%" }}
                    format="DD/MM/YYYY"
                    value={field.value ? dayjs(field.value) : null}
                    onChange={(d) => field.onChange(d ? d.toISOString() : "")}
                  />
                )}
              />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
