import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { and, desc, eq, sql } from 'drizzle-orm';
import type {
  AdminReviewDto,
  ReviewDto,
  ReviewInput,
  ReviewsDto,
  ReviewStatus,
} from '@chachas/shared';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { reviews } from '../db/schema';
import { NotifierService } from '../notifications/notifier.service';

type Row = typeof reviews.$inferSelect;

const toDto = (r: Row): ReviewDto => ({
  id: r.id,
  name: r.name,
  rating: r.rating,
  message: r.message,
  occasion: r.occasion,
  featured: r.featured,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class ReviewsService {
  private readonly log = new Logger(ReviewsService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly notifier: NotifierService,
  ) {}

  /** Only approved reviews are ever returned here. Featured first, then newest. */
  async listPublished(limit = 100): Promise<ReviewsDto> {
    const published = eq(reviews.status, 'approved');
    const [rows, stats] = await Promise.all([
      this.db
        .select()
        .from(reviews)
        .where(published)
        .orderBy(desc(reviews.featured), desc(reviews.createdAt), desc(reviews.id))
        .limit(limit),
      this.db
        .select({
          n: sql<number>`count(*)::int`,
          avg: sql<number | null>`avg(${reviews.rating})::float`,
        })
        .from(reviews)
        .where(published),
    ]);
    const count = stats[0]?.n ?? 0;
    const avg = stats[0]?.avg;
    return {
      items: rows.map(toDto),
      count,
      average: count && avg != null ? Math.round(avg * 10) / 10 : null,
    };
  }

  async create(input: ReviewInput): Promise<void> {
    const [row] = await this.db
      .insert(reviews)
      .values({
        name: input.name,
        rating: input.rating,
        message: input.message,
        occasion: input.occasion ?? null,
      })
      .returning({ id: reviews.id });
    void this.notifier
      .newReview({ id: row!.id, name: input.name, rating: input.rating })
      .catch((e) => this.log.error(e));
  }

  /* ------------------------------ admin ------------------------------ */

  async listAll(status?: ReviewStatus): Promise<{ items: AdminReviewDto[]; pending: number }> {
    const rows = await this.db
      .select()
      .from(reviews)
      .where(status ? eq(reviews.status, status) : undefined)
      .orderBy(desc(reviews.createdAt), desc(reviews.id));
    const [{ n } = { n: 0 }] = await this.db
      .select({ n: sql<number>`count(*)::int` })
      .from(reviews)
      .where(and(eq(reviews.status, 'pending')));
    return { items: rows.map((r) => ({ ...toDto(r), status: r.status })), pending: n };
  }

  async update(
    id: number,
    patch: { status?: ReviewStatus; featured?: boolean },
  ): Promise<AdminReviewDto> {
    const [current] = await this.db.select().from(reviews).where(eq(reviews.id, id)).limit(1);
    if (!current) throw new NotFoundException('Review not found.');
    const status = patch.status ?? current.status;
    // Only published reviews can be featured; hiding a review also un-features it.
    const featured = status === 'approved' ? (patch.featured ?? current.featured) : false;
    const [row] = await this.db
      .update(reviews)
      .set({ status, featured })
      .where(eq(reviews.id, id))
      .returning();
    return { ...toDto(row!), status: row!.status };
  }

  async remove(id: number): Promise<void> {
    const deleted = await this.db
      .delete(reviews)
      .where(eq(reviews.id, id))
      .returning({ id: reviews.id });
    if (deleted.length === 0) throw new NotFoundException('Review not found.');
  }
}
