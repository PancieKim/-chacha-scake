import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type Db = PgDatabase<any, typeof schema>; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface DbHandle {
  db: Db;
  /** Applies pending SQL migrations from apps/api/drizzle. */
  migrate(): Promise<void>;
  close(): Promise<void>;
}

const migrationsFolder = join(__dirname, '../../drizzle');

/**
 * One factory, two engines:
 *  - postgres://…  -> node-postgres pool (production, docker-compose)
 *  - pglite://memory | pglite://<dir> -> embedded Postgres (zero-setup dev and tests)
 * Both speak the same Postgres dialect, so the schema and queries are identical.
 */
export async function createDb(url: string): Promise<DbHandle> {
  if (url.startsWith('pglite://')) {
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
      import('@electric-sql/pglite'),
      import('drizzle-orm/pglite'),
      import('drizzle-orm/pglite/migrator'),
    ]);
    const target = url.slice('pglite://'.length);
    const inMemory = target === 'memory' || target === '';
    // PGlite does not create missing parent folders, which a fresh clone won't have yet.
    if (!inMemory) mkdirSync(dirname(target), { recursive: true });
    const client = inMemory ? new PGlite() : new PGlite(target);
    const db = drizzle(client, { schema });
    return {
      db: db as unknown as Db,
      migrate: () => migrate(db, { migrationsFolder }),
      close: () => client.close(),
    };
  }

  const [{ Pool }, { drizzle }, { migrate }] = await Promise.all([
    import('pg'),
    import('drizzle-orm/node-postgres'),
    import('drizzle-orm/node-postgres/migrator'),
  ]);
  const pool = new Pool({ connectionString: url, max: 10 });
  const db = drizzle(pool, { schema });
  return {
    db: db as unknown as Db,
    migrate: () => migrate(db, { migrationsFolder }),
    close: () => pool.end(),
  };
}
