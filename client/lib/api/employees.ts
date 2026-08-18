import { apiClient, authHeader } from "@/lib/api/client";
import type { Employee, Gender, StaffRole } from "@/lib/types";

export async function fetchEmployees(token: string): Promise<Employee[]> {
  const { data } = await apiClient.get("/employees", authHeader(token));
  return data;
}

export interface EmployeeInput {
  employeeCode: string;
  name: string;
  phone: string;
  address?: string;
  dob?: string;
  gender?: Gender;
  username: string;
  password?: string;
  role: StaffRole;
}

export async function createEmployee(token: string, input: EmployeeInput): Promise<Employee> {
  const { data } = await apiClient.post("/employees", input, authHeader(token));
  return data;
}

export async function updateEmployee(
  token: string,
  id: string,
  input: Partial<EmployeeInput>
): Promise<Employee> {
  const { data } = await apiClient.put(`/employees/${id}`, input, authHeader(token));
  return data;
}

export async function deleteEmployee(token: string, id: string): Promise<void> {
  await apiClient.delete(`/employees/${id}`, authHeader(token));
}
