import { loadConfig } from './app-config';
import { describeConfig } from './startup-summary';

const prod = {
  NODE_ENV: 'production',
  JWT_SECRET: 'x'.repeat(40),
  DATABASE_URL: 'postgres://u:p@h/db',
};

describe('describeConfig', () => {
  it('is quiet in development', () => {
    expect(describeConfig(loadConfig({})).warnings).toEqual([]);
  });

  it('warns about a production setup that would lose photos or miss new requests', () => {
    const w = describeConfig(loadConfig({ ...prod, STORAGE_DRIVER: 'disk' })).warnings.join(' | ');
    expect(w).toMatch(/Email alerts are off/);
    expect(w).toMatch(/persistent disk/);
    expect(
      describeConfig(loadConfig({ ...prod, DATABASE_URL: 'pglite://memory' })).warnings.join(),
    ).toMatch(/embedded development database/);
  });

  it('lists what is still missing for a live launch, and nothing once complete', () => {
    const live = { ...prod, SEO_INDEXING: 'true', SITE_URL: 'https://cakes.example' };
    const missing = describeConfig(loadConfig(live)).warnings.join(' | ');
    expect(missing).toMatch(/BUSINESS_TOWN/);
    expect(missing).toMatch(/SOCIAL_LINKS/);
    expect(missing).toMatch(/TRUST_PROXY/);

    const done = describeConfig(
      loadConfig({
        ...live,
        SMTP_URL: 'smtps://u:p@smtp.example.com:465',
        BUSINESS_TOWN: 'Nairobi',
        SOCIAL_LINKS: 'https://www.instagram.com/x',
        GOOGLE_SITE_VERIFICATION: 'abcdefghij1234567890',
        TRUST_PROXY: '1',
      }),
    );
    expect(done.warnings).toEqual([]);
  });
});
