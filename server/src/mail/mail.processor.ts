import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { MailerService } from './mailer.service';
import { MAIL_QUEUE, NewOrderEmailJobData, SEND_NEW_ORDER_EMAIL_JOB } from './mail.constants';

@Processor(MAIL_QUEUE)
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(
    private readonly mailerService: MailerService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<NewOrderEmailJobData, any, string>): Promise<void> {
    switch (job.name) {
      case SEND_NEW_ORDER_EMAIL_JOB:
        await this.handleNewOrderEmail(job.data);
        break;
      default:
        this.logger.warn(`Unknown job name in mail queue: ${job.name}`);
    }
  }

  private async handleNewOrderEmail(data: NewOrderEmailJobData) {
    const shopEmail = this.config.get<string>('SHOP_EMAIL');
    if (!shopEmail) {
      this.logger.warn('SHOP_EMAIL is not configured - skipping new order email');
      return;
    }

    const itemsText = data.items
      .map((i) => `  - ${i.name} x${i.quantity} @ ${i.price.toLocaleString('vi-VN')}d`)
      .join('\n');

    const text = [
      `Don hang moi: ${data.orderCode}`,
      `Khach hang: ${data.customerName} - ${data.customerPhone}`,
      `Dia chi: ${data.customerAddress || '(chua cung cap)'}`,
      '',
      'San pham:',
      itemsText,
      '',
      `Tam tinh: ${data.subtotal.toLocaleString('vi-VN')}d`,
      `Giam gia: ${data.discountAmount.toLocaleString('vi-VN')}d`,
      `Diem su dung: ${data.pointsUsed}`,
      `Tong cong: ${data.total.toLocaleString('vi-VN')}d`,
      data.note ? `Ghi chu: ${data.note}` : undefined,
    ]
      .filter(Boolean)
      .join('\n');

    await this.mailerService.sendMail({
      to: shopEmail,
      subject: `[Hai San Ba Chai] Don hang moi ${data.orderCode}`,
      text,
    });
  }
}
