import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Get,
  NotFoundException,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  QUOTE_STATUSES,
  quoteUpdateSchema,
  type AdminQuoteDto,
  type AdminQuoteListDto,
  type QuoteStatus,
} from '@chachas/shared';
import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StorageService } from '../storage/storage.service';
import { AdminQuotesService } from './admin-quotes.service';

@Controller('api/admin/quotes')
@UseGuards(AdminGuard)
export class AdminQuotesController {
  constructor(
    private readonly quotes: AdminQuotesService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  list(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<AdminQuoteListDto> {
    const valid = QUOTE_STATUSES.find((s) => s === status);
    return this.quotes.list({
      status: valid as QuoteStatus | undefined,
      page: Math.max(1, parseInt(page ?? '1', 10) || 1),
      pageSize: Math.min(100, Math.max(1, parseInt(pageSize ?? '20', 10) || 20)),
    });
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<AdminQuoteDto> {
    return this.quotes.get(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(quoteUpdateSchema))
    body: { status?: QuoteStatus; adminNotes?: string },
  ): Promise<AdminQuoteDto> {
    return this.quotes.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.quotes.remove(id);
  }

  /** Customers' pictures are private: only a signed-in admin can fetch them. */
  @Get(':id/images/:imageId')
  @Header('Cache-Control', 'private, max-age=3600')
  @Header('Content-Type', 'image/jpeg')
  @Header('X-Content-Type-Options', 'nosniff')
  async image(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Res() res: Response,
  ): Promise<void> {
    const data = await this.storage.get('private', await this.quotes.imageKey(id, imageId));
    if (!data) throw new NotFoundException('Picture not found.');
    res.send(data);
  }
}
