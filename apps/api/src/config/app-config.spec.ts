import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from './app-config';

/** Minimal .env parser, enough to load the shipped example the way a user would copy it. */
const parseEnvFile = (text: string) =>
  Object.fromEntries(
    text
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.trim().startsWith('#'))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
  );

describe('loadConfig', () => {
  it('accepts .env.example exactly as shipped: blank optional values mean "not set"', () => {
    const example = parseEnvFile(readFileSync(join(__dirname, '../../.env.example'), 'utf8'));
    const cfg = loadConfig(example);
    expect(cfg.googleVerification).toBeUndefined();
    expect(cfg.notifyEmail).toBeUndefined();
    expect(cfg.adminPassword).toBeUndefined();
    expect(cfg.socialLinks).toEqual([]);
    expect(cfg.autoSeed).toBe(true); // development default
  });

  it('treats whitespace-only values as not set', () => {
    expect(loadConfig({ ADMIN_PASSWORD: '   ', NOTIFY_EMAIL: ' ' }).adminPassword).toBeUndefined();
  });

  it('still rejects genuinely bad values with a readable message', () => {
    expect(() => loadConfig({ ADMIN_PASSWORD: 'short' })).toThrow(
      /ADMIN_PASSWORD must be at least 12/,
    );
    expect(() => loadConfig({ GOOGLE_SITE_VERIFICATION: '<script>' })).toThrow(
      /GOOGLE_SITE_VERIFICATION/,
    );
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET is required/);
  });
});
