export const MAIL_QUEUE = 'mail';
export const SEND_NEW_ORDER_EMAIL_JOB = 'send-new-order-email';

export interface NewOrderEmailJobData {
  orderCode: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  discountAmount: number;
  pointsUsed: number;
  total: number;
  note?: string;
}
