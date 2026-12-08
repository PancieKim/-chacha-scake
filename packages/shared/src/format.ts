import { SITE } from './site.js';

export const formatKes = (amount: number): string => `KES ${amount.toLocaleString('en-KE')}`;

/** Today's calendar date (YYYY-MM-DD) in Nairobi, regardless of the server's or browser's zone. */
export function todayInNairobi(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone }).format(now);
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Human-friendly reference the customer can quote on WhatsApp, e.g. CQ-1042. */
export const quoteReference = (id: number): string => `CQ-${1000 + id}`;
