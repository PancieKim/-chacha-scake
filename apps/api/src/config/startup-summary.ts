import type { AppConfig } from './app-config';

/** A plain-language picture of how the site is configured, logged at startup. */
export function describeConfig(cfg: AppConfig): { lines: string[]; warnings: string[] } {
  const lines = [
    `mode: ${cfg.env}, site address ${cfg.siteUrl}`,
    `search engines: ${cfg.seoIndexing ? 'LIVE (indexable)' : 'PREVIEW (hidden from Google)'}`,
    `photo storage: ${cfg.storageDriver === 'disk' ? `folder ${cfg.uploadsDir}` : 'database'}`,
    `email alerts: ${cfg.smtpUrl ? 'on' : 'off'}`,
  ];

  const warnings: string[] = [];
  if (cfg.isProd && !cfg.smtpUrl) {
    warnings.push(
      'Email alerts are off (SMTP_URL not set): new requests and reviews only show in the admin.',
    );
  }
  if (cfg.isProd && cfg.storageDriver === 'disk') {
    warnings.push(
      `Photos are stored in ${cfg.uploadsDir}. Make sure that folder is on a persistent disk and backed up.`,
    );
  }
  if (cfg.isProd && cfg.databaseUrl.startsWith('pglite://')) {
    warnings.push(
      'DATABASE_URL points at the embedded development database. Use a real Postgres in production.',
    );
  }
  if (cfg.seoIndexing) {
    if (!cfg.businessTown)
      warnings.push('Live mode: BUSINESS_TOWN is not set (helps local search).');
    if (cfg.socialLinks.length === 0)
      warnings.push('Live mode: SOCIAL_LINKS is empty, so social handles are not clickable.');
    if (!cfg.googleVerification)
      warnings.push(
        'Live mode: GOOGLE_SITE_VERIFICATION is not set (needed only for the HTML-tag method).',
      );
    if (cfg.trustProxy === 0)
      warnings.push(
        'Live mode: TRUST_PROXY=0. Behind a host or proxy, set it to 1 so rate limits see real visitors.',
      );
  }
  return { lines, warnings };
}
