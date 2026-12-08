import { Inject, Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { SITE, toWhatsappNumber, whatsappLink } from '@chachas/shared';
import { APP_CONFIG, AppConfig } from '../config/app-config';

export interface NewQuoteNotice {
  id: number;
  reference: string;
  occasion: string;
  tiers: number;
  flavour: string;
  colour: string;
  inscription: string;
  neededOn: string;
  phone: string;
  name: string;
  cakeTitle?: string;
  imageCount: number;
}

/**
 * Tells the owner a request has arrived. Uses SMTP when SMTP_URL is set; otherwise just logs,
 * so local development needs no mail server. Failures never affect the customer's request.
 */
@Injectable()
export class NotifierService {
  private readonly log = new Logger(NotifierService.name);
  private readonly transport: Transporter | null;

  constructor(@Inject(APP_CONFIG) private readonly cfg: AppConfig) {
    this.transport = cfg.smtpUrl ? nodemailer.createTransport(cfg.smtpUrl) : null;
  }

  /** Used by `npm run mail:test`: proves the SMTP settings work before customers depend on them. */
  async sendTest(): Promise<string> {
    if (!this.transport) throw new Error('SMTP_URL is not set, so no email can be sent.');
    await this.transport.verify();
    const to = this.cfg.notifyEmail ?? SITE.email;
    await this.transport.sendMail({
      from: this.cfg.mailFrom,
      to,
      subject: `Test email from ${SITE.name}`,
      text: 'If you can read this, new cake requests and reviews will reach you by email.',
    });
    return to;
  }

  async newReview(n: { id: number; name: string; rating: number }): Promise<void> {
    if (!this.transport) {
      this.log.log(`New review #${n.id} (${n.rating}/5) waiting for approval`);
      return;
    }
    try {
      await this.transport.sendMail({
        from: this.cfg.mailFrom,
        to: this.cfg.notifyEmail ?? SITE.email,
        subject: `New ${n.rating}-star review waiting for approval`,
        text: `${n.name} left a ${n.rating}/5 review.\n\nApprove or hide it: ${this.cfg.siteUrl}/admin/reviews`,
      });
    } catch (err) {
      this.log.error(`Could not email review notice #${n.id}: ${(err as Error).message}`);
    }
  }

  async newQuote(n: NewQuoteNotice): Promise<void> {
    if (!this.transport) {
      this.log.log(`New quote request ${n.reference} (${n.occasion}, needed ${n.neededOn})`);
      return;
    }
    const replyOnWhatsapp = whatsappLink(
      `Hello${n.name ? ' ' + n.name : ''}, this is ${SITE.name} about your cake request ${n.reference}.`,
      toWhatsappNumber(n.phone),
    );
    const text = [
      `New cake request ${n.reference}`,
      '',
      n.name && `Name: ${n.name}`,
      `Phone: ${n.phone}`,
      `Occasion: ${n.occasion}`,
      `Needed on: ${n.neededOn}`,
      `Design: ${n.tiers} tier${n.tiers > 1 ? 's' : ''}, ${n.flavour}, ${n.colour}`,
      n.inscription && `Inscription: ${n.inscription}`,
      n.cakeTitle && `Inspired by: ${n.cakeTitle}`,
      n.imageCount > 0 && `Reference pictures: ${n.imageCount}`,
      '',
      `Reply on WhatsApp: ${replyOnWhatsapp}`,
      `Open in admin: ${this.cfg.siteUrl}/admin/quotes/${n.id}`,
    ]
      .filter((l): l is string => typeof l === 'string')
      .join('\n');

    try {
      await this.transport.sendMail({
        from: this.cfg.mailFrom,
        to: this.cfg.notifyEmail ?? SITE.email,
        subject: `New cake request ${n.reference}: ${n.occasion}, ${n.neededOn}`,
        text,
      });
    } catch (err) {
      this.log.error(`Could not email notice for ${n.reference}: ${(err as Error).message}`);
    }
  }
}
