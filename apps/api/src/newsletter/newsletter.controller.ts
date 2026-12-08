import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { newsletterSchema } from '@chachas/shared';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { subscribers } from '../db/schema';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('api/newsletter')
export class NewsletterController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })
  async subscribe(
    @Body(new ZodValidationPipe(newsletterSchema)) body: { email: string },
  ): Promise<{ ok: true }> {
    // Idempotent and silent about duplicates, so the form cannot be used to probe who subscribed.
    await this.db.insert(subscribers).values({ email: body.email }).onConflictDoNothing();
    return { ok: true };
  }
}
