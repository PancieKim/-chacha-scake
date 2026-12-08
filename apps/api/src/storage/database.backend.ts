import { and, eq, like } from 'drizzle-orm';
import type { Db } from '../db/db';
import { storedFiles } from '../db/schema';
import { assertSafeKey, type StorageBackend, type Visibility } from './storage.types';

/**
 * Stores files inside Postgres. The default: it works on any host (including ones whose disk is
 * wiped on every deploy), and database backups automatically include every photo.
 */
export class DatabaseBackend implements StorageBackend {
  constructor(private readonly db: Db) {}

  async put(visibility: Visibility, key: string, data: Buffer): Promise<void> {
    assertSafeKey(key);
    await this.db
      .insert(storedFiles)
      .values({ visibility, key, data, size: data.length })
      .onConflictDoUpdate({
        target: [storedFiles.visibility, storedFiles.key],
        set: { data, size: data.length },
      });
  }

  async get(visibility: Visibility, key: string): Promise<Buffer | null> {
    assertSafeKey(key);
    const [row] = await this.db
      .select({ data: storedFiles.data })
      .from(storedFiles)
      .where(and(eq(storedFiles.visibility, visibility), eq(storedFiles.key, key)))
      .limit(1);
    return row ? row.data : null;
  }

  async exists(visibility: Visibility, key: string): Promise<boolean> {
    assertSafeKey(key);
    const [row] = await this.db
      .select({ key: storedFiles.key })
      .from(storedFiles)
      .where(and(eq(storedFiles.visibility, visibility), eq(storedFiles.key, key)))
      .limit(1);
    return !!row;
  }

  async remove(visibility: Visibility, ...keys: string[]): Promise<void> {
    for (const key of keys) {
      assertSafeKey(key);
      await this.db
        .delete(storedFiles)
        .where(and(eq(storedFiles.visibility, visibility), eq(storedFiles.key, key)));
    }
  }

  async removePrefix(visibility: Visibility, prefix: string): Promise<void> {
    assertSafeKey(prefix);
    // Keys are restricted to [a-z0-9_.-/], so LIKE wildcards ("%", "_") cannot be smuggled in
    // except "_", which we escape.
    const safe = prefix.replace(/_/g, '\\_');
    await this.db
      .delete(storedFiles)
      .where(and(eq(storedFiles.visibility, visibility), like(storedFiles.key, `${safe}%`)));
  }
}
