import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import {
  QUOTE_STATUSES,
  quoteReference,
  type AdminQuoteDto,
  type AdminQuoteListDto,
  type QuoteStatus,
} from '@chachas/shared';
import { DB } from '../db/db.module';
import { StorageService } from '../storage/storage.service';
import type { Db } from '../db/db';
import { cakes, quoteImages, quoteRequests } from '../db/schema';

type QuoteRow = typeof quoteRequests.$inferSelect;

@Injectable()
export class AdminQuotesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StorageService,
  ) {}

  async list(opts: {
    status?: QuoteStatus;
    page: number;
    pageSize: number;
  }): Promise<AdminQuoteListDto> {
    const where: SQL | undefined = opts.status ? eq(quoteRequests.status, opts.status) : undefined;

    const [rows, [total], grouped] = await Promise.all([
      this.db
        .select({ quote: quoteRequests, cakeSlug: cakes.slug, cakeTitle: cakes.title })
        .from(quoteRequests)
        .leftJoin(cakes, eq(quoteRequests.cakeId, cakes.id))
        .where(where)
        .orderBy(desc(quoteRequests.createdAt), desc(quoteRequests.id))
        .limit(opts.pageSize)
        .offset((opts.page - 1) * opts.pageSize),
      this.db
        .select({ n: sql<number>`count(*)::int` })
        .from(quoteRequests)
        .where(where),
      this.db
        .select({ status: quoteRequests.status, n: sql<number>`count(*)::int` })
        .from(quoteRequests)
        .groupBy(quoteRequests.status),
    ]);

    const imagesByQuote = await this.imagesFor(rows.map((r) => r.quote.id));
    const counts = Object.fromEntries(QUOTE_STATUSES.map((s) => [s, 0])) as Record<
      QuoteStatus,
      number
    >;
    for (const g of grouped) counts[g.status] = g.n;

    return {
      items: rows.map((r) =>
        this.toDto(
          r.quote,
          r.cakeSlug ? { slug: r.cakeSlug, title: r.cakeTitle! } : null,
          imagesByQuote.get(r.quote.id) ?? [],
        ),
      ),
      total: total?.n ?? 0,
      counts,
    };
  }

  async get(id: number): Promise<AdminQuoteDto> {
    const [row] = await this.db
      .select({ quote: quoteRequests, cakeSlug: cakes.slug, cakeTitle: cakes.title })
      .from(quoteRequests)
      .leftJoin(cakes, eq(quoteRequests.cakeId, cakes.id))
      .where(eq(quoteRequests.id, id))
      .limit(1);
    if (!row) throw new NotFoundException('Request not found.');
    const images = (await this.imagesFor([id])).get(id) ?? [];
    return this.toDto(
      row.quote,
      row.cakeSlug ? { slug: row.cakeSlug, title: row.cakeTitle! } : null,
      images,
    );
  }

  async update(
    id: number,
    patch: { status?: QuoteStatus; adminNotes?: string },
  ): Promise<AdminQuoteDto> {
    const updated = await this.db
      .update(quoteRequests)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(quoteRequests.id, id))
      .returning({ id: quoteRequests.id });
    if (updated.length === 0) throw new NotFoundException('Request not found.');
    return this.get(id);
  }

  /** Deletes a request and its pictures for good (for example when a customer asks for their data to be erased). */
  async remove(id: number): Promise<void> {
    const pictures = await this.db
      .select({ key: quoteImages.storageKey })
      .from(quoteImages)
      .where(eq(quoteImages.quoteId, id));
    const deleted = await this.db
      .delete(quoteRequests)
      .where(eq(quoteRequests.id, id))
      .returning({ id: quoteRequests.id });
    if (deleted.length === 0) throw new NotFoundException('Request not found.');
    await this.storage.remove('private', ...pictures.map((p) => p.key));
  }

  async imageKey(quoteId: number, imageId: number): Promise<string> {
    const [img] = await this.db
      .select({ key: quoteImages.storageKey })
      .from(quoteImages)
      .where(and(eq(quoteImages.id, imageId), eq(quoteImages.quoteId, quoteId)))
      .limit(1);
    if (!img) throw new NotFoundException('Picture not found.');
    return img.key;
  }

  private async imagesFor(ids: number[]) {
    const map = new Map<number, (typeof quoteImages.$inferSelect)[]>();
    if (ids.length === 0) return map;
    const rows = await this.db
      .select()
      .from(quoteImages)
      .where(sql`${quoteImages.quoteId} in ${ids}`)
      .orderBy(quoteImages.id);
    for (const r of rows) map.set(r.quoteId, [...(map.get(r.quoteId) ?? []), r]);
    return map;
  }

  private toDto(
    q: QuoteRow,
    cake: { slug: string; title: string } | null,
    images: (typeof quoteImages.$inferSelect)[],
  ): AdminQuoteDto {
    return {
      id: q.id,
      reference: quoteReference(q.id),
      status: q.status,
      occasion: q.occasion,
      tiers: q.tiers,
      flavour: q.flavour,
      colour: q.colour,
      inscription: q.inscription,
      neededOn: q.neededOn,
      phone: q.phone,
      name: q.name,
      cake,
      adminNotes: q.adminNotes,
      createdAt: q.createdAt.toISOString(),
      images: images.map((i) => ({
        id: i.id,
        url: `/api/admin/quotes/${q.id}/images/${i.id}`,
        width: i.width,
        height: i.height,
      })),
    };
  }
}
