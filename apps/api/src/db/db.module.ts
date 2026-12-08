import {
  Global,
  Inject,
  Injectable,
  Module,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { createDb, Db, DbHandle } from './db';
import { DB, DB_HANDLE } from './db.tokens';

export { DB, DB_HANDLE } from './db.tokens';

@Injectable()
class DbLifecycle implements OnModuleInit, OnApplicationShutdown {
  constructor(
    @Inject(DB_HANDLE) private readonly handle: DbHandle,
    @Inject(APP_CONFIG) private readonly cfg: AppConfig,
  ) {}

  /** Dev and tests migrate on boot. In production run `db:migrate` as a deploy step instead. */
  async onModuleInit(): Promise<void> {
    if (this.cfg.autoMigrate) await this.handle.migrate();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.handle.close();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: DB_HANDLE,
      inject: [APP_CONFIG],
      useFactory: (cfg: AppConfig) => createDb(cfg.databaseUrl),
    },
    { provide: DB, inject: [DB_HANDLE], useFactory: (h: DbHandle): Db => h.db },
    DbLifecycle,
  ],
  exports: [DB, DB_HANDLE],
})
export class DbModule {}
