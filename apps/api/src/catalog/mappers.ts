import type { CakeDto, ImageDto } from '@chachas/shared';
import { mediaUrl } from '../storage/storage.types';
import type { cakes } from '../db/schema';

export type CakeRow = typeof cakes.$inferSelect;

export const toImageDto = (c: CakeRow): ImageDto => ({
  src: mediaUrl(c.imageKey),
  thumbSrc: mediaUrl(c.thumbKey),
  width: c.imageWidth,
  height: c.imageHeight,
  thumbWidth: c.thumbWidth,
  thumbHeight: c.thumbHeight,
  alt: c.imageAlt,
  objectPosition: c.objectPosition,
});

export const toCakeDto = (c: CakeRow, categorySlug: string): CakeDto => ({
  slug: c.slug,
  title: c.title,
  description: c.description,
  categorySlug,
  quoteOnly: c.quoteOnly,
  image: toImageDto(c),
});
