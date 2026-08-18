import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationsService } from '../notifications/notifications.service';

/**
 * Periodically scans products for low stock (stock <= lowStockThreshold)
 * and files Notification rows + emits `stock:low` over the admin socket
 * room. Runs every 5 minutes, plus once immediately at application boot
 * so the dashboard isn't empty on a fresh deploy. Pure @nestjs/schedule -
 * does not need Redis.
 */
@Injectable()
export class StockScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(StockScheduler.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  async onApplicationBootstrap() {
    await this.runScan('startup');
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleCron() {
    await this.runScan('cron');
  }

  private async runScan(trigger: 'startup' | 'cron') {
    try {
      const count = await this.notificationsService.scanAllProductsForLowStock();
      this.logger.log(`Low-stock scan (${trigger}) complete - ${count} product(s) at/under threshold`);
    } catch (err) {
      this.logger.error(`Low-stock scan (${trigger}) failed: ${(err as Error).message}`);
    }
  }
}
