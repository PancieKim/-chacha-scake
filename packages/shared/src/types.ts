import type { CakeStatus, QuoteStatus, ReviewStatus } from './constants.js';

/** A photo with everything the browser needs to avoid layout shift. */
export interface ImageDto {
  src: string;
  thumbSrc: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  alt: string;
  objectPosition: string;
}

export interface CakeDto {
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  /** Priced individually (tiered, sculpted, floral) rather than "from" a flavour price. */
  quoteOnly: boolean;
  image: ImageDto;
}

export interface CategoryDto {
  slug: string;
  name: string;
  blurb: string;
  cakeCount: number;
  cover: ImageDto | null;
}

export interface FlavourDto {
  slug: string;
  name: string;
  tagline: string;
  pricePerKg: number;
}

export interface CatalogueDto {
  categories: CategoryDto[];
  cakes: CakeDto[];
  flavours: FlavourDto[];
}

export interface QuoteCreatedDto {
  reference: string;
}

/** Field-level validation errors, keyed by field name. */
export interface ValidationErrorDto {
  statusCode: 422;
  message: string;
  errors: Record<string, string>;
}

/* ---------------- admin ---------------- */

export interface AdminUserDto {
  id: number;
  email: string;
}

export interface AdminQuoteImageDto {
  id: number;
  url: string;
  width: number;
  height: number;
}

export interface AdminQuoteDto {
  id: number;
  reference: string;
  status: QuoteStatus;
  occasion: string;
  tiers: number;
  flavour: string;
  colour: string;
  inscription: string;
  neededOn: string;
  phone: string;
  name: string;
  cake: { slug: string; title: string } | null;
  adminNotes: string;
  createdAt: string;
  images: AdminQuoteImageDto[];
}

export interface AdminQuoteListDto {
  items: AdminQuoteDto[];
  total: number;
  counts: Record<QuoteStatus, number>;
}

export interface AdminCakeDto extends CakeDto {
  id: number;
  status: CakeStatus;
  categoryName: string;
  isCover: boolean;
  createdAt: string;
}

export interface AdminFlavourDto extends FlavourDto {
  id: number;
  active: boolean;
}

export interface AdminSubscriberDto {
  id: number;
  email: string;
  createdAt: string;
}

/** Deployment-level settings the storefront needs (driven by the API's environment). */
export interface SiteConfigDto {
  /** True until SEO_INDEXING is switched on: shows "preview" notices in the UI. */
  preview: boolean;
  town: string | null;
  social: string[];
}

export interface ReviewDto {
  id: number;
  name: string;
  rating: number;
  message: string;
  occasion: string | null;
  featured: boolean;
  createdAt: string;
}

export interface ReviewsDto {
  items: ReviewDto[];
  count: number;
  /** One decimal place, or null when there are no published reviews yet. */
  average: number | null;
}

export interface AdminReviewDto extends ReviewDto {
  status: ReviewStatus;
}

export interface AdminCategoryDto {
  id: number;
  slug: string;
  name: string;
  blurb: string;
  sortOrder: number;
  cakeCount: number;
}

/** What needs the owner's attention, for the badges in the admin menu. */
export interface AdminSummaryDto {
  newQuotes: number;
  pendingReviews: number;
  subscribers: number;
  cakes: { published: number; draft: number };
}

export interface AdminSessionDto {
  user: AdminUserDto | null;
}
