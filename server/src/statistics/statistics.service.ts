import { Injectable } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RevenueGroupBy, RevenueQueryDto } from './dto/revenue-query.dto';

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary() {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const [
      todayOrders,
      todayCompletedAgg,
      totalCompletedAgg,
      pendingCount,
      confirmedCount,
      deliveringCount,
      lowStockCount,
      unreadNotifications,
      totalProducts,
      totalCustomers,
    ] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: todayStart, lte: todayEnd } } }),
      this.prisma.order.aggregate({
        where: {
          status: OrderStatus.COMPLETED,
          createdAt: { gte: todayStart, lte: todayEnd },
        },
        _sum: { total: true },
      }),
      this.prisma.order.aggregate({
        where: { status: OrderStatus.COMPLETED },
        _sum: { total: true },
      }),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.count({ where: { status: OrderStatus.CONFIRMED } }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERING } }),
      this.prisma.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT COUNT(*)::bigint as count FROM "Product" WHERE stock <= "lowStockThreshold"`,
      ),
      this.prisma.notification.count({ where: { read: false } }),
      this.prisma.product.count(),
      this.prisma.customer.count(),
    ]);

    return {
      todayRevenue: todayCompletedAgg._sum.total || 0,
      todayOrders,
      totalCompletedRevenue: totalCompletedAgg._sum.total || 0,
      pendingCount,
      confirmedCount,
      deliveringCount,
      lowStockCount: Number(lowStockCount[0]?.count ?? 0),
      unreadNotifications,
      totalProducts,
      totalCustomers,
    };
  }

  async revenue(query: RevenueQueryDto) {
    const groupBy: RevenueGroupBy = query.groupBy || 'day';
    const statuses = (query.statuses ? query.statuses.split(',') : ['completed'])
      .map((s) => s.trim().toUpperCase())
      .filter((s): s is OrderStatus => Object.values(OrderStatus).includes(s as OrderStatus));

    const where: Prisma.OrderWhereInput = {
      status: { in: statuses.length ? statuses : [OrderStatus.COMPLETED] },
    };
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: startOfDay(new Date(query.from)) } : {}),
        ...(query.to ? { lte: endOfDay(new Date(query.to)) } : {}),
      };
    }

    switch (groupBy) {
      case 'day':
        return this.revenueByDay(where);
      case 'employee':
        return this.revenueByEmployee(where);
      case 'product':
        return this.revenueByProduct(where);
      case 'category':
        return this.revenueByCategory(where);
      case 'customer':
        return this.revenueByCustomer(where);
      default:
        return this.revenueByDay(where);
    }
  }

  private async revenueByDay(where: Prisma.OrderWhereInput) {
    const orders = await this.prisma.order.findMany({
      where,
      select: { createdAt: true, total: true },
    });

    const map = new Map<string, { revenue: number; orderCount: number }>();
    for (const o of orders) {
      const date = o.createdAt.toISOString().slice(0, 10);
      const entry = map.get(date) || { revenue: 0, orderCount: 0 };
      entry.revenue += o.total;
      entry.orderCount += 1;
      map.set(date, entry);
    }

    return Array.from(map.entries())
      .map(([date, v]) => ({ date, revenue: v.revenue, orderCount: v.orderCount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private async revenueByEmployee(where: Prisma.OrderWhereInput) {
    const orders = await this.prisma.order.findMany({
      where: { ...where, employeeId: { not: null } },
      select: { employeeId: true, total: true, employee: true },
    });

    const map = new Map<
      string,
      { employeeId: string; employeeCode: string; employeeName: string; revenue: number; orderCount: number }
    >();
    for (const o of orders) {
      if (!o.employeeId || !o.employee) continue;
      const entry = map.get(o.employeeId) || {
        employeeId: o.employeeId,
        employeeCode: o.employee.employeeCode,
        employeeName: o.employee.name,
        revenue: 0,
        orderCount: 0,
      };
      entry.revenue += o.total;
      entry.orderCount += 1;
      map.set(o.employeeId, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }

  private async revenueByProduct(where: Prisma.OrderWhereInput) {
    const items = await this.prisma.orderItem.findMany({
      where: { order: where },
      select: { productId: true, name: true, price: true, quantity: true },
    });

    const map = new Map<string, { productId: string; productName: string; quantity: number; revenue: number }>();
    for (const i of items) {
      const entry = map.get(i.productId) || {
        productId: i.productId,
        productName: i.name,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += i.quantity;
      entry.revenue += i.price * i.quantity;
      map.set(i.productId, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }

  private async revenueByCategory(where: Prisma.OrderWhereInput) {
    const items = await this.prisma.orderItem.findMany({
      where: { order: where },
      select: {
        price: true,
        quantity: true,
        product: { select: { categoryId: true, category: { select: { name: true } } } },
      },
    });

    const map = new Map<string, { categoryId: string; categoryName: string; quantity: number; revenue: number }>();
    for (const i of items) {
      const categoryId = i.product.categoryId;
      const entry = map.get(categoryId) || {
        categoryId,
        categoryName: i.product.category.name,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += i.quantity;
      entry.revenue += i.price * i.quantity;
      map.set(categoryId, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }

  private async revenueByCustomer(where: Prisma.OrderWhereInput) {
    const orders = await this.prisma.order.findMany({
      where,
      select: { customerId: true, total: true, customer: true },
    });

    const map = new Map<
      string,
      { customerId: string; phone: string; name: string | null; revenue: number; orderCount: number }
    >();
    for (const o of orders) {
      const entry = map.get(o.customerId) || {
        customerId: o.customerId,
        phone: o.customer.phone,
        name: o.customer.name,
        revenue: 0,
        orderCount: 0,
      };
      entry.revenue += o.total;
      entry.orderCount += 1;
      map.set(o.customerId, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }
}
