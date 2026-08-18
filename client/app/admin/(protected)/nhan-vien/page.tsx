"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { App, Button, DatePicker, Form, Input, Modal, Popconfirm, Select, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import AdminGuard from "@/components/guards/AdminGuard";
import { fetchEmployees, createEmployee, updateEmployee, deleteEmployee, type EmployeeInput } from "@/lib/api/employees";
import { apiErrorMessage } from "@/lib/api/client";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import type { Employee } from "@/lib/types";

const employeeSchema = z.object({
  employeeCode: z.string().trim().min(1, "Vui lòng nhập mã nhân viên"),
  name: z.string().trim().min(1, "Vui lòng nhập họ tên"),
  phone: z.string().trim().regex(/^0\d{9}$/, "Số điện thoại không hợp lệ"),
  address: z.string().trim().optional(),
  dob: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().optional(),
  role: z.enum(["admin", "staff"]),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

function EmployeesContent() {
  const { message } = App.useApp();
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();

  const { data: employees, isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: () => fetchEmployees(token as string),
    enabled: !!token,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      employeeCode: "",
      name: "",
      phone: "",
      address: "",
      dob: "",
      gender: undefined,
      username: "",
      password: "",
      role: "staff",
    },
  });

  useEffect(() => {
    if (modalOpen) {
      reset(
        editing
          ? {
              employeeCode: editing.employeeCode,
              name: editing.name,
              phone: editing.phone,
              address: editing.address ?? "",
              dob: editing.dob ?? "",
              gender: editing.gender ?? undefined,
              username: editing.username,
              password: "",
              role: editing.role,
            }
          : {
              employeeCode: "",
              name: "",
              phone: "",
              address: "",
              dob: "",
              gender: undefined,
              username: "",
              password: "",
              role: "staff",
            }
      );
    }
  }, [modalOpen, editing, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: EmployeeForm) => {
      const input: EmployeeInput = { ...values };
      if (!input.password) delete input.password;
      return editing
        ? updateEmployee(token as string, editing.id, input)
        : createEmployee(token as string, input);
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật nhân viên" : "Đã thêm nhân viên");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setModalOpen(false);
    },
    onError: (err) => message.error(apiErrorMessage(err, "Lưu nhân viên thất bại")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEmployee(token as string, id),
    onSuccess: () => {
      message.success("Đã xóa nhân viên");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (err) => message.error(apiErrorMessage(err, "Xóa nhân viên thất bại")),
  });

  const columns: ColumnsType<Employee> = [
    { title: "Mã NV", dataIndex: "employeeCode" },
    { title: "Họ tên", dataIndex: "name" },
    { title: "Số điện thoại", dataIndex: "phone" },
    { title: "Địa chỉ", dataIndex: "address", render: (v) => v || "-" },
    { title: "Tên đăng nhập", dataIndex: "username" },
    {
      title: "Vai trò",
      dataIndex: "role",
      render: (role) => <Tag color={role === "admin" ? "red" : "blue"}>{role === "admin" ? "Quản trị viên" : "Nhân viên"}</Tag>,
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
            title="Xóa nhân viên này?"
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
        <h1 className="text-xl font-bold text-slate-800">Nhân viên</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Thêm nhân viên
        </Button>
      </div>

      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={employees ?? []} scroll={{ x: 900 }} />

      <Modal
        title={editing ? "Cập nhật nhân viên" : "Thêm nhân viên"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit((v) => saveMutation.mutate(v))}
        confirmLoading={saveMutation.isPending}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form layout="vertical">
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Mã nhân viên" validateStatus={errors.employeeCode ? "error" : ""} help={errors.employeeCode?.message}>
              <Controller name="employeeCode" control={control} render={({ field }) => <Input {...field} />} />
            </Form.Item>
            <Form.Item label="Họ tên" validateStatus={errors.name ? "error" : ""} help={errors.name?.message}>
              <Controller name="name" control={control} render={({ field }) => <Input {...field} />} />
            </Form.Item>
            <Form.Item label="Số điện thoại" validateStatus={errors.phone ? "error" : ""} help={errors.phone?.message}>
              <Controller name="phone" control={control} render={({ field }) => <Input {...field} />} />
            </Form.Item>
            <Form.Item label="Giới tính">
              <Controller
                name="gender"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    allowClear
                    options={[
                      { label: "Nam", value: "male" },
                      { label: "Nữ", value: "female" },
                      { label: "Khác", value: "other" },
                    ]}
                  />
                )}
              />
            </Form.Item>
            <Form.Item label="Ngày sinh">
              <Controller
                name="dob"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    style={{ width: "100%" }}
                    format="DD/MM/YYYY"
                    value={field.value ? dayjs(field.value) : null}
                    onChange={(d) => field.onChange(d ? d.format("YYYY-MM-DD") : "")}
                  />
                )}
              />
            </Form.Item>
            <Form.Item label="Vai trò">
              <Controller
                name="role"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    options={[
                      { label: "Nhân viên", value: "staff" },
                      { label: "Quản trị viên", value: "admin" },
                    ]}
                  />
                )}
              />
            </Form.Item>
          </div>
          <Form.Item label="Địa chỉ">
            <Controller name="address" control={control} render={({ field }) => <Input {...field} />} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Tên đăng nhập" validateStatus={errors.username ? "error" : ""} help={errors.username?.message}>
              <Controller name="username" control={control} render={({ field }) => <Input {...field} autoComplete="off" />} />
            </Form.Item>
            <Form.Item label={editing ? "Mật khẩu (để trống nếu không đổi)" : "Mật khẩu"}>
              <Controller
                name="password"
                control={control}
                render={({ field }) => <Input.Password {...field} autoComplete="new-password" />}
              />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

export default function AdminEmployeesPage() {
  return (
    <AdminGuard requireAdmin>
      <EmployeesContent />
    </AdminGuard>
  );
}
