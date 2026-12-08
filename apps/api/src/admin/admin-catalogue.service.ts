import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, count, desc, eq, sql } from 'drizzle-orm';
import {
  slugify,
  type AdminCakeDto,
  type AdminCategoryDto,
  type AdminFlavourDto,
} from '@chachas/shared';
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { z } from 'zod';
import type {
  cakeInputSchema,
  cakeUpdateSchema,
  categoryInputSchema,
  categoryUpdateSchema,
  flavourInputSchema,
  flavourUpdateSchema,
} from '@chachas/shared';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { cakes, categories, flavours } from '../db/schema';
import { toCakeDto } from '../catalog/mappers';
import { validationError } from '../common/zod-validation.pipe';
import {
  processCakePhoto,
  processCakeThumb,
  UnsupportedImageError,
} from '../images/image-processing';
import { StorageService } from '../storage/storage.service';

type CakeInput = z.output<typeof cakeInputSchema>;
type CakeUpdate = z.output<typeof cakeUpdateSchema>;
type CategoryInput = z.output<typeof categoryInputSchema>;
type CategoryUpdate = z.output<typeof categoryUpdateSchema>;
type FlavourInput = z.output<typeof flavourInputSchema>;
type FlavourUpdate = z.output<typeof flavourUpdateSchema>;

