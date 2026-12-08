export const OCCASIONS = [
  'Birthday',
  'Wedding & Engagement',
  'Graduation',
  'Little Celebration',
  'Corporate or Event',
  'Baby Shower / Christening',
  'Mini treats',
] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const COLOURS = [
  { name: 'Blush', hex: '#e9c3ca' },
  { name: 'Ivory', hex: '#fbf1e4' },
  { name: 'Rose', hex: '#d98aa0' },
  { name: 'Champagne', hex: '#ecd9b8' },
  { name: 'Cocoa', hex: '#6b4a3e' },
  { name: 'Lilac', hex: '#cdb8e0' },
  { name: 'Sage', hex: '#c5d3b8' },
] as const;
export const COLOUR_NAMES = COLOURS.map((c) => c.name) as [string, ...string[]];

export const TIER_OPTIONS = [1, 2, 3] as const;

/** Which "Create your cake" occasion a collection pre-selects. */
export const OCCASION_BY_COLLECTION: Record<string, Occasion> = {
  birthday: 'Birthday',
  graduation: 'Graduation',
  baby: 'Baby Shower / Christening',
  events: 'Corporate or Event',
  little: 'Little Celebration',
  wedding: 'Wedding & Engagement',
  mini: 'Mini treats',
};

export const MAX_QUOTE_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const QUOTE_STATUSES = ['new', 'quoted', 'confirmed', 'closed'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  new: 'New',
  quoted: 'Quote sent',
  confirmed: 'Confirmed',
  closed: 'Closed',
};

export const CAKE_STATUSES = ['draft', 'published'] as const;
export type CakeStatus = (typeof CAKE_STATUSES)[number];

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: 'Waiting for approval',
  approved: 'Published',
  rejected: 'Hidden',
};
