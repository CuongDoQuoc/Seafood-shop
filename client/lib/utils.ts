export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatDate(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export const SHOP_PHONE = "0816 201 706";
export const SHOP_PHONE_HREF = "tel:0816201706";
export const SHOP_EMAIL = "doquoccuongcnttbk2004c@gmail.com";
export const SHOP_NAME = "Hải Sản Nhà Gấu";
export const SHOP_SLOGAN = "Hải sản Nhà Gấu – Mang vị biển về nhà";
export const SHOP_ADDRESS = "Số 9, Nguyễn Hữu Thọ, xã Nhà Bè, TP. Hồ Chí Minh";
