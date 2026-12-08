import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { loadConfig, loadDotEnv } from '../config/app-config';
import { createStorageBackend } from '../storage/create-backend';
import type { StorageBackend } from '../storage/storage.types';
import { createDb, type Db } from './db';
import { cakes, categories, flavours } from './schema';
import { SEED_CAKES, SEED_CATEGORIES, SEED_FLAVOURS } from './seed-data';

const SEED_DIR = join(__dirname, '../../seed');

/**
 * Inserts the starter catalogue. Idempotent and non-destructive: rows that already exist
 * (matched by slug) are left alone, so prices and photos edited in the admin survive a re-run.
 */
export async function runSeed(
  db: Db,
  storage: StorageBackend,
  log: (msg: string) => void = () => {},
) {
  const newCategories = await db
    .insert(categories)
    .values(SEED_CATEGORIES.map(({ coverCake: _c, ...c }) => c))
    .onConflictDoNothing()
    .returning({ slug: categories.slug });

  const newFlavours = await db
    .insert(flavours)
    .values(SEED_FLAVOURS)
    .onConflictDoNothing()
    .returning({ slug: flavours.slug });

  const catRows = await db.select().from(categories);
  const catId = new Map(catRows.map((c) => [c.slug, c.id]));

  const now = Date.now();
  let addedCakes = 0;

  for (const [i, c] of SEED_CAKES.entries()) {
    const [existing] = await db
      .select({ id: cakes.id })
      .from(cakes)
      .where(eq(cakes.slug, c.slug))
      .limit(1);
    if (existing) continue;

    const imageKey = `cakes/${c.file}`;
    const thumbKey = `cakes/thumbs/${c.file}`;
    const [image, thumbnail] = await Promise.all([
      readFile(join(SEED_DIR, 'images', c.file)),
      readFile(join(SEED_DIR, 'images/thumbs', c.file)),
    ]);
    await storage.put('public', imageKey, image);
    await storage.put('public', thumbKey, thumbnail);
    const [full, thumb] = await Promise.all([sharp(image).metadata(), sharp(thumbnail).metadata()]);

    await db.insert(cakes).values({
      slug: c.slug,
      categoryId: catId.get(c.category)!,
      title: c.title,
      description: c.description,
      imageAlt: c.imageAlt,
      quoteOnly: c.quoteOnly,
      status: 'published',
      imageKey,
      thumbKey,
      imageWidth: full.width!,
      imageHeight: full.height!,
      thumbWidth: thumb.width!,
      thumbHeight: thumb.height!,
      objectPosition: c.objectPosition,
      // Back-dated so "newest first" reproduces the original order.
      createdAt: new Date(now - i * 60_000),
    });
    addedCakes++;
  }

  // Curated collection covers, only for collections created by this run.
  for (const created of newCategories) {
    const seedCat = SEED_CATEGORIES.find((c) => c.slug === created.slug);
    if (!seedCat?.coverCake) continue;
    const [cover] = await db
      .select({ id: cakes.id })
      .from(cakes)
      .where(eq(cakes.slug, seedCat.coverCake))
      .limit(1);
    if (cover)
      await db
        .update(categories)
        .set({ coverCakeId: cover.id })
        .where(eq(categories.slug, created.slug));
  }

  log(
    `Seed: +${newCategories.length} collections, +${newFlavours.length} flavours, +${addedCakes} cakes.`,
  );
}

async function main() {
  loadDotEnv();
  const cfg = loadConfig();
  const handle = await createDb(cfg.databaseUrl);
  await handle.migrate();
  await runSeed(handle.db, createStorageBackend(cfg, handle.db), console.log);
  await handle.close();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
