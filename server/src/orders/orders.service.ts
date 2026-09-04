import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { computeFinalPrice } from '../common/utils/pricing';
import { computeDiscountAmount } from '../discount-codes/discount.utils';
import { NotificationsGateway } from '../websockets/notifications.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { MAIL_QUEUE, SEND_NEW_ORDER_EMAIL_JOB } from '../mail/mail.constants';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { generateOrderCode } from './order-code.util';
import { buildShareLinks } from './share-links.util';

const POINT_VALUE_VND = 1000;

const ORDER_INCLUDE = {
  items: true,
  customer: true,
  employee: true,
  discountCode: true,
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
    private readonly notificationsService: NotificationsService,
    @InjectQueue(MAIL_QUEUE) private readonly mailQueue: Queue,
  ) {}

  async createForCustomer(customerId: string, dto: CreateOrderDto) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({ where: { id: { in: productIds } } });
    const productById = new Map(products.map((p) => [p.id, p]));

    for (const item of dto.items) {
      const product = productById.get(item.productId);
      if (!product) {
        throw new BadRequestException(`Product ${item.productId} does not exist`);
      }
      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Not enough stock for "${product.name}" (available: ${product.stock}, requested: ${item.quantity})`,
        );
      }
    }

    const itemsWithPrice = dto.items.map((item) => {
      const product = productById.get(item.productId)!;
      const price = computeFinalPrice(product.price, product.discountPercent);
      return { product, quantity: item.quantity, price, name: product.name };
    });

    const subtotal = itemsWithPrice.reduce((sum, i) => sum + i.price * i.quantity, 0);

    let discountAmount = 0;
    let discountCodeRecord = null as Awaited<
      ReturnType<typeof this.prisma.discountCode.findUnique>
    >;
    if (dto.discountCode) {
      discountCodeRecord = await this.prisma.discountCode.findUnique({
        where: { code: dto.discountCode.trim().toUpperCase() },
      });
      if (!discountCodeRecord) {
        throw new BadRequestException('Discount code does not exist');
      }
      discountAmount = computeDiscountAmount(discountCodeRecord, subtotal);
    }

    const afterDiscount = subtotal - discountAmount;
    const pointsUsed = Math.max(
      0,
      Math.min(
        dto.pointsToUse ?? 0,
        customer.loyaltyPoints,
        Math.floor(afterDiscount / POINT_VALUE_VND),
      ),
    );
    const total = Math.max(0, afterDiscount - pointsUsed * POINT_VALUE_VND);

    const order = await this.prisma.$transaction(async (tx) => {
      // Decrement stock, guarding against concurrent overselling.
      for (const item of itemsWithPrice) {
        const result = await tx.product.updateMany({
          where: { id: item.product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count === 0) {
          throw new BadRequestException(
            `Not enough stock for "${item.product.name}" - please refresh your cart`,
          );
        }
      }

      if (pointsUsed > 0) {
        await tx.customer.update({
          where: { id: customerId },
          data: { loyaltyPoints: { decrement: pointsUsed } },
        });
      }

      if (discountCodeRecord) {
        await tx.discountCode.update({
          where: { id: discountCodeRecord.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const code = await generateOrderCode(tx);

      const createdOrder = await tx.order.create({
        data: {
          code,
          customerId,
          discountCodeId: discountCodeRecord?.id,
          subtotal,
          discountAmount,
          pointsUsed,
          total,
          note: dto.note,
          status: OrderStatus.PENDING,
          items: {
            create: itemsWithPrice.map((i) => ({
              productId: i.product.id,
              name: i.name,
              price: i.price,
              quantity: i.quantity,
            })),
          },
        },
        include: ORDER_INCLUDE,
      });

      return createdOrder;
    });

    // Side effects after a successful commit - these must never block or
    // roll back the order itself.
    await this.mailQueue.add(SEND_NEW_ORDER_EMAIL_JOB, {
      orderCode: order.code,
      orderId: order.id,
      customerName: customer.name || '(chua co ten)',
      customerPhone: customer.phone,
      customerAddress: customer.address || '',
      items: itemsWithPrice.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
      subtotal,
      discountAmount,
      pointsUsed,
      total,
      note: dto.note,
    });

    this.gateway.emitNewOrder({
      orderId: order.id,
      code: order.code,
      total: order.total,
      createdAt: order.createdAt,
    });

    for (const item of itemsWithPrice) {
      await this.notificationsService.checkLowStockForProduct(item.product.id).catch((err) => {
        this.logger.warn(`Low-stock check failed for ${item.product.id}: ${err.message}`);
      });
    }

    return order;
  }

  async findAll(query: QueryOrdersDto) {
    const where: Prisma.OrderWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.employeeId) where.employeeId = query.employeeId;
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: endOfDay(new Date(query.to)) } : {}),
      };
    }

    return this.prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async confirm(id: string, employeeId: string) {
    const order = await this.findOne(id);
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `Cannot confirm an order in status ${order.status} (must be PENDING)`,
      );
    }

    return this.prisma.order.update({
      where: { id },
      data: { status: OrderStatus.CONFIRMED, employeeId },
      include: ORDER_INCLUDE,
    });
  }

  async updateStatus(id: string, newStatus: OrderStatus) {
    const order = await this.findOne(id);

    const allowed: Partial<Record<OrderStatus, OrderStatus[]>> = {
      [OrderStatus.PENDING]: [OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.DELIVERING, OrderStatus.CANCELLED],
      [OrderStatus.DELIVERING]: [OrderStatus.COMPLETED],
    };

    const allowedTargets = allowed[order.status] || [];
    if (!allowedTargets.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition order from ${order.status} to ${newStatus}`,
      );
    }

    if (newStatus === OrderStatus.CANCELLED) {
      return this.cancelOrder(order);
    }

    if (newStatus === OrderStatus.COMPLETED) {
      return this.completeOrder(order);
    }

    return this.prisma.order.update({
      where: { id: order.id },
      data: { status: newStatus },
      include: ORDER_INCLUDE,
    });
  }

  private async cancelOrder(order: Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>) {
    return this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      if (order.pointsUsed > 0) {
        await tx.customer.update({
          where: { id: order.customerId },
          data: { loyaltyPoints: { increment: order.pointsUsed } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CANCELLED },
        include: ORDER_INCLUDE,
      });
    });
  }

  private async completeOrder(order: Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>) {
    const pointsEarned = Math.floor(order.total / POINT_VALUE_VND);

    return this.prisma.$transaction(async (tx) => {
      if (pointsEarned > 0) {
        await tx.customer.update({
          where: { id: order.customerId },
          data: { loyaltyPoints: { increment: pointsEarned } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.COMPLETED },
        include: ORDER_INCLUDE,
      });
    });
  }

  async shareLinks(id: string) {
    const order = await this.findOne(id);
    const itemsText = order.items
      .map((i) => `- ${i.name} x${i.quantity}: ${(i.price * i.quantity).toLocaleString('vi-VN')}d`)
      .join('\n');

    const text = [
      `Xac nhan don hang ${order.code} - Hai San Nha Gau`,
      `Khach hang: ${order.customer.name || order.customer.phone}`,
      itemsText,
      `Tong cong: ${order.total.toLocaleString('vi-VN')}d`,
      `Trang thai: ${order.status}`,
    ].join('\n');

    return buildShareLinks(text);
  }
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}
