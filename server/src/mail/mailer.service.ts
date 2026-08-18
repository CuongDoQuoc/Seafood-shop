import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

/**
 * Thin wrapper around nodemailer. If SMTP credentials are not configured
 * (SMTP_USER / SMTP_PASS empty, which is the default in development since
 * we don't have a real mailbox to test against) it simply logs the email
 * to the console instead of throwing - this keeps `npm run start:dev`
 * bootable without any external mail provider.
 */
@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    if (user && pass) {
      this.transporter = nodemailer.createTransport({
        host: this.config.get<string>('SMTP_HOST') || 'smtp.gmail.com',
        port: Number(this.config.get<string>('SMTP_PORT')) || 587,
        secure: false,
        auth: { user, pass },
      });
      this.logger.log('SMTP transporter configured');
    } else {
      this.logger.warn(
        'SMTP_USER / SMTP_PASS not set - emails will be logged to console instead of sent',
      );
    }
  }

  async sendMail(options: { to: string; subject: string; text: string; html?: string }) {
    if (!this.transporter) {
      this.logger.log(
        `[DEV MAIL - not actually sent] To: ${options.to} | Subject: ${options.subject}\n${options.text}`,
      );
      return { simulated: true };
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Hai San Ba Chai" <${this.config.get<string>('SMTP_USER')}>`,
        ...options,
      });
      this.logger.log(`Email sent: ${info.messageId}`);
      return { simulated: false, messageId: info.messageId };
    } catch (err) {
      this.logger.error(`Failed to send email: ${(err as Error).message}`);
      // Never let a mail failure crash the worker - just log it.
      return { simulated: true, error: (err as Error).message };
    }
  }
}
