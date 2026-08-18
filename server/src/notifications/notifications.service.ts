import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from '../websockets/notifications.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
  ) {}

  findAll(unreadOnly?: boolean) {
    return this.prisma.notification.findMany({
      where: unreadOnly ? { read: false } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { id: true, name: true, stock: true } } },
      take: 200,
    });
  }

  async markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }

  async markAllRead() {
    const result = await this.prisma.notification.updateMany({
      where: { read: false },
      data: { read: true },
    });
    return { updated: result.count };
  }

  /**
   * Checks a single product's stock against its low-stock threshold and
   * files a Notification row if it's at/below the threshold, unless there
   * is already an unread "low_stock" notification for that product
   * (avoids spamming duplicate rows every time this runs).
   */
  async checkLowStockForProduct(productId: string): Promise<void> {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) return;
    if (product.stock > product.lowStockThreshold) return;

    const existing = await this.prisma.notification.findFirst({
      where: { type: 'low_stock', productId: product.id, read: false },
    });
    if (existing) return;

    const message = `San pham "${product.name}" sap het hang (con ${product.stock} ${product.unit}, nguong canh bao ${product.lowStockThreshold}).`;

    const notification = await this.prisma.notification.create({
      data: { type: 'low_stock', productId: product.id, message },
    });

    this.gateway.emitLowStock({
      productId: product.id,
      productName: product.name,
      stock: product.stock,
      message,
    });

    this.logger.log(`Filed low-stock notification for product ${product.name}`);
    return notification as any;
  }

  /**
   * Scans every product for stock <= lowStockThreshold. Used by the
   * scheduled cron job (every 5 minutes + once at boot).
   */
  async scanAllProductsForLowStock(): Promise<number> {
    const lowStockProducts = await this.prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id FROM "Product" WHERE stock <= "lowStockThreshold"`,
    );

    for (const p of lowStockProducts) {
      await this.checkLowStockForProduct(p.id);
    }

    return lowStockProducts.length;
  }
}
