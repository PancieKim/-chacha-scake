import { Body, Controller, HttpCode, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import {
  MAX_IMAGE_BYTES,
  MAX_QUOTE_IMAGES,
  quoteRequestSchema,
  quoteReference,
  type QuoteCreatedDto,
} from '@chachas/shared';
import { toFieldErrors, validationError } from '../common/zod-validation.pipe';
import { QuotesService } from './quotes.service';

@Controller('api/quotes')
export class QuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Post()
  @HttpCode(201)
  // Mobile carriers put many people behind one IP, so keep the limit generous but not unlimited.
  @Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })
  @UseInterceptors(
    FilesInterceptor('images', MAX_QUOTE_IMAGES, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_QUOTE_IMAGES, fields: 20, fieldSize: 4096 },
    }),
  )
  async create(
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ): Promise<QuoteCreatedDto> {
    // Honeypot: a hidden field real people never fill in. Pretend it worked so bots move on.
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return { reference: quoteReference(0) };
    }
    const parsed = quoteRequestSchema.safeParse(body);
    if (!parsed.success) throw validationError(toFieldErrors(parsed.error));
    return this.quotes.create(parsed.data, files);
  }
}
