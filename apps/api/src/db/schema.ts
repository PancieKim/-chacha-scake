import {
  type AnyPgColumn,
  customType,
  primaryKey,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

/** Postgres bytea <-> Node Buffer (drizzle has no built-in binary column). */
const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType: () => 'bytea',
  toDriver: (value) => value,
  fromDriver: (value) => Buffer.from(value),
});

export const cakeStatus = pgEnum('cake_status', ['draft', 'published']);
export const quoteStatus = pgEnum('quote_status', ['new', 'quoted', 'confirmed', 'closed']);
export const reviewStatus = pgEnum('review_status', ['pending', 'approved', 'rejected']);

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  blurb: text('blurb').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  /** Photo shown for the collection on the home page; falls back to its newest cake. */
  coverCakeId: integer('cover_cake_id').references((): AnyPgColumn => cakes.id, {
    onDelete: 'set null',
  }),
});

export const cakes = pgTable(
  'cakes',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    imageAlt: text('image_alt').notNull(),
    quoteOnly: boolean('quote_only').notNull().default(false),
    status: cakeStatus('status').notNull().default('draft'),
    imageKey: text('image_key').notNull(),
    thumbKey: text('thumb_key').notNull(),
    imageWidth: integer('image_width').notNull(),
    imageHeight: integer('image_height').notNull(),
    thumbWidth: integer('thumb_width').notNull(),
    thumbHeight: integer('thumb_height').notNull(),
    objectPosition: text('object_position').notNull().default('50% 40%'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('cakes_category_idx').on(t.categoryId),
    index('cakes_status_created_idx').on(t.status, t.createdAt),
  ],
);

export const flavours = pgTable('flavours', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull().default(''),
  /** Starting price in whole KES for 1 kg. */
  pricePerKg: integer('price_per_kg').notNull(),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const quoteRequests = pgTable(
  'quote_requests',
  {
    id: serial('id').primaryKey(),
    status: quoteStatus('status').notNull().default('new'),
    occasion: text('occasion').notNull(),
    tiers: integer('tiers').notNull().default(1),
    /** Flavour name is copied so the request still reads correctly if the flavour is renamed. */
    flavour: text('flavour').notNull(),
    colour: text('colour').notNull(),
    inscription: text('inscription').notNull().default(''),
    neededOn: date('needed_on', { mode: 'string' }).notNull(),
    phone: text('phone').notNull(),
    name: text('name').notNull().default(''),
    cakeId: integer('cake_id').references(() => cakes.id, { onDelete: 'set null' }),
    adminNotes: text('admin_notes').notNull().default(''),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [index('quotes_status_created_idx').on(t.status, t.createdAt)],
);

export const quoteImages = pgTable(
  'quote_images',
  {
    id: serial('id').primaryKey(),
    quoteId: integer('quote_id')
      .notNull()
      .references(() => quoteRequests.id, { onDelete: 'cascade' }),
    /** Key inside the PRIVATE storage area. Never exposed publicly. */
    storageKey: text('storage_key').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    bytes: integer('bytes').notNull(),
  },
  (t) => [index('quote_images_quote_idx').on(t.quoteId)],
);

export const subscribers = pgTable('subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    rating: integer('rating').notNull(),
    message: text('message').notNull(),
    occasion: text('occasion'),
    /** New reviews wait for the owner's approval; nothing is public until then. */
    status: reviewStatus('status').notNull().default('pending'),
    /** Featured reviews are shown first and on the home page. */
    featured: boolean('featured').notNull().default(false),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [index('reviews_status_idx').on(t.status, t.featured, t.createdAt)],
);

/** Photos, when STORAGE_DRIVER=database (the default). See src/storage. */
export const storedFiles = pgTable(
  'stored_files',
  {
    visibility: text('visibility').notNull(),
    key: text('key').notNull(),
    data: bytea('data').notNull(),
    size: integer('size').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.visibility, t.key] })],
);
