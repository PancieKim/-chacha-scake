import type { AppConfig } from '../config/app-config';
import type { Db } from '../db/db';
import { DatabaseBackend } from './database.backend';
import { DiskBackend } from './disk.backend';
import type { StorageBackend } from './storage.types';

/** Used by the Nest service and by the seed script (which runs outside Nest). */
export function createStorageBackend(
  cfg: Pick<AppConfig, 'storageDriver' | 'uploadsDir'>,
  db: Db,
): StorageBackend {
  return cfg.storageDriver === 'disk' ? new DiskBackend(cfg.uploadsDir) : new DatabaseBackend(db);
}
