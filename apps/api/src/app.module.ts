import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CatalogueModule } from './catalog/catalogue.module';
import { APP_CONFIG, AppConfig } from './config/app-config';
import { ConfigModule } from './config/config.module';
import { AutoSeedModule } from './db/auto-seed.module';
import { DbModule } from './db/db.module';
import { HealthModule } from './health/health.module';
import { NotifierModule } from './notifications/notifier.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { QuotesModule } from './quotes/quotes.module';
import { ReviewsModule } from './reviews/reviews.module';
import { SeoModule } from './seo/seo.module';
import { SiteModule } from './site/site.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (cfg: AppConfig) => ({
        throttlers: [{ ttl: 60_000, limit: 120 }],
        skipIf: () => cfg.isTest,
      }),
    }),
    DbModule,
    StorageModule,
    NotifierModule,
    AutoSeedModule,
    AuthModule,
    CatalogueModule,
    QuotesModule,
    NewsletterModule,
    ReviewsModule,
    AdminModule,
    HealthModule,
    SiteModule,
    // Last: its catch-all route serves the SPA for anything the modules above did not handle.
    SeoModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
