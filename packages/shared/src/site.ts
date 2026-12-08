/**
 * Business facts used by both the storefront and the API (JSON-LD, emails, WhatsApp links).
 * Changing a phone number or tagline here changes it everywhere.
 */
export const SITE = {
  name: "@chacha'scakes",
  shortName: "chacha'scakes",
  /** Spellings people type into search engines, which drop the "@" and the apostrophe. */
  nameVariants: ["chacha's cakes", 'chachas cakes', 'chacha cakes', 'chachascakes'],
  locale: 'en_KE',
  language: 'en',
  currency: 'KES',
  timeZone: 'Africa/Nairobi',
  phoneDisplay: '0714 662 284',
  phoneE164: '+254714662284',
  whatsapp: '254714662284',
  email: 'kimutaipancy@gmail.com',
  defaultTitle: "@chacha'scakes | Custom Cakes, Bouquets & Sweet Treats",
  defaultDescription:
    "Custom birthday, graduation and celebration cakes, flower and money bouquets, baking classes and mentoring from @chacha'scakes. Request a quote today.",
  ogImage: '/og-image.jpg',
  ogImageAlt: "@chacha'scakes: a pink and white ombré cake with a gold drip and a rose-gold fan",
  heroLine: "Cake O'Clock.",
  statements: ["Cake O'Clock", "Life's batter with Cake", 'Where there is a whisk there is a way'],
} as const;

/**
 * Social accounts, shown exactly as the owner gave them. A handle becomes a link only when its
 * real profile URL is supplied via SOCIAL_LINKS (never guessed: Instagram usernames, for
 * example, cannot contain spaces, so "kim pancie" needs confirming before it can be linked).
 * Add X / TikTok / YouTube here when the owner provides them.
 */
export const SOCIAL = [
  { platform: 'Instagram', domain: 'instagram.com', handle: 'kim pancie' },
  { platform: 'Facebook', domain: 'facebook.com', handle: 'pancie kim' },
] as const;

export function whatsappLink(message?: string, number: string = SITE.whatsapp): string {
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
