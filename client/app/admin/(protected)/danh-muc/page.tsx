"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { App, Button, Form, Input, Modal, Popconfirm, Select, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { useCategoriesFlat } from "@/hooks/useCategories";
import { createCategory, deleteCategory, updateCategory, type CategoryInput } from "@/lib/api/categories";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import type { Category } from "@/lib/types";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên danh mục"),
  parentId: z.string().optional(),
  image: z.string().trim().optional(),
});

type CategoryForm = z.infer<typeof categorySchema>;

export default function AdminCategoriesPage() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useCategoriesFlat();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryForm>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", parentId: "", image: "" },
  });

  useEffect(() => {
    if (modalOpen) {
      reset(
        editing
          ? { name: editing.name, parentId: editing.parentId ?? "", image: editing.image ?? "" }
          : { name: "", parentId: "", image: "" }
      );
    }
  }, [modalOpen, editing, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: CategoryForm) => {
      const input: CategoryInput = {
        name: values.name,
        parentId: values.parentId || null,
        image: values.image || null,
      };
      return editing
        ? updateCategory(token as string, editing.id, input)
        : createCategory(token as string, input);
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật danh mục" : "Đã thêm danh mục");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setModalOpen(false);
    },
    onError: (err) => message.error(apiErrorMessage(err, "Lưu danh mục thất bại")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(token as string, id),
    onSuccess: () => {
      message.success("Đã xóa danh mục");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Xóa danh mục thất bại")),
  });

  const columns: ColumnsType<Category> = [
    {
      title: "Ảnh",
      dataIndex: "image",
      width: 64,
      render: (image: string | null) =>
        image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-10 w-10 rounded-lg object-cover" />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-lg">
            🦐
          </span>
        ),
    },
    { title: "Tên danh mục", dataIndex: "name" },
    { title: "Đường dẫn", dataIndex: "slug" },
    {
      title: "Danh mục cha",
      dataIndex: "parentId",
      render: (parentId) => categories?.find((c) => c.id === parentId)?.name ?? "-",
    },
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
            title="Xóa danh mục này?"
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
        <h1 className="text-xl font-bold text-slate-800">Danh mục</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Thêm danh mục
        </Button>
      </div>

      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={categories ?? []} />

      <Modal
        title={editing ? "Cập nhật danh mục" : "Thêm danh mục"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit((v) => saveMutation.mutate(v))}
        confirmLoading={saveMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form layout="vertical">
          <Form.Item label="Tên danh mục" validateStatus={errors.name ? "error" : ""} help={errors.name?.message}>
            <Controller name="name" control={control} render={({ field }) => <Input {...field} />} />
          </Form.Item>
          <Form.Item label="Danh mục cha (không bắt buộc)">
            <Controller
              name="parentId"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  allowClear
                  placeholder="Không có (danh mục gốc)"
                  options={categories
                    ?.filter((c) => c.id !== editing?.id)
                    .map((c) => ({ label: c.name, value: c.id }))}
                />
              )}
            />
          </Form.Item>
          <Form.Item label="Ảnh danh mục (URL)">
            <Controller
              name="image"
              control={control}
              render={({ field }) => (
                <Input {...field} placeholder="https://loremflickr.com/640/480/shrimp?lock=1" />
              )}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
