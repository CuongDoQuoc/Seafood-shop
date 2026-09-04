// ---------- Shared / Auth ----------

export type Gender = "male" | "female" | "other";
export type StaffRole = "admin" | "staff";

export interface Customer {
  id: string;
  phone: string;
  name: string | null;
  address: string | null;
  loyaltyPoints: number;
}

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  phone: string;
  address: string | null;
  dob: string | null;
  gender: Gender | null;
  username: string;
  role: StaffRole;
}

export interface OtpRequestResponse {
  ok: boolean;
  devCode?: string;
  message: string;
}

export interface CustomerAuthResponse {
  token: string;
  customer: Customer;
}

export interface StaffAuthResponse {
  token: string;
  employee: Employee;
}

// ---------- Categories ----------

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  parentId: string | null;
  children?: Category[];
}

// ---------- Products ----------

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  discountPercent: number;
  finalPrice: number;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  lowStock: boolean;
  categoryId: string;
  images: string[];
  category?: Category;
}

// ---------- Orders ----------

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "delivering"
  | "completed"
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Chờ xử lý",
  confirmed: "Đã chốt đơn",
  delivering: "Đang giao",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export interface OrderItem {
  productId: string;
  productName?: string;
  name?: string;
  price?: number;
  quantity: number;
  unit?: string;
  image?: string;
}

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  pointsUsed: number;
  total: number;
  note?: string | null;
  customer?: Customer | Record<string, unknown> | null;
  customerId?: string;
  employee?: Employee | Record<string, unknown> | null;
  employeeId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ShareLinks {
  zalo: string;
  messenger: string;
  viber: string;
  text: string;
}

// ---------- Discount codes ----------

export type DiscountType = "percent" | "amount";

export interface DiscountCode {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  maxUses: number | null;
  usedCount?: number;
  expiresAt: string | null;
}

export interface ValidateDiscountResponse {
  discountCodeId: string;
  code: string;
  discountAmount: number;
}

// ---------- Statistics ----------

export interface StatisticsSummary {
  todayOrderCount: number;
  todayRevenue: number;
  totalRevenue: number;
  pendingOrders: number;
  confirmedOrders: number;
  deliveringOrders: number;
  lowStockCount: number;
  unreadNotifications: number;
  totalProducts: number;
  totalCustomers: number;
}

export type RevenueGroupBy = "day" | "employee" | "product" | "category" | "customer";

export interface RevenueByDay {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueByEmployee {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueByProduct {
  productId: string;
  productName: string;
  quantity: number;
  revenue: number;
}

export interface RevenueByCategory {
  categoryId: string;
  categoryName: string;
  quantity: number;
  revenue: number;
}

export interface RevenueByCustomer {
  customerId: string;
  phone: string;
  name: string | null;
  revenue: number;
  orderCount: number;
}

export type RevenueRow =
  | RevenueByDay
  | RevenueByEmployee
  | RevenueByProduct
  | RevenueByCategory
  | RevenueByCustomer;

// ---------- Notifications ----------

export type NotificationType = "stock:low" | "order:new" | string;

export interface AppNotification {
  id: string;
  type: NotificationType;
  productId?: string | null;
  message: string;
  read: boolean;
  createdAt: string;
}

// ---------- API error ----------

export interface ApiErrorBody {
  error: string;
}
