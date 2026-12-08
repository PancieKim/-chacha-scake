import { Inject, Injectable } from '@nestjs/common';
import { asc, desc, eq } from 'drizzle-orm';
import type { CatalogueDto, CategoryDto } from '@chachas/shared';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { cakes, categories, flavours } from '../db/schema';
import { toCakeDto, toImageDto } from './mappers';

@Injectable()
export class CatalogueService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Everything the storefront needs to render and search, in one round trip.
   * At bakery scale (tens to low hundreds of cakes) this is far cheaper than many small
   * requests; paginate when the catalogue outgrows it.
   */
  async getCatalogue(): Promise<CatalogueDto> {
    const [cats, cakeRows, flavourRows] = await Promise.all([
      this.db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
      this.db
        .select({ cake: cakes, categorySlug: categories.slug })
        .from(cakes)
        .innerJoin(categories, eq(cakes.categoryId, categories.id))
        .where(eq(cakes.status, 'published'))
        .orderBy(desc(cakes.createdAt), desc(cakes.id)),
      this.db
        .select()
        .from(flavours)
        .where(eq(flavours.active, true))
        .orderBy(asc(flavours.sortOrder), asc(flavours.id)),
    ]);

    const cakeDtos = cakeRows.map((r) => toCakeDto(r.cake, r.categorySlug));
    const rowById = new Map(cakeRows.map((r) => [r.cake.id, r.cake]));

    const categoryDtos: CategoryDto[] = cats.map((c) => {
      const inCategory = cakeRows.filter((r) => r.categorySlug === c.slug);
      const coverRow =
        (c.coverCakeId != null ? rowById.get(c.coverCakeId) : undefined) ?? inCategory[0]?.cake;
      return {
        slug: c.slug,
        name: c.name,
        blurb: c.blurb,
        cakeCount: inCategory.length,
        cover: coverRow ? toImageDto(coverRow) : null,
      };
    });

    return {
      categories: categoryDtos,
      cakes: cakeDtos,
      flavours: flavourRows.map((f) => ({
        slug: f.slug,
        name: f.name,
        tagline: f.tagline,
        pricePerKg: f.pricePerKg,
      })),
    };
  }
}
