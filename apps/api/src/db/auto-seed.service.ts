import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { count } from 'drizzle-orm';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { StorageService } from '../storage/storage.service';
import type { Db } from './db';
import { DB } from './db.tokens';
import { categories } from './schema';
import { runSeed } from './seed';

/**
 * Development convenience: an empty database gets the starter catalogue on first start.
 * (The embedded dev database lives inside this process, so seeding from a second terminal
 * would not be seen. In production, run `npm run db:seed:prod` once instead.)
 */
@Injectable()
export class AutoSeedService implements OnApplicationBootstrap {
  private readonly log = new Logger(AutoSeedService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly cfg: AppConfig,
    private readonly storage: StorageService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.cfg.autoSeed) return;
    const [row] = await this.db.select({ n: count() }).from(categories);
    if (row && row.n > 0) return;
    await runSeed(this.db, this.storage, (m) => this.log.log(m));
  }
}
