import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

export const APP_CONFIG = 'APP_CONFIG';

const bool = z.enum(['true', 'false', '1', '0']).transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** postgres://… in production; pglite://memory or pglite://./path for zero-setup dev and tests. */
  DATABASE_URL: z.string().default('pglite://./.data/pglite'),
  DB_AUTO_MIGRATE: bool.optional(),
  /** Load the starter catalogue when the database is empty. Default: on in development, off in production. */
  AUTO_SEED: bool.optional(),
  /** Where photos live. "database" works on any host; "disk" needs a persistent folder (UPLOADS_DIR). */
  STORAGE_DRIVER: z.enum(['database', 'disk']).default('database'),
  UPLOADS_DIR: z.string().default('./uploads'),
  /** Public origin of the site, no trailing slash. Used for canonical URLs, sitemap and emails. */
  SITE_URL: z.string().url().default('http://localhost:5173'),
  /** false = "preview": noindex everywhere and robots.txt blocks all. true = live and indexable. */
  SEO_INDEXING: bool.default('false'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters').optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(12, 'ADMIN_PASSWORD must be at least 12 characters').optional(),
  WEB_DIST_DIR: z.string().optional(),
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  NOTIFY_EMAIL: z.string().email().optional(),
  /** Number of reverse proxies in front of the app (so rate limits see real client IPs). */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  /** Search Console / Bing Webmaster verification tokens (the content="…" value only). */
  GOOGLE_SITE_VERIFICATION: z
    .string()
    .regex(/^[A-Za-z0-9_-]{10,120}$/, 'paste only the token')
    .optional(),
  BING_SITE_VERIFICATION: z
    .string()
    .regex(/^[A-Za-z0-9_-]{10,120}$/, 'paste only the token')
    .optional(),
  /** Comma-separated profile URLs (Instagram, Facebook, TikTok, Google Business Profile). */
  SOCIAL_LINKS: z.string().optional(),
  /** Town the business serves, e.g. "Nairobi". Adds local-search signals once confirmed. */
  BUSINESS_TOWN: z.string().max(80).optional(),
});

export interface AppConfig {
  env: 'development' | 'test' | 'production';
  isProd: boolean;
  isTest: boolean;
  port: number;
  databaseUrl: string;
  autoMigrate: boolean;
  autoSeed: boolean;
  storageDriver: 'database' | 'disk';
  uploadsDir: string;
  siteUrl: string;
  seoIndexing: boolean;
  secureCookies: boolean;
  jwtSecret: string;
  adminEmail?: string;
  adminPassword?: string;
  webDistDir: string | null;
  smtpUrl?: string;
  mailFrom: string;
  notifyEmail?: string;
  trustProxy: number;
  googleVerification?: string;
  bingVerification?: string;
  socialLinks: string[];
  businessTown?: string;
}

/** Parses and validates the environment once, failing fast with a readable message. */
export function loadConfig(raw: Record<string, string | undefined> = process.env): AppConfig {
  // A blank line in .env ("NOTIFY_EMAIL=") means "not set", not "set to an empty string".
  const env = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== undefined && v.trim() !== ''),
  );
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === 'production';
  const isTest = e.NODE_ENV === 'test';

  if (isProd && !e.JWT_SECRET) throw new Error('JWT_SECRET is required in production.');
  const siteUrl = e.SITE_URL.replace(/\/+$/, '');
  if (e.SEO_INDEXING && !siteUrl.startsWith('https://')) {
    throw new Error('SEO_INDEXING=true requires SITE_URL to be an https:// address.');
  }

  const defaultDist = resolve(__dirname, '../../../web/dist');
  const dist = e.WEB_DIST_DIR ? resolve(e.WEB_DIST_DIR) : defaultDist;

  return {
    env: e.NODE_ENV,
    isProd,
    isTest,
    port: e.PORT,
    databaseUrl: e.DATABASE_URL,
    autoMigrate: e.DB_AUTO_MIGRATE ?? !isProd,
    autoSeed: e.AUTO_SEED ?? (!isProd && !isTest),
    storageDriver: e.STORAGE_DRIVER,
    uploadsDir: resolve(e.UPLOADS_DIR),
    siteUrl,
    seoIndexing: e.SEO_INDEXING,
    secureCookies: siteUrl.startsWith('https://'),
    jwtSecret: e.JWT_SECRET ?? 'dev-only-secret-change-me-dev-only-secret',
    adminEmail: e.ADMIN_EMAIL?.toLowerCase(),
    adminPassword: e.ADMIN_PASSWORD,
    webDistDir: existsSync(join(dist, 'index.html')) ? dist : null,
    smtpUrl: e.SMTP_URL,
    mailFrom: e.MAIL_FROM ?? `"@chacha'scakes" <no-reply@localhost>`,
    notifyEmail: e.NOTIFY_EMAIL,
    trustProxy: e.TRUST_PROXY,
    googleVerification: e.GOOGLE_SITE_VERIFICATION,
    bingVerification: e.BING_SITE_VERIFICATION,
    socialLinks: (e.SOCIAL_LINKS ?? '')
      .split(',')
      .map((u) => u.trim())
      .filter((u) => /^https:\/\//.test(u)),
    businessTown: e.BUSINESS_TOWN?.trim() || undefined,
  };
}

/** Loads apps/api/.env into process.env if present (Node 22 built-in; no dotenv dependency). */
export function loadDotEnv(path = '.env'): void {
  try {
    process.loadEnvFile(path);
  } catch {
    /* no .env file: rely on the real environment */
  }
}
