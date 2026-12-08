import { Body, Controller, Get, Header, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { reviewSchema, type ReviewsDto } from '@chachas/shared';
import { toFieldErrors, validationError } from '../common/zod-validation.pipe';
import { ReviewsService } from './reviews.service';

@Controller('api/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  list(): Promise<ReviewsDto> {
    return this.reviews.listPublished();
  }

  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  async create(@Body() body: Record<string, unknown>): Promise<{ ok: true }> {
    // Honeypot, as on the quote form.
    if (typeof body.website === 'string' && body.website.trim() !== '') return { ok: true };
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) throw validationError(toFieldErrors(parsed.error));
    await this.reviews.create(parsed.data);
    return { ok: true };
  }
}
