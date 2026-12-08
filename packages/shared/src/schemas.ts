import { z } from 'zod';
import {
  COLOUR_NAMES,
  OCCASIONS,
  CAKE_STATUSES,
  QUOTE_STATUSES,
  REVIEW_STATUSES,
} from './constants.js';
import { todayInNairobi } from './format.js';
import { normalisePhone } from './phone.js';

const isRealDate = (s: string) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
};

/** Multipart bodies arrive as strings; accept "true"/"false" as well as real booleans. */
const formBoolean = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean(),
);

/**
 * The "Create your cake" form. Built by a factory so tests can control "today".
 * Used by the browser for instant feedback and by the API as the source of truth.
 */
export function createQuoteRequestSchema(today: () => string = () => todayInNairobi()) {
  return z.object({
    occasion: z.enum(OCCASIONS, { error: 'Choose an occasion.' }),
    tiers: z.coerce.number().int().min(1).max(3).default(1),
    flavour: z.string().trim().min(1, 'Choose a flavour.').max(80),
    colour: z.enum(COLOUR_NAMES, { error: 'Choose a main colour.' }),
    inscription: z.string().trim().max(60, 'Keep the inscription to 60 characters.').default(''),
    neededOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the date you need the cake.')
      .refine(isRealDate, 'Choose a real date.')
      .refine((d) => d >= today(), 'Choose today or a later date.'),
    phone: z
      .string()
      .trim()
      .min(1, 'Add a phone number so we can reply.')
      .transform((v, ctx) => {
        const n = normalisePhone(v);
        if (!n) {
          ctx.addIssue({
            code: 'custom',
            message: 'Enter a valid phone number, like 0712 345 678.',
          });
          return z.NEVER;
        }
        return n;
      }),
    name: z.string().trim().max(80, 'Keep the name to 80 characters.').default(''),
    /** Slug of the cake the customer was looking at, if any. */
    cake: z.string().trim().max(120).optional(),
  });
}
export const quoteRequestSchema = createQuoteRequestSchema();
export type QuoteRequestInput = z.input<typeof quoteRequestSchema>;
export type QuoteRequest = z.output<typeof quoteRequestSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export const quoteUpdateSchema = z
  .object({
    status: z.enum(QUOTE_STATUSES),
    adminNotes: z.string().max(2000),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.');

export const flavourInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(120).default(''),
  pricePerKg: z.coerce.number().int().min(0).max(1_000_000),
  active: z.boolean().default(true),
});
export const flavourUpdateSchema = flavourInputSchema.partial();

export const cakeInputSchema = z.object({
  title: z.string().trim().min(2, 'Add a title.').max(80),
  description: z.string().trim().max(400).default(''),
  imageAlt: z
    .string()
    .trim()
    .min(5, 'Describe the photo for people using screen readers.')
    .max(200),
  categorySlug: z.string().trim().min(1, 'Choose a collection.'),
  quoteOnly: formBoolean.default(false),
  status: z.enum(CAKE_STATUSES).default('draft'),
  useAsCover: formBoolean.default(false),
  objectPosition: z
    .string()
    .regex(/^\d{1,3}% \d{1,3}%$/, 'Use a position like "50% 40%".')
    .default('50% 40%'),
});
export const cakeUpdateSchema = cakeInputSchema.partial();
export type CakeInput = z.output<typeof cakeInputSchema>;

/** A customer's review. It is held for approval before anyone else can see it. */
export const reviewSchema = z.object({
  name: z.string().trim().min(2, 'Add your name.').max(60, 'Keep the name to 60 characters.'),
  rating: z.coerce
  .number({ error: 'Choose a star rating.' })
    .int()
    .min(1, 'Choose a star rating.')
    .max(5, 'Choose a star rating.'),
  message: z
    .string()
    .trim()
    .min(10, 'Tell us a little more (at least 10 characters).')
    .max(800, 'Keep the review to 800 characters.'),
  occasion: z.enum(OCCASIONS).optional(),
});
export type ReviewInput = z.output<typeof reviewSchema>;

export const reviewUpdateSchema = z
  .object({ status: z.enum(REVIEW_STATUSES), featured: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.');

const categoryBlurbSchema = z
  .string()
  .trim()
  .max(200, 'Keep the description to 200 characters.');

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Add a name.').max(60, 'Keep the name to 60 characters.'),
  blurb: categoryBlurbSchema.default(''),
});

export const categoryUpdateSchema = z
  .object({
    name: categoryInputSchema.shape.name.optional(),
    blurb: categoryBlurbSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.');
export const moveSchema = z.object({ direction: z.enum(['up', 'down']) });

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.').max(200),
    newPassword: z
      .string()
      .min(12, 'Use at least 12 characters.')
      .max(200, 'Keep the password under 200 characters.'),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password you have not used before.',
  });
