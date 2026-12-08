import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { AppConfig, APP_CONFIG, loadConfig } from '../src/config/app-config';
import { DB } from '../src/db/db.module';
import type { Db } from '../src/db/db';
import { runSeed } from '../src/db/seed';
import { StorageService } from '../src/storage/storage.service';

export const ADMIN = { email: 'owner@example.com', password: 'correct-horse-battery' };

/** Stand-in for the Vite build: just the placeholders the server injects into. */
const TEMPLATE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<!--app-head-->
</head><body><!--app-noscript--><div id="root"></div></body></html>`;

export interface TestApp {
  app: INestApplication;
  cfg: AppConfig;
  db: Db;
  dir: string;
  close(): Promise<void>;
}

/** Boots the real app against an in-memory Postgres, with the starter catalogue seeded. */
export async function createTestApp(env: Record<string, string> = {}): Promise<TestApp> {
  const dir = mkdtempSync(join(tmpdir(), 'chachas-test-'));
  const webDist = join(dir, 'web');
  mkdirSync(webDist, { recursive: true });
  writeFileSync(join(webDist, 'index.html'), TEMPLATE);

  const cfg = loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: 'pglite://memory',
    UPLOADS_DIR: join(dir, 'uploads'),
    WEB_DIST_DIR: webDist,
    JWT_SECRET: 'test-secret-test-secret-test-secret-123',
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
    SITE_URL: 'http://localhost:3000',
    ...env,
  });

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(APP_CONFIG)
    .useValue(cfg)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app as NestExpressApplication, cfg);
  await app.init();

  const db = app.get<Db>(DB);
  await runSeed(db, app.get(StorageService));

  return {
    app,
    cfg,
    db,
    dir,
    close: async () => {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** A real, decodable image so the server's validation has something genuine to inspect. */
export const makePng = (w = 64, h = 48) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#d98aa0' } })
    .png()
    .toBuffer();

export const futureDate = (days = 14): string => {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
};

export const validQuote = (over: Record<string, string> = {}) => ({
  occasion: 'Birthday',
  tiers: '2',
  flavour: 'vanilla',
  colour: 'Blush',
  inscription: 'Happy Birthday Amina',
  neededOn: futureDate(),
  phone: '0712 345 678',
  name: 'Amina',
  ...over,
});
