import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { StockScheduler } from './stock.scheduler';

@Module({
  imports: [NotificationsModule],
  providers: [StockScheduler],
})
export class SchedulerModule {}
