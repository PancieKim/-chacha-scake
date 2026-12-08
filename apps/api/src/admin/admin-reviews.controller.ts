import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  REVIEW_STATUSES,
  reviewUpdateSchema,
  type AdminReviewDto,
  type ReviewStatus,
} from '@chachas/shared';
import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ReviewsService } from '../reviews/reviews.service';

@Controller('api/admin/reviews')
@UseGuards(AdminGuard)
export class AdminReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  list(@Query('status') status?: string): Promise<{ items: AdminReviewDto[]; pending: number }> {
    return this.reviews.listAll(REVIEW_STATUSES.find((s) => s === status));
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(reviewUpdateSchema))
    body: { status?: ReviewStatus; featured?: boolean },
  ): Promise<AdminReviewDto> {
    return this.reviews.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.reviews.remove(id);
  }
}