@Injectable()
export class AdminCatalogueService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StorageService,
  ) {}

  /* ------------------------------ cakes ------------------------------ */

  async listCakes(): Promise<AdminCakeDto[]> {
    return this.loadCakes();
  }

  async createCake(input: CakeInput, file?: Express.Multer.File): Promise<AdminCakeDto> {
    if (!file) throw validationError({ image: 'Add a photo of the cake.' });
    const category = await this.categoryBySlug(input.categorySlug);
    const photo = await this.processPhoto(file);
    const slug = await this.uniqueSlug(cakes, cakes.slug, slugify(input.title) || 'cake');
    const keys = await this.storePhoto(slug, photo);

    const [row] = await this.db
      .insert(cakes)
      .values({
        slug,
        categoryId: category.id,
        title: input.title,
        description: input.description,
        imageAlt: input.imageAlt,
        quoteOnly: input.quoteOnly,
        status: input.status,
        objectPosition: input.objectPosition,
        ...keys.values,
      })
      .returning({ id: cakes.id });

    if (input.useAsCover) {
      await this.db
        .update(categories)
        .set({ coverCakeId: row!.id })
        .where(eq(categories.id, category.id));
    }
    return this.getCake(row!.id);
  }

  async updateCake(
    id: number,
    input: CakeUpdate,
    file?: Express.Multer.File,
  ): Promise<AdminCakeDto> {
    const [current] = await this.db.select().from(cakes).where(eq(cakes.id, id)).limit(1);
    if (!current) throw new NotFoundException('Cake not found.');

    const values: Partial<typeof cakes.$inferInsert> = { updatedAt: new Date() };
    if (input.title !== undefined) values.title = input.title;
    if (input.description !== undefined) values.description = input.description;
    if (input.imageAlt !== undefined) values.imageAlt = input.imageAlt;
    if (input.quoteOnly !== undefined) values.quoteOnly = input.quoteOnly;
    if (input.status !== undefined) values.status = input.status;
    if (input.objectPosition !== undefined) values.objectPosition = input.objectPosition;

    let targetCategoryId = current.categoryId;
    if (input.categorySlug !== undefined) {
      targetCategoryId = (await this.categoryBySlug(input.categorySlug)).id;
      values.categoryId = targetCategoryId;
    }

    let oldKeys: string[] = [];
    if (file) {
      const photo = await this.processPhoto(file);
      // The slug (and so the page URL) stays stable when a title is edited; new files get new names.
      const keys = await this.storePhoto(current.slug, photo);
      Object.assign(values, keys.values);
      oldKeys = [current.imageKey, current.thumbKey];
    }

    await this.db.update(cakes).set(values).where(eq(cakes.id, id));
    if (oldKeys.length) await this.storage.remove('public', ...oldKeys);

    // A cake moved to another collection can no longer be the cover of the old one.
    if (targetCategoryId !== current.categoryId) {
      await this.db
        .update(categories)
        .set({ coverCakeId: null })
        .where(eq(categories.coverCakeId, id));
    }
    if (input.useAsCover === true) {
      await this.db
        .update(categories)
        .set({ coverCakeId: id })
        .where(eq(categories.id, targetCategoryId));
    } else if (input.useAsCover === false) {
      await this.db
        .update(categories)
        .set({ coverCakeId: null })
        .where(eq(categories.coverCakeId, id));
    }
    return this.getCake(id);
  }

  async deleteCake(id: number): Promise<void> {
    const [row] = await this.db.delete(cakes).where(eq(cakes.id, id)).returning();
    if (!row) throw new NotFoundException('Cake not found.');
    await this.storage.remove('public', row.imageKey, row.thumbKey);
  }

  /* --------------------------- collections --------------------------- */

  async listCategories(): Promise<AdminCategoryDto[]> {
    const rows = await this.db
      .select({
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
        blurb: categories.blurb,
        sortOrder: categories.sortOrder,
        cakeCount: count(cakes.id),
      })
      .from(categories)
      .leftJoin(cakes, eq(cakes.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    return rows;
  }

  async createCategory(input: CategoryInput): Promise<AdminCategoryDto> {
    const slug = await this.uniqueSlug(
      categories,
      categories.slug,
      slugify(input.name) || 'collection',
    );
    const [{ max } = { max: 0 }] = await this.db
      .select({ max: sql<number>`coalesce(max(${categories.sortOrder}), 0)::int` })
      .from(categories);
    const [row] = await this.db
      .insert(categories)
      .values({ slug, name: input.name, blurb: input.blurb, sortOrder: max + 1 })
      .returning();
    return {
      id: row!.id,
      slug: row!.slug,
      name: row!.name,
      blurb: row!.blurb,
      sortOrder: row!.sortOrder,
      cakeCount: 0,
    };
  }

  /** The slug (and so the page address) stays the same when a collection is renamed. */
  async updateCategory(id: number, input: CategoryUpdate): Promise<AdminCategoryDto> {
    if (Object.keys(input).length === 0) throw validationError({ _: 'Nothing to update.' });
    const updated = await this.db
      .update(categories)
      .set(input)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    if (updated.length === 0) throw new NotFoundException('Collection not found.');
    return this.getCategory(id);
  }

  async moveCategory(id: number, direction: 'up' | 'down'): Promise<AdminCategoryDto[]> {
    await this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(categories)
        .orderBy(asc(categories.sortOrder), asc(categories.id));
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) throw new NotFoundException('Collection not found.');
      const j = direction === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= rows.length) return;
      // Renumber the whole list so the swap is unambiguous even if sort orders were tied.
      const order = rows.map((r) => r.id);
      [order[i], order[j]] = [order[j]!, order[i]!];
      for (const [pos, cid] of order.entries()) {
        await tx
          .update(categories)
          .set({ sortOrder: pos + 1 })
          .where(eq(categories.id, cid));
      }
    });
    return this.listCategories();
  }

  async deleteCategory(id: number): Promise<void> {
    const [{ n } = { n: 0 }] = await this.db
      .select({ n: count() })
      .from(cakes)
      .where(eq(cakes.categoryId, id));
    if (n > 0) {
      throw new ConflictException(
        'This collection still has cakes in it. Move or delete them first.',
      );
    }
    const deleted = await this.db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    if (deleted.length === 0) throw new NotFoundException('Collection not found.');
  }

  private async getCategory(id: number): Promise<AdminCategoryDto> {
    const found = (await this.listCategories()).find((c) => c.id === id);
    if (!found) throw new NotFoundException('Collection not found.');
    return found;
  }

  private async getCake(id: number): Promise<AdminCakeDto> {
    const found = (await this.loadCakes()).find((c) => c.id === id);
    if (!found) throw new NotFoundException('Cake not found.');
    return found;
  }

  private async loadCakes(): Promise<AdminCakeDto[]> {
    const rows = await this.db
      .select({
        cake: cakes,
        categorySlug: categories.slug,
        categoryName: categories.name,
        coverCakeId: categories.coverCakeId,
      })
      .from(cakes)
      .innerJoin(categories, eq(cakes.categoryId, categories.id))
      .orderBy(desc(cakes.createdAt), desc(cakes.id));
    return rows.map((r) => ({
      ...toCakeDto(r.cake, r.categorySlug),
      id: r.cake.id,
      status: r.cake.status,
      categoryName: r.categoryName,
      isCover: r.coverCakeId === r.cake.id,
      createdAt: r.cake.createdAt.toISOString(),
    }));
  }

  private async categoryBySlug(slug: string) {
    const [c] = await this.db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
    if (!c) throw validationError({ categorySlug: 'Choose a collection from the list.' });
    return c;
  }

  private async processPhoto(file: Express.Multer.File) {
    try {
      const [full, thumb] = await Promise.all([
        processCakePhoto(file.buffer),
        processCakeThumb(file.buffer),
      ]);
      return { full, thumb };
    } catch (err) {
      if (err instanceof UnsupportedImageError) throw validationError({ image: err.message });
      throw err;
    }
  }

  private async storePhoto(
    slug: string,
    photo: {
      full: { data: Buffer; width: number; height: number };
      thumb: { data: Buffer; width: number; height: number };
    },
  ) {
    const name = `${slug}-${StorageService.randomId(4)}.jpg`;
    const imageKey = `cakes/${name}`;
    const thumbKey = `cakes/thumbs/${name}`;
    await this.storage.put('public', imageKey, photo.full.data);
    await this.storage.put('public', thumbKey, photo.thumb.data);
    return {
      values: {
        imageKey,
        thumbKey,
        imageWidth: photo.full.width,
        imageHeight: photo.full.height,
        thumbWidth: photo.thumb.width,
        thumbHeight: photo.thumb.height,
      },
    };
  }

  /* ----------------------------- flavours ----------------------------- */

  async listFlavours(): Promise<AdminFlavourDto[]> {
    const rows = await this.db
      .select()
      .from(flavours)
      .orderBy(asc(flavours.sortOrder), asc(flavours.id));
    return rows.map(this.flavourDto);
  }

  async createFlavour(input: FlavourInput): Promise<AdminFlavourDto> {
    const slug = await this.uniqueSlug(flavours, flavours.slug, slugify(input.name) || 'flavour');
    const all = await this.db.select({ s: flavours.sortOrder }).from(flavours);
    const sortOrder = Math.max(0, ...all.map((f) => f.s)) + 1;
    const [row] = await this.db
      .insert(flavours)
      .values({ ...input, slug, sortOrder })
      .returning();
    return this.flavourDto(row!);
  }

  async updateFlavour(id: number, input: FlavourUpdate): Promise<AdminFlavourDto> {
    if (Object.keys(input).length === 0) throw validationError({ _: 'Nothing to update.' });
    const [row] = await this.db.update(flavours).set(input).where(eq(flavours.id, id)).returning();
    if (!row) throw new NotFoundException('Flavour not found.');
    return this.flavourDto(row);
  }

  private flavourDto = (f: typeof flavours.$inferSelect): AdminFlavourDto => ({
    id: f.id,
    slug: f.slug,
    name: f.name,
    tagline: f.tagline,
    pricePerKg: f.pricePerKg,
    active: f.active,
  });

  /* ------------------------------ helpers ------------------------------ */

  /** "rose-gold" -> "rose-gold", or "rose-gold-2" if taken. */
  private async uniqueSlug(table: PgTable, column: AnyPgColumn, base: string): Promise<string> {
    const taken = await this.db
      .select({ slug: sql<string>`${column}` })
      .from(table)
      .where(sql`${column} = ${base} or ${column} like ${`${base}-%`}`);
    const used = new Set(taken.map((t) => t.slug));
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  }
}
