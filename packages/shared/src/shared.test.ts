import { describe, expect, it } from 'vitest';
import {
  createQuoteRequestSchema,
  formatKes,
  normalisePhone,
  slugify,
  todayInNairobi,
} from './index.js';

describe('normalisePhone', () => {
  it.each([
    ['0714 662 284', '+254714662284'],
    ['0114-662-284', '+254114662284'],
    ['254714662284', '+254714662284'],
    ['+254 714 662 284', '+254714662284'],
    ['+44 7700 900123', '+447700900123'],
  ])('normalises %s', (input, expected) => expect(normalisePhone(input)).toBe(expected));

  it.each(['', 'abc', '12345', '0614662284', '+2540714662284'])('rejects %j', (input) =>
    expect(normalisePhone(input)).toBeNull(),
  );
});

describe('todayInNairobi', () => {
  it('uses Nairobi (UTC+3) rather than UTC', () => {
    // 22:30 UTC on 5 Dec is already 6 Dec in Nairobi.
    expect(todayInNairobi(new Date('2026-12-05T22:30:00Z'))).toBe('2026-12-06');
  });
});

describe('slugify', () => {
  it('strips accents and handles ampersands', () => {
    expect(slugify('Rose Gold Ombré')).toBe('rose-gold-ombre');
    expect(slugify('Ruby & Gold Leaf')).toBe('ruby-and-gold-leaf');
    expect(slugify('  Class of 2026: Slam Dunk! ')).toBe('class-of-2026-slam-dunk');
  });
});

describe('formatKes', () => {
  it('groups thousands', () => expect(formatKes(2800)).toBe('KES 2,800'));
});

describe('quote request schema', () => {
  const schema = createQuoteRequestSchema(() => '2026-12-06');
  const valid = {
    occasion: 'Birthday',
    tiers: '2',
    flavour: 'vanilla',
    colour: 'Blush',
    neededOn: '2026-12-20',
    phone: '0712 345 678',
  };

  it('parses a valid request and normalises the phone number', () => {
    const out = schema.parse(valid);
    expect(out).toMatchObject({ tiers: 2, phone: '+254712345678', inscription: '', name: '' });
  });

  it('rejects dates in the past and impossible dates', () => {
    expect(schema.safeParse({ ...valid, neededOn: '2026-12-05' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, neededOn: '2026-02-30' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, neededOn: '2026-12-06' }).success).toBe(true);
  });

  it('reports friendly messages', () => {
    const r = schema.safeParse({ ...valid, occasion: '', phone: '123' });
    expect(r.success).toBe(false);
    if (!r.success) {
      const msgs = r.error.issues.map((i) => i.message);
      expect(msgs).toContain('Choose an occasion.');
      expect(msgs).toContain('Enter a valid phone number, like 0712 345 678.');
    }
  });
});
