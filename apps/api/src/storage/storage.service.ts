import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import type { Db } from '../db/db';
import { DB } from '../db/db.tokens';
import { createStorageBackend } from './create-backend';
import type { StorageBackend, Visibility } from './storage.types';

/** The app's single entry point for files. Which backend sits behind it is a config choice. */
@Injectable()
export class StorageService implements StorageBackend {
  private readonly backend: StorageBackend;

  constructor(@Inject(APP_CONFIG) cfg: AppConfig, @Inject(DB) db: Db) {
    this.backend = createStorageBackend(cfg, db);
  }

  put(visibility: Visibility, key: string, data: Buffer) {
    return this.backend.put(visibility, key, data);
  }
  get(visibility: Visibility, key: string) {
    return this.backend.get(visibility, key);
  }
  exists(visibility: Visibility, key: string) {
    return this.backend.exists(visibility, key);
  }
  remove(visibility: Visibility, ...keys: string[]) {
    return this.backend.remove(visibility, ...keys);
  }
  removePrefix(visibility: Visibility, prefix: string) {
    return this.backend.removePrefix(visibility, prefix);
  }

  static randomId(bytes = 6): string {
    return randomBytes(bytes).toString('hex');
  }
}
