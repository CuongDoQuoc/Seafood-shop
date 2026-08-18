"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { useCategoriesFlat } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import { createProduct, deleteProduct, updateProduct, type ProductInput } from "@/lib/api/products";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/lib/types";

const productSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên sản phẩm"),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  description: z.string().trim().optional(),
  price: z.number().positive("Giá phải lớn hơn 0"),
  discountPercent: z.number().min(0).max(100).optional(),
  unit: z.string().trim().min(1, "Vui lòng nhập đơn vị"),
  stock: z.number().min(0, "Tồn kho không hợp lệ"),
  lowStockThreshold: z.number().min(0).optional(),
  images: z.string().trim().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

export default function AdminProductsPage() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const { data: categories } = useCategoriesFlat();
  const { data: products, isLoading } = useProducts({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      categoryId: "",
      description: "",
      price: 0,
      discountPercent: 0,
      unit: "kg",
      stock: 0,
      lowStockThreshold: 5,
      images: "",
    },
  });

  useEffect(() => {
    if (modalOpen) {
      reset(
        editing
          ? {
              name: editing.name,
              categoryId: editing.categoryId,
              description: editing.description ?? "",
              price: editing.price,
              discountPercent: editing.discountPercent,
              unit: editing.unit,
              stock: editing.stock,
              lowStockThreshold: editing.lowStockThreshold,
              images: editing.images?.join(", ") ?? "",
            }
          : {
              name: "",
              categoryId: "",
              description: "",
              price: 0,
              discountPercent: 0,
              unit: "kg",
              stock: 0,
              lowStockThreshold: 5,
              images: "",
            }
      );
    }
  }, [modalOpen, editing, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: ProductForm) => {
      const input: ProductInput = {
        name: values.name,
        categoryId: values.categoryId,
        description: values.description,
        price: values.price,
        discountPercent: values.discountPercent ?? 0,
        unit: values.unit,
        stock: values.stock,
        lowStockThreshold: values.lowStockThreshold ?? 5,
        images: values.images
          ? values.images.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
      };
      return editing
        ? updateProduct(token as string, editing.id, input)
        : createProduct(token as string, input);
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setModalOpen(false);
    },
    onError: (err) => message.error(apiErrorMessage(err, "Lưu sản phẩm thất bại")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(token as string, id),
    onSuccess: () => {
      message.success("Đã xóa sản phẩm");
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Xóa sản phẩm thất bại")),
  });

  const columns: ColumnsType<Product> = [
    { title: "Tên sản phẩm", dataIndex: "name" },
    {
      title: "Danh mục",
      dataIndex: "categoryId",
      render: (categoryId) => categories?.find((c) => c.id === categoryId)?.name ?? "-",
    },
    {
      title: "Giá",
      dataIndex: "price",
      render: (price, record) => (
        <div>
          <div className="font-semibold text-coral-600">{formatCurrency(record.finalPrice)}</div>
          {record.discountPercent > 0 && (
            <div className="text-xs text-slate-400 line-through">{formatCurrency(price)}</div>
          )}
        </div>
      ),
    },
    { title: "Giảm giá", dataIndex: "discountPercent", render: (v) => `${v || 0}%` },
    {
      title: "Tồn kho",
      dataIndex: "stock",
      render: (stock, record) => (
        <span>
          {stock} {record.unit}{" "}
          {record.lowStock && <Tag color="warning">Sắp hết</Tag>}
        </span>
      ),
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
            title="Xóa sản phẩm này?"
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
        <h1 className="text-xl font-bold text-slate-800">Mặt hàng</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Thêm sản phẩm
        </Button>
      </div>

      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={products ?? []} scroll={{ x: 900 }} />

      <Modal
        title={editing ? "Cập nhật sản phẩm" : "Thêm sản phẩm"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit((v) => saveMutation.mutate(v))}
        confirmLoading={saveMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form layout="vertical">
          <Form.Item label="Tên sản phẩm" validateStatus={errors.name ? "error" : ""} help={errors.name?.message}>
            <Controller name="name" control={control} render={({ field }) => <Input {...field} />} />
          </Form.Item>
          <Form.Item
            label="Danh mục"
            validateStatus={errors.categoryId ? "error" : ""}
            help={errors.categoryId?.message}
          >
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  options={categories?.map((c) => ({ label: c.name, value: c.id }))}
                  placeholder="Chọn danh mục"
                />
              )}
            />
          </Form.Item>
          <Form.Item label="Mô tả">
            <Controller name="description" control={control} render={({ field }) => <Input.TextArea {...field} rows={2} />} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Giá (đ)" validateStatus={errors.price ? "error" : ""} help={errors.price?.message}>
              <Controller
                name="price"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} style={{ width: "100%" }} />}
              />
            </Form.Item>
            <Form.Item label="Giảm giá (%)">
              <Controller
                name="discountPercent"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} max={100} style={{ width: "100%" }} />}
              />
            </Form.Item>
            <Form.Item label="Đơn vị" validateStatus={errors.unit ? "error" : ""} help={errors.unit?.message}>
              <Controller name="unit" control={control} render={({ field }) => <Input {...field} placeholder="kg, con, hộp..." />} />
            </Form.Item>
            <Form.Item label="Tồn kho" validateStatus={errors.stock ? "error" : ""} help={errors.stock?.message}>
              <Controller
                name="stock"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} style={{ width: "100%" }} />}
              />
            </Form.Item>
            <Form.Item label="Ngưỡng cảnh báo sắp hết">
              <Controller
                name="lowStockThreshold"
                control={control}
                render={({ field }) => <InputNumber {...field} min={0} style={{ width: "100%" }} />}
              />
            </Form.Item>
          </div>
          <Form.Item label="Ảnh sản phẩm (URL, cách nhau bởi dấu phẩy)">
            <Controller
              name="images"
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
