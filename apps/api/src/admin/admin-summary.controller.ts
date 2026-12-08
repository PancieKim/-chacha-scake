import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { count, eq } from 'drizzle-orm';
import type { AdminSummaryDto } from '@chachas/shared';
import { AdminGuard } from '../auth/admin.guard';
import type { Db } from '../db/db';
import { DB } from '../db/db.tokens';
import { cakes, quoteRequests, reviews, subscribers } from '../db/schema';

@Controller('api/admin/summary')
@UseGuards(AdminGuard)
export class AdminSummaryController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  async get(): Promise<AdminSummaryDto> {
    const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
    const [newQuotes, pendingReviews, subs, published, draft] = await Promise.all([
      n(this.db.select({ n: count() }).from(quoteRequests).where(eq(quoteRequests.status, 'new'))),
      n(this.db.select({ n: count() }).from(reviews).where(eq(reviews.status, 'pending'))),
      n(this.db.select({ n: count() }).from(subscribers)),
      n(this.db.select({ n: count() }).from(cakes).where(eq(cakes.status, 'published'))),
      n(this.db.select({ n: count() }).from(cakes).where(eq(cakes.status, 'draft'))),
    ]);
    return { newQuotes, pendingReviews, subscribers: subs, cakes: { published, draft } };
  }
}
